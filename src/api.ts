import type {
  Answer,
  CurriculumView,
  LessonView,
  Locale,
  Meta,
  ProblemState,
  RepoFile,
  RunRequest,
  RustRun,
  Settings,
  SubmitResponse,
  TutorRequest,
} from '../shared/types.ts';

export class ApiError extends Error {}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError('offline');
  }
  const data = (await res.json().catch(() => null)) as { error?: string } | null;
  if (!res.ok) throw new ApiError(data?.error ?? `HTTP ${res.status}`);
  return data as T;
}

export const api = {
  meta: (refresh = false) => request<Meta>('GET', `/meta${refresh ? '?refresh=1' : ''}`),
  saveSettings: (settings: Settings) => request<Meta>('PUT', '/settings', settings),
  curriculum: (locale: Locale) => request<CurriculumView>('GET', `/curriculum?locale=${locale}`),
  lesson: (id: string, locale: Locale) =>
    request<LessonView>('GET', `/lessons/${encodeURIComponent(id)}?locale=${locale}`),
  submit: (id: string, locale: Locale, answer: Answer) =>
    request<SubmitResponse>('POST', `/problems/${id}/submit`, { locale, answer }),
  grade: (id: string, locale: Locale) =>
    request<{ state: ProblemState }>('POST', `/problems/${id}/grade`, { locale }),
  selfAssess: (id: string, hits: string[]) =>
    request<{ state: ProblemState }>('POST', `/problems/${id}/self-assess`, { hits }),
  reasonFeedback: (id: string, locale: Locale) =>
    request<{ state: ProblemState }>('POST', `/problems/${id}/reason-feedback`, { locale }),
  reset: (id: string) => request<{ ok: true }>('POST', `/problems/${id}/reset`, {}),
  run: (problem: string, code: string, test = false, command?: RunRequest['command']) =>
    request<RustRun>('POST', '/run', { problem, code, test, command }),
  repoFile: (repo: string, path: string, problemId: string) =>
    request<RepoFile>(
      'GET',
      `/repos/${encodeURIComponent(repo)}/file?path=${encodeURIComponent(path)}&problem=${encodeURIComponent(problemId)}`,
    ),
};

/** Streams a tutor reply, calling `onDelta` for each piece of text. */
export async function streamTutor(
  req: TutorRequest,
  onDelta: (text: string) => void,
  signal: AbortSignal,
): Promise<void> {
  let res: Response;
  try {
    res = await fetch('/api/tutor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req),
      signal,
    });
  } catch (err) {
    if (signal.aborted) return;
    throw new ApiError(err instanceof Error ? err.message : 'offline');
  }
  if (!res.ok || !res.body) {
    const data = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new ApiError(data?.error ?? `HTTP ${res.status}`);
  }

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += value;
      let cut: number;
      while ((cut = buffer.indexOf('\n\n')) !== -1) {
        const frame = buffer.slice(0, cut);
        buffer = buffer.slice(cut + 2);
        let event = 'message';
        let data = '';
        for (const line of frame.split('\n')) {
          if (line.startsWith('event:')) event = line.slice(6).trim();
          else if (line.startsWith('data:')) data += line.slice(5).trim();
        }
        if (event === 'delta') onDelta(JSON.parse(data) as string);
        else if (event === 'error') throw new ApiError(JSON.parse(data) as string);
      }
    }
  } catch (err) {
    if (signal.aborted) return;
    throw err;
  }
}
