// Proves every claim the curriculum makes about Rust code by actually compiling
// and running it, then records what rustc said in content/facts.json.
//
//   pnpm verify            verify everything
//   pnpm verify ch04-move  verify problems whose id or lesson id contains the text

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { FACTS_PATH, hashProblem, loadContent } from '../server/content.ts';
import { fixSource, sourceOf } from '../server/problems.ts';
import { declarationOf, definitionOf, entryOf, lineText, RepoError, routeTo, symbolAt, type Repo } from '../server/repos.ts';
import {
  compileAndRun,
  compileOnly,
  EDITION,
  normalizeOutput,
  rustcVersion,
  type BuildAndRun,
  type CompileResult,
} from '../server/rust.ts';
import { FactsFile, INPUT_SLOT, type ProblemDef, type ProblemFacts } from '../server/schema.ts';

class Mismatch extends Error {}

function fail(msg: string): never {
  throw new Mismatch(msg);
}

function indent(s: string): string {
  return s
    .split('\n')
    .map((l) => `      ${l}`)
    .join('\n');
}

function errorsOf(c: CompileResult) {
  return c.diagnostics.filter((d) => d.level === 'error');
}

/** Code we show as "this compiles" must be clean: no errors, no warnings. */
function mustBeClean(c: CompileResult, what: string): void {
  if (!c.ok) fail(`${what} should compile but rustc rejected it:\n${indent(c.rendered)}`);
  const warnings = c.diagnostics.filter((d) => d.level === 'warning');
  if (warnings.length > 0)
    fail(`${what} compiles with warnings; rewrite it so it is clean:\n${indent(c.rendered)}`);
}

function mustPrint(r: BuildAndRun, expected: string, what: string): string {
  mustBeClean(r.compile, what);
  const run = r.run!;
  if (run.timedOut) fail(`${what} timed out`);
  if (run.panicked) fail(`${what} panicked: ${run.panicMessage}`);
  if (normalizeOutput(run.stdout) !== normalizeOutput(expected))
    fail(
      `${what} printed something else.\n    expected:\n${indent(expected.trimEnd())}\n    actual:\n${indent(run.stdout.trimEnd())}`,
    );
  return run.stdout.trimEnd();
}

function mustFailWith(c: CompileResult, code: string, what: string) {
  if (c.ok) fail(`${what} should fail with ${code} but it compiles`);
  const errors = errorsOf(c);
  if (errors.length !== 1)
    fail(`${what} should produce exactly one error, got ${errors.length}:\n${indent(c.rendered)}`);
  if (errors[0].code !== code)
    fail(`${what} should fail with ${code}, got ${errors[0].code ?? 'no code'}:\n${indent(c.rendered)}`);
  return errors[0];
}

/** Checks a locate problem against the repository's code index. */
function verifyLocate(def: Extract<ProblemDef, { kind: 'locate' }>, repo: Repo): ProblemFacts {
  const { find, expect } = def;
  const where = (at: { file: string; line: number }) => `${at.file}:${at.line}`;
  try {
    if (find.what === 'definition') {
      const symbol = symbolAt(repo, find, find.name);
      const actual = definitionOf(repo, symbol);
      if (where(actual) !== where(expect))
        fail(`the index says "${find.name}" is defined at ${where(actual)}, not ${where(expect)}`);
      if (!lineText(repo, expect).includes(find.name))
        fail(`${where(expect)} does not contain "${find.name}": ${lineText(repo, expect).trim()}`);
      return { kind: 'locate', file: expect.file, line: expect.line, route: routeTo(repo, find, symbol, find.via) };
    }
    if (find.what === 'entry') {
      const entry = entryOf(repo, find.file, find.via);
      if (where(entry.at) !== where(expect))
        fail(`the index says \`main\` of the crate at ${find.file} is defined at ${where(entry.at)}, not ${where(expect)}`);
      if (!/\bfn\s+main\b/.test(lineText(repo, expect)))
        fail(`${where(expect)} does not define \`main\`: ${lineText(repo, expect).trim()}`);
      return { kind: 'locate', file: expect.file, line: expect.line, route: entry.route };
    }
    const actual = declarationOf(repo, find.file);
    if (where(actual) !== where(expect))
      fail(`the index says ${find.file} is declared at ${where(actual)}, not ${where(expect)}`);
    const text = lineText(repo, expect).trim();
    if (!/\bmod\s+\w+\s*;/.test(text)) fail(`${where(expect)} is not a \`mod\` declaration: ${text}`);
    // The route is one hop: the declaration, and the file it loads.
    const name = /\bmod\s+(\w+)/.exec(text)![1];
    return {
      kind: 'locate',
      file: expect.file,
      line: expect.line,
      route: [{ step: 'mod', file: expect.file, line: expect.line, text, name, loads: find.file }],
    };
  } catch (err) {
    if (err instanceof RepoError) fail(err.message);
    throw err;
  }
}

async function verify(def: ProblemDef, repos: Map<string, Repo>): Promise<ProblemFacts> {
  switch (def.kind) {
    case 'trace': {
      const stdout = mustPrint(await compileAndRun(sourceOf(def)), def.expect.stdout, 'code');
      return { kind: 'trace', stdout };
    }

    case 'locate':
      return verifyLocate(def, repos.get(def.repo)!);

    case 'compile': {
      if (def.expect.compiles) {
        const stdout = mustPrint(await compileAndRun(sourceOf(def)), def.expect.stdout!, 'code');
        return { kind: 'compile', compiles: true, relatedLines: [], stdout };
      }
      const error = mustFailWith(await compileOnly(sourceOf(def)), def.expect.error!, 'code');
      const primary = error.spans.find((s) => s.primary);
      if (!primary) fail('rustc reported no primary span in the code');
      // A single-file problem names no file; rustc sees it as main.rs.
      const expectFile = def.expect.file ?? 'main.rs';
      if (primary.line !== def.expect.line || primary.file !== expectFile)
        fail(
          `rustc points at ${primary.file}:${primary.line}, not ${expectFile}:${def.expect.line}:\n${indent(error.rendered)}`,
        );
      const multi = def.files !== undefined;
      return {
        kind: 'compile',
        compiles: false,
        errorCode: error.code,
        primaryLine: primary.line,
        ...(multi ? { primaryFile: primary.file } : {}),
        relatedLines: error.spans
          .filter((s) => !s.primary && !(s.line === primary.line && s.file === primary.file))
          .map((s) => ({ line: s.line, label: s.label ?? '', ...(multi ? { file: s.file } : {}) })),
        rendered: error.rendered,
      };
    }

    case 'fix': {
      const starter = mustFailWith(await compileOnly(sourceOf(def)), def.starter.error, 'starter');
      mustPrint(await compileAndRun(fixSource(def, def.solution)), def.expect.stdout, 'solution');
      for (const rule of def.forbid) {
        if (new RegExp(rule.pattern).test(def.solution))
          fail(`solution matches its own forbidden pattern /${rule.pattern}/`);
      }
      for (const rule of def.require) {
        if (!new RegExp(rule.pattern).test(def.solution))
          fail(`solution does not match its own required pattern /${rule.pattern}/`);
      }
      return { kind: 'fix', starterRendered: starter.rendered };
    }

    case 'panic': {
      const cases: Extract<ProblemFacts, { kind: 'panic' }>['cases'] = {};
      for (const c of def.cases) {
        const r = await compileAndRun(def.code.replace(INPUT_SLOT, c.input));
        mustBeClean(r.compile, `case ${c.id}`);
        const run = r.run!;
        if (run.timedOut) fail(`case ${c.id} timed out`);
        if (run.panicked !== c.panics)
          fail(
            `case ${c.id} (${c.input}) ${run.panicked ? `panics: ${run.panicMessage}` : `does not panic, prints: ${run.stdout.trim()}`}`,
          );
        cases[c.id] = { panics: run.panicked, stdout: run.stdout.trimEnd(), message: run.panicMessage };
      }
      return { kind: 'panic', cases };
    }

    case 'compare': {
      for (const v of def.variants) {
        const r = await compileAndRun(v.code);
        if (def.expect) mustPrint(r, def.expect.stdout, `variant ${v.id}`);
        else {
          mustBeClean(r.compile, `variant ${v.id}`);
          if (r.run!.panicked) fail(`variant ${v.id} panicked: ${r.run!.panicMessage}`);
        }
      }
      return { kind: 'compare' };
    }

    case 'review': {
      mustPrint(await compileAndRun(`${def.code}\n${def.harness}`), def.expect.stdout, 'code + harness');
      if (def.improved)
        mustPrint(
          await compileAndRun(`${def.improved.code}\n${def.improved.harness ?? def.harness}`),
          def.improved.expect?.stdout ?? def.expect.stdout,
          'improved + harness',
        );
      const lineCount = def.code.trimEnd().split('\n').length;
      for (const issue of [...def.issues, ...def.decoys]) {
        for (const line of issue.lines)
          if (line > lineCount) fail(`issue ${issue.id} points at line ${line}, but the code has ${lineCount} lines`);
      }
      return { kind: 'review' };
    }

    case 'design': {
      for (const o of def.options) {
        if (o.compiles) mustBeClean(await compileOnly(o.code ?? ''), `option ${o.id}`);
      }
      return { kind: 'design' };
    }
  }
}

const PUNCT = /[\p{P}\p{S}]/u;
const SPACE = /\s/u;

/**
 * Finds `**bold**` that Markdown will not render. A closing `**` that comes
 * right after punctuation and right before a letter is not a closing marker in
 * CommonMark, which is what happens when a Korean particle follows the bold
 * text: `**"..."**를`. The learner would see the asterisks.
 */
function unrenderedBold(dir: string): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) found.push(...unrenderedBold(file));
    if (!entry.isFile() || !/\.(md|yaml)$/.test(entry.name)) continue;
    readFileSync(file, 'utf8')
      .split('\n')
      .forEach((line, i) => {
        const code = [...line.matchAll(/`[^`]*`/g)].map((m) => [m.index, m.index + m[0].length]);
        const marks = [...line.matchAll(/\*\*/g)]
          .map((m) => m.index)
          .filter((at) => !code.some(([from, to]) => from < at && at < to));
        marks.forEach((at, n) => {
          const before = line[at - 1] ?? ' ';
          const after = line[at + 2] ?? ' ';
          const word = (c: string) => !SPACE.test(c) && !PUNCT.test(c);
          const broken = n % 2 === 0 ? PUNCT.test(after) && word(before) : PUNCT.test(before) && word(after);
          if (broken) found.push(`${path.relative(process.cwd(), file)}:${i + 1}: ${line.trim().slice(Math.max(0, at - 40), at + 20)}`);
        });
      });
  }
  return found;
}

async function main() {
  const filter = process.argv[2];
  const rustc = await rustcVersion();
  if (!rustc) {
    console.error('rustc was not found on PATH. Install Rust from https://rustup.rs and try again.');
    process.exit(1);
  }

  const contentDir = path.dirname(FACTS_PATH);
  const bold = readdirSync(contentDir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && e.name.startsWith('ch'))
    .flatMap((e) => unrenderedBold(path.join(contentDir, e.name)));
  if (bold.length > 0) {
    console.error('These `**` markers will show as asterisks. Move the word that follows inside the bold text:\n');
    for (const b of bold) console.error(`- ${b}`);
    process.exit(1);
  }

  const content = loadContent();
  const all = [...content.problems.values()];
  const selected = filter
    ? all.filter((p) => p.def.id.includes(filter) || p.lesson.def.id.includes(filter))
    : all;
  console.log(`Verifying ${selected.length} problem(s) with ${rustc}, edition ${EDITION}\n`);

  const facts: FactsFile['problems'] = {};
  const failures: string[] = [];
  let next = 0;
  const worker = async () => {
    while (next < selected.length) {
      const { def } = selected[next++];
      try {
        facts[def.id] = { hash: hashProblem(def, content.repos), facts: await verify(def, content.repos) };
        console.log(`  ok    ${def.id}`);
      } catch (err) {
        if (!(err instanceof Mismatch)) throw err;
        console.log(`  FAIL  ${def.id}`);
        failures.push(`${def.id}: ${err.message}`);
      }
    }
  };
  await Promise.all(Array.from({ length: 4 }, worker));

  if (failures.length > 0) {
    console.error(`\n${failures.length} problem(s) do not match what rustc does:\n`);
    for (const f of failures) console.error(`- ${f}\n`);
    process.exit(1);
  }
  if (filter) {
    console.log('\nAll selected problems match. Run without a filter to write content/facts.json.');
    return;
  }
  const sorted = Object.fromEntries(Object.entries(facts).sort(([a], [b]) => a.localeCompare(b)));
  // The server refuses a facts file that does not fit the schema, so check here.
  const file = FactsFile.parse({ rustc, edition: EDITION, problems: sorted });
  writeFileSync(FACTS_PATH, `${JSON.stringify(file, null, 2)}\n`);
  console.log(`\nAll ${selected.length} problems match. Wrote content/facts.json.`);
}

await main();
