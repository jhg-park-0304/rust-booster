import { ArrowUp, PanelRightClose, Square, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { TutorMessage } from '../../shared/types.ts';
import { ApiError, streamTutor } from '../api.ts';
import type { StringKey } from '../i18n.ts';
import { useApp } from '../state.tsx';
import { Markdown } from './Markdown.tsx';
import { TutorResizer } from './TutorResizer.tsx';

export type TutorPhase = 'card' | 'before' | 'after';

interface Props {
  lessonId: string;
  problemId?: string;
  /** What the learner is looking at, shown above the conversation. */
  contextLabel: string;
  phase: TutorPhase;
}

const SUGGESTIONS: Record<TutorPhase, StringKey[]> = {
  card: ['ask_card_1', 'ask_card_2', 'ask_card_3'],
  before: ['ask_before_1', 'ask_before_2', 'ask_before_3'],
  after: ['ask_after_1', 'ask_after_2', 'ask_after_3'],
};

const MAX_TURNS = 24;

export function TutorPanel({ lessonId, problemId, contextLabel, phase }: Props) {
  const { t, locale, meta, thread, setThread, setTutorOpen, setSettingsOpen } = useApp();
  const key = `${lessonId}:${problemId ?? 'card'}`;
  const messages = thread(key);
  const [draft, setDraft] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  const log = useRef<HTMLDivElement>(null);
  const pinned = useRef(true);

  // Moving to another screen ends any reply still streaming for this one.
  useEffect(() => {
    setError(null);
    setDraft('');
    pinned.current = true;
    return () => abort.current?.abort();
  }, [key]);

  useEffect(() => {
    const el = log.current;
    if (el && pinned.current) el.scrollTop = el.scrollHeight;
  }, [messages]);

  const send = async (text: string) => {
    const content = text.trim();
    if (!content || streaming) return;
    const history: TutorMessage[] = [...messages, { role: 'user', content }];
    setDraft('');
    setError(null);
    setStreaming(true);
    pinned.current = true;
    setThread(key, [...history, { role: 'assistant', content: '' }]);

    const controller = new AbortController();
    abort.current = controller;
    let reply = '';
    try {
      await streamTutor(
        { locale, lessonId, problemId, messages: history.slice(-MAX_TURNS) },
        (delta) => {
          reply += delta;
          setThread(key, [...history, { role: 'assistant', content: reply }]);
        },
        controller.signal,
      );
    } catch (err) {
      setError(err instanceof ApiError && err.message === 'offline' ? t('offline') : (err as Error).message);
    } finally {
      // Keep whatever arrived; drop the placeholder if nothing did.
      setThread(key, reply ? [...history, { role: 'assistant', content: reply }] : history);
      setStreaming(false);
      abort.current = null;
    }
  };

  const connected = meta ? meta.activeProvider !== null : true;

  return (
    <aside className="tutor" aria-label={t('tutor')}>
      <TutorResizer />
      <header className="tutor-head">
        <div>
          <h2>{t('tutor')}</h2>
          <p className="tutor-context" title={contextLabel}>
            {contextLabel}
          </p>
        </div>
        <div className="tutor-head-actions">
          {messages.length > 0 && !streaming && (
            <button type="button" className="icon-button" onClick={() => setThread(key, [])} aria-label={t('tutorClear')}>
              <Trash2 size={16} aria-hidden />
            </button>
          )}
          <button type="button" className="icon-button" onClick={() => setTutorOpen(false)} aria-label={t('tutorClose')}>
            <PanelRightClose size={18} aria-hidden />
          </button>
        </div>
      </header>

      <div
        className="tutor-log"
        ref={log}
        onScroll={(e) => {
          const el = e.currentTarget;
          pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
        }}
      >
        {!connected ? (
          <div className="tutor-empty">
            <p className="tutor-empty-title">{t('tutorNoProvider')}</p>
            <p>{t('tutorNoProviderBody')}</p>
            <button type="button" className="button" onClick={() => setSettingsOpen(true)}>
              {t('openSettings')}
            </button>
          </div>
        ) : messages.length === 0 ? (
          <div className="tutor-empty">
            <p>{t('tutorEmpty')}</p>
            {phase === 'before' && <p className="tutor-note">{t('tutorHintsOnly')}</p>}
            <div className="tutor-suggestions">
              {SUGGESTIONS[phase].map((s) => (
                <button key={s} type="button" className="suggestion" onClick={() => send(t(s))}>
                  {t(s)}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m, i) => (
            <div key={i} className="msg" data-role={m.role}>
              {m.role === 'user' ? (
                <p>{m.content}</p>
              ) : m.content ? (
                <Markdown>{m.content}</Markdown>
              ) : (
                <span className="typing" aria-label={t('loading')}>
                  <i />
                  <i />
                  <i />
                </span>
              )}
            </div>
          ))
        )}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
      </div>

      <form
        className="tutor-form"
        onSubmit={(e) => {
          e.preventDefault();
          void send(draft);
        }}
      >
        <textarea
          value={draft}
          rows={1}
          placeholder={t('tutorPlaceholder')}
          aria-label={t('tutorPlaceholder')}
          disabled={!connected}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              void send(draft);
            }
          }}
        />
        {streaming ? (
          <button type="button" className="send" onClick={() => abort.current?.abort()} aria-label={t('tutorStop')}>
            <Square size={14} aria-hidden />
          </button>
        ) : (
          <button type="submit" className="send" disabled={!draft.trim() || !connected} aria-label={t('tutorSend')}>
            <ArrowUp size={16} aria-hidden />
          </button>
        )}
      </form>
    </aside>
  );
}
