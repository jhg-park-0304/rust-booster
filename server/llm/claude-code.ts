// Talks to Claude through the learner's own Claude Code install, running it
// headless. Claude Code handles sign-in, so a Claude subscription works here
// without this app ever seeing a credential.

import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline';
import type { TutorMessage } from '../../shared/types.ts';
import { LlmError, type ChatRequest, type JsonRequest, type LlmProvider } from './types.ts';

const TIMEOUT_MS = 5 * 60_000;

/** An empty directory, so Claude Code picks up no project files or settings. */
function workDir(): string {
  const dir = path.join(tmpdir(), 'rust-booster-llm');
  mkdirSync(dir, { recursive: true });
  return dir;
}

function baseArgs(system: string, model: string): string[] {
  return [
    '--print',
    '--system-prompt',
    system,
    // No tools, no MCP servers, no user settings: this is a plain chat call.
    '--tools',
    '',
    '--strict-mcp-config',
    '--disable-slash-commands',
    '--setting-sources',
    '',
    '--no-session-persistence',
    ...(model ? ['--model', model] : []),
  ];
}

function start(args: string[], input: string, signal?: AbortSignal): ChildProcessWithoutNullStreams {
  const child = spawn('claude', args, { cwd: workDir(), stdio: ['pipe', 'pipe', 'pipe'] });
  const timer = setTimeout(() => child.kill('SIGKILL'), TIMEOUT_MS);
  child.on('close', () => clearTimeout(timer));
  signal?.addEventListener('abort', () => child.kill('SIGTERM'), { once: true });
  child.stdin.on('error', () => {});
  child.stdin.end(input);
  return child;
}

function exited(child: ChildProcessWithoutNullStreams): Promise<number | null> {
  return new Promise((resolve, reject) => {
    child.on('error', reject);
    child.on('close', resolve);
  });
}

/** Claude Code takes one prompt, so earlier turns are replayed inside it. */
function asPrompt(messages: TutorMessage[]): string {
  if (messages.length === 1) return messages[0].content;
  const turns = messages
    .slice(0, -1)
    .map((m) => `<${m.role}>\n${m.content}\n</${m.role}>`)
    .join('\n');
  return `This is the conversation so far:\n\n${turns}\n\nReply to the learner's next message:\n\n${messages.at(-1)!.content}`;
}

function failure(stderr: string, fallback: string): LlmError {
  const detail = stderr.trim().split('\n').at(-1);
  return new LlmError(detail ? `Claude Code: ${detail}` : fallback);
}

export const claudeCode: LlmProvider = {
  id: 'claude-code',

  async status() {
    try {
      const child = spawn('claude', ['--version'], { stdio: ['ignore', 'pipe', 'ignore'] });
      let out = '';
      child.stdout.on('data', (c: Buffer) => (out += c.toString()));
      const code = await new Promise<number | null>((resolve, reject) => {
        child.on('error', reject);
        child.on('close', resolve);
      });
      if (code === 0) return { available: true, detail: out.trim() };
    } catch {
      // fall through
    }
    return { available: false, detail: 'The `claude` command was not found on PATH.' };
  },

  async *chat(req: ChatRequest) {
    const child = start(
      [
        ...baseArgs(req.system, req.model),
        '--output-format',
        'stream-json',
        '--include-partial-messages',
        '--verbose',
      ],
      asPrompt(req.messages),
      req.signal,
    );
    let stderr = '';
    child.stderr.on('data', (c: Buffer) => (stderr += c.toString()));
    const done = exited(child);
    done.catch(() => {});

    let failed: string | undefined;
    for await (const line of createInterface({ input: child.stdout })) {
      if (!line.startsWith('{')) continue;
      let event: Record<string, any>;
      try {
        event = JSON.parse(line);
      } catch {
        continue;
      }
      if (event.type === 'stream_event') {
        const delta = event.event?.delta;
        if (event.event?.type === 'content_block_delta' && delta?.type === 'text_delta') yield delta.text as string;
      } else if (event.type === 'result' && event.is_error) {
        failed = typeof event.result === 'string' ? event.result : 'the request failed';
      }
    }

    let code: number | null;
    try {
      code = await done;
    } catch {
      throw new LlmError('Could not start Claude Code. Is the `claude` command installed?');
    }
    if (req.signal?.aborted) return;
    if (failed) throw new LlmError(`Claude Code: ${failed}`);
    if (code !== 0) throw failure(stderr, `Claude Code exited with code ${code}.`);
  },

  async json(req: JsonRequest) {
    const child = start(
      [
        ...baseArgs(req.system, req.model),
        '--output-format',
        'json',
        '--json-schema',
        JSON.stringify(req.schema),
      ],
      req.prompt,
    );
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (c: Buffer) => (stdout += c.toString()));
    child.stderr.on('data', (c: Buffer) => (stderr += c.toString()));
    let code: number | null;
    try {
      code = await exited(child);
    } catch {
      throw new LlmError('Could not start Claude Code. Is the `claude` command installed?');
    }

    let result: Record<string, any> | undefined;
    try {
      result = JSON.parse(stdout);
    } catch {
      // handled below
    }
    if (!result) throw failure(stderr, `Claude Code exited with code ${code} and no result.`);
    if (result.is_error) throw new LlmError(`Claude Code: ${result.result ?? 'the request failed'}`);
    if (result.structured_output === undefined || result.structured_output === null)
      throw new LlmError('Claude Code returned no structured output.');
    return result.structured_output;
  },
};
