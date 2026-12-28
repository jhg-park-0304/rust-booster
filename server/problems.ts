// Turns authored problems into what the client may see, checks answers against
// verified facts, and decides the final status once a rubric has been graded.

import {
  STAGE_OF,
  type Answer,
  type Grade,
  type Locale,
  type Problem,
  type Reveal,
  type ReviewIssue,
  type RubricPoint,
  type RustRun,
  type Status,
  type StderrKind,
  type SubmitResult,
} from '../shared/types.ts';
import { shellWord } from '../shared/words.ts';
import { repoView, type Repo } from './repos.ts';
import {
  cargoRun,
  cargoTest,
  compileAndRun,
  normalizeOutput,
  type Command,
  type CompileResult,
  type Package,
  type RunResult,
  type Source,
  type SourceFile,
} from './rust.ts';
import {
  DOC_TESTS,
  ENTRY_FILE,
  INPUT_SLOT,
  LIB_FILE,
  MANIFEST_FILE,
  type IssueDef,
  type ProblemDef,
  type ProblemFacts,
} from './schema.ts';

const MAX_CODE_BYTES = 20_000;

type FactsOf<K extends ProblemFacts['kind']> = Extract<ProblemFacts, { kind: K }>;

export class BadAnswer extends Error {}

/** What rustc is given for a problem: its one file, or its crate. */
export function sourceOf(def: { code?: string; files?: SourceFile[] }): Source {
  return def.files ? { files: def.files, entry: ENTRY_FILE } : (def.code ?? '');
}

/** A multi-file fix with the editable file replaced by `code`. */
export function fixSource(def: Extract<ProblemDef, { kind: 'fix' }>, code: string): Source {
  if (!def.files) return code;
  return { files: def.files.map((f) => (f.path === def.edit ? { ...f, code } : f)), entry: ENTRY_FILE };
}

const MANIFEST = `[package]
name = "booster"
version = "0.1.0"
edition = "2024"
`;

/**
 * What cargo is given: the problem's files as a package, or its one file as
 * the root of a package. That root is the library in test mode, and the
 * program when the problem is run from the command line. A manifest is added
 * when none is given.
 */
export function packageOf(def: { code?: string; files?: SourceFile[] }, root: string = LIB_FILE): Package {
  const files = def.files ?? [{ path: root, code: def.code ?? '' }];
  return {
    files: files.some((f) => f.path === MANIFEST_FILE) ? files : [{ path: MANIFEST_FILE, code: MANIFEST }, ...files],
  };
}

/** A fix built by cargo, with the learner's code in place of the editable file. */
export function fixPackage(def: Extract<ProblemDef, { kind: 'fix' }>, code: string): Package {
  if (!def.files) return packageOf({ code }, def.runs ? ENTRY_FILE : LIB_FILE);
  return packageOf({ files: def.files.map((f) => (f.path === def.edit ? { ...f, code } : f)) });
}

/** A run as the learner would type it: `IGNORE_CASE=1 cargo run --release -- to poem.txt > output.txt`. */
export function runCommand(run: Command & { redirect?: string }): string {
  return [
    ...Object.entries(run.env).map(([name, value]) => `${name}=${shellWord(value)}`),
    'cargo',
    'run',
    ...(run.release ? ['--release'] : []),
    ...(run.package ? ['-p', run.package] : []),
    ...(run.args.length > 0 ? ['--', ...run.args.map(shellWord)] : []),
    ...(run.redirect ? ['>', run.redirect] : []),
  ].join(' ');
}

export function stderrKindOf(run: RunResult): StderrKind {
  return run.stderr.trim() === '' ? 'none' : run.panicked ? 'panic' : 'message';
}

/** Whether a run came out as a fix requires. */
export function runMatches(
  run: RunResult,
  expect: { stdout?: string; stderr?: string; exit: number },
): boolean {
  return (
    !run.timedOut &&
    run.exitCode === expect.exit &&
    (expect.stdout === undefined || normalizeOutput(run.stdout) === normalizeOutput(expect.stdout)) &&
    (expect.stderr === undefined || normalizeOutput(run.stderr) === normalizeOutput(expect.stderr))
  );
}

/** How a test is named in answers: by name, with its file first in a package of several files. */
export function testId(test: { file?: string; name: string }, multi: boolean): string {
  return multi ? `${test.file} ${test.name}` : test.name;
}

/** `cargo test` plus the arguments of a tests problem, as the learner would type it. */
export function testCommand(args: string[]): string {
  return ['cargo', 'test', ...args].join(' ');
}

function trimFiles(files: SourceFile[] | undefined): SourceFile[] | undefined {
  return files?.map((f) => ({ path: f.path, code: f.code.trimEnd() }));
}

function issueView(issue: IssueDef, locale: Locale): ReviewIssue {
  return {
    id: issue.id,
    severity: issue.severity,
    lines: issue.lines,
    title: issue.title[locale],
    detail: issue.detail[locale],
  };
}

/** The rubric an answer is graded against. For reviews, each issue is a point. */
export function rubricOf(def: ProblemDef, locale: Locale): RubricPoint[] {
  switch (def.kind) {
    case 'compare':
    case 'design':
      return def.rubric.map((r) => ({ id: r.id, point: r.point[locale], core: r.core }));
    case 'review':
      return def.issues.map((i) => ({
        id: i.id,
        point: `**${i.title[locale]}** ${i.detail[locale]}`,
        core: i.severity === 'major',
      }));
    default:
      return [];
  }
}

/** The run a compare or review problem shows next to its code. */
function sampleOf(def: { run?: Command; expect?: { stdout: string } }) {
  return def.run && def.expect ? { command: runCommand(def.run), stdout: def.expect.stdout.trimEnd() } : undefined;
}

export function toPublic(def: ProblemDef, probe: boolean, locale: Locale, repos: Map<string, Repo>): Problem {
  const base = {
    id: def.id,
    stage: STAGE_OF[def.kind],
    probe,
    title: def.title[locale],
    prompt: def.prompt[locale],
    notes: def.notes?.[locale],
  };
  switch (def.kind) {
    case 'trace':
      return { ...base, kind: def.kind, code: def.code?.trimEnd() ?? '', files: trimFiles(def.files) };
    case 'compile':
      return {
        ...base,
        kind: def.kind,
        code: def.code?.trimEnd() ?? '',
        files: trimFiles(def.files),
        test: def.test,
      };
    case 'tests': {
      const multi = def.files !== undefined;
      // Offering "did not run" only where it can happen keeps it from being a giveaway.
      const canSkip = multi || def.args.length > 0 || /#\[ignore\b/.test(def.code ?? '');
      return {
        ...base,
        kind: 'tests',
        code: def.code?.trimEnd() ?? '',
        files: trimFiles(def.files),
        command: testCommand(def.args),
        tests: def.expect.map((e) => ({
          id: testId({ file: e.file, name: e.test }, multi),
          file: e.file,
          name: e.test,
        })),
        outcomes: canSkip ? ['pass', 'fail', 'skip'] : ['pass', 'fail'],
      };
    }
    case 'cli':
      return {
        ...base,
        kind: 'cli',
        code: def.code?.trimEnd() ?? '',
        files: trimFiles(def.files),
        command: runCommand(def.run),
        redirect: def.run.redirect,
        args: def.run.args,
        env: def.run.env,
        release: def.run.release,
        asksEnds: def.expect.ends !== undefined,
      };
    case 'review':
      return { ...base, kind: def.kind, code: def.code.trimEnd(), sample: sampleOf(def) };
    case 'locate':
      return {
        ...base,
        kind: 'locate',
        repo: repoView(repos.get(def.repo)!),
        start: def.start,
        name: def.find.what === 'definition' ? def.find.name : undefined,
      };
    case 'fix':
      return {
        ...base,
        kind: 'fix',
        code: (def.files ? def.files.find((f) => f.path === def.edit)!.code : def.code!).trimEnd(),
        files: trimFiles(def.files),
        edit: def.edit,
        constraints: [...def.require, ...def.forbid].map((r) => r.message[locale]),
        expectedStdout: def.expect?.stdout.trimEnd() ?? '',
        test: def.test,
        runs: def.runs?.map((r) => ({
          command: runCommand(r),
          stdout: r.expect.stdout?.trimEnd(),
          stderr: r.expect.stderr?.trimEnd(),
          exit: r.expect.exit,
        })),
      };
    case 'panic':
      return {
        ...base,
        kind: 'panic',
        code: def.code.replace(INPUT_SLOT, 'INPUT').trimEnd(),
        cases: def.cases.map((c) => ({ id: c.id, input: c.input })),
      };
    case 'compare':
      return {
        ...base,
        kind: 'compare',
        variants: def.variants.map((v) => ({ id: v.id, code: v.code.trimEnd() })),
        test: def.test,
        sample: sampleOf(def),
      };
    case 'design':
      return {
        ...base,
        kind: 'design',
        options: def.options.map((o) => ({ id: o.id, title: o.title[locale], code: o.code?.trimEnd() })),
      };
  }
}

export function buildReveal(def: ProblemDef, facts: ProblemFacts, locale: Locale): Reveal {
  const explain = def.explain[locale];
  switch (def.kind) {
    case 'trace':
      return { kind: 'trace', explain, stdout: (facts as FactsOf<'trace'>).stdout };
    case 'locate': {
      const f = facts as FactsOf<'locate'>;
      return { kind: 'locate', explain, file: f.file, line: f.line, route: f.route };
    }
    case 'compile': {
      const f = facts as FactsOf<'compile'>;
      return {
        kind: 'compile',
        explain,
        compiles: f.compiles,
        errorCode: f.errorCode,
        primaryLine: f.primaryLine,
        primaryFile: f.primaryFile,
        relatedLines: f.relatedLines,
        rendered: f.rendered,
        stdout: f.stdout,
      };
    }
    case 'fix':
      return { kind: 'fix', explain, solution: def.solution.trimEnd() };
    case 'tests': {
      const f = facts as FactsOf<'tests'>;
      const multi = def.files !== undefined;
      return {
        kind: 'tests',
        explain,
        tests: f.tests.map((t) => ({ id: testId(t, multi), outcome: t.outcome, ignored: t.ignored })),
        output: f.output,
      };
    }
    case 'cli': {
      const f = facts as FactsOf<'cli'>;
      return { kind: 'cli', explain, stdout: f.stdout, stderr: f.stderr, stderrKind: f.stderrKind, exit: f.exit };
    }
    case 'panic': {
      const f = facts as FactsOf<'panic'>;
      return {
        kind: 'panic',
        explain,
        cases: def.cases.map((c) => ({ id: c.id, ...f.cases[c.id] })),
      };
    }
    case 'compare':
      return { kind: 'compare', explain, best: def.best, rubric: rubricOf(def, locale) };
    case 'design':
      return { kind: 'design', explain, best: def.best, rubric: rubricOf(def, locale) };
    case 'review':
      return {
        kind: 'review',
        explain,
        issues: def.issues.map((i) => issueView(i, locale)),
        decoys: def.decoys.map((i) => issueView(i, locale)),
        improved: def.improved && {
          code: def.improved.code.trimEnd(),
          note: def.improved.note[locale],
        },
      };
  }
}

/** Runs the tests of a package and reports it in the shape of a program run. */
export async function runTests(pkg: Package): Promise<RustRun & { results: { file: string; name: string; outcome: string }[] }> {
  const size = pkg.files.reduce((n, f) => n + Buffer.byteLength(f.code), 0);
  if (size > MAX_CODE_BYTES) throw new BadAnswer('code is too long');
  const { compile, run } = await cargoTest(pkg);
  const count = (outcome: string) => run?.tests.filter((t) => t.outcome === outcome).length ?? 0;
  return {
    compiled: compile.ok,
    rendered: compile.rendered,
    stdout: run?.output ?? '',
    stderr: '',
    panicked: false,
    timedOut: run?.timedOut ?? false,
    tests: run && { passed: count('passed'), failed: count('failed') },
    results: run?.tests ?? [],
  };
}

function asRustRun(compile: CompileResult, run: RunResult | undefined): RustRun {
  return {
    compiled: compile.ok,
    rendered: compile.rendered,
    stdout: run?.stdout ?? '',
    stderr: run?.stderr ?? '',
    panicked: run?.panicked ?? false,
    timedOut: run?.timedOut ?? false,
  };
}

function mustFit(files: SourceFile[]): void {
  if (files.reduce((n, f) => n + Buffer.byteLength(f.code), 0) > MAX_CODE_BYTES) throw new BadAnswer('code is too long');
}

export async function runRust(source: Source): Promise<RustRun> {
  mustFit(typeof source === 'string' ? [{ path: 'main.rs', code: source }] : source.files);
  const { compile, run } = await compileAndRun(source);
  return asRustRun(compile, run);
}

/** Builds a package and starts its program once per command line. */
export async function runCommands(pkg: Package, commands: Command[]): Promise<{ compile: CompileResult; runs: RunResult[] }> {
  mustFit(pkg.files);
  const { compile, runs } = await cargoRun(pkg, commands);
  return { compile, runs: runs ?? [] };
}

/** Runs one file as the program of a package, started with a command line. */
export async function runProgram(code: string, command: Command): Promise<RustRun> {
  const { compile, runs } = await runCommands(packageOf({ code }, ENTRY_FILE), [command]);
  return { ...asRustRun(compile, runs[0]), exitCode: runs[0]?.exitCode };
}

/** Checks an answer against verified facts. Rubric kinds stay ungraded here. */
export async function check(
  def: ProblemDef,
  facts: ProblemFacts,
  answer: Answer,
  locale: Locale,
): Promise<SubmitResult> {
  if (answer.kind !== def.kind) throw new BadAnswer(`expected a ${def.kind} answer`);

  switch (answer.kind) {
    case 'trace': {
      const matches =
        normalizeOutput(answer.stdout) === normalizeOutput((facts as FactsOf<'trace'>).stdout);
      return { status: matches ? 'correct' : 'incorrect', detail: { kind: 'trace', matches } };
    }

    case 'locate': {
      const f = facts as FactsOf<'locate'>;
      const fileCorrect = answer.file === f.file;
      const lineCorrect = fileCorrect && answer.line === f.line;
      return {
        status: lineCorrect ? 'correct' : fileCorrect ? 'partial' : 'incorrect',
        detail: { kind: 'locate', fileCorrect, lineCorrect },
      };
    }

    case 'compile': {
      const f = facts as FactsOf<'compile'>;
      const verdictCorrect = answer.compiles === f.compiles;
      let line: 'primary' | 'related' | 'wrong' | 'n/a' = 'n/a';
      if (!f.compiles && !answer.compiles) {
        // Single-file problems carry no file on either side.
        const at = (file: string | undefined, n: number | undefined) => file === answer.file && n === answer.line;
        if (at(f.primaryFile, f.primaryLine)) line = 'primary';
        else if (f.relatedLines.some((r) => at(r.file, r.line))) line = 'related';
        else line = 'wrong';
      }
      const status: Status = !verdictCorrect
        ? 'incorrect'
        : line === 'n/a' || line === 'primary'
          ? 'correct'
          : 'partial';
      return { status, detail: { kind: 'compile', verdictCorrect, line } };
    }

    case 'fix': {
      if (def.kind !== 'fix') throw new BadAnswer('kind mismatch');
      const violations = [
        ...def.require.filter((r) => !new RegExp(r.pattern).test(answer.code)),
        ...def.forbid.filter((r) => new RegExp(r.pattern).test(answer.code)),
      ].map((r) => r.message[locale]);
      if (def.test) {
        const { results, ...run } = await runTests(fixPackage(def, answer.code));
        // Deleting or ignoring a test is not a way to make the tests pass.
        const kept = (facts as FactsOf<'fix'>).tests ?? [];
        // A documentation test is named by the line it starts on, which moves
        // as soon as a line is added above it. Such tests are counted instead.
        const label = (t: { file: string; name: string }) =>
          `${t.file}\n${t.file === DOC_TESTS ? t.name.replace(/ \(line \d+\)$/, '') : t.name}`;
        const left = new Map<string, number>();
        for (const r of results) if (r.outcome !== 'ignored') left.set(label(r), (left.get(label(r)) ?? 0) + 1);
        const dropped = kept.filter((k) => {
          const n = left.get(label(k)) ?? 0;
          left.set(label(k), n - 1);
          return n <= 0;
        });
        if (run.compiled && dropped.length > 0)
          violations.push(
            `${locale === 'ko' ? '원래 있던 테스트는 지우거나 `#[ignore]`로 끄지 마세요' : 'Keep the tests that were there, without `#[ignore]`'}: ${dropped.map((d) => `\`${d.name}\``).join(', ')}`,
          );
        const passes = run.compiled && !run.timedOut && run.tests!.failed === 0 && run.tests!.passed > 0;
        return {
          status: passes && violations.length === 0 ? 'correct' : 'incorrect',
          detail: { kind: 'fix', run, stdoutMatches: passes, violations },
        };
      }
      if (def.runs) {
        const { compile, runs } = await runCommands(fixPackage(def, answer.code), def.runs);
        const outcomes = runs.map((run, i) => ({
          command: runCommand(def.runs![i]),
          stdout: run.stdout.trimEnd(),
          stderr: run.stderr.trimEnd(),
          exit: run.exitCode,
          timedOut: run.timedOut,
          ok: runMatches(run, def.runs![i].expect),
        }));
        const passes = compile.ok && outcomes.every((o) => o.ok);
        return {
          status: passes && violations.length === 0 ? 'correct' : 'incorrect',
          detail: {
            kind: 'fix',
            run: { ...asRustRun(compile, undefined), timedOut: outcomes.some((o) => o.timedOut) },
            stdoutMatches: passes,
            violations,
            runs: compile.ok ? outcomes : undefined,
          },
        };
      }
      const run = await runRust(fixSource(def, answer.code));
      const stdoutMatches =
        run.compiled &&
        !run.panicked &&
        !run.timedOut &&
        normalizeOutput(run.stdout) === normalizeOutput(def.expect?.stdout ?? '');
      return {
        status: stdoutMatches && violations.length === 0 ? 'correct' : 'incorrect',
        detail: { kind: 'fix', run, stdoutMatches, violations },
      };
    }

    case 'tests': {
      const f = facts as FactsOf<'tests'>;
      const multi = def.kind === 'tests' && def.files !== undefined;
      const perTest: Record<string, boolean> = {};
      for (const t of f.tests) perTest[testId(t, multi)] = answer.outcomes[testId(t, multi)] === t.outcome;
      const wrong = Object.values(perTest).filter((ok) => !ok).length;
      const status: Status = wrong === 0 ? 'correct' : wrong === 1 && f.tests.length > 2 ? 'partial' : 'incorrect';
      return { status, detail: { kind: 'tests', perTest } };
    }

    case 'cli': {
      const f = facts as FactsOf<'cli'>;
      const detail = {
        kind: 'cli' as const,
        stdout: normalizeOutput(answer.stdout) === normalizeOutput(f.stdout),
        stderr: answer.stderr === f.stderrKind,
        exit: answer.exit === f.exit,
      };
      const wrong = [detail.stdout, detail.stderr, detail.exit].filter((ok) => !ok).length;
      return { status: wrong === 0 ? 'correct' : wrong === 1 ? 'partial' : 'incorrect', detail };
    }

    case 'panic': {
      const f = facts as FactsOf<'panic'>;
      const perCase: Record<string, boolean> = {};
      for (const [caseId, c] of Object.entries(f.cases))
        perCase[caseId] = answer.panics.includes(caseId) === c.panics;
      const wrong = Object.values(perCase).filter((ok) => !ok).length;
      const status: Status = wrong === 0 ? 'correct' : wrong === 1 ? 'partial' : 'incorrect';
      return { status, detail: { kind: 'panic', perCase } };
    }

    case 'compare':
    case 'design': {
      if (def.kind !== 'compare' && def.kind !== 'design') throw new BadAnswer('kind mismatch');
      const choiceCorrect = answer.choice === def.best;
      // A wrong choice is final; a right one still needs its reasoning graded.
      return {
        status: choiceCorrect ? null : 'incorrect',
        detail: { kind: answer.kind, choiceCorrect },
      };
    }

    case 'review':
      return { status: null, detail: { kind: 'review' } };
  }
}

/** Decides the status of a rubric-graded answer from its per-point grades. */
export function statusFromGrade(def: ProblemDef, result: SubmitResult, grade: Grade): Status {
  if ((result.detail.kind === 'compare' || result.detail.kind === 'design') && !result.detail.choiceCorrect)
    return 'incorrect';

  const rubric = rubricOf(def, 'en');
  const core = rubric.filter((r) => r.core);
  const scored = core.length > 0 ? core : rubric;
  const earned = scored.reduce((sum, r) => {
    const status = grade.points.find((p) => p.id === r.id)?.status ?? 'miss';
    return sum + (status === 'hit' ? 1 : status === 'partial' ? 0.5 : 0);
  }, 0);
  const ratio = earned / scored.length;

  if (def.kind === 'review') {
    if (ratio >= 0.75) return grade.incorrectClaims.length === 0 ? 'correct' : 'partial';
    return ratio >= 0.25 ? 'partial' : 'incorrect';
  }
  return ratio >= 0.75 ? 'correct' : 'partial';
}
