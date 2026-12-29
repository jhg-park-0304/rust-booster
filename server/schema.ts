// Authoring schema for everything under content/. Authors state what they
// expect rustc to do (`expect`); scripts/verify-content.ts then proves it.

import { z } from 'zod';
import { CRATE_NAMES } from './crates.ts';

export const L10n = z.strictObject({ ko: z.string().min(1), en: z.string().min(1) });
export type L10n = z.infer<typeof L10n>;

const id = z.string().regex(/^[a-z0-9][a-z0-9-]*$/, 'lowercase letters, digits and dashes');

/** The value of `error` for an error that rustc gives no code. */
export const NO_ERROR_CODE = 'no-code';

/**
 * A rustc error code, e.g. E0382. A few errors have none, such as "future
 * cannot be sent between threads safely": those are written `no-code`. A lint
 * that is an error by default goes by its name, e.g. `static_mut_refs`.
 */
const ErrorCode = z.string().regex(/^(E\d{4}|no-code|[a-z]+(_[a-z]+)+)$/);

const Rubric = z
  .array(z.strictObject({ id, point: L10n, core: z.boolean().default(true) }))
  .min(1);

const Issue = z.strictObject({
  id,
  severity: z.enum(['major', 'minor', 'nit']),
  lines: z.array(z.number().int().positive()).default([]),
  title: L10n,
  detail: L10n,
});

const filePath = z
  .string()
  .regex(/^[A-Za-z0-9_][A-Za-z0-9_.\/-]*$/, 'a relative path')
  .refine((p) => !p.split('/').some((part) => part === '' || part === '.' || part === '..'), 'no empty, . or .. parts');

/**
 * A small crate of several files. The crate root is `src/main.rs`, except in
 * test mode, where the files are a cargo package (`src/lib.rs`, `tests/...`).
 */
const Files = z.array(z.strictObject({ path: filePath, code: z.string() })).min(2);
export const ENTRY_FILE = 'src/main.rs';
/** Where the one file of a single-file problem goes when it is built by cargo. */
export const LIB_FILE = 'src/lib.rs';
export const MANIFEST_FILE = 'Cargo.toml';
/** Stands in for the file of a test that comes from a documentation comment. */
export const DOC_TESTS = 'doc-tests';

/** What the learner would type after `cargo test`, e.g. `["add"]` or `["--", "--ignored"]`. */
const CargoArgs = z.array(z.string().regex(/^[A-Za-z0-9_:=-]+$/)).max(6);

/**
 * How a program is started: the words after `cargo run --`, and the environment
 * variables set for that one run.
 */
const CommandLine = {
  args: z.array(z.string().min(1).max(80)).max(8).default([]),
  env: z.record(z.string().regex(/^[A-Z][A-Z0-9_]*$/), z.string().max(80)).default({}),
  /** `cargo run --release`: the program is built with the release profile. */
  release: z.boolean().optional(),
  /** `cargo run -p <name>`: the member of a workspace whose program runs. */
  package: z.string().regex(/^[A-Za-z][A-Za-z0-9_-]*$/).optional(),
};
const Command = z.strictObject(CommandLine);

const exitCode = z.number().int().min(0).max(255);

const FileLine = z.strictObject({ file: filePath, line: z.number().int().positive() });

const base = {
  id,
  title: L10n,
  prompt: L10n,
  /** Syntax the learner has not met yet but needs in order to read the code. */
  notes: L10n.optional(),
  explain: L10n,
};

const Trace = z.strictObject({
  ...base,
  kind: z.literal('trace'),
  /** Exactly one of `code` (a single file) and `files` (a crate) is set. */
  code: z.string().optional(),
  files: Files.optional(),
  expect: z.strictObject({ stdout: z.string() }),
});

/** Find a place in a real repository. Checked against the repository's code index. */
const Locate = z.strictObject({
  ...base,
  kind: z.literal('locate'),
  repo: id,
  /** Where the explorer opens. */
  start: FileLine,
  find: z.discriminatedUnion('what', [
    /** The definition of `name` as it is written at this place. */
    z.strictObject({
      what: z.literal('definition'),
      file: filePath,
      line: z.number().int().positive(),
      name: z.string(),
      /**
       * Stops between the start and the definition that no `mod` declaration
       * explains: a `pub use` that re-exports the name, or the Cargo.toml line
       * that names another crate. Each one is checked against the index.
       */
      via: z.array(FileLine).default([]),
    }),
    /** The `mod` declaration that makes this file part of the crate. */
    z.strictObject({ what: z.literal('declaration'), file: filePath }),
    /**
     * The `main` function of the crate whose root is `file`. `via` is the
     * Cargo.toml line that names that root; leave it out when the root sits in
     * one of Cargo's conventional places and no line names it.
     */
    z.strictObject({ what: z.literal('entry'), file: filePath, via: FileLine.optional() }),
  ]),
  expect: FileLine,
});

const Compile = z.strictObject({
  ...base,
  kind: z.literal('compile'),
  code: z.string().optional(),
  files: Files.optional(),
  /** Build it as `cargo test` does. Only for code that must fail to compile. */
  test: z.boolean().optional(),
  expect: z.strictObject({
    compiles: z.boolean(),
    /** rustc error code, e.g. E0382. Required when `compiles` is false. */
    error: ErrorCode.optional(),
    /** Line of rustc's primary span. Required when `compiles` is false. */
    line: z.number().int().positive().optional(),
    /** File of rustc's primary span. Required with `files` when `compiles` is false. */
    file: filePath.optional(),
    /** Required when `compiles` is true. */
    stdout: z.string().optional(),
  }),
});

const Fix = z.strictObject({
  ...base,
  kind: z.literal('fix'),
  /** Starter code handed to the learner. With `files`, the starter is the file named by `edit`. */
  code: z.string().optional(),
  files: Files.optional(),
  /** The one file the learner edits; `solution` is its fixed content. */
  edit: filePath.optional(),
  /** Build and judge it with `cargo test`: the goal is that every test passes. */
  test: z.boolean().optional(),
  /**
   * Build it as a command line program and judge it by these runs: each must
   * exit as stated. A stream is compared only when it is given, so a run can
   * leave open the wording of an error message.
   */
  runs: z
    .array(
      z.strictObject({
        ...CommandLine,
        expect: z.strictObject({
          stdout: z.string().optional(),
          stderr: z.string().optional(),
          exit: exitCode.default(0),
        }),
      }),
    )
    .min(1)
    .optional(),
  /**
   * Why the starter is wrong: the rustc error it must produce, or in test mode
   * the tests that must fail. Exactly one of the two is set, except with `runs`,
   * where a starter with neither builds clean and gets at least one run wrong.
   */
  starter: z.strictObject({
    error: ErrorCode.optional(),
    fails: z.array(z.string().min(1)).min(1).optional(),
  }),
  /** Required unless `test` or `runs` is set. */
  expect: z.strictObject({ stdout: z.string() }).optional(),
  solution: z.string(),
  /** Regexes the submission must not match, e.g. a ban on `.clone()`. */
  forbid: z.array(z.strictObject({ pattern: z.string(), message: L10n })).default([]),
  /** Regexes the submission must match, e.g. a signature that has to stay. */
  require: z.array(z.strictObject({ pattern: z.string(), message: L10n })).default([]),
});

/** Predict what `cargo test` reports for each test. */
const Tests = z.strictObject({
  ...base,
  kind: z.literal('tests'),
  /** One library file, or with `files` a whole package. */
  code: z.string().optional(),
  files: Files.optional(),
  args: CargoArgs.default([]),
  /**
   * Every test of the package, in the order the learner sees them. `skip` is a
   * test that did not run: ignored, filtered out, or never reached.
   */
  expect: z
    .array(
      z.strictObject({
        /**
         * The file of the test's crate, or `doc-tests` for an example in a
         * documentation comment. Only for packages of several files.
         */
        file: filePath.optional(),
        test: z.string().min(1),
        outcome: z.enum(['pass', 'fail', 'skip']),
      }),
    )
    .min(1),
});

/**
 * Predict what a command line program does when it is started a given way:
 * what it writes to standard output, whether anything goes to standard error,
 * and the exit code it ends with.
 */
const Cli = z.strictObject({
  ...base,
  kind: z.literal('cli'),
  /** `src/main.rs` of a package, or with `files` the whole package and any file the program reads. */
  code: z.string().optional(),
  files: Files.optional(),
  run: z.strictObject({
    ...CommandLine,
    /** Shown as `> file` at the end of the command: standard output goes to that file. */
    redirect: filePath.optional(),
  }),
  expect: z.strictObject({
    stdout: z.string(),
    /** `message` is anything that is not a panic report, such as an `eprintln!`. */
    stderr: z.enum(['none', 'message', 'panic']),
    /**
     * Set, either way, when the learner is also asked whether the program ends
     * at all. `false`: it is still running when the time limit stops it, and
     * `stdout` and `stderr` are what it wrote until then.
     */
    ends: z.boolean().optional(),
    /** Required unless `ends` is false. */
    exit: exitCode.optional(),
  }),
});

const Panic = z.strictObject({
  ...base,
  kind: z.literal('panic'),
  /** Must contain `{{INPUT}}` exactly once. */
  code: z.string(),
  cases: z
    .array(z.strictObject({ id, input: z.string(), panics: z.boolean() }))
    .min(2),
});

const Compare = z.strictObject({
  ...base,
  kind: z.literal('compare'),
  /** Each variant is a complete program, or in test mode a library whose tests all pass. */
  variants: z.array(z.strictObject({ id: z.string(), code: z.string() })).min(2),
  test: z.boolean().optional(),
  /** Start every variant with this command line. Needs `expect`; the learner sees both. */
  run: Command.optional(),
  /** When set, every variant must print exactly this. */
  expect: z.strictObject({ stdout: z.string() }).optional(),
  best: z.string(),
  rubric: Rubric,
});

const Review = z.strictObject({
  ...base,
  kind: z.literal('review'),
  code: z.string(),
  /**
   * Test mode: `code` is a library with its tests, which must all pass under
   * `cargo test`, and so must `improved.code`. There is no harness or output.
   */
  test: z.boolean().optional(),
  /** Appended to `code` (and to `improved.code`) to make a runnable program. */
  harness: z.string().optional(),
  /**
   * Start the program with this command line. `code` may then be a whole
   * program with no harness. The learner sees the command and what it prints.
   */
  run: Command.optional(),
  /** Files the program reads, put next to it for that run. */
  data: z.array(z.strictObject({ path: filePath, text: z.string() })).min(1).optional(),
  expect: z.strictObject({ stdout: z.string() }).optional(),
  issues: z.array(Issue).min(1),
  decoys: z.array(Issue).default([]),
  /**
   * `harness` replaces the problem's harness when the signature changed.
   * `expect` is set when the improved version fixes a bug, so it prints something else.
   */
  improved: z
    .strictObject({
      code: z.string(),
      harness: z.string().optional(),
      expect: z.strictObject({ stdout: z.string() }).optional(),
      note: L10n,
    })
    .optional(),
});

const Design = z.strictObject({
  ...base,
  kind: z.literal('design'),
  options: z
    .array(
      z.strictObject({
        id: z.string(),
        title: L10n,
        code: z.string().optional(),
        /** Set when `code` is a complete program that must compile. */
        compiles: z.boolean().default(false),
      }),
    )
    .min(2),
  best: z.string(),
  rubric: Rubric,
});

export const ProblemDef = z.discriminatedUnion('kind', [
  Trace,
  Locate,
  Compile,
  Fix,
  Tests,
  Cli,
  Panic,
  Compare,
  Review,
  Design,
]);
export type ProblemDef = z.infer<typeof ProblemDef>;
export type IssueDef = z.infer<typeof Issue>;

export const LessonDef = z.strictObject({
  id,
  title: L10n,
  kind: z.enum(['lesson', 'lab']).default('lesson'),
  book: z.strictObject({ section: z.string(), url: z.url() }),
  probes: z.array(id).default([]),
  problems: z.array(id).min(1),
});
export type LessonDef = z.infer<typeof LessonDef>;

export const ChapterDef = z.strictObject({
  id,
  number: z.number().int().positive(),
  title: L10n,
  summary: L10n,
  /** Crates the code of this chapter can `use` besides std. They are built from content/crates. */
  crates: z.array(z.enum(CRATE_NAMES)).default([]),
  lessons: z.array(z.string()).min(1),
});
export type ChapterDef = z.infer<typeof ChapterDef>;

// -------------------------------------------------------------- facts

const RelatedLine = z.strictObject({ line: z.number(), label: z.string(), file: z.string().optional() });

const RouteHop = z.strictObject({
  step: z.enum(['start', 'crate', 'root', 'root-default', 'mod', 'inline-mod', 're-export', 'def']),
  file: z.string(),
  line: z.number(),
  text: z.string(),
  name: z.string().optional(),
  loads: z.string().optional(),
});

export const ProblemFacts = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('trace'), stdout: z.string() }),
  z.strictObject({ kind: z.literal('locate'), file: z.string(), line: z.number(), route: z.array(RouteHop) }),
  z.strictObject({
    kind: z.literal('compile'),
    compiles: z.boolean(),
    errorCode: z.string().optional(),
    primaryLine: z.number().optional(),
    primaryFile: z.string().optional(),
    relatedLines: z.array(RelatedLine),
    rendered: z.string().optional(),
    stdout: z.string().optional(),
  }),
  z.strictObject({
    kind: z.literal('fix'),
    starterRendered: z.string(),
    /** Test mode: the tests of the reference solution. A submission must still have them, passing. */
    tests: z.array(z.strictObject({ file: z.string(), name: z.string() })).optional(),
  }),
  z.strictObject({
    kind: z.literal('tests'),
    tests: z.array(
      z.strictObject({
        file: z.string(),
        name: z.string(),
        outcome: z.enum(['pass', 'fail', 'skip']),
        /** Set when the test did not run because of `#[ignore]`. */
        ignored: z.boolean(),
      }),
    ),
    /** What the terminal shows for the command. */
    output: z.string(),
  }),
  z.strictObject({
    kind: z.literal('cli'),
    stdout: z.string(),
    /** What the program wrote to standard error, verbatim. */
    stderr: z.string(),
    stderrKind: z.enum(['none', 'message', 'panic']),
    /** `null`: the program never ended and was stopped. */
    exit: z.number().nullable(),
  }),
  z.strictObject({
    kind: z.literal('panic'),
    cases: z.record(
      z.string(),
      z.strictObject({ panics: z.boolean(), stdout: z.string(), message: z.string().optional() }),
    ),
  }),
  z.strictObject({ kind: z.literal('compare') }),
  z.strictObject({ kind: z.literal('review') }),
  z.strictObject({ kind: z.literal('design') }),
]);
export type ProblemFacts = z.infer<typeof ProblemFacts>;

/** Written by `pnpm verify`; the app refuses to serve a problem without facts. */
export const FactsFile = z.strictObject({
  rustc: z.string(),
  edition: z.string(),
  problems: z.record(
    z.string(),
    z.strictObject({
      /** Hash of the problem definition these facts were measured from. */
      hash: z.string(),
      facts: ProblemFacts,
    }),
  ),
});
export type FactsFile = z.infer<typeof FactsFile>;

export const INPUT_SLOT = '{{INPUT}}';

// -------------------------------------------------------------- repositories

/** content/repos/<id>/repo.yaml: a pinned snapshot of a real repository. */
export const RepoDef = z.strictObject({
  id,
  name: z.string(),
  url: z.url(),
  /** Full commit hash the files under `files/` were copied from. */
  commit: z.string().regex(/^[0-9a-f]{40}$/),
  license: z.string(),
});
export type RepoDef = z.infer<typeof RepoDef>;

/**
 * content/repos/<id>/index.json, written by `pnpm index-repo` from a
 * rust-analyzer SCIP index. Where a name resolves is read from here, never
 * guessed.
 */
export const RepoIndex = z.strictObject({
  generator: z.string(),
  files: z.array(z.string()),
  symbols: z.array(
    z.strictObject({
      name: z.string(),
      /** Set for modules: the body is its own file, or a `mod name { ... }` block. */
      module: z.enum(['file', 'inline']).optional(),
      /** [file, line, column], 0-based file index, 1-based line, 0-based UTF-16 column. */
      def: z.tuple([z.number(), z.number(), z.number()]).optional(),
      /** For a module declared as `mod name;`: where that declaration is. */
      decl: z.tuple([z.number(), z.number()]).optional(),
      /** Index of the enclosing module. */
      parent: z.number().optional(),
      /** Crate name, for names defined outside the snapshot. */
      external: z.string().optional(),
      /** Set on the root module of each crate: what kind of crate, and its package. */
      crate: z
        .strictObject({ kind: z.enum(['lib', 'bin', 'example', 'test', 'bench', 'build']), pkg: z.string() })
        .optional(),
    }),
  ),
  /** Per file: [line, column, length, symbol, 1 if this is the definition]. */
  occurrences: z.array(z.array(z.tuple([z.number(), z.number(), z.number(), z.number(), z.number()]))),
});
export type RepoIndex = z.infer<typeof RepoIndex>;
