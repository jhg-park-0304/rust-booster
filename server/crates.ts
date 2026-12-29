// The crates a chapter's problems can use besides the standard library.
//
// Chapter 17 of the Book writes its code against `trpl`, a small crate over
// tokio and futures. It is built once, from content/crates/trpl and the lock
// file there, and every problem of a chapter that names a crate is compiled
// against that one build. A problem's own build downloads nothing and takes as
// long as a build without crates.
//
// The procedural macros of chapter 20 need `syn` and `quote`. tokio's and
// futures' own macros are written with them, so the same build has them already.

import { AsyncLocalStorage } from 'node:async_hooks';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PACKAGE_DIR = path.join(ROOT, 'content', 'crates', 'trpl');
const BUILD_DIR = path.join(process.env.RB_DATA_DIR ?? path.join(ROOT, '.data'), 'crates');
const BUILD_TIMEOUT_MS = 10 * 60_000;

/** The names a problem can `use`. Each is a library that building `trpl` produces. */
export const CRATE_NAMES = ['trpl', 'tokio', 'futures', 'syn', 'quote'] as const;

/** Raised when the crates cannot be built, with words for the person at the terminal. */
export class CratesError extends Error {}

/** Changes whenever the crates do, so that facts measured with other versions go stale. */
export function cratesStamp(): string {
  const hash = createHash('sha256');
  for (const file of ['Cargo.toml', 'Cargo.lock', 'src/lib.rs']) hash.update(readFileSync(path.join(PACKAGE_DIR, file)));
  return hash.digest('hex').slice(0, 16);
}

interface Built {
  /** The library file of each crate in `CRATE_NAMES`. */
  libs: Map<string, string>;
  /** Where the crates underneath them are. */
  deps: string;
}

function cargo(args: string[]): Promise<{ ok: boolean; stdout: string; stderr: string }> {
  return new Promise((resolve) => {
    const child = spawn('cargo', args, {
      cwd: PACKAGE_DIR,
      env: { ...process.env, CARGO_TARGET_DIR: BUILD_DIR, CARGO_TERM_COLOR: 'never' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (c: Buffer) => (stdout += c.toString('utf8')));
    child.stderr.on('data', (c: Buffer) => (stderr += c.toString('utf8')));
    const timer = setTimeout(() => child.kill('SIGKILL'), BUILD_TIMEOUT_MS);
    child.on('error', (err) => {
      clearTimeout(timer);
      resolve({ ok: false, stdout, stderr: err.message });
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ ok: code === 0, stdout, stderr });
    });
  });
}

async function build(): Promise<Built> {
  // `--locked`: the versions are the ones in the lock file, or the build fails.
  const args = ['build', '--locked', '--message-format=json'];
  // After the first build the sources are in cargo's own cache, and no network is needed.
  let proc = await cargo([...args, '--offline']);
  if (!proc.ok) proc = await cargo(args);
  if (!proc.ok)
    throw new CratesError(
      'Could not build the crates that some chapters use (tokio, futures, syn, quote).\n' +
        'The first build downloads them from crates.io, so it needs a network connection once.\n\n' +
        proc.stderr.trim(),
    );

  const libs = new Map<string, string>();
  for (const line of proc.stdout.split('\n')) {
    if (!line.startsWith('{')) continue;
    let message: { reason?: string; target?: { name: string; kind: string[] }; filenames?: string[] };
    try {
      message = JSON.parse(line);
    } catch {
      continue;
    }
    if (message.reason !== 'compiler-artifact' || !message.target?.kind.includes('lib')) continue;
    const lib = message.filenames?.find((f) => f.endsWith('.rlib'));
    if (lib) libs.set(message.target.name, lib);
  }
  const missing = CRATE_NAMES.filter((name) => !libs.has(name));
  if (missing.length > 0) throw new CratesError(`The crate build did not produce: ${missing.join(', ')}`);
  return { libs, deps: path.join(BUILD_DIR, 'debug', 'deps') };
}

let built: Promise<Built> | undefined;

/** Builds the crates, once per process. A build that is already there takes a moment. */
export function buildCrates(): Promise<Built> {
  built ??= build().catch((err) => {
    // Not remembered: the next problem tries again, for example once the network is back.
    built = undefined;
    throw err;
  });
  return built;
}

const inUse = new AsyncLocalStorage<readonly string[]>();

/**
 * Runs `fn` with the crates of one problem. Every build made inside it, by
 * rustc or by cargo, can `use` those crates. Outside it there are none.
 */
export function withCrates<T>(names: readonly string[], fn: () => Promise<T>): Promise<T> {
  return names.length === 0 ? fn() : inUse.run(names, fn);
}

/** The rustc arguments that make the crates of the current problem available. */
export async function crateFlags(): Promise<string[]> {
  const names = inUse.getStore();
  if (!names || names.length === 0) return [];
  const { libs, deps } = await buildCrates();
  return [...names.flatMap((name) => ['--extern', `${name}=${libs.get(name)}`]), '-L', `dependency=${deps}`];
}

/**
 * rustc and panic reports name files of the crates by their absolute path:
 * cargo's download folder under the home directory, or this repository. Both
 * are shortened, since recorded output is committed and compared across machines.
 */
export function hideCratePaths(text: string): string {
  return text
    .replace(/(?:[A-Za-z]:)?[^\s:'"`]*[\\/]registry[\\/]src[\\/][^\\/\s]+[\\/]/g, '<crates>/')
    .split(PACKAGE_DIR + path.sep)
    .join('<crates>/trpl/');
}
