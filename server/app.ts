import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { streamSSE } from 'hono/streaming';
import { z } from 'zod';
import {
  RUBRIC_KINDS,
  STAGE_OF,
  type CurriculumView,
  type Grade,
  type LessonView,
  type Locale,
  type Meta,
  type ProblemState,
  type ProblemStep,
  type RepoFile,
  type SubmitResponse,
} from '../shared/types.ts';
import type { Content, Facts, Lesson } from './content.ts';
import { CratesError, withCrates } from './crates.ts';
import { activeProviderId, gradeAnswer, LlmError, providerStatuses, reasonFeedback, tutorReply } from './llm/index.ts';
import type { TutorContext } from './llm/prompts.ts';
import {
  BadAnswer,
  buildReveal,
  check,
  packageOf,
  rubricOf,
  runProgram,
  runRust,
  runTests,
  statusFromGrade,
  toPublic,
} from './problems.ts';
import { progress } from './progress.ts';
import { linksOf, readRepoFile, repoView, RepoError } from './repos.ts';
import { rustcVersion } from './rust.ts';
import type { ProblemDef } from './schema.ts';
import { localOnly } from './security.ts';

const LocaleSchema = z.enum(['ko', 'en']);

const AnswerSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('trace'), stdout: z.string().max(10_000) }),
  z.object({ kind: z.literal('locate'), file: z.string().max(300), line: z.number().int().positive() }),
  z.object({
    kind: z.literal('compile'),
    compiles: z.boolean(),
    line: z.number().int().positive().optional(),
    file: z.string().max(300).optional(),
    reason: z.string().max(4_000).optional(),
  }),
  z.object({ kind: z.literal('fix'), code: z.string().min(1).max(20_000) }),
  z.object({
    kind: z.literal('tests'),
    outcomes: z.record(z.string().max(400), z.enum(['pass', 'fail', 'skip'])),
    reason: z.string().max(4_000).optional(),
  }),
  z.object({
    kind: z.literal('cli'),
    stdout: z.string().max(10_000),
    stderr: z.enum(['none', 'message', 'panic']),
    /** `null`: the program never ends. */
    exit: z.number().int().min(0).max(255).nullable(),
    reason: z.string().max(4_000).optional(),
  }),
  z.object({
    kind: z.literal('panic'),
    panics: z.array(z.string()).max(50),
    reason: z.string().max(4_000).optional(),
  }),
  z.object({ kind: z.literal('compare'), choice: z.string().max(20), reason: z.string().min(1).max(8_000) }),
  z.object({ kind: z.literal('review'), review: z.string().min(1).max(12_000) }),
  z.object({ kind: z.literal('design'), choice: z.string().max(20), reason: z.string().min(1).max(8_000) }),
]);

const SettingsSchema = z.object({
  provider: z.enum(['auto', 'claude-code', 'anthropic-api']),
  model: z.enum(['', 'opus', 'sonnet', 'haiku', 'fable']),
});

const TutorSchema = z.object({
  locale: LocaleSchema,
  lessonId: z.string(),
  problemId: z.string().optional(),
  messages: z
    .array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().min(1).max(20_000) }))
    .min(1)
    .max(60),
});

class HttpError extends Error {
  constructor(
    public status: 400 | 404 | 409 | 502 | 503,
    message: string,
  ) {
    super(message);
  }
}

/** A fix that does not pass yet keeps its answer key hidden so the learner can retry. */
function keyHidden(def: ProblemDef, state: ProblemState): boolean {
  return def.kind === 'fix' && state.result.status !== 'correct';
}

export interface AppDeps {
  content: Content;
  facts: Facts;
  ports: number[];
}

export function createApp({ content, facts, ports }: AppDeps): Hono {
  const app = new Hono();
  const api = new Hono();

  api.use('*', localOnly(ports));
  api.use('*', bodyLimit({ maxSize: 256 * 1024 }));

  const localeOf = (raw: string | undefined): Locale => {
    const parsed = LocaleSchema.safeParse(raw);
    if (!parsed.success) throw new HttpError(400, 'locale must be "ko" or "en"');
    return parsed.data;
  };

  const problemOf = (id: string) => {
    const entry = content.problems.get(id);
    if (!entry) throw new HttpError(404, `no problem "${id}"`);
    return { ...entry, facts: facts.byProblem.get(id)! };
  };

  const stepOf = (def: ProblemDef, probe: boolean, locale: Locale): ProblemStep => {
    const state = progress.get(def.id);
    return {
      problem: toPublic(def, probe, locale, content.repos),
      state,
      // The answer key leaves the server only after the learner has answered.
      reveal: state && !keyHidden(def, state) ? buildReveal(def, facts.byProblem.get(def.id)!, locale) : undefined,
    };
  };

  const body = async <S extends z.ZodType>(req: { json: () => Promise<unknown> }, schema: S): Promise<z.infer<S>> => {
    let raw: unknown;
    try {
      raw = await req.json();
    } catch {
      throw new HttpError(400, 'body must be JSON');
    }
    const parsed = schema.safeParse(raw);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      throw new HttpError(400, `${issue.path.join('.') || 'body'}: ${issue.message}`);
    }
    return parsed.data;
  };

  const meta = async (refresh: boolean): Promise<Meta> => {
    const providers = await providerStatuses(refresh);
    return {
      rustc: await rustcVersion(),
      contentRustc: facts.rustc,
      providers,
      activeProvider: await activeProviderId(),
      settings: progress.settings(),
    };
  };

  api.get('/meta', async (c) => c.json(await meta(c.req.query('refresh') === '1')));

  api.put('/settings', async (c) => {
    progress.setSettings(await body(c.req, SettingsSchema));
    return c.json(await meta(false));
  });

  api.get('/curriculum', (c) => {
    const locale = localeOf(c.req.query('locale'));
    const view: CurriculumView = {
      chapters: content.chapters.map((chapter) => ({
        id: chapter.def.id,
        number: chapter.def.number,
        title: chapter.def.title[locale],
        summary: chapter.def.summary[locale],
        lessons: chapter.lessons.map((lesson) => ({
          id: lesson.def.id,
          title: lesson.def.title[locale],
          kind: lesson.def.kind,
          section: lesson.def.book.section,
          problems: [
            ...lesson.probes.map((def) => ({ def, probe: true })),
            ...lesson.problems.map((def) => ({ def, probe: false })),
          ].map(({ def, probe }) => {
            // A fix still being worked on is in progress, not answered.
            const saved = progress.get(def.id);
            const state = saved && !keyHidden(def, saved) ? saved : undefined;
            return {
              id: def.id,
              kind: def.kind,
              stage: STAGE_OF[def.kind],
              probe,
              status: state?.result.status ?? undefined,
              pending: state ? state.result.status === null : undefined,
            };
          }),
        })),
      })),
    };
    return c.json(view);
  });

  api.get('/lessons/:id', (c) => {
    const locale = localeOf(c.req.query('locale'));
    const lesson = content.lessons.get(c.req.param('id'));
    if (!lesson) throw new HttpError(404, `no lesson "${c.req.param('id')}"`);

    const ordered: Lesson[] = content.chapters.flatMap((ch) => ch.lessons);
    const at = ordered.indexOf(lesson);
    const neighbour = (l: Lesson | undefined) => l && { id: l.def.id, title: l.def.title[locale] };
    const chapter = content.chapters.find((ch) => ch.def.id === lesson.chapterId)!;
    const contrastLang = Object.keys(lesson.contrast)[0];

    const view: LessonView = {
      id: lesson.def.id,
      chapterId: lesson.chapterId,
      chapterTitle: `${chapter.def.number}. ${chapter.def.title[locale]}`,
      title: lesson.def.title[locale],
      kind: lesson.def.kind,
      book: lesson.def.book,
      card: lesson.card[locale],
      contrast: contrastLang ? { lang: contrastLang, body: lesson.contrast[contrastLang]![locale] } : undefined,
      probes: lesson.probes.map((def) => stepOf(def, true, locale)),
      problems: lesson.problems.map((def) => stepOf(def, false, locale)),
      prev: neighbour(ordered[at - 1]),
      next: neighbour(ordered[at + 1]),
    };
    return c.json(view);
  });

  api.get('/repos/:id', (c) => {
    const repo = content.repos.get(c.req.param('id'));
    if (!repo) throw new HttpError(404, `no repository "${c.req.param('id')}"`);
    return c.json(repoView(repo));
  });

  // Where names lead is the answer to a locate problem, so links are sent only
  // for a problem that has been answered.
  api.get('/repos/:id/file', (c) => {
    const repo = content.repos.get(c.req.param('id'));
    if (!repo) throw new HttpError(404, `no repository "${c.req.param('id')}"`);
    const file = c.req.query('path') ?? '';
    if (!repo.files.includes(file)) throw new HttpError(404, `${repo.def.id} has no file "${file}"`);
    const problemId = c.req.query('problem');
    const asked = problemId ? content.problems.get(problemId)?.def : undefined;
    const answered = asked?.kind === 'locate' && asked.repo === repo.def.id && progress.get(asked.id) !== undefined;
    const view: RepoFile = {
      path: file,
      code: readRepoFile(repo, file),
      links: answered ? linksOf(repo, file) : undefined,
    };
    return c.json(view);
  });

  api.post('/problems/:id/submit', async (c) => {
    const { def, lesson, facts: problemFacts } = problemOf(c.req.param('id'));
    const { locale, answer } = await body(c.req, z.object({ locale: LocaleSchema, answer: AnswerSchema }));
    const result = await withCrates(lesson.crates, () => check(def, problemFacts, answer, locale));
    const previous = progress.get(def.id);
    const state: ProblemState = {
      answer,
      result,
      attempts: (previous?.attempts ?? 0) + 1,
      updatedAt: new Date().toISOString(),
    };
    progress.set(def.id, state);
    const response: SubmitResponse = {
      state,
      reveal: keyHidden(def, state) ? undefined : buildReveal(def, problemFacts, locale),
    };
    return c.json(response);
  });

  const requireState = (problemId: string): ProblemState => {
    const state = progress.get(problemId);
    if (!state) throw new HttpError(409, 'submit an answer first');
    return state;
  };

  const saveGrade = (def: ProblemDef, state: ProblemState, grade: Grade): ProblemState => {
    const next: ProblemState = {
      ...state,
      grade,
      result: { ...state.result, status: statusFromGrade(def, state.result, grade) },
      updatedAt: new Date().toISOString(),
    };
    progress.set(def.id, next);
    return next;
  };

  api.post('/problems/:id/grade', async (c) => {
    const { def, facts: problemFacts } = problemOf(c.req.param('id'));
    const { locale } = await body(c.req, z.object({ locale: LocaleSchema }));
    if (!RUBRIC_KINDS.includes(def.kind)) throw new HttpError(400, `${def.kind} problems have no rubric`);
    const state = requireState(def.id);
    const grade = await gradeAnswer(def, problemFacts, state.answer, locale, facts.rustc);
    return c.json({ state: saveGrade(def, state, grade) });
  });

  api.post('/problems/:id/self-assess', async (c) => {
    const { def } = problemOf(c.req.param('id'));
    const { hits } = await body(c.req, z.object({ hits: z.array(z.string()).max(50) }));
    if (!RUBRIC_KINDS.includes(def.kind)) throw new HttpError(400, `${def.kind} problems have no rubric`);
    const state = requireState(def.id);
    const grade: Grade = {
      source: 'self',
      points: rubricOf(def, 'en').map((r) => ({ id: r.id, status: hits.includes(r.id) ? 'hit' : 'miss' })),
      incorrectClaims: [],
    };
    return c.json({ state: saveGrade(def, state, grade) });
  });

  api.post('/problems/:id/reason-feedback', async (c) => {
    const { def, facts: problemFacts } = problemOf(c.req.param('id'));
    const { locale } = await body(c.req, z.object({ locale: LocaleSchema }));
    const state = requireState(def.id);
    const { answer } = state;
    if (
      (answer.kind !== 'compile' && answer.kind !== 'panic' && answer.kind !== 'tests' && answer.kind !== 'cli') ||
      !answer.reason?.trim()
    )
      throw new HttpError(400, 'this answer has no written reason');
    const feedback = await reasonFeedback(def, problemFacts, answer, locale, facts.rustc);
    const next: ProblemState = { ...state, reasonFeedback: feedback };
    progress.set(def.id, next);
    return c.json({ state: next });
  });

  api.post('/problems/:id/reset', async (c) => {
    const { def } = problemOf(c.req.param('id'));
    progress.reset(def.id);
    return c.json({ ok: true });
  });

  api.post('/run', async (c) => {
    const { code, test, command, problem } = await body(
      c.req,
      z.object({
        code: z.string().min(1).max(20_000),
        test: z.boolean().optional(),
        // The problem whose code this started from: the run can use the crates that problem can.
        problem: z.string().optional(),
        // The learner's own program, started without a shell: the words are passed as they are.
        command: z
          .object({
            args: z.array(z.string().max(200)).max(16),
            env: z.record(z.string().regex(/^[A-Za-z_][A-Za-z0-9_]*$/), z.string().max(200)),
            release: z.boolean().optional(),
          })
          .optional(),
      }),
    );
    const crates = (problem && content.problems.get(problem)?.lesson.crates) || [];
    return withCrates(crates, async () => {
      if (command) return c.json(await runProgram(code, command));
      if (!test) return c.json(await runRust(code));
      const { results: _results, ...run } = await runTests(packageOf({ code }));
      return c.json(run);
    });
  });

  api.post('/tutor', async (c) => {
    const req = await body(c.req, TutorSchema);
    const lesson = content.lessons.get(req.lessonId);
    if (!lesson) throw new HttpError(404, `no lesson "${req.lessonId}"`);
    if (req.messages.at(-1)!.role !== 'user') throw new HttpError(400, 'the last message must be from the user');

    let problem: TutorContext['problem'];
    if (req.problemId) {
      const entry = problemOf(req.problemId);
      if (entry.lesson !== lesson) throw new HttpError(400, 'that problem belongs to another lesson');
      // While the key is hidden the tutor must not hand over the solution either.
      const state = progress.get(entry.def.id);
      const open = state && !keyHidden(entry.def, state);
      problem = { def: entry.def, facts: entry.facts, probe: entry.probe, state: open ? state : undefined };
    }

    const abort = new AbortController();
    return streamSSE(c, async (stream) => {
      stream.onAbort(() => abort.abort());
      try {
        const context: TutorContext = { locale: req.locale, rustc: facts.rustc, lesson, problem, repos: content.repos };
        const reply = tutorReply(context, req.messages, abort.signal);
        for await (const delta of reply) await stream.writeSSE({ event: 'delta', data: JSON.stringify(delta) });
        await stream.writeSSE({ event: 'done', data: '{}' });
      } catch (err) {
        if (abort.signal.aborted) return;
        const message = err instanceof LlmError ? err.message : 'The tutor failed unexpectedly.';
        if (!(err instanceof LlmError)) console.error(err);
        await stream.writeSSE({ event: 'error', data: JSON.stringify(message) });
      }
    });
  });

  api.notFound((c) => c.json({ error: 'not found' }, 404));

  api.onError((err, c) => {
    if (err instanceof HttpError) return c.json({ error: err.message }, err.status);
    if (err instanceof BadAnswer) return c.json({ error: err.message }, 400);
    if (err instanceof RepoError) return c.json({ error: err.message }, 404);
    if (err instanceof LlmError) return c.json({ error: err.message }, 502);
    // The first line says what is wrong. The rest is cargo's own output, for the terminal.
    if (err instanceof CratesError) {
      console.error(err.message);
      return c.json({ error: err.message.split('\n\n')[0] }, 503);
    }
    console.error(err);
    return c.json({ error: 'internal error' }, 500);
  });

  app.route('/api', api);
  return app;
}
