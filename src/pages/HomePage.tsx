import { ArrowRight, Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { StringKey } from '../i18n.ts';
import { hasStarted, lessonProgress, resumeLesson } from '../progress.ts';
import { useApp } from '../state.tsx';

const STAGES: { n: number; name: string; key: StringKey }[] = [
  { n: 1, name: 'Trace', key: 'stage1' },
  { n: 2, name: 'Compile?', key: 'stage2' },
  { n: 3, name: 'Panic?', key: 'stage3' },
  { n: 4, name: 'Compare', key: 'stage4' },
  { n: 5, name: 'Review', key: 'stage5' },
  { n: 6, name: 'Design', key: 'stage6' },
];

export function LoadState({ error, onRetry }: { error: string | null; onRetry: () => void }) {
  const { t } = useApp();
  if (!error)
    return (
      <div className="load-state" role="status">
        <span className="spinner" aria-hidden />
        {t('loading')}
      </div>
    );
  return (
    <div className="load-state" role="alert">
      <p className="load-state-title">{t('somethingWrong')}</p>
      <p>{error === 'offline' ? t('offline') : error}</p>
      <button type="button" className="button" onClick={onRetry}>
        {t('retry')}
      </button>
    </div>
  );
}

export function HomePage() {
  const { t, curriculum, loadError, refreshCurriculum } = useApp();
  if (!curriculum) return <LoadState error={loadError} onRetry={refreshCurriculum} />;

  const resume = resumeLesson(curriculum);
  const started = hasStarted(curriculum);

  return (
    <main className="page home">
      <header className="hero">
        <p className="eyebrow">Rust Booster</p>
        <h1>{t('homeTitle')}</h1>
        <p className="lead">{t('homeLead')}</p>
        {resume && (
          <Link to={`/lesson/${resume.id}`} className="button button-primary button-large">
            {started ? t('continue') : t('start')}
            <span className="button-sub">{resume.title}</span>
            <ArrowRight size={16} aria-hidden />
          </Link>
        )}
      </header>

      <section className="home-section" aria-labelledby="how">
        <h2 id="how">{t('howItWorks')}</h2>
        <ol className="how">
          <li>
            <span className="how-step">1</span>
            <h3>{t('howProbe')}</h3>
            <p>{t('howProbeBody')}</p>
          </li>
          <li>
            <span className="how-step">2</span>
            <h3>{t('howCard')}</h3>
            <p>{t('howCardBody')}</p>
          </li>
          <li>
            <span className="how-step">3</span>
            <h3>{t('howDrill')}</h3>
            <p>{t('howDrillBody')}</p>
          </li>
        </ol>
      </section>

      {curriculum.chapters.map((chapter) => (
        <section key={chapter.id} className="home-section" aria-labelledby={`chapter-${chapter.id}`}>
          <h2 id={`chapter-${chapter.id}`}>
            <span className="chapter-number">{chapter.number}</span>
            {chapter.title}
          </h2>
          <p className="section-lead">{chapter.summary}</p>
          <ul className="lesson-list">
            {chapter.lessons.map((lesson) => {
              const { done, total } = lessonProgress(lesson);
              const complete = done === total;
              return (
                <li key={lesson.id}>
                  <Link to={`/lesson/${lesson.id}`} className="lesson-row">
                    <span className="lesson-row-section">{lesson.section}</span>
                    <span className="lesson-row-main">
                      <span className="lesson-row-title">
                        {lesson.title}
                        {lesson.kind === 'lab' && <span className="pill">{t('lessonKindLab')}</span>}
                      </span>
                      <span className="lesson-row-stages">
                        {[...new Set(lesson.problems.filter((p) => !p.probe).map((p) => p.stage))]
                          .sort()
                          .map((stage) => STAGES[stage - 1].name)
                          .join(' · ')}
                      </span>
                    </span>
                    <span className="lesson-row-progress" data-complete={complete || undefined}>
                      {complete && <Check size={14} aria-hidden />}
                      {t('problemsDone', { done, total })}
                    </span>
                    <ArrowRight size={16} className="lesson-row-arrow" aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      <section className="home-section" aria-labelledby="stages">
        <h2 id="stages">{t('stages')}</h2>
        <ol className="stage-list">
          {STAGES.map((stage) => (
            <li key={stage.n}>
              <span className="stage-badge" data-stage={stage.n}>
                {stage.n}
              </span>
              <span className="stage-name">{stage.name}</span>
              <span className="stage-desc">{t(stage.key)}</span>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
