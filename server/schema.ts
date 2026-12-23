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
  code: z.string(),
  expect: z.strictObject({ stdout: z.string() }),
});

const Compile = z.strictObject({
  ...base,
  kind: z.literal('compile'),
  code: z.string(),
  expect: z.strictObject({
    compiles: z.boolean(),
    /** rustc error code, e.g. E0382. Required when `compiles` is false. */
    error: z.string().regex(/^E\d{4}$/).optional(),
    /** Line of rustc's primary span. Required when `compiles` is false. */
    line: z.number().int().positive().optional(),
    /** Required when `compiles` is true. */
    stdout: z.string().optional(),
  }),
});

const Fix = z.strictObject({
  ...base,
  kind: z.literal('fix'),
  /** Starter code handed to the learner. */
  code: z.string(),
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

const RelatedLine = z.strictObject({ line: z.number(), label: z.string() });

export const ProblemFacts = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('trace'), stdout: z.string() }),
  z.strictObject({
    kind: z.literal('compile'),
    compiles: z.boolean(),
    errorCode: z.string().optional(),
    primaryLine: z.number().optional(),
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
