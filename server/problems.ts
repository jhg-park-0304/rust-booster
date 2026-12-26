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
  type SubmitResult,
} from '../shared/types.ts';
import { repoView, type Repo } from './repos.ts';
import { compileAndRun, normalizeOutput, type Source, type SourceFile } from './rust.ts';
import { ENTRY_FILE, INPUT_SLOT, type IssueDef, type ProblemDef, type ProblemFacts } from './schema.ts';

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
    case 'compile':
      return { ...base, kind: def.kind, code: def.code?.trimEnd() ?? '', files: trimFiles(def.files) };
    case 'review':
      return { ...base, kind: def.kind, code: def.code.trimEnd() };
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
        expectedStdout: def.expect.stdout.trimEnd(),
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

export async function runRust(source: Source): Promise<RustRun> {
  const size =
    typeof source === 'string'
      ? Buffer.byteLength(source)
      : source.files.reduce((n, f) => n + Buffer.byteLength(f.code), 0);
  if (size > MAX_CODE_BYTES) throw new BadAnswer('code is too long');
  const { compile, run } = await compileAndRun(source);
  return {
    compiled: compile.ok,
    rendered: compile.rendered,
    stdout: run?.stdout ?? '',
    stderr: run?.stderr ?? '',
    panicked: run?.panicked ?? false,
    timedOut: run?.timedOut ?? false,
  };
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
      const run = await runRust(fixSource(def, answer.code));
      const stdoutMatches =
        run.compiled &&
        !run.panicked &&
        !run.timedOut &&
        normalizeOutput(run.stdout) === normalizeOutput(def.expect.stdout);
      return {
        status: stdoutMatches && violations.length === 0 ? 'correct' : 'incorrect',
        detail: { kind: 'fix', run, stdoutMatches, violations },
      };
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
