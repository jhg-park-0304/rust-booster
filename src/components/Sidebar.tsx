import { Check, Settings, X } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { lessonProgress } from '../progress.ts';
import { useApp } from '../state.tsx';

const PROVIDER_NAMES = { 'claude-code': 'Claude Code', 'anthropic-api': 'Anthropic API' } as const;

export function Sidebar({ onClose }: { onClose: () => void }) {
  const { t, curriculum, meta, locale, setLocale, setSettingsOpen } = useApp();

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

      <nav className="sidebar-nav" aria-label={t('menu')}>
        {curriculum?.chapters.map((chapter) => (
          <section key={chapter.id}>
            <h2>
              <span className="chapter-number">{chapter.number}</span>
              {chapter.title}
            </h2>
            <ul>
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
        ))}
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
