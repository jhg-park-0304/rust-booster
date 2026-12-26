import { Check, ChevronRight, Settings, X } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Link, NavLink, useMatch } from 'react-router-dom';
import { lessonProgress } from '../progress.ts';
import { useApp } from '../state.tsx';

const OPEN_KEY = 'rb.nav.open';

function storedOpen(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(OPEN_KEY) ?? '[]');
    return Array.isArray(saved) ? saved.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function storeOpen(open: Set<string>): void {
  try {
    localStorage.setItem(OPEN_KEY, JSON.stringify([...open]));
  } catch {
    // Private windows may refuse storage; the tree then resets on reload.
  }
}

const PROVIDER_NAMES = { 'claude-code': 'Claude Code', 'anthropic-api': 'Anthropic API' } as const;

export function Sidebar({ onClose }: { onClose: () => void }) {
  const { t, curriculum, meta, locale, setLocale, setSettingsOpen } = useApp();
  const lessonId = useMatch('/lesson/:lessonId/*')?.params.lessonId;
  const currentChapter = curriculum?.chapters.find((c) => c.lessons.some((l) => l.id === lessonId))?.id;
  const [open, setOpen] = useState(() => new Set(storedOpen()));

  useEffect(() => storeOpen(open), [open]);

  const toggle = (chapterId: string, to?: boolean) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (to ?? !next.has(chapterId)) next.add(chapterId);
      else next.delete(chapterId);
      return next;
    });

  // Moving to a lesson opens its chapter, so the current lesson is never hidden on arrival.
  const [seen, setSeen] = useState<string | undefined>(undefined);
  if (currentChapter !== seen) {
    setSeen(currentChapter);
    if (currentChapter) toggle(currentChapter, true);
  }

  // The current lesson may sit below the fold of a long tree; bring it into the list's view.
  // Only the list scrolls, so a closed drawer never moves the page.
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    const list = nav.current;
    const link = list?.querySelector('.lesson-link.active');
    if (!list || !link) return;
    const box = list.getBoundingClientRect();
    const at = link.getBoundingClientRect();
    if (at.top < box.top) list.scrollTop -= box.top - at.top + 8;
    else if (at.bottom > box.bottom) list.scrollTop += at.bottom - box.bottom + 8;
  }, [lessonId, currentChapter]);

  const onChapterKey = (event: KeyboardEvent, chapterId: string) => {
    if (event.key === 'ArrowRight' && !open.has(chapterId)) toggle(chapterId, true);
    else if (event.key === 'ArrowLeft' && open.has(chapterId)) toggle(chapterId, false);
    else return;
    event.preventDefault();
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-head">
        <Link to="/" className="brand">
          <img src="/icon.svg" alt="" width={26} height={26} />
          <span>Rust Booster</span>
        </Link>
        <button type="button" className="icon-button sidebar-close" onClick={onClose} aria-label={t('close')}>
          <X size={18} aria-hidden />
        </button>
      </div>

      <nav className="sidebar-nav" aria-label={t('menu')} ref={nav}>
        {curriculum?.chapters.map((chapter) => {
          const isOpen = open.has(chapter.id);
          const progress = chapter.lessons.map(lessonProgress);
          const done = progress.reduce((sum, p) => sum + p.done, 0);
          const total = progress.reduce((sum, p) => sum + p.total, 0);
          const listId = `nav-${chapter.id}`;
          return (
            <section key={chapter.id}>
              <h2>
                <button
                  type="button"
                  className="chapter-toggle"
                  aria-expanded={isOpen}
                  aria-controls={listId}
                  data-current={chapter.id === currentChapter || undefined}
                  onClick={() => toggle(chapter.id)}
                  onKeyDown={(event) => onChapterKey(event, chapter.id)}
                >
                  <ChevronRight className="chapter-twist" size={14} aria-hidden />
                  <span className="chapter-number">{chapter.number}</span>
                  <span className="chapter-title">{chapter.title}</span>
                  <span className="lesson-link-count" data-complete={done === total || undefined}>
                    {done === total ? <Check size={14} aria-hidden /> : null}
                    <span>
                      {done}/{total}
                    </span>
                  </span>
                </button>
              </h2>
              <ul id={listId} hidden={!isOpen}>
                {chapter.lessons.map((lesson) => {
                  const { done, total } = lessonProgress(lesson);
                  const complete = done === total;
                  return (
                    <li key={lesson.id}>
                      <NavLink to={`/lesson/${lesson.id}`} className="lesson-link">
                        <span className="lesson-link-section">{lesson.section}</span>
                        <span className="lesson-link-title">{lesson.title}</span>
                        <span className="lesson-link-count" data-complete={complete || undefined}>
                          {complete ? <Check size={14} aria-hidden /> : null}
                          <span>
                            {done}/{total}
                          </span>
                        </span>
                        <span className="lesson-link-bar" aria-hidden>
                          <span style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
                        </span>
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </nav>

      <div className="sidebar-foot">
        <button type="button" className="llm-chip" onClick={() => setSettingsOpen(true)}>
          <span className="dot" data-on={meta?.activeProvider ? '' : undefined} aria-hidden />
          {meta?.activeProvider
            ? t('llmConnected', { name: PROVIDER_NAMES[meta.activeProvider] })
            : t('llmNotConnected')}
        </button>
        <div className="sidebar-foot-row">
          <div className="segmented" role="group" aria-label={t('language')}>
            <button type="button" aria-pressed={locale === 'ko'} onClick={() => setLocale('ko')}>
              한국어
            </button>
            <button type="button" aria-pressed={locale === 'en'} onClick={() => setLocale('en')}>
              English
            </button>
          </div>
          <button type="button" className="icon-button" onClick={() => setSettingsOpen(true)} aria-label={t('settings')}>
            <Settings size={18} aria-hidden />
          </button>
        </div>
      </div>
    </aside>
  );
}
