import type { ProviderId, TutorMessage } from '../../shared/types.ts';

export interface ChatRequest {
  system: string;
  messages: TutorMessage[];
  /** Model alias: '', 'opus', 'sonnet', 'haiku' or 'fable'. */
  model: string;
  signal?: AbortSignal;
}

export interface JsonRequest {
  system: string;
  prompt: string;
  /** JSON Schema the reply must satisfy. */
  schema: Record<string, unknown>;
  model: string;
}

export interface LlmProvider {
  id: ProviderId;
  /** Whether this provider can be used right now, and a line saying why or why not. */
  status(): Promise<{ available: boolean; detail: string }>;
  /** Streams the assistant's reply as text deltas. */
  chat(req: ChatRequest): AsyncIterable<string>;
  /** Returns one JSON value matching `schema`. */
  json(req: JsonRequest): Promise<unknown>;
}

/** An error whose message is safe and useful to show to the learner. */
export class LlmError extends Error {}
