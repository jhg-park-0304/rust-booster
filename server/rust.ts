// Compiles and runs Rust with the learner's own toolchain. Every fact the app
// states about a snippet (does it compile, what does it print, where does rustc
// point) comes from here, never from a model.

import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

export const EDITION = '2024';

const COMPILE_TIMEOUT_MS = 60_000;
const RUN_TIMEOUT_MS = 5_000;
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

export interface RunResult {
  stdout: string;
  stderr: string;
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

function exec(cmd: string, args: string[], cwd: string, timeoutMs: number): Promise<ProcResult> {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, {
      cwd,
      env: { ...process.env, RUST_BACKTRACE: '0', NO_COLOR: '1' },
      stdio: ['ignore', 'pipe', 'pipe'],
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

function parseDiagnostics(stderr: string, paths: Set<string>): Diagnostic[] {
  const out: Diagnostic[] = [];
  for (const line of stderr.split('\n')) {
    if (!line.startsWith('{')) continue;
    let raw: RawDiagnostic;
    try {
      raw = JSON.parse(line) as RawDiagnostic;
    } catch {
      continue;
    }
    if (raw.level !== 'error' && raw.level !== 'warning') continue;
    // "aborting due to 1 previous error" and "1 warning emitted" carry no spans.
    if (raw.spans.length === 0 && !raw.code) continue;
    out.push({
      level: raw.level,
      code: raw.code?.code,
      message: raw.message,
      rendered: hideToolchainPath(raw.rendered ?? '').trimEnd(),
      spans: raw.spans
        .filter((s) => paths.has(s.file_name))
        .map((s) => ({
          file: s.file_name,
          line: s.line_start,
          label: s.label ?? undefined,
          primary: s.is_primary,
        })),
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

async function compileIn(dir: string, source: Source): Promise<CompileResult> {
  const files = typeof source === 'string' ? [{ path: 'main.rs', code: source }] : source.files;
  const entry = typeof source === 'string' ? 'main.rs' : source.entry;
  for (const file of files) {
    // Paths come from content or from a problem definition, never from the
    // learner, but nothing may be written outside the temporary directory.
    if (!SAFE_PATH.test(file.path) || file.path.split('/').includes('..'))
      throw new Error(`unsafe file path: ${file.path}`);
    const target = path.join(dir, file.path);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, file.code);
  }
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

export function compileAndRun(source: Source): Promise<BuildAndRun> {
  return withTempDir(async (dir) => {
    const compile = await compileIn(dir, source);
    if (!compile.ok) return { compile };
    const proc = await exec(path.join(dir, binName), [], dir, RUN_TIMEOUT_MS);
    if (proc.spawnError) throw new Error(`could not run the compiled program: ${proc.spawnError}`);
    const panicMessage = parsePanic(proc.stderr);
    return {
      compile,
      run: {
        stdout: proc.stdout,
        stderr: hideToolchainPath(proc.stderr),
        exitCode: proc.exitCode,
        timedOut: proc.timedOut,
        panicked: panicMessage !== undefined,
        panicMessage,
      },
    };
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
