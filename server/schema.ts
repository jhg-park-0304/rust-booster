// Authoring schema for everything under content/. Authors state what they
// expect rustc to do (`expect`); scripts/verify-content.ts then proves it.

import { z } from 'zod';

export const L10n = z.strictObject({ ko: z.string().min(1), en: z.string().min(1) });
export type L10n = z.infer<typeof L10n>;

const id = z.string().regex(/^[a-z0-9][a-z0-9-]*$/, 'lowercase letters, digits and dashes');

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

/** A small crate of several files. The crate root is always `src/main.rs`. */
const Files = z.array(z.strictObject({ path: filePath, code: z.string() })).min(2);
export const ENTRY_FILE = 'src/main.rs';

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
  expect: z.strictObject({
    compiles: z.boolean(),
    /** rustc error code, e.g. E0382. Required when `compiles` is false. */
    error: z.string().regex(/^E\d{4}$/).optional(),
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
  /** Why the starter is wrong: the rustc error it must produce. */
  starter: z.strictObject({ error: z.string().regex(/^E\d{4}$/) }),
  expect: z.strictObject({ stdout: z.string() }),
  solution: z.string(),
  /** Regexes the submission must not match, e.g. a ban on `.clone()`. */
  forbid: z.array(z.strictObject({ pattern: z.string(), message: L10n })).default([]),
  /** Regexes the submission must match, e.g. a signature that has to stay. */
  require: z.array(z.strictObject({ pattern: z.string(), message: L10n })).default([]),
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
  /** Each variant is a complete program. */
  variants: z.array(z.strictObject({ id: z.string(), code: z.string() })).min(2),
  /** When set, every variant must print exactly this. */
  expect: z.strictObject({ stdout: z.string() }).optional(),
  best: z.string(),
  rubric: Rubric,
});

const Review = z.strictObject({
  ...base,
  kind: z.literal('review'),
  code: z.string(),
  /** Appended to `code` (and to `improved.code`) to make a runnable program. */
  harness: z.string(),
  expect: z.strictObject({ stdout: z.string() }),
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
  z.strictObject({ kind: z.literal('fix'), starterRendered: z.string() }),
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
