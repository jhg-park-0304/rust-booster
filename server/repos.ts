// Snapshots of real repositories that locate problems are asked about, and the
// code index that says where each name in them resolves. The index is built by
// rust-analyzer when the content is authored (`pnpm index-repo`), so learners
// need neither rust-analyzer nor the repository's dependencies.

import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml } from 'yaml';
import type { CodeLink, FileLine, RepoView, RouteHop } from '../shared/types.ts';
import { RepoDef, RepoIndex } from './schema.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const REPOS_DIR = path.join(ROOT, 'content', 'repos');

export interface Repo {
  def: RepoDef;
  /** Paths of every file in the snapshot, sorted. */
  files: string[];
  index: RepoIndex;
  /** Changes whenever the snapshot's commit or index changes. */
  stamp: string;
  filesDir: string;
  indexFileNo: Map<string, number>;
}

export class RepoError extends Error {}

function listFiles(dir: string, prefix = ''): string[] {
  return readdirSync(dir, { withFileTypes: true })
    .flatMap((entry) => {
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
      return entry.isDirectory() ? listFiles(path.join(dir, entry.name), rel) : [rel];
    })
    .sort();
}

export function loadRepos(): Map<string, Repo> {
  const repos = new Map<string, Repo>();
  if (!existsSync(REPOS_DIR)) return repos;
  for (const entry of readdirSync(REPOS_DIR, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const dir = path.join(REPOS_DIR, entry.name);
    const where = `content/repos/${entry.name}`;
    const def = RepoDef.safeParse(parseYaml(readFileSync(path.join(dir, 'repo.yaml'), 'utf8')));
    if (!def.success) throw new RepoError(`${where}/repo.yaml is invalid: ${def.error.issues[0].message}`);
    if (def.data.id !== entry.name) throw new RepoError(`${where}/repo.yaml: id must be "${entry.name}"`);

    const indexPath = path.join(dir, 'index.json');
    if (!existsSync(indexPath))
      throw new RepoError(`${where}/index.json is missing. Build it with \`pnpm index-repo ${entry.name} <index.scip>\`.`);
    const raw = readFileSync(indexPath, 'utf8');
    const index = RepoIndex.safeParse(JSON.parse(raw));
    if (!index.success) throw new RepoError(`${where}/index.json is invalid: ${index.error.issues[0].message}`);

    const filesDir = path.join(dir, 'files');
    const files = listFiles(filesDir);
    for (const indexed of index.data.files)
      if (!files.includes(indexed)) throw new RepoError(`${where}/index.json names ${indexed}, which is not in files/`);

    repos.set(def.data.id, {
      def: def.data,
      files,
      index: index.data,
      stamp: createHash('sha256').update(def.data.commit).update(raw).digest('hex').slice(0, 16),
      filesDir,
      indexFileNo: new Map(index.data.files.map((f, i) => [f, i])),
    });
  }
  return repos;
}

export function repoView(repo: Repo): RepoView {
  const { id, name, url, commit, license } = repo.def;
  return { id, name, url, commit, license, files: repo.files };
}

const fileCache = new Map<string, string>();

export function readRepoFile(repo: Repo, file: string): string {
  // Only paths from the snapshot's own listing are ever read.
  if (!repo.files.includes(file)) throw new RepoError(`${repo.def.id} has no file "${file}"`);
  const key = `${repo.def.id}\u0000${file}`;
  let text = fileCache.get(key);
  if (text === undefined) {
    text = readFileSync(path.join(repo.filesDir, file), 'utf8');
    fileCache.set(key, text);
  }
  return text;
}

export function lineText(repo: Repo, at: FileLine): string {
  return readRepoFile(repo, at.file).split('\n')[at.line - 1] ?? '';
}

function placeOf(repo: Repo, at: readonly [number, number, ...number[]] | undefined): FileLine | undefined {
  return at && { file: repo.index.files[at[0]], line: at[1] };
}

/** Every indexed name in a file, with where it leads. */
export function linksOf(repo: Repo, file: string): CodeLink[] {
  const fileNo = repo.indexFileNo.get(file);
  if (fileNo === undefined) return [];
  const links: CodeLink[] = [];
  for (const [line, col, len, symNo, isDef] of repo.index.occurrences[fileNo]) {
    if (isDef) continue;
    const sym = repo.index.symbols[symNo];
    const to = placeOf(repo, sym.def);
    if (to) links.push({ line, col, len, to });
    else if (sym.external) links.push({ line, col, len, external: sym.external });
  }
  return links;
}

/** The symbol a name refers to where it is written on the given line. */
export function symbolAt(repo: Repo, at: FileLine, name: string): number {
  const fileNo = repo.indexFileNo.get(at.file);
  if (fileNo === undefined) throw new RepoError(`${at.file} is not in the index of ${repo.def.id}`);
  const text = lineText(repo, at);
  const found = new Set<number>();
  for (const [line, col, len, symNo] of repo.index.occurrences[fileNo])
    if (line === at.line && text.slice(col, col + len) === name) found.add(symNo);
  if (found.size === 0) throw new RepoError(`the index has no name "${name}" at ${at.file}:${at.line}`);
  if (found.size > 1) throw new RepoError(`"${name}" at ${at.file}:${at.line} refers to ${found.size} different things`);
  return [...found][0];
}

/** The module a file is the body of. */
function moduleOfFile(repo: Repo, file: string): number | undefined {
  const fileNo = repo.indexFileNo.get(file);
  const at = repo.index.symbols.findIndex((s) => s.module === 'file' && s.def?.[0] === fileNo);
  return at === -1 ? undefined : at;
}

function ancestors(repo: Repo, symNo: number | undefined): number[] {
  const chain: number[] = [];
  for (let at = symNo; at !== undefined; at = repo.index.symbols[at].parent) chain.unshift(at);
  return chain;
}

/** The `mod name;` line that makes a file part of the crate. */
export function declarationOf(repo: Repo, file: string): FileLine {
  const mod = moduleOfFile(repo, file);
  const decl = mod === undefined ? undefined : placeOf(repo, repo.index.symbols[mod].decl);
  if (!decl) throw new RepoError(`the index has no \`mod\` declaration for ${file}`);
  return decl;
}

export function definitionOf(repo: Repo, symNo: number): FileLine {
  const def = placeOf(repo, repo.index.symbols[symNo].def);
  if (!def) throw new RepoError(`the index has no definition for "${repo.index.symbols[symNo].name}"`);
  return def;
}

/** The Cargo.toml of the package a file belongs to: the nearest one above it. */
function manifestOf(repo: Repo, file: string): string | undefined {
  const parts = file.split('/').slice(0, -1);
  for (;;) {
    const candidate = [...parts, 'Cargo.toml'].join('/');
    if (repo.files.includes(candidate)) return candidate;
    if (parts.length === 0) return undefined;
    parts.pop();
  }
}

/** The name a package's library crate goes by in code. */
function crateName(pkg: string): string {
  return pkg.replaceAll('-', '_');
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The line of a manifest that names a package: its own `name`, or a dependency on it. */
function manifestLine(repo: Repo, manifest: string, pkg: string, own: boolean): number | undefined {
  const name = escapeRe(pkg);
  const pattern = own
    ? new RegExp(`^\\s*name\\s*=\\s*"${name}"`)
    : new RegExp(`^\\s*${name}\\s*=|^\\s*\\[[\\w.-]*dependencies\\.${name}\\]`);
  const at = readRepoFile(repo, manifest).split('\n').findIndex((line) => pattern.test(line));
  return at === -1 ? undefined : at + 1;
}

/** Places where Cargo finds a crate root with `main` when the manifest names none. */
const CONVENTIONAL_ROOT =
  /^(src\/main\.rs|src\/bin\/[^/]+\.rs|src\/bin\/[^/]+\/main\.rs|examples\/[^/]+\.rs|examples\/[^/]+\/main\.rs|build\.rs)$/;

/**
 * The `main` function of the crate that starts at `root`, and how Cargo comes
 * to treat that file as a crate root: the manifest line that names it (`via`),
 * or, when no line does, one of the conventional places.
 */
export function entryOf(repo: Repo, root: string, via?: FileLine): { at: FileLine; route: RouteHop[] } {
  const { symbols } = repo.index;
  const rootNo = moduleOfFile(repo, root);
  const crate = rootNo === undefined ? undefined : symbols[rootNo].crate;
  if (rootNo === undefined || !crate) throw new RepoError(`the index does not list ${root} as a crate root`);
  if (crate.kind === 'lib') throw new RepoError(`${root} is the root of a library crate, which has no \`main\``);
  const main = symbols.find((s) => s.name === 'main' && s.parent === rootNo && s.def);
  const at = placeOf(repo, main?.def);
  if (!at) throw new RepoError(`the index has no \`main\` in the crate that starts at ${root}`);

  const manifest = manifestOf(repo, root);
  if (!manifest) throw new RepoError(`no Cargo.toml above ${root}`);
  const dir = manifest.slice(0, -'Cargo.toml'.length);
  const relative = root.slice(dir.length);
  const names = (line: string) => line.includes(`"${relative}"`) || line.includes(`'${relative}'`);
  const manifestLines = readRepoFile(repo, manifest).split('\n');
  const text = (line: number) => (manifestLines[line - 1] ?? '').trim();

  let first: RouteHop;
  if (via) {
    if (via.file !== manifest) throw new RepoError(`${root} belongs to the package of ${manifest}, not ${via.file}`);
    if (!names(text(via.line))) throw new RepoError(`${via.file}:${via.line} does not name "${relative}": ${text(via.line)}`);
    first = { step: 'root', file: manifest, line: via.line, text: text(via.line), name: crate.pkg, loads: root };
  } else {
    const named = manifestLines.findIndex(names);
    if (named !== -1) throw new RepoError(`${manifest}:${named + 1} names "${relative}"; give that line as \`via\``);
    if (!CONVENTIONAL_ROOT.test(relative)) throw new RepoError(`${relative} is not a place Cargo looks in by default`);
    const line = manifestLine(repo, manifest, crate.pkg, true);
    if (line === undefined) throw new RepoError(`${manifest} has no \`name = "${crate.pkg}"\` line`);
    first = { step: 'root-default', file: manifest, line, text: text(line), name: crate.pkg, loads: root };
  }
  return { at, route: [first, { step: 'def', file: at.file, line: at.line, text: lineText(repo, at).trim(), name: 'main' }] };
}

/** Whether a line belongs to a `use` item, which may span several lines. */
function insideUse(repo: Repo, at: FileLine): boolean {
  const lines = readRepoFile(repo, at.file).split('\n');
  // Walk back to the line after the previous item ended.
  let first = at.line - 1;
  while (first > 0 && !/[;}]\s*(\/\/.*)?$/.test(lines[first - 1]) && lines[first - 1].trim() !== '') first--;
  return /^\s*(pub(\([^)]*\))?\s+)?use\b/.test(lines.slice(first, at.line).join('\n').replace(/^(\s*#\[.*\]\s*\n)+/, ''));
}

/**
 * How to walk from a place in the code to a symbol's definition: the crate it
 * lives in when that is another crate, each `mod` declaration that has to be
 * followed, then the definition itself. Modules the starting file already sits
 * inside are skipped, since nothing has to be followed to reach them.
 *
 * `via` holds stops that the module tree alone does not explain: a line that
 * re-exports the name, or a Cargo.toml line that names a crate. They are kept
 * in the given order; a re-export waits until the route has reached its file.
 */
export function routeTo(repo: Repo, from: FileLine, symNo: number, via: FileLine[] = []): RouteHop[] {
  const { symbols, files } = repo.index;
  const target = symbols[symNo];
  const hop = (step: RouteHop['step'], at: FileLine, extra: Partial<RouteHop> = {}): RouteHop => ({
    step,
    // `at` may be a wider object, such as a problem's `find`; keep the place only.
    file: at.file,
    line: at.line,
    text: lineText(repo, at).trim(),
    ...extra,
  });

  const hops = [hop('start', from)];
  const fromChain = ancestors(repo, moduleOfFile(repo, from.file));
  const inside = new Set(fromChain);
  const path = ancestors(repo, target.module ? symNo : target.parent);
  const onPath = new Set([...path, symNo]);
  const fileOf = (modNo: number) => files[symbols[modNo].def![0]];
  // Files the route has got to so far; a re-export can only be shown once its file is one of them.
  const reached = new Set([from.file, ...fromChain.map(fileOf)]);
  let crateHops = 0;
  let lastCrateRoot: string | undefined;

  const crateHop = (manifest: string, line: number, rootNo: number) => {
    const root = fileOf(rootNo);
    hops.push(hop('crate', { file: manifest, line }, { name: crateName(symbols[rootNo].crate!.pkg), loads: root }));
    reached.add(root);
    crateHops++;
    lastCrateRoot = root;
  };

  const pending = [...via];
  const flush = () => {
    while (pending.length > 0) {
      const stop = pending[0];
      const where = `${stop.file}:${stop.line}`;
      if (stop.file.endsWith('Cargo.toml')) {
        const text = lineText(repo, stop);
        const rootNo = symbols.findIndex(
          (s, no) =>
            s.crate?.kind === 'lib' &&
            (manifestLine(repo, stop.file, s.crate.pkg, false) === stop.line ||
              (manifestLine(repo, stop.file, s.crate.pkg, true) === stop.line && manifestOf(repo, fileOf(no)) === stop.file)),
        );
        if (rootNo === -1) throw new RepoError(`${where} names no library crate of this repository: ${text.trim()}`);
        crateHop(stop.file, stop.line, rootNo);
      } else {
        if (!reached.has(stop.file)) return;
        const fileNo = repo.indexFileNo.get(stop.file);
        const text = lineText(repo, stop);
        const onLine = (fileNo === undefined ? [] : repo.index.occurrences[fileNo]).filter(
          ([line, , , sym]) => line === stop.line && onPath.has(sym),
        );
        // Prefer the name itself over a module that merely leads to it.
        const hit = onLine.find(([, , , sym]) => sym === symNo) ?? onLine[0];
        // `pub extern crate a as b;` re-exports a whole crate under another name.
        const extern = /\bextern\s+crate\s+(\w+)(?:\s+as\s+(\w+))?/.exec(text);
        const externOnPath =
          extern && path.some((no) => symbols[no].crate?.kind === 'lib' && crateName(symbols[no].crate!.pkg) === extern[1]);
        if (externOnPath) {
          hops.push(hop('re-export', stop, { name: extern[2] ?? extern[1] }));
        } else {
          if (!hit) throw new RepoError(`${where} mentions neither "${target.name}" nor a module on the way to it`);
          if (!insideUse(repo, stop)) throw new RepoError(`${where} is not part of a \`use\`: ${text.trim()}`);
          hops.push(hop('re-export', stop, { name: text.slice(hit[1], hit[1] + hit[2]) }));
        }
      }
      pending.shift();
    }
  };

  // Another crate: say which line names it, unless the author already did.
  const targetRoot = path[0];
  const otherCrate = targetRoot !== undefined && targetRoot !== fromChain[0] && symbols[targetRoot].crate !== undefined;
  if (otherCrate && !via.some((stop) => stop.file.endsWith('Cargo.toml'))) {
    const { pkg } = symbols[targetRoot].crate!;
    const fromManifest = manifestOf(repo, from.file);
    const own = fromManifest !== undefined && fromManifest === manifestOf(repo, fileOf(targetRoot));
    const line = fromManifest && manifestLine(repo, fromManifest, pkg, own);
    if (!fromManifest || !line)
      throw new RepoError(
        `"${target.name}" lives in the crate ${pkg}, and ${fromManifest ?? 'no Cargo.toml'} does not name it. Give the route with \`via\`.`,
      );
    crateHop(fromManifest, line, targetRoot);
  }

  flush();
  for (const modNo of path) {
    if (inside.has(modNo)) continue;
    const mod = symbols[modNo];
    const decl = placeOf(repo, mod.decl);
    const def = placeOf(repo, mod.def);
    if (mod.module === 'inline' && def) hops.push(hop('inline-mod', def, { name: mod.name }));
    else if (decl && def) hops.push(hop('mod', decl, { name: mod.name, loads: def.file }));
    if (def) reached.add(def.file);
    flush();
  }
  if (pending.length > 0)
    throw new RepoError(`the route never reaches ${pending[0].file}, so its line ${pending[0].line} cannot be a stop on it`);
  if (otherCrate && crateHops > 0 && lastCrateRoot !== fileOf(targetRoot))
    throw new RepoError(`the last crate on the route is ${lastCrateRoot}, but "${target.name}" lives under ${fileOf(targetRoot)}`);
  if (!target.module) hops.push(hop('def', definitionOf(repo, symNo), { name: target.name }));
  return hops;
}
