// Proves every claim the curriculum makes about Rust code by actually compiling
// and running it, then records what rustc said in content/facts.json.
//
//   pnpm verify            verify everything
//   pnpm verify ch04-move  verify problems whose id or lesson id contains the text

import { writeFileSync } from 'node:fs';
import { FACTS_PATH, hashProblem, loadContent } from '../server/content.ts';
import {
  compileAndRun,
  compileOnly,
  EDITION,
  normalizeOutput,
  rustcVersion,
  type BuildAndRun,
  type CompileResult,
} from '../server/rust.ts';
import { INPUT_SLOT, type FactsFile, type ProblemDef, type ProblemFacts } from '../server/schema.ts';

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

async function verify(def: ProblemDef): Promise<ProblemFacts> {
  switch (def.kind) {
    case 'trace': {
      const stdout = mustPrint(await compileAndRun(def.code), def.expect.stdout, 'code');
      return { kind: 'trace', stdout };
    }

    case 'compile': {
      if (def.expect.compiles) {
        const stdout = mustPrint(await compileAndRun(def.code), def.expect.stdout!, 'code');
        return { kind: 'compile', compiles: true, relatedLines: [], stdout };
      }
      const error = mustFailWith(await compileOnly(def.code), def.expect.error!, 'code');
      const primary = error.spans.find((s) => s.primary);
      if (!primary) fail('rustc reported no primary span in main.rs');
      if (primary.line !== def.expect.line)
        fail(`rustc points at line ${primary.line}, not line ${def.expect.line}:\n${indent(error.rendered)}`);
      return {
        kind: 'compile',
        compiles: false,
        errorCode: error.code,
        primaryLine: primary.line,
        relatedLines: error.spans
          .filter((s) => !s.primary && s.line !== primary.line)
          .map((s) => ({ line: s.line, label: s.label ?? '' })),
        rendered: error.rendered,
      };
    }

    case 'fix': {
      const starter = mustFailWith(await compileOnly(def.code), def.starter.error, 'starter');
      mustPrint(await compileAndRun(def.solution), def.expect.stdout, 'solution');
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

async function main() {
  const filter = process.argv[2];
  const rustc = await rustcVersion();
  if (!rustc) {
    console.error('rustc was not found on PATH. Install Rust from https://rustup.rs and try again.');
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
        facts[def.id] = { hash: hashProblem(def), facts: await verify(def) };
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
  const file: FactsFile = { rustc, edition: EDITION, problems: sorted };
  writeFileSync(FACTS_PATH, `${JSON.stringify(file, null, 2)}\n`);
  console.log(`\nAll ${selected.length} problems match. Wrote content/facts.json.`);
}

await main();
