// Talks to Claude through the Anthropic API with the learner's own credentials
// (ANTHROPIC_API_KEY, or a profile created by `ant auth login`).

import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import Anthropic from '@anthropic-ai/sdk';
import { LlmError, type ChatRequest, type JsonRequest, type LlmProvider } from './types.ts';

const MODELS: Record<string, string> = {
  '': 'claude-opus-5-5',
  opus: 'claude-opus-5-5',
  sonnet: 'claude-sonnet-5-5',
  haiku: 'claude-haiku-5-5',
  fable: 'claude-fable-5-2',
};

const FALLBACK_BETA = 'server-side-fallback-2026-07-01';

/**
 * If a safety classifier declines a request, let the API retry it on the model
 * Anthropic recommends instead of returning the refusal. Haiku has no
 * server-side fallback, so it is left out there.
 */
function fallback(model: string): { betas: string[]; fallbacks?: 'default' } {
  return model === MODELS.haiku ? { betas: [] } : { betas: [FALLBACK_BETA], fallbacks: 'default' };
}

let client: Anthropic | undefined;
function getClient(): Anthropic {
  // The zero-argument client resolves credentials from the environment.
  client ??= new Anthropic();
  return client;
}

function describe(err: unknown): LlmError {
  if (err instanceof LlmError) return err;
  if (err instanceof Anthropic.AuthenticationError)
    return new LlmError('The Anthropic API rejected the credentials. Check ANTHROPIC_API_KEY.');
  if (err instanceof Anthropic.PermissionDeniedError)
    return new LlmError('This API key is not allowed to use the selected model.');
  if (err instanceof Anthropic.NotFoundError)
    return new LlmError('The selected model was not found for this API key.');
  if (err instanceof Anthropic.RateLimitError)
    return new LlmError('The Anthropic API rate limit was reached. Try again in a moment.');
  if (err instanceof Anthropic.APIConnectionError)
    return new LlmError('Could not reach the Anthropic API. Check the network connection.');
  if (err instanceof Anthropic.APIError)
    return new LlmError(`Anthropic API error ${err.status ?? ''}: ${err.message}`);
  return new LlmError(err instanceof Error ? err.message : String(err));
}

function hasProfile(): boolean {
  const dir = path.join(homedir(), '.config', 'anthropic');
  try {
    return existsSync(dir) && readdirSync(dir).length > 0;
  } catch {
    return false;
  }
}

export const anthropicApi: LlmProvider = {
  id: 'anthropic-api',

  async status() {
    if (process.env.ANTHROPIC_API_KEY) return { available: true, detail: 'ANTHROPIC_API_KEY is set.' };
    if (process.env.ANTHROPIC_AUTH_TOKEN) return { available: true, detail: 'ANTHROPIC_AUTH_TOKEN is set.' };
    if (hasProfile()) return { available: true, detail: 'Signed in with `ant auth login`.' };
    return {
      available: false,
      detail: 'No credentials found. Run `ant auth login`, or set ANTHROPIC_API_KEY, then restart.',
    };
  },

  async *chat(req: ChatRequest) {
    const model = MODELS[req.model] ?? MODELS[''];
    try {
      const stream = getClient().beta.messages.stream(
        {
          model,
          max_tokens: 64000,
          system: req.system,
          messages: req.messages.map((m) => ({ role: m.role, content: m.content })),
          ...fallback(model),
        },
        { signal: req.signal },
      );
      for await (const event of stream) {
        if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') yield event.delta.text;
      }
      const final = await stream.finalMessage();
      if (final.stop_reason === 'refusal') throw new LlmError('The model declined to answer this request.');
    } catch (err) {
      if (req.signal?.aborted) return;
      throw describe(err);
    }
  },

  async json(req: JsonRequest) {
    const model = MODELS[req.model] ?? MODELS[''];
    try {
      const response = await getClient().beta.messages.create({
        model,
        max_tokens: 16000,
        system: req.system,
        messages: [{ role: 'user', content: req.prompt }],
        output_config: { format: { type: 'json_schema', schema: req.schema } },
        ...fallback(model),
      });
      if (response.stop_reason === 'refusal') throw new LlmError('The model declined to grade this answer.');
      if (response.stop_reason === 'max_tokens') throw new LlmError('The grading reply was cut off.');
      const text = response.content.find((b) => b.type === 'text');
      if (!text || text.type !== 'text') throw new LlmError('The model returned no text.');
      return JSON.parse(text.text) as unknown;
    } catch (err) {
      throw describe(err);
    }
  },
};
