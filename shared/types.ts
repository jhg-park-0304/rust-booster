// Types shared by the server and the web client. Everything the client sees is
// already localized and stripped of answers; answers only travel in a `Reveal`
// after the learner has submitted.

export type Locale = 'ko' | 'en';
export const LOCALES: Locale[] = ['ko', 'en'];

export type ProblemKind =
  | 'trace'
  | 'locate'
  | 'compile'
  | 'fix'
  | 'tests'
  | 'cli'
  | 'panic'
  | 'compare'
  | 'review'
  | 'design';
export type Stage = 1 | 2 | 3 | 4 | 5 | 6;

export const STAGE_OF: Record<ProblemKind, Stage> = {
  trace: 1,
  locate: 1,
  compile: 2,
  fix: 2,
  tests: 3,
  cli: 3,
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

/** One file of a small multi-file crate. Paths are relative, e.g. `src/main.rs`. */
export interface ProjectFile {
  path: string;
  code: string;
}

export interface TraceProblem extends ProblemBase {
  kind: 'trace';
  code: string;
  /** Set when the program is a crate of several files; `code` is then empty. */
  files?: ProjectFile[];
}

/** A pinned snapshot of a real repository the learner navigates. */
export interface RepoView {
  id: string;
  name: string;
  url: string;
  /** Full commit hash the snapshot was taken at. */
  commit: string;
  license: string;
  files: string[];
}

export interface FileLine {
  file: string;
  line: number;
}

export interface LocateProblem extends ProblemBase {
  kind: 'locate';
  repo: RepoView;
  /** Where the explorer opens. */
  start: FileLine;
  /** The name being traced, when the task is to find a definition. */
  name?: string;
}

export interface CompileProblem extends ProblemBase {
  kind: 'compile';
  code: string;
  files?: ProjectFile[];
  /** Set when the code is built with `cargo test` and has no `main`. */
  test?: boolean;
}

export interface FixProblem extends ProblemBase {
  kind: 'fix';
  /** Starter code: the whole program, or the editable file of a multi-file crate. */
  code: string;
  files?: ProjectFile[];
  /** Path of the one file the learner edits, when `files` is set. */
  edit?: string;
  /** Extra constraints, e.g. "do not use .clone()". */
  constraints: string[];
  expectedStdout: string;
  /** Set when the goal is that every test passes under `cargo test`. */
  test?: boolean;
  /** Set when the goal is how the program behaves on these command lines. */
  runs?: ProgramRun[];
}

/** One start of a command line program, and what it does or has to do. */
export interface ProgramRun {
  /** As typed in a shell, e.g. `IGNORE_CASE=1 cargo run -- to poem.txt`. */
  command: string;
  /** A stream is left out when it is not part of the goal. */
  stdout?: string;
  stderr?: string;
  /** `null`: the program was stopped before it exited. */
  exit: number | null;
}

/** What a program wrote to standard error: nothing, a panic report, or anything else. */
export type StderrKind = 'none' | 'message' | 'panic';

export interface CliProblem extends ProblemBase {
  kind: 'cli';
  code: string;
  /** The package, with any file the program reads; `code` is then empty. */
  files?: ProjectFile[];
  /** The command being predicted, e.g. `cargo run -- to poem.txt > output.txt`. */
  command: string;
  /** The file standard output is redirected to, when the command has `> file`. */
  redirect?: string;
  /** The words after `cargo run --`, for trying the program with other ones. */
  args: string[];
  env: Record<string, string>;
  /** Whether the command is `cargo run --release`. */
  release?: boolean;
  /** The learner also says whether the program ends at all. */
  asksEnds: boolean;
}

/** What `cargo test` reports for one test. `skip`: it did not run. */
export type TestOutcome = 'pass' | 'fail' | 'skip';

export interface TestsProblem extends ProblemBase {
  kind: 'tests';
  code: string;
  files?: ProjectFile[];
  /** The command being predicted, e.g. `cargo test -- --ignored`. */
  command: string;
  /** `file` is set for packages of several files. */
  tests: { id: string; file?: string; name: string }[];
  /** The outcomes on offer. `skip` is left out when no test can be skipped. */
  outcomes: TestOutcome[];
}

export interface PanicProblem extends ProblemBase {
  kind: 'panic';
  /** `INPUT` marks where each case's value is substituted. */
  code: string;
  cases: { id: string; input: string }[];
}

/** A run the learner is shown up front: the command and what it prints. */
export interface SampleRun {
  command: string;
  stdout: string;
}

export interface CompareProblem extends ProblemBase {
  kind: 'compare';
  variants: { id: string; code: string }[];
  /** Set when the variants are libraries with tests, run with `cargo test`. */
  test?: boolean;
  /** What every variant prints for this command. */
  sample?: SampleRun;
}

export interface ReviewProblem extends ProblemBase {
  kind: 'review';
  code: string;
  sample?: SampleRun;
}

export interface DesignProblem extends ProblemBase {
  kind: 'design';
  options: { id: string; title: string; code?: string }[];
}

export type Problem =
  | TraceProblem
  | LocateProblem
  | CompileProblem
  | FixProblem
  | TestsProblem
  | CliProblem
  | PanicProblem
  | CompareProblem
  | ReviewProblem
  | DesignProblem;

// ----------------------------------------------------------------- answers

export type Answer =
  | { kind: 'trace'; stdout: string }
  | { kind: 'locate'; file: string; line: number }
  | { kind: 'compile'; compiles: boolean; line?: number; file?: string; reason?: string }
  | { kind: 'fix'; code: string }
  | { kind: 'tests'; outcomes: Record<string, TestOutcome>; reason?: string }
  | { kind: 'cli'; stdout: string; stderr: StderrKind; /** `null`: it never ends. */ exit: number | null; reason?: string }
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
  /** Set when the code was run with `cargo test`; `stdout` is then cargo's report. */
  tests?: { passed: number; failed: number };
  /** Set when the program was started with a command line. */
  exitCode?: number | null;
}

export type ResultDetail =
  | { kind: 'trace'; matches: boolean }
  | { kind: 'locate'; fileCorrect: boolean; lineCorrect: boolean }
  | { kind: 'compile'; verdictCorrect: boolean; line: 'primary' | 'related' | 'wrong' | 'n/a' }
  | {
      kind: 'fix';
      run: RustRun;
      stdoutMatches: boolean;
      violations: string[];
      /** What each required run really did, for a fix judged by its runs. */
      runs?: (ProgramRun & { stdout: string; stderr: string; ok: boolean; timedOut: boolean })[];
    }
  | { kind: 'tests'; perTest: Record<string, boolean> }
  | { kind: 'cli'; stdout: boolean; stderr: boolean; exit: boolean }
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
  /** Set for multi-file crates. */
  file?: string;
}

/** One step of how a path resolves to a definition, read from the code index. */
export interface RouteHop {
  step: 'start' | 'crate' | 'root' | 'root-default' | 'mod' | 'inline-mod' | 're-export' | 'def';
  file: string;
  line: number;
  /** The source line, trimmed. */
  text: string;
  /** For `mod`, `crate` and `root`: the module, crate or package name and the file that line leads to. */
  name?: string;
  loads?: string;
}

interface RevealBase {
  /** Markdown. */
  explain: string;
}

export type Reveal =
  | (RevealBase & { kind: 'trace'; stdout: string })
  | (RevealBase & { kind: 'locate'; file: string; line: number; route: RouteHop[] })
  | (RevealBase & {
      kind: 'compile';
      compiles: boolean;
      errorCode?: string;
      primaryLine?: number;
      primaryFile?: string;
      relatedLines: RelatedLine[];
      /** rustc's rendered error, verbatim. */
      rendered?: string;
      stdout?: string;
    })
  | (RevealBase & { kind: 'fix'; solution: string })
  | (RevealBase & {
      kind: 'tests';
      tests: { id: string; outcome: TestOutcome; ignored: boolean }[];
      /** What the terminal shows for the command, verbatim. */
      output: string;
    })
  | (RevealBase & {
      kind: 'cli';
      stdout: string;
      /** What the program wrote to standard error, verbatim. */
      stderr: string;
      stderrKind: StderrKind;
      /** `null`: the program never ended and was stopped. */
      exit: number | null;
    })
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
  /** Run the code's tests with `cargo test` instead of running `main`. */
  test?: boolean;
  /** Start the program as `cargo run -- <args>` does, with these variables set. */
  command?: { args: string[]; env: Record<string, string>; release?: boolean };
  /** The problem the code started from. The run can use the crates that problem can. */
  problem?: string;
}

/** A clickable name in a repository file. `to` is missing for names defined outside the snapshot. */
export interface CodeLink {
  line: number;
  /** 0-based UTF-16 column and length. */
  col: number;
  len: number;
  to?: FileLine;
  /** The crate a name outside the snapshot comes from, e.g. `std`. */
  external?: string;
}

export interface RepoFile {
  path: string;
  code: string;
  /** Present only once the problem that asked for the file has been answered. */
  links?: CodeLink[];
}
