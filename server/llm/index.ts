import { z } from 'zod';
import type { Answer, Grade, Locale, ProviderId, TutorMessage } from '../../shared/types.ts';
import { rubricOf } from '../problems.ts';
import { progress } from '../progress.ts';
import type { ProblemDef, ProblemFacts } from '../schema.ts';
import { anthropicApi } from './anthropic-api.ts';
import { claudeCode } from './claude-code.ts';
import {
  GRADE_SCHEMA,
  graderPrompt,
  graderSystem,
  reasonSystem,
  tutorSystem,
  type TutorContext,
} from './prompts.ts';
import { LlmError, type LlmProvider } from './types.ts';

export { LlmError } from './types.ts';

const PROVIDERS: Record<ProviderId, LlmProvider> = {
  'claude-code': claudeCode,
  'anthropic-api': anthropicApi,
};

type Statuses = Record<ProviderId, { available: boolean; detail: string }>;

let cached: { at: number; statuses: Statuses } | undefined;

export async function providerStatuses(refresh = false): Promise<Statuses> {
  if (!refresh && cached && Date.now() - cached.at < 30_000) return cached.statuses;
  const [cc, api] = await Promise.all([claudeCode.status(), anthropicApi.status()]);
  cached = { at: Date.now(), statuses: { 'claude-code': cc, 'anthropic-api': api } };
  return cached.statuses;
}

/** The provider to use under the current settings, or null when none works. */
export async function activeProviderId(): Promise<ProviderId | null> {
  const statuses = await providerStatuses();
  const { provider } = progress.settings();
  if (provider !== 'auto') return statuses[provider].available ? provider : null;
  if (statuses['claude-code'].available) return 'claude-code';
  if (statuses['anthropic-api'].available) return 'anthropic-api';
  return null;
}

async function requireProvider(): Promise<LlmProvider> {
  const id = await activeProviderId();
  if (!id) throw new LlmError('No LLM is connected. Open settings to see what is missing.');
  return PROVIDERS[id];
}

export async function* tutorReply(
  ctx: TutorContext,
  messages: TutorMessage[],
  signal: AbortSignal,
): AsyncIterable<string> {
  const provider = await requireProvider();
  yield* provider.chat({
    system: tutorSystem(ctx),
    messages,
    model: progress.settings().model,
    signal,
  });
}

const GradeOut = z.object({
  points: z.array(
    z.object({ id: z.string(), status: z.enum(['hit', 'partial', 'miss']), note: z.string() }),
  ),
  incorrectClaims: z.array(z.string()),
  summary: z.string(),
});

export async function gradeAnswer(
  def: ProblemDef,
  facts: ProblemFacts,
  answer: Answer,
  locale: Locale,
  rustc: string,
): Promise<Grade> {
  const provider = await requireProvider();
  const raw = await provider.json({
    system: graderSystem(locale, rustc),
    prompt: graderPrompt(def, facts, answer, locale),
    schema: GRADE_SCHEMA,
    model: progress.settings().model,
  });
  const parsed = GradeOut.safeParse(raw);
  if (!parsed.success) throw new LlmError('The grader returned a reply in an unexpected shape.');

  // Trust the rubric, not the model, for which points exist.
  const points = rubricOf(def, locale).map((r) => {
    const p = parsed.data.points.find((x) => x.id === r.id);
    return { id: r.id, status: p?.status ?? ('miss' as const), note: p?.note || undefined };
  });
  return {
    source: 'llm',
    points,
    incorrectClaims: parsed.data.incorrectClaims.filter((c) => c.trim()),
    summary: parsed.data.summary.trim() || undefined,
  };
}

export async function reasonFeedback(
  def: ProblemDef,
  facts: ProblemFacts,
  answer: Answer,
  locale: Locale,
  rustc: string,
): Promise<string> {
  const provider = await requireProvider();
  let text = '';
  for await (const delta of provider.chat({
    system: reasonSystem(locale, rustc),
    messages: [{ role: 'user', content: graderPrompt(def, facts, answer, locale) }],
    model: progress.settings().model,
  }))
    text += delta;
  return text.trim();
}
