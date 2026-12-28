// Proves every claim the curriculum makes about Rust code by actually compiling
// and running it, then records what rustc said in content/facts.json.
//
//   pnpm verify            verify everything
//   pnpm verify ch04-move  verify problems whose id or lesson id contains the text

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { FACTS_PATH, hashProblem, loadContent } from '../server/content.ts';
import { buildCrates, CratesError, withCrates } from '../server/crates.ts';
import { fixPackage, fixSource, packageOf, runCommand, runMatches, sourceOf, stderrKindOf } from '../server/problems.ts';
import { declarationOf, definitionOf, entryOf, lineText, RepoError, routeTo, symbolAt, type Repo } from '../server/repos.ts';
import {
  cargoCheck,
  cargoRun,
  cargoTest,
  compileAndRun,
  compileOnly,
  EDITION,
  normalizeOutput,
  rustcVersion,
  type BuildAndRun,
  type BuildAndTest,
  type CompileResult,
  type TestRun,
} from '../server/rust.ts';
import {
  ENTRY_FILE,
  FactsFile,
  INPUT_SLOT,
  LIB_FILE,
  NO_ERROR_CODE,
  type ProblemDef,
  type ProblemFacts,
} from '../server/schema.ts';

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

/** A package whose tests are shown running must build clean and finish. */
function mustRunTests(r: BuildAndTest, what: string): TestRun {
  mustBeClean(r.compile, what);
  const run = r.run!;
  if (run.timedOut) fail(`the tests of ${what} timed out`);
  if (run.tests.length === 0) fail(`${what} has no tests`);
  return run;
}

function mustPassTests(r: BuildAndTest, what: string): void {
  const run = mustRunTests(r, what);
  const failing = run.tests.filter((t) => t.outcome === 'failed');
  if (failing.length > 0) fail(`${what} fails ${failing.map((t) => t.name).join(', ')}:\n${indent(run.output)}`);
}

function mustFailWith(c: CompileResult, code: string, what: string) {
  if (c.ok) fail(`${what} should fail with ${code} but it compiles`);
  const errors = errorsOf(c);
  if (errors.length !== 1)
    fail(`${what} should produce exactly one error, got ${errors.length}:\n${indent(c.rendered)}`);
  if (errors[0].code !== (code === NO_ERROR_CODE ? undefined : code))
    fail(`${what} should fail with ${code}, got ${errors[0].code ?? NO_ERROR_CODE}:\n${indent(c.rendered)}`);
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
      const compiled = def.test ? await cargoCheck(packageOf(def)) : await compileOnly(sourceOf(def));
      const error = mustFailWith(compiled, def.expect.error!, 'code');
      const primary = error.spans.find((s) => s.primary);
      if (!primary) fail('rustc reported no primary span in the code');
      // A single-file problem names no file; rustc sees it as main.rs, cargo as the library.
      const expectFile = def.expect.file ?? (def.test ? LIB_FILE : 'main.rs');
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

    case 'cli': {
      const built = await cargoRun(packageOf(def, ENTRY_FILE), [def.run]);
      mustBeClean(built.compile, 'code');
      const run = built.runs![0];
      const never = def.expect.ends === false;
      if (run.timedOut && !never) fail('code timed out');
      if (!run.timedOut && never) fail(`\`${runCommand(def.run)}\` ended with exit code ${run.exitCode}, but expect says it never ends`);
      const kind = stderrKindOf(run);
      const said = (text: string) => (text.trim() ? `\n${indent(text.trimEnd())}` : ' nothing');
      if (normalizeOutput(run.stdout) !== normalizeOutput(def.expect.stdout))
        fail(`\`${runCommand(def.run)}\` printed something else.\n    expected:${said(def.expect.stdout)}\n    actual:${said(run.stdout)}`);
      if (kind !== def.expect.stderr)
        fail(`\`${runCommand(def.run)}\` wrote ${kind} to standard error, not ${def.expect.stderr}:${said(run.stderr)}`);
      if (!never && run.exitCode !== def.expect.exit)
        fail(`\`${runCommand(def.run)}\` exited with ${run.exitCode}, not ${def.expect.exit}:${said(run.stderr)}`);
      return { kind: 'cli', stdout: run.stdout.trimEnd(), stderr: run.stderr.trimEnd(), stderrKind: kind, exit: never ? null : run.exitCode };
    }

    case 'fix': {
      let starterRendered: string;
      let tests: { file: string; name: string }[] | undefined;
      if (def.runs) {
        const { runs } = def;
        const report = (r: { stdout: string; stderr: string; exitCode: number | null }): string =>
          indent(`stdout: ${r.stdout.trimEnd()}\nstderr: ${r.stderr.trimEnd()}\nexit: ${r.exitCode}`);
        const starter = await cargoRun(packageOf(def, ENTRY_FILE), runs);
        if (def.starter.error) {
          starterRendered = mustFailWith(starter.compile, def.starter.error, 'starter').rendered;
        } else {
          mustBeClean(starter.compile, 'starter');
          const wrong = starter.runs!.flatMap((run, i) => (runMatches(run, runs[i].expect) ? [] : [{ run, command: runCommand(runs[i]) }]));
          if (wrong.length === 0) fail('starter already does what every run requires');
          starterRendered = wrong
            .map(
              ({ run, command }) =>
                `$ ${command}\n${(run.stdout + run.stderr).trimEnd()}\n(${run.timedOut ? 'still running after 5 seconds: stopped' : `exit code ${run.exitCode}`})`,
            )
            .join('\n\n');
        }
        const solution = await cargoRun(fixPackage(def, def.solution), runs);
        mustBeClean(solution.compile, 'solution');
        solution.runs!.forEach((run, i) => {
          if (!runMatches(run, runs[i].expect))
            fail(`solution does not do what \`${runCommand(runs[i])}\` requires:\n${report(run)}`);
        });
      } else if (def.test) {
        if (def.starter.error) {
          starterRendered = mustFailWith(await cargoCheck(packageOf(def)), def.starter.error, 'starter').rendered;
        } else {
          const run = mustRunTests(await cargoTest(packageOf(def)), 'starter');
          const failed = run.tests.filter((t) => t.outcome === 'failed').map((t) => t.name);
          const expected = def.starter.fails!;
          if (failed.length !== expected.length || expected.some((name) => !failed.includes(name)))
            fail(`starter should fail ${expected.join(', ')}, but fails ${failed.join(', ') || 'nothing'}`);
          starterRendered = run.output;
        }
        const solution = await cargoTest(fixPackage(def, def.solution));
        mustPassTests(solution, 'solution');
        const solved = solution.run!;
        tests = solved.tests.filter((t) => t.outcome === 'passed').map((t) => ({ file: t.file, name: t.name }));
      } else {
        starterRendered = mustFailWith(await compileOnly(sourceOf(def)), def.starter.error!, 'starter').rendered;
        mustPrint(await compileAndRun(fixSource(def, def.solution)), def.expect!.stdout, 'solution');
      }
      for (const rule of def.forbid) {
        if (new RegExp(rule.pattern).test(def.solution))
          fail(`solution matches its own forbidden pattern /${rule.pattern}/`);
      }
      for (const rule of def.require) {
        if (!new RegExp(rule.pattern).test(def.solution))
          fail(`solution does not match its own required pattern /${rule.pattern}/`);
      }
      return { kind: 'fix', starterRendered, ...(tests ? { tests } : {}) };
    }

    case 'tests': {
      const run = mustRunTests(await cargoTest(packageOf(def), def.args), 'code');
      const multi = def.files !== undefined;
      const outcomeOf = { passed: 'pass', failed: 'fail', ignored: 'skip', 'not-run': 'skip' } as const;
      const where = (file: string | undefined, name: string) => (multi ? `${file} ${name}` : name);
      const unlisted = run.tests.filter((t) => !def.expect.some((e) => where(e.file, e.test) === where(t.file, t.name)));
      if (unlisted.length > 0)
        fail(`expect does not list every test. Missing: ${unlisted.map((t) => where(t.file, t.name)).join(', ')}`);
      const facts = def.expect.map((e) => {
        const actual = run.tests.find((t) => where(t.file, t.name) === where(e.file, e.test));
        if (!actual) fail(`there is no test "${where(e.file, e.test)}". cargo lists: ${run.tests.map((t) => where(t.file, t.name)).join(', ')}`);
        if (outcomeOf[actual.outcome] !== e.outcome)
          fail(`"${where(e.file, e.test)}" is ${actual.outcome}, not ${e.outcome}:\n${indent(run.output)}`);
        return { file: actual.file, name: actual.name, outcome: e.outcome, ignored: actual.outcome === 'ignored' };
      });
      return { kind: 'tests', tests: facts, output: run.output };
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
        if (def.test) {
          mustPassTests(await cargoTest(packageOf({ code: v.code })), `variant ${v.id}`);
          continue;
        }
        const r = await compileAndRun(v.code, def.run);
        if (def.expect) mustPrint(r, def.expect.stdout, `variant ${v.id}`);
        else {
          mustBeClean(r.compile, `variant ${v.id}`);
          if (r.run!.panicked) fail(`variant ${v.id} panicked: ${r.run!.panicMessage}`);
        }
      }
      return { kind: 'compare' };
    }

    case 'review': {
      if (def.test) {
        mustPassTests(await cargoTest(packageOf({ code: def.code })), 'code');
        if (def.improved) mustPassTests(await cargoTest(packageOf({ code: def.improved.code })), 'improved');
      } else {
        // Files the program reads go next to it, where it is started.
        const program = (code: string) =>
          def.data
            ? { files: [{ path: 'main.rs', code }, ...def.data.map((d) => ({ path: d.path, code: d.text }))], entry: 'main.rs' }
            : code;
        mustPrint(await compileAndRun(program(`${def.code}\n${def.harness ?? ''}`), def.run), def.expect!.stdout, 'code + harness');
        if (def.improved)
          mustPrint(
            await compileAndRun(program(`${def.improved.code}\n${def.improved.harness ?? def.harness ?? ''}`), def.run),
            def.improved.expect?.stdout ?? def.expect!.stdout,
            'improved + harness',
          );
      }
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

  if (selected.some((p) => p.lesson.crates.length > 0)) {
    try {
      await buildCrates();
    } catch (err) {
      if (!(err instanceof CratesError)) throw err;
      console.error(err.message);
      process.exit(1);
    }
  }

  const facts: FactsFile['problems'] = {};
  const failures: string[] = [];
  let next = 0;
  const worker = async () => {
    while (next < selected.length) {
      const { def, lesson } = selected[next++];
      try {
        facts[def.id] = {
          hash: hashProblem(def, content.repos, lesson.crates),
          facts: await withCrates(lesson.crates, () => verify(def, content.repos)),
        };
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
