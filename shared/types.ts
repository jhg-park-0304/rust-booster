// Types shared by the server and the web client. Everything the client sees is
// already localized and stripped of answers; answers only travel in a `Reveal`
// after the learner has submitted.

export type Locale = 'ko' | 'en';
export const LOCALES: Locale[] = ['ko', 'en'];

export type ProblemKind = 'trace' | 'compile' | 'fix' | 'panic' | 'compare' | 'review' | 'design';
export type Stage = 1 | 2 | 3 | 4 | 5 | 6;

export const STAGE_OF: Record<ProblemKind, Stage> = {
  trace: 1,
  compile: 2,
  fix: 2,
  panic: 3,
  compare: 4,
  review: 5,
  design: 6,
};

/** Kinds whose answer includes free text that is graded against a rubric. */
export const RUBRIC_KINDS: ProblemKind[] = ['compare', 'review', 'design'];

export type Status = 'correct' | 'partial' | 'incorrect';

// ---------------------------------------------------------------- problems

interface ProblemBase {
  id: string;
  stage: Stage;
  /** Probes come before the concept card and never count against the learner. */
  probe: boolean;
  title: string;
  /** Markdown. */
  prompt: string;
  /** Markdown: syntax the learner has not met yet but needs to read this code. */
  notes?: string;
}

export interface TraceProblem extends ProblemBase {
  kind: 'trace';
  code: string;
}

export interface CompileProblem extends ProblemBase {
  kind: 'compile';
  code: string;
}

export interface FixProblem extends ProblemBase {
  kind: 'fix';
  code: string;
  /** Extra constraints, e.g. "do not use .clone()". */
  constraints: string[];
  expectedStdout: string;
}

export interface PanicProblem extends ProblemBase {
  kind: 'panic';
  /** `INPUT` marks where each case's value is substituted. */
  code: string;
  cases: { id: string; input: string }[];
}

export interface CompareProblem extends ProblemBase {
  kind: 'compare';
  variants: { id: string; code: string }[];
}

export interface ReviewProblem extends ProblemBase {
  kind: 'review';
  code: string;
}

export interface DesignProblem extends ProblemBase {
  kind: 'design';
  options: { id: string; title: string; code?: string }[];
}

export type Problem =
  | TraceProblem
  | CompileProblem
  | FixProblem
  | PanicProblem
  | CompareProblem
  | ReviewProblem
  | DesignProblem;

// ----------------------------------------------------------------- answers

export type Answer =
  | { kind: 'trace'; stdout: string }
  | { kind: 'compile'; compiles: boolean; line?: number; reason?: string }
  | { kind: 'fix'; code: string }
  | { kind: 'panic'; panics: string[]; reason?: string }
  | { kind: 'compare'; choice: string; reason: string }
  | { kind: 'review'; review: string }
  | { kind: 'design'; choice: string; reason: string };

// ----------------------------------------------------------------- results

export interface RustRun {
  compiled: boolean;
  /** rustc's own rendered diagnostics (errors and warnings). */
  rendered: string;
  stdout: string;
  stderr: string;
  panicked: boolean;
  timedOut: boolean;
}

export type ResultDetail =
  | { kind: 'trace'; matches: boolean }
  | { kind: 'compile'; verdictCorrect: boolean; line: 'primary' | 'related' | 'wrong' | 'n/a' }
  | { kind: 'fix'; run: RustRun; stdoutMatches: boolean; violations: string[] }
  | { kind: 'panic'; perCase: Record<string, boolean> }
  | { kind: 'compare'; choiceCorrect: boolean }
  | { kind: 'review' }
  | { kind: 'design'; choiceCorrect: boolean };

export interface SubmitResult {
  /** `null` while a rubric-graded answer is waiting for its grade. */
  status: Status | null;
  detail: ResultDetail;
}

export interface RubricPoint {
  id: string;
  /** Markdown, one or two sentences. */
  point: string;
  /** Core points decide the verdict; bonus points are nice-to-have. */
  core: boolean;
}

export interface ReviewIssue {
  id: string;
  severity: 'major' | 'minor' | 'nit';
  lines: number[];
  title: string;
  /** Markdown. */
  detail: string;
}

export interface RelatedLine {
  line: number;
  label: string;
}

interface RevealBase {
  /** Markdown. */
  explain: string;
}

export type Reveal =
  | (RevealBase & { kind: 'trace'; stdout: string })
  | (RevealBase & {
      kind: 'compile';
      compiles: boolean;
      errorCode?: string;
      primaryLine?: number;
      relatedLines: RelatedLine[];
      /** rustc's rendered error, verbatim. */
      rendered?: string;
      stdout?: string;
    })
  | (RevealBase & { kind: 'fix'; solution: string })
  | (RevealBase & {
      kind: 'panic';
      cases: { id: string; panics: boolean; stdout: string; message?: string }[];
    })
  | (RevealBase & { kind: 'compare'; best: string; rubric: RubricPoint[] })
  | (RevealBase & {
      kind: 'review';
      issues: ReviewIssue[];
      /** Things that look wrong but are not — claiming them is a false positive. */
      decoys: ReviewIssue[];
      improved?: { code: string; note: string };
    })
  | (RevealBase & { kind: 'design'; best: string; rubric: RubricPoint[] });

export interface GradePoint {
  id: string;
  status: 'hit' | 'partial' | 'miss';
  note?: string;
}

export interface Grade {
  /** `llm`: graded by the model. `self`: the learner ticked the rubric themself. */
  source: 'llm' | 'self';
  points: GradePoint[];
  incorrectClaims: string[];
  summary?: string;
}

export interface ProblemState {
  answer: Answer;
  result: SubmitResult;
  grade?: Grade;
  /** Feedback on the optional free-text reason of compile/panic answers. */
  reasonFeedback?: string;
  attempts: number;
  updatedAt: string;
}

// ------------------------------------------------------------------- views

export interface ProblemStep {
  problem: Problem;
  state?: ProblemState;
  reveal?: Reveal;
}

export interface LessonView {
  id: string;
  chapterId: string;
  chapterTitle: string;
  title: string;
  kind: 'lesson' | 'lab';
  book: { section: string; url: string };
  /** Markdown concept card. */
  card: string;
  /** Markdown: how this differs from a language the learner already knows. */
  contrast?: { lang: string; body: string };
  probes: ProblemStep[];
  problems: ProblemStep[];
  prev?: { id: string; title: string };
  next?: { id: string; title: string };
}

export interface CurriculumProblem {
  id: string;
  kind: ProblemKind;
  stage: Stage;
  probe: boolean;
  status?: Status;
  pending?: boolean;
}

export interface CurriculumLesson {
  id: string;
  title: string;
  kind: 'lesson' | 'lab';
  section: string;
  problems: CurriculumProblem[];
}

export interface CurriculumChapter {
  id: string;
  number: number;
  title: string;
  summary: string;
  lessons: CurriculumLesson[];
}

export interface CurriculumView {
  chapters: CurriculumChapter[];
}

export type ProviderId = 'claude-code' | 'anthropic-api';

export interface Settings {
  /** `auto` picks Claude Code when it is installed, else the API key. */
  provider: 'auto' | ProviderId;
  /** Model alias or id; empty means the provider default. */
  model: string;
}

export interface Meta {
  rustc: string | null;
  contentRustc: string;
  providers: Record<ProviderId, { available: boolean; detail: string }>;
  activeProvider: ProviderId | null;
  settings: Settings;
}

export interface SubmitResponse {
  state: ProblemState;
  reveal?: Reveal;
}

export interface TutorMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface TutorRequest {
  locale: Locale;
  lessonId: string;
  /** The problem on screen, or omitted while reading the card. */
  problemId?: string;
  messages: TutorMessage[];
}

export interface RunRequest {
  code: string;
}
