// Compiles and runs Rust with the learner's own toolchain. Every fact the app
// states about a snippet (does it compile, what does it print, where does rustc
// point) comes from here, never from a model.

import { spawn } from 'node:child_process';
import { closeSync, openSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

export const EDITION = '2024';

const COMPILE_TIMEOUT_MS = 60_000;
const RUN_TIMEOUT_MS = 5_000;
const TEST_TIMEOUT_MS = 20_000;
const MAX_OUTPUT_BYTES = 64 * 1024;

export interface SourceFile {
  path: string;
  code: string;
}

/** One file, or a crate of several files whose root is `entry`. */
export type Source = string | { files: SourceFile[]; entry: string };

export interface Span {
  /** `main.rs` for single-file programs, else the path inside the crate. */
  file: string;
  line: number;
  label?: string;
  primary: boolean;
}

export interface Diagnostic {
  level: 'error' | 'warning';
  code?: string;
  message: string;
  rendered: string;
  spans: Span[];
}

export interface CompileResult {
  ok: boolean;
  diagnostics: Diagnostic[];
  /** Human-readable rustc output for errors and warnings, in order. */
  rendered: string;
}

/** What a program is started with: the words after its name, and its environment. */
export interface Command {
  args: string[];
  env: Record<string, string>;
}

export interface RunResult {
  stdout: string;
  stderr: string;
  /** `null` when the program was killed instead of exiting. */
  exitCode: number | null;
  timedOut: boolean;
  panicked: boolean;
  /** First line of the panic report, e.g. "byte index 2 is out of bounds of `a`". */
  panicMessage?: string;
}

interface ProcResult {
  stdout: string;
  stderr: string;
  exitCode: number | null;
  timedOut: boolean;
  spawnError?: string;
}

interface ExecOptions {
  /** Start from an empty environment instead of the server's own. */
  cleanEnv?: boolean;
  /** What the program sees as its own name, `args[0]`. */
  argv0?: string;
}

function exec(
  cmd: string,
  args: string[],
  cwd: string,
  timeoutMs: number,
  env: Record<string, string> = {},
  options: ExecOptions = {},
): Promise<ProcResult> {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, {
      cwd,
      env: { ...(options.cleanEnv ? {} : process.env), RUST_BACKTRACE: '0', NO_COLOR: '1', ...env },
      stdio: ['ignore', 'pipe', 'pipe'],
      argv0: options.argv0,
    });
    let stdout = '';
    let stderr = '';
    let timedOut = false;
    const cap = (acc: string, chunk: Buffer) =>
      acc.length >= MAX_OUTPUT_BYTES ? acc : (acc + chunk.toString('utf8')).slice(0, MAX_OUTPUT_BYTES);
    child.stdout.on('data', (c: Buffer) => (stdout = cap(stdout, c)));
    child.stderr.on('data', (c: Buffer) => (stderr = cap(stderr, c)));
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGKILL');
    }, timeoutMs);
    child.on('error', (err) => {
      clearTimeout(timer);
      resolve({ stdout, stderr, exitCode: null, timedOut, spawnError: err.message });
    });
    child.on('close', (exitCode) => {
      clearTimeout(timer);
      resolve({ stdout, stderr, exitCode, timedOut });
    });
  });
}

interface RawSpan {
  line_start: number;
  is_primary: boolean;
  label: string | null;
  file_name: string;
  /** Set when the span is inside a macro: where that macro was called. */
  expansion?: { span: RawSpan } | null;
}

/**
 * The spans of a diagnostic that lie in the given files. An error raised inside
 * a standard macro, such as a missing `Debug` in `assert_eq!`, has its primary
 * span in the macro's own file; it is then placed at the line that called the macro.
 */
function spansIn(raw: RawSpan[], paths: Set<string>): Span[] {
  const toSpan = (s: RawSpan, from: RawSpan = s): Span => ({
    file: s.file_name,
    line: s.line_start,
    label: from.label ?? undefined,
    primary: from.is_primary,
  });
  const direct = raw.filter((s) => paths.has(s.file_name)).map((s) => toSpan(s));
  if (direct.some((s) => s.primary)) return direct;
  const called: Span[] = [];
  for (const s of raw) {
    let at: RawSpan | undefined = s;
    while (at && !paths.has(at.file_name)) at = at.expansion?.span;
    if (!at || at === s) continue;
    const span = toSpan(at, s);
    if (!called.some((c) => c.file === span.file && c.line === span.line && c.primary === span.primary))
      called.push(span);
  }
  return [...direct, ...called];
}

interface RawDiagnostic {
  $message_type?: string;
  level: string;
  message: string;
  code: { code: string } | null;
  spans: RawSpan[];
  rendered: string | null;
}

/**
 * rustc prints the absolute path of the installed standard library sources in
 * some notes. That path holds the user's home directory, and the recorded
 * output is committed in content/facts.json, so it is shortened here.
 */
export function hideToolchainPath(text: string): string {
  return text.replace(/(?:[A-Za-z]:)?[^\s:'"`]*[\\/]lib[\\/]rustlib[\\/]src[\\/]rust[\\/]/g, '<rust-src>/');
}

/** `cargo --message-format=json` wraps each rustc diagnostic in a message of its own. */
interface CargoMessage {
  reason?: string;
  message?: RawDiagnostic;
}

function parseDiagnostics(stderr: string, paths: Set<string>, fromCargo = false): Diagnostic[] {
  const out: Diagnostic[] = [];
  for (const line of stderr.split('\n')) {
    if (!line.startsWith('{')) continue;
    let raw: RawDiagnostic;
    try {
      const parsed = JSON.parse(line) as RawDiagnostic | CargoMessage;
      if (fromCargo) {
        const wrapped = parsed as CargoMessage;
        if (wrapped.reason !== 'compiler-message' || !wrapped.message) continue;
        raw = wrapped.message;
      } else raw = parsed as RawDiagnostic;
    } catch {
      continue;
    }
    if (raw.level !== 'error' && raw.level !== 'warning') continue;
    // "aborting due to 1 previous error" and "1 warning emitted" carry no spans.
    if (raw.spans.length === 0 && !raw.code) continue;
    const rendered = hideToolchainPath(raw.rendered ?? '').trimEnd();
    // cargo builds a library twice for its tests, so the same message can come twice.
    if (fromCargo && out.some((d) => d.rendered === rendered)) continue;
    out.push({
      level: raw.level,
      code: raw.code?.code,
      message: raw.message,
      rendered,
      spans: spansIn(raw.spans, paths),
    });
  }
  return out;
}

function parsePanic(stderr: string): string | undefined {
  const lines = stderr.split('\n');
  const at = lines.findIndex((l) => l.includes('panicked at'));
  if (at === -1) return undefined;
  return lines[at + 1]?.trim() || lines[at].trim();
}

const binName = process.platform === 'win32' ? 'main.exe' : 'main';

async function withTempDir<T>(fn: (dir: string) => Promise<T>): Promise<T> {
  const dir = await mkdtemp(path.join(tmpdir(), 'rust-booster-'));
  try {
    return await fn(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

const SAFE_PATH = /^[A-Za-z0-9_][A-Za-z0-9_./-]*$/;

async function writeFiles(dir: string, files: SourceFile[]): Promise<void> {
  for (const file of files) {
    // Paths come from content or from a problem definition, never from the
    // learner, but nothing may be written outside the temporary directory.
    if (!SAFE_PATH.test(file.path) || file.path.split('/').includes('..'))
      throw new Error(`unsafe file path: ${file.path}`);
    const target = path.join(dir, file.path);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, file.code);
  }
}

async function compileIn(dir: string, source: Source): Promise<CompileResult> {
  const files = typeof source === 'string' ? [{ path: 'main.rs', code: source }] : source.files;
  const entry = typeof source === 'string' ? 'main.rs' : source.entry;
  await writeFiles(dir, files);
  const proc = await exec(
    'rustc',
    ['--edition', EDITION, '--error-format=json', '-C', 'debuginfo=0', '-o', binName, entry],
    dir,
    COMPILE_TIMEOUT_MS,
  );
  if (proc.spawnError) throw new Error(`could not run rustc: ${proc.spawnError}`);
  if (proc.timedOut) throw new Error('rustc timed out');
  const diagnostics = parseDiagnostics(proc.stderr, new Set(files.map((f) => f.path)));
  return {
    ok: proc.exitCode === 0,
    diagnostics,
    rendered: diagnostics.map((d) => d.rendered).join('\n\n'),
  };
}

export interface BuildAndRun {
  compile: CompileResult;
  /** Present only when compilation succeeded. */
  run?: RunResult;
}

export function compileOnly(source: Source): Promise<CompileResult> {
  return withTempDir((dir) => compileIn(dir, source));
}

/** The thread id in a panic report differs from run to run. */
function hideThreadId(text: string): string {
  return text.replace(/^(thread '.*?') \(\d+\) panicked/gm, '$1 panicked');
}

/**
 * Starts a built program. Given a command line, it sees only the environment
 * that command sets, so a variable of the learner's own shell cannot change
 * what a problem's program does.
 */
async function runProgram(bin: string, cwd: string, command?: Command, argv0?: string): Promise<RunResult> {
  const proc = command
    ? await exec(bin, command.args, cwd, RUN_TIMEOUT_MS, command.env, { cleanEnv: true, argv0 })
    : await exec(bin, [], cwd, RUN_TIMEOUT_MS);
  if (proc.spawnError) throw new Error(`could not run the compiled program: ${proc.spawnError}`);
  const panicMessage = parsePanic(proc.stderr);
  return {
    stdout: proc.stdout,
    stderr: hideThreadId(hideToolchainPath(proc.stderr)),
    exitCode: proc.exitCode,
    timedOut: proc.timedOut,
    panicked: panicMessage !== undefined,
    panicMessage,
  };
}

export function compileAndRun(source: Source, command?: Command): Promise<BuildAndRun> {
  return withTempDir(async (dir) => {
    const compile = await compileIn(dir, source);
    if (!compile.ok) return { compile };
    return { compile, run: await runProgram(path.join(dir, binName), dir, command) };
  });
}

// ------------------------------------------------------------------ tests

/** A cargo package: `Cargo.toml` and its sources, with package-relative paths. */
export interface Package {
  files: SourceFile[];
}

export type TestOutcome = 'passed' | 'failed' | 'ignored' | 'not-run';

export interface TestResult {
  /** The file of the test's crate: `src/lib.rs`, or a file under `tests/`. */
  file: string;
  /** As libtest prints it, e.g. `tests::adds_two`. */
  name: string;
  /** `not-run`: filtered out by name, or in a crate cargo did not run. */
  outcome: TestOutcome;
}

export interface TestRun {
  /** What the terminal shows for `cargo test`, with machine-specific parts evened out. */
  output: string;
  /** Every test in the package, whether this run reached it or not. */
  tests: TestResult[];
  timedOut: boolean;
}

export interface BuildAndTest {
  compile: CompileResult;
  /** Present only when compilation succeeded. */
  run?: TestRun;
}

/** Runs a command with stdout and stderr on one stream, in the order a terminal shows them. */
async function execMerged(
  cmd: string,
  args: string[],
  cwd: string,
  timeoutMs: number,
  env: Record<string, string>,
): Promise<{ output: string; exitCode: number | null; timedOut: boolean }> {
  const logPath = path.join(cwd, '.output.log');
  const fd = openSync(logPath, 'w');
  try {
    const done = await new Promise<{ exitCode: number | null; timedOut: boolean; spawnError?: string }>((resolve) => {
      const child = spawn(cmd, args, {
        cwd,
        env: { ...process.env, RUST_BACKTRACE: '0', NO_COLOR: '1', ...env },
        stdio: ['ignore', fd, fd],
      });
      let timedOut = false;
      const timer = setTimeout(() => {
        timedOut = true;
        child.kill('SIGKILL');
      }, timeoutMs);
      child.on('error', (err) => {
        clearTimeout(timer);
        resolve({ exitCode: null, timedOut, spawnError: err.message });
      });
      child.on('close', (exitCode) => {
        clearTimeout(timer);
        resolve({ exitCode, timedOut });
      });
    });
    if (done.spawnError) throw new Error(`could not run ${cmd}: ${done.spawnError}`);
    const output = (await readFile(logPath, 'utf8')).slice(0, MAX_OUTPUT_BYTES);
    return { output, exitCode: done.exitCode, timedOut: done.timedOut };
  } finally {
    closeSync(fd);
  }
}

const SECTION = /^\s+Running (?:unittests )?(\S+) \(/;
const DOC_SECTION = /^\s+Doc-tests /;
const TEST_LINE = /^test (.+?)(?: - should panic)? \.\.\. (ok|FAILED|ignored)\b/;
const LIST_LINE = /^(.+): test$/;

/** Reads `cargo test` output: which crate each line belongs to, and what it says about a test. */
function parseTestOutput(output: string, line: RegExp): { file: string; name: string; word?: string }[] {
  const found: { file: string; name: string; word?: string }[] = [];
  let file = '';
  for (const text of output.split('\n')) {
    const section = SECTION.exec(text);
    if (section) file = section[1];
    else if (DOC_SECTION.test(text)) file = 'doc-tests';
    else {
      const m = line.exec(text);
      if (m) found.push({ file, name: m[1], word: m[2] });
    }
  }
  return found;
}

/**
 * Removes what differs from run to run or from machine to machine: the
 * temporary directory, build hashes, timings and thread ids. The recorded
 * output is committed in content/facts.json and compared across machines.
 */
function evenOut(output: string, dirs: string[], packageName: string): string {
  let text = hideThreadId(hideToolchainPath(output.replace(/\r\n/g, '\n')));
  // cargo prints build products relative to the package, as in `target/debug/deps/...`.
  for (const dir of dirs) text = text.split(`${dir}/target/`).join('target/');
  for (const dir of dirs) text = text.split(dir).join(`/projects/${packageName}`);
  return text
    .split('\n')
    .filter((l) => !/^\s+Blocking waiting for file lock/.test(l))
    .join('\n')
    .replace(/-[0-9a-f]{16}\)/g, '-<hash>)')
    .replace(/\bin \d+\.\d+s\b/g, 'in 0.00s')
    .trimEnd();
}

function packageName(pkg: Package): string {
  const manifest = pkg.files.find((f) => f.path === 'Cargo.toml')?.code ?? '';
  return /^\s*name\s*=\s*"([^"]+)"/m.exec(manifest)?.[1] ?? 'package';
}

/** Appends libtest flags to what the learner would type after `cargo test`. */
function withTestFlags(args: string[], ...flags: string[]): string[] {
  // libtest rejects an option given twice, so one the learner's command has is left alone.
  const extra = flags.filter((flag) => !args.some((a) => a.split('=')[0] === flag.split('=')[0]));
  if (extra.length === 0) return args;
  return args.includes('--') ? [...args, ...extra] : [...args, '--', ...extra];
}

async function cargoIn<T>(pkg: Package, fn: (dir: string, env: Record<string, string>) => Promise<T>): Promise<T> {
  if (!pkg.files.some((f) => f.path === 'Cargo.toml')) throw new Error('a package needs a Cargo.toml');
  return withTempDir(async (dir) => {
    await writeFiles(dir, pkg.files);
    // A home of its own keeps the learner's cargo configuration out of the
    // build, and lets several packages build at once without waiting on a lock.
    const env = {
      CARGO_HOME: path.join(dir, '.cargo-home'),
      CARGO_TARGET_DIR: path.join(dir, 'target'),
      CARGO_TERM_COLOR: 'never',
    };
    return fn(dir, env);
  });
}

/** Builds the package for `cargo test`, or with `what: 'build'` for `cargo run`. */
async function cargoBuild(
  dir: string,
  env: Record<string, string>,
  pkg: Package,
  what: 'test' | 'build' = 'test',
): Promise<CompileResult> {
  const build = what === 'test' ? ['test', '--no-run'] : ['build'];
  const proc = await exec('cargo', [...build, '--offline', '--message-format=json'], dir, COMPILE_TIMEOUT_MS, env);
  if (proc.spawnError) throw new Error(`could not run cargo: ${proc.spawnError}`);
  if (proc.timedOut) throw new Error('cargo timed out');
  const diagnostics = parseDiagnostics(proc.stdout, new Set(pkg.files.map((f) => f.path)), true);
  return {
    ok: proc.exitCode === 0,
    diagnostics,
    rendered: diagnostics.map((d) => d.rendered).join('\n\n'),
  };
}

/** Builds a package the way `cargo test` does, without running anything. */
export function cargoCheck(pkg: Package): Promise<CompileResult> {
  return cargoIn(pkg, (dir, env) => cargoBuild(dir, env, pkg));
}

/**
 * Runs `cargo test <args>` on a package. Tests run on one thread so that the
 * report comes out in the same order every time.
 */
export function cargoTest(pkg: Package, args: string[] = []): Promise<BuildAndTest> {
  return cargoIn(pkg, async (dir, env) => {
    const compile = await cargoBuild(dir, env, pkg);
    if (!compile.ok) return { compile };

    const listing = await execMerged('cargo', ['test', '--offline', '--', '--list'], dir, TEST_TIMEOUT_MS, env);
    const listed = parseTestOutput(listing.output, LIST_LINE);

    const ran = await execMerged(
      'cargo',
      ['test', '--offline', ...withTestFlags(args, '--test-threads=1')],
      dir,
      TEST_TIMEOUT_MS,
      env,
    );
    const words: Record<string, TestOutcome> = { ok: 'passed', FAILED: 'failed', ignored: 'ignored' };
    const reported = new Map(
      parseTestOutput(ran.output, TEST_LINE).map((t) => [`${t.file}\n${t.name}`, words[t.word!]]),
    );
    const dirs = [await realpath(dir), dir];
    return {
      compile,
      run: {
        output: evenOut(ran.output, dirs, packageName(pkg)),
        tests: listed.map((t) => ({
          file: t.file,
          name: t.name,
          outcome: reported.get(`${t.file}\n${t.name}`) ?? 'not-run',
        })),
        timedOut: ran.timedOut,
      },
    };
  });
}

// ------------------------------------------------------------ command line

export interface BuildAndRuns {
  compile: CompileResult;
  /** One result per command, in order. Present only when the build succeeded. */
  runs?: RunResult[];
}

/**
 * Builds a package and runs its program once per command, as `cargo run -- <args>`
 * would from the package directory. Files of the package that are not source,
 * such as a text file the program reads, are there for it to open.
 */
export function cargoRun(pkg: Package, commands: Command[]): Promise<BuildAndRuns> {
  return cargoIn(pkg, async (dir, env) => {
    const compile = await cargoBuild(dir, env, pkg, 'build');
    if (!compile.ok) return { compile };
    // cargo starts the program by this relative path, which is what it sees as `args[0]`.
    const name = `target/debug/${packageName(pkg)}`;
    const bin = path.join(dir, process.platform === 'win32' ? `${name}.exe` : name);
    const runs: RunResult[] = [];
    for (const command of commands) runs.push(await runProgram(bin, dir, command, name));
    return { compile, runs };
  });
}

export async function rustcVersion(): Promise<string | null> {
  const proc = await exec('rustc', ['--version'], tmpdir(), 10_000);
  return proc.exitCode === 0 ? proc.stdout.trim() : null;
}

/** Output comparison ignores trailing whitespace and trailing blank lines. */
export function normalizeOutput(s: string): string {
  return s
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trimEnd())
    .join('\n')
    .trim();
}
