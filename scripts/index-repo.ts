// Turns a rust-analyzer SCIP index of a repository snapshot into the compact
// index the app serves from content/repos/<id>/index.json.
//
//   rust-analyzer scip <checkout> --output index.scip
//   pnpm index-repo <repo-id> index.scip
//
// The checkout must be at the commit named in content/repos/<id>/repo.yaml, and
// content/repos/<id>/files/ must hold the same files.

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { REPOS_DIR } from '../server/repos.ts';
import type { RepoIndex } from '../server/schema.ts';

// ------------------------------------------------------ protobuf wire format

interface Field {
  no: number;
  wire: number;
  int: number;
  bytes: Buffer;
}

function varint(buf: Buffer, at: number): [number, number] {
  let value = 0;
  let shift = 0;
  for (;;) {
    const byte = buf[at++];
    value += (byte & 0x7f) * 2 ** shift;
    shift += 7;
    if (!(byte & 0x80)) return [value, at];
  }
}

function* fields(buf: Buffer): Generator<Field> {
  let at = 0;
  while (at < buf.length) {
    let key: number;
    [key, at] = varint(buf, at);
    const no = Math.floor(key / 8);
    const wire = key % 8;
    if (wire === 0) {
      let int: number;
      [int, at] = varint(buf, at);
      yield { no, wire, int, bytes: Buffer.alloc(0) };
    } else if (wire === 2) {
      let len: number;
      [len, at] = varint(buf, at);
      yield { no, wire, int: 0, bytes: buf.subarray(at, at + len) };
      at += len;
    } else if (wire === 1 || wire === 5) {
      at += wire === 1 ? 8 : 4;
    } else {
      throw new Error(`unsupported protobuf wire type ${wire}`);
    }
  }
}

function packed(buf: Buffer): number[] {
  const out: number[] = [];
  let at = 0;
  while (at < buf.length) {
    let value: number;
    [value, at] = varint(buf, at);
    out.push(value);
  }
  return out;
}

// ------------------------------------------------------------- SCIP messages

interface Occurrence {
  range: number[];
  symbol: string;
  definition: boolean;
}

interface Document {
  path: string;
  /** 1: UTF-8 bytes, 2: UTF-16 units, 3: code points. 0 is treated as UTF-8. */
  encoding: number;
  occurrences: Occurrence[];
}

function readScip(file: string): { generator: string; documents: Document[] } {
  let generator = 'unknown';
  const documents: Document[] = [];
  for (const top of fields(readFileSync(file))) {
    if (top.no === 1) {
      for (const meta of fields(top.bytes)) {
        if (meta.no !== 2) continue;
        const parts: string[] = [];
        for (const tool of fields(meta.bytes)) if (tool.no <= 2) parts.push(tool.bytes.toString('utf8'));
        generator = parts.join(' ');
      }
    } else if (top.no === 2) {
      const doc: Document = { path: '', encoding: 0, occurrences: [] };
      for (const f of fields(top.bytes)) {
        if (f.no === 1) doc.path = f.bytes.toString('utf8');
        else if (f.no === 6) doc.encoding = f.int;
        else if (f.no === 2) {
          const occ: Occurrence = { range: [], symbol: '', definition: false };
          for (const o of fields(f.bytes)) {
            if (o.no === 1) occ.range = o.wire === 2 ? packed(o.bytes) : [...occ.range, o.int];
            else if (o.no === 2) occ.symbol = o.bytes.toString('utf8');
            else if (o.no === 3) occ.definition = (o.int & 1) === 1;
          }
          doc.occurrences.push(occ);
        }
      }
      documents.push(doc);
    }
  }
  return { generator, documents };
}

// ---------------------------------------------------------------- conversion

/** `scheme manager package version descriptors`; only descriptors may hold spaces. */
function parseSymbol(symbol: string): { pkg: string; descriptor: string } {
  const parts = symbol.split(' ');
  return { pkg: parts[2], descriptor: parts.slice(4).join(' ') };
}

function nameOf(descriptor: string): string | undefined {
  return /([A-Za-z_][A-Za-z0-9_]*)(?:\([^)]*\))?[#./!:]$/.exec(descriptor)?.[1];
}

/** The root module of a crate is named after the kind of target, e.g. `lib/` or `bin/rg/`. */
const CRATE_ROOT = /^(?:(lib|custom-build)\/|(bin|example|test|bench)\/[^/]+\/)$/;

function column(line: string, col: number, encoding: number): number {
  if (encoding === 2) return col;
  if (encoding === 3) return [...line].slice(0, col).join('').length;
  return Buffer.from(line, 'utf8').subarray(0, col).toString('utf8').length;
}

function main() {
  const [repoId, scipPath] = process.argv.slice(2);
  if (!repoId || !scipPath) {
    console.error('usage: pnpm index-repo <repo-id> <index.scip>');
    process.exit(1);
  }
  const filesDir = path.join(REPOS_DIR, repoId, 'files');
  if (!existsSync(filesDir)) {
    console.error(`content/repos/${repoId}/files does not exist`);
    process.exit(1);
  }

  const scip = readScip(scipPath);
  const documents = scip.documents
    .filter((d) => existsSync(path.join(filesDir, d.path)))
    .sort((a, b) => a.path.localeCompare(b.path));
  const lines = documents.map((d) => readFileSync(path.join(filesDir, d.path), 'utf8').split('\n'));

  // Packages with a definition in the snapshot are the repository's own.
  const ownPackages = new Set<string>();
  for (const doc of documents)
    for (const occ of doc.occurrences)
      if (occ.definition && !occ.symbol.startsWith('local ')) ownPackages.add(parseSymbol(occ.symbol).pkg);

  const symbolNo = new Map<string, number>();
  const symbols: RepoIndex['symbols'] = [];
  const descriptors: { pkg: string; descriptor: string }[] = [];
  const intern = (symbol: string): number => {
    let no = symbolNo.get(symbol);
    if (no === undefined) {
      no = symbols.length;
      symbolNo.set(symbol, no);
      const parsed = parseSymbol(symbol);
      descriptors.push(parsed);
      symbols.push({
        name: nameOf(parsed.descriptor) ?? '',
        ...(ownPackages.has(parsed.pkg) ? {} : { external: parsed.pkg }),
      });
    }
    return no;
  };

  let mismatched = 0;
  const occurrences: RepoIndex['occurrences'] = documents.map((doc, fileNo) => {
    const out: RepoIndex['occurrences'][number] = [];
    for (const occ of doc.occurrences) {
      if (occ.symbol.startsWith('local ') || occ.symbol === '') continue;
      const symNo = intern(occ.symbol);
      const sym = symbols[symNo];
      const isModule = descriptors[symNo].descriptor.endsWith('/');

      // A module that is a whole file is "defined" by the file's full range.
      if (occ.range.length === 4) {
        if (occ.definition && isModule && occ.range[0] === 0 && occ.range[1] === 0) {
          sym.module = 'file';
          sym.def = [fileNo, 1, 0];
          const { pkg, descriptor } = descriptors[symNo];
          const root = CRATE_ROOT.exec(descriptor);
          if (root) {
            const kind = root[1] ?? root[2];
            sym.crate = { kind: kind === 'custom-build' ? 'build' : (kind as 'lib'), pkg };
          }
        }
        continue;
      }
      const [row, from, to] = occ.range;
      const text = lines[fileNo][row] ?? '';
      const col = column(text, from, doc.encoding);
      const len = column(text, to, doc.encoding) - col;
      const written = text.slice(col, col + len);
      if (!sym.name) sym.name = written;
      if (occ.definition) {
        sym.def = [fileNo, row + 1, col];
        // `extern crate a as b;` gives a crate another name; it is not a module with a body.
        if (isModule && !/\bextern\s+crate\b/.test(text)) sym.module = 'inline';
      } else if (isModule && written === sym.name && new RegExp(`\\bmod\\s+${sym.name}\\s*;`).test(text)) {
        sym.decl = [fileNo, row + 1];
      }
      if (!isModule && written !== sym.name) mismatched++;
      out.push([row + 1, col, len, symNo, occ.definition ? 1 : 0]);
    }
    return out.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  });

  // rust-analyzer records the new name in `extern crate a as b;` but not the
  // mention of `a`. Link it to the root of that crate when the crate is in the snapshot.
  const libRoots = new Map<string, number>();
  symbols.forEach((sym, no) => {
    if (sym.crate?.kind === 'lib') libRoots.set(sym.crate.pkg.replaceAll('-', '_'), no);
  });
  lines.forEach((fileLines, fileNo) => {
    fileLines.forEach((text, row) => {
      const found = /^\s*(?:pub(?:\([^)]*\))?\s+)?extern\s+crate\s+(\w+)/.exec(text);
      const root = found ? libRoots.get(found[1]) : undefined;
      if (!found || root === undefined) return;
      const col = found[0].length - found[1].length;
      if (occurrences[fileNo].some((o) => o[0] === row + 1 && o[1] === col)) return;
      occurrences[fileNo].push([row + 1, col, found[1].length, root, 0]);
      occurrences[fileNo].sort((x, y) => x[0] - y[0] || x[1] - y[1]);
    });
  });

  // The enclosing module is the module with the longest descriptor that
  // prefixes this one.
  const modules = symbols
    .map((sym, no) => ({ sym, no, ...descriptors[no] }))
    .filter((m) => m.sym.module)
    .sort((a, b) => b.descriptor.length - a.descriptor.length);
  symbols.forEach((sym, no) => {
    const { pkg, descriptor } = descriptors[no];
    const parent = modules.find((m) => m.no !== no && m.pkg === pkg && descriptor.startsWith(m.descriptor));
    if (parent) sym.parent = parent.no;
  });

  const index: RepoIndex = { generator: scip.generator, files: documents.map((d) => d.path), symbols, occurrences };
  const target = path.join(REPOS_DIR, repoId, 'index.json');
  writeFileSync(target, `${JSON.stringify(index)}\n`);

  const own = symbols.filter((s) => !s.external);
  const missing = own.filter((s) => !s.def);
  console.log(`Wrote content/repos/${repoId}/index.json (${scip.generator})`);
  console.log(`  ${documents.length} files, ${occurrences.reduce((n, o) => n + o.length, 0)} names, ${symbols.length} symbols`);
  const crates = symbols.filter((s) => s.crate).map((s) => `${s.crate!.pkg} (${s.crate!.kind})`);
  console.log(`  ${crates.length} crates: ${[...new Set(crates)].join(', ')}`);
  console.log(`  ${own.length} symbols of the repository itself, ${missing.length} without a definition in the index`);
  if (missing.length > 0) console.log(`    not linked: ${missing.map((s) => s.name).join(', ')}`);
  if (mismatched > 0) console.log(`  ${mismatched} names whose text differs from the symbol name (aliases, macros)`);
  const skipped = scip.documents.length - documents.length;
  if (skipped > 0) console.log(`  ${skipped} indexed files are not in the snapshot and were left out`);
}

main();
