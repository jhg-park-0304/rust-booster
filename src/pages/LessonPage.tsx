import { ArrowLeft, ArrowRight, BookOpen, MessageSquareText } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link, Navigate, NavLink, useNavigate, useParams } from 'react-router-dom';
import type { LessonView, ProblemStep, Status } from '../../shared/types.ts';
import { api } from '../api.ts';
import { Markdown } from '../components/Markdown.tsx';
import { TutorPanel, type TutorPhase } from '../components/TutorPanel.tsx';
import { kindKey } from '../i18n.ts';
import { ProblemView } from '../problem/ProblemView.tsx';
import { useApp } from '../state.tsx';
import { LoadState } from './HomePage.tsx';

type Step = { id: string; type: 'card' } | { id: string; type: 'problem'; data: ProblemStep };

const CARD = 'card';

function cardSeen(lessonId: string): boolean {
  try {
    return localStorage.getItem(`rb.card.${lessonId}`) === '1';
  } catch {
    return false;
  }
}

function markCardSeen(lessonId: string): void {
  try {
    localStorage.setItem(`rb.card.${lessonId}`, '1');
  } catch {
    // Without storage the lesson simply reopens on the card next time.
  }
}

/** A step counts as open until its answer key has been shown. */
const isOpen = (s: ProblemStep) => !s.state || !s.reveal;

function resumeStep(lesson: LessonView): string {
  const probe = lesson.probes.find(isOpen);
  if (probe) return probe.problem.id;
  if (!cardSeen(lesson.id)) return CARD;
  return lesson.problems.find(isOpen)?.problem.id ?? CARD;
}

function markOf(step: ProblemStep): Status | 'pending' | undefined {
  if (!step.state) return undefined;
  if (step.state.result.status === null) return 'pending';
  // A fix that has not passed yet is still in progress, not a wrong answer.
  if (!step.reveal) return undefined;
  return step.state.result.status;
}

export function LessonPage() {
  const { lessonId = '', stepId } = useParams();
  const navigate = useNavigate();
  const { t, locale, refreshCurriculum, tutorOpen, setTutorOpen, tutorWidth } = useApp();
  const [loaded, setLoaded] = useState<LessonView | null>(null);
  // Right after moving to another lesson the previous one is still loaded.
  // Using it would send the learner back to it.
  const lesson = loaded?.id === lessonId ? loaded : null;
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let live = true;
    setError(null);
    api
      .lesson(lessonId, locale)
      .then((next) => live && setLoaded(next))
      .catch((err: Error) => live && setError(err.message));
    return () => {
      live = false;
    };
  }, [lessonId, locale, attempt]);

  const steps = useMemo<Step[]>(() => {
    if (!lesson) return [];
    const problem = (data: ProblemStep): Step => ({ id: data.problem.id, type: 'problem', data });
    return [...lesson.probes.map(problem), { id: CARD, type: 'card' }, ...lesson.problems.map(problem)];
  }, [lesson]);

  const index = steps.findIndex((s) => s.id === stepId);
  const step = steps[index];

  useEffect(() => {
    if (step?.type === 'card' && lesson) markCardSeen(lesson.id);
    top.current?.scrollIntoView({ block: 'start' });
  }, [step?.id, step?.type, lesson?.id]);

  if (!lesson) return <LoadState error={error} onRetry={() => setAttempt((n) => n + 1)} />;
  if (!step) return <Navigate to={`/lesson/${lesson.id}/${resumeStep(lesson)}`} replace />;

  const go = (id: string) => navigate(`/lesson/${lesson.id}/${id}`);
  const prev = steps[index - 1];
  const next = steps[index + 1];

  const update = (nextStep: ProblemStep) => {
    const swap = (list: ProblemStep[]) => list.map((s) => (s.problem.id === nextStep.problem.id ? nextStep : s));
    // An answer can arrive after the learner has moved on to another lesson.
    setLoaded((current) =>
      current?.id === lesson.id
        ? { ...current, probes: swap(current.probes), problems: swap(current.problems) }
        : current,
    );
    void refreshCurriculum();
  };

  const phase: TutorPhase = step.type === 'card' ? 'card' : isOpen(step.data) ? 'before' : 'after';
  const contextLabel =
    step.type === 'card' ? `${lesson.title} · ${t('tutorContextCard')}` : `${lesson.title} · ${step.data.problem.title}`;
  const allDone = lesson.problems.every((s) => !isOpen(s));
  let problemNumber = 0;

  // A file tree beside the code needs more room than a single code block.
  const wide =
    step.type === 'problem' && (step.data.problem.kind === 'locate' || 'files' in step.data.problem && !!step.data.problem.files);

  return (
    <div
      className="workspace"
      data-tutor={tutorOpen ? 'open' : 'closed'}
      style={tutorWidth === null ? undefined : ({ '--tutor-w': `${tutorWidth}px` } as CSSProperties)}
    >
      <main className="page lesson" data-wide={wide ? '' : undefined}>
        <div ref={top} />
        <header className="lesson-head">
          <div>
            <p className="eyebrow">{lesson.chapterTitle}</p>
            <h1>{lesson.title}</h1>
          </div>
          <div className="lesson-head-actions">
            <a className="button button-quiet" href={lesson.book.url} target="_blank" rel="noreferrer noopener">
              <BookOpen size={15} aria-hidden />
              {t('bookSection', { section: lesson.book.section })}
            </a>
            {!tutorOpen && (
              <button type="button" className="button" onClick={() => setTutorOpen(true)}>
                <MessageSquareText size={15} aria-hidden />
                {t('tutor')}
              </button>
            )}
          </div>
        </header>

        <nav className="steps" aria-label={t('steps')}>
          <ol>
            {steps.map((s) => {
              if (s.type === 'card')
                return (
                  <li key={s.id}>
                    <NavLink to={`/lesson/${lesson.id}/${s.id}`} className="step step-card">
                      {t('card')}
                    </NavLink>
                  </li>
                );
              const { problem } = s.data;
              const mark = markOf(s.data);
              const label = problem.probe ? t('warmup') : `${++problemNumber}`;
              return (
                <li key={s.id}>
                  <NavLink
                    to={`/lesson/${lesson.id}/${s.id}`}
                    className="step"
                    data-mark={mark}
                    data-probe={problem.probe || undefined}
                    title={problem.title}
                  >
                    <span className="step-label">{label}</span>
                    <span className="step-kind">{t(kindKey(problem.kind))}</span>
                    {mark && <span className="sr-only">{t(mark === 'pending' ? 'grading' : mark)}</span>}
                  </NavLink>
                </li>
              );
            })}
          </ol>
        </nav>

        {step.type === 'card' ? (
          <article className="card-view">
            <Markdown>{lesson.card}</Markdown>
            {lesson.contrast && (
              <aside className="contrast">
                <h2>{t('fromPython')}</h2>
                <Markdown>{lesson.contrast.body}</Markdown>
              </aside>
            )}
          </article>
        ) : (
          <ProblemView key={step.id} step={step.data} onUpdate={update} />
        )}

        <footer className="step-nav">
          {prev ? (
            <button type="button" className="button button-quiet" onClick={() => go(prev.id)}>
              <ArrowLeft size={15} aria-hidden />
              {t('previous')}
            </button>
          ) : (
            <span />
          )}
          {next ? (
            <button
              type="button"
              className={`button${step.type === 'card' || !isOpen(step.data) ? ' button-primary' : ''}`}
              onClick={() => go(next.id)}
            >
              {step.type === 'card' ? t('cardDone') : t('next')}
              <ArrowRight size={15} aria-hidden />
            </button>
          ) : (
            <div className="step-nav-end">
              {allDone && <p>{t('lessonComplete')}</p>}
              <Link
                className={`button${allDone ? ' button-primary' : ''}`}
                to={lesson.next ? `/lesson/${lesson.next.id}` : '/'}
              >
                {lesson.next ? t('nextLesson', { title: lesson.next.title }) : t('backHome')}
                <ArrowRight size={15} aria-hidden />
              </Link>
            </div>
          )}
        </footer>
      </main>

      {tutorOpen && (
        <TutorPanel
          lessonId={lesson.id}
          problemId={step.type === 'problem' ? step.id : undefined}
          contextLabel={contextLabel}
          phase={phase}
        />
      )}
    </div>
  );
}
