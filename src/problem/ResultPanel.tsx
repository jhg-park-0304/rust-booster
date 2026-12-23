import { Check, CircleAlert, ListChecks, LoaderCircle, RotateCcw, X } from 'lucide-react';
import type { ReactNode } from 'react';
import type { ProblemStep, Status } from '../../shared/types.ts';
import { RUBRIC_KINDS } from '../../shared/types.ts';
import { CodeBlock } from '../components/CodeBlock.tsx';
import { Markdown } from '../components/Markdown.tsx';
import { Terminal } from '../components/Terminal.tsx';
import type { Translate } from '../i18n.ts';
import { useApp } from '../state.tsx';
import { ReasonFeedback } from './ReasonFeedback.tsx';
import { RubricGrade } from './RubricGrade.tsx';
import { Sandbox } from './Sandbox.tsx';

interface Props {
  step: ProblemStep;
  onUpdate: (next: ProblemStep) => void;
  onReset: () => void;
}

/** One sentence under the verdict that says what exactly was right or wrong. */
function verdictDetail(step: ProblemStep, t: Translate, selfGraded: boolean): string | undefined {
  const { state, reveal, problem } = step;
  if (!state || !reveal) return undefined;
  const { detail, status } = state.result;

  if (detail.kind === 'compile' && reveal.kind === 'compile') {
    if (!detail.verdictCorrect) return t(reveal.compiles ? 'compileVerdictWrongCompiles' : 'compileVerdictWrongFails');
    const picked = state.answer.kind === 'compile' ? state.answer.line : undefined;
    if (detail.line === 'related')
      return t('compileLineRelated', { primary: reveal.primaryLine ?? '', picked: picked ?? '' });
    if (detail.line === 'wrong') return t('compileLineWrong', { primary: reveal.primaryLine ?? '' });
  }
  if ((detail.kind === 'compare' || detail.kind === 'design') && 'best' in reveal) {
    if (!detail.choiceCorrect) return t('choiceWrong', { best: reveal.best });
    if (status === null) return t(selfGraded ? 'choiceRightSelf' : 'choiceRightGrading');
  }
  if (detail.kind === 'review' && status === null) return t(selfGraded ? 'reviewSelf' : 'gradingReview');
  if (detail.kind === 'fix' && status === 'correct') return t('fixPassed');
  if (problem.probe && status !== 'correct' && status !== null) return t('probeWrong');
  return undefined;
}

const ICONS: Record<Status | 'grading', ReactNode> = {
  correct: <Check size={18} aria-hidden />,
  partial: <CircleAlert size={18} aria-hidden />,
  incorrect: <X size={18} aria-hidden />,
  grading: <LoaderCircle size={18} aria-hidden data-spin />,
};

export function ResultPanel({ step, onUpdate, onReset }: Props) {
  const { t, meta } = useApp();
  const { problem, state, reveal } = step;
  if (!state || !reveal) return null;

  const tone = state.result.status ?? 'grading';
  // With no LLM connected, an ungraded answer waits for the learner, not for a grader.
  const selfGraded = tone === 'grading' && meta?.activeProvider === null;
  const detail = verdictDetail(step, t, selfGraded);
  const answer = state.answer;

  let sandboxCode: string | undefined;
  if (problem.kind === 'trace' || problem.kind === 'compile') sandboxCode = problem.code;
  else if (problem.kind === 'panic') sandboxCode = problem.code.replace('INPUT', problem.cases[0].input);
  else if (problem.kind === 'fix' && answer.kind === 'fix') sandboxCode = answer.code;
  else if (problem.kind === 'compare' && answer.kind === 'compare')
    sandboxCode = problem.variants.find((v) => v.id === answer.choice)?.code;

  return (
    <section className="result" aria-live="polite">
      <div className="verdict" data-tone={tone}>
        <span className="verdict-icon">{selfGraded ? <ListChecks size={18} aria-hidden /> : ICONS[tone]}</span>
        <div>
          <p className="verdict-title">{t(selfGraded ? 'awaitingSelf' : tone)}</p>
          {detail && <p className="verdict-detail">{detail}</p>}
        </div>
      </div>

      {reveal.kind === 'trace' && <Terminal label={t('actualOutput')}>{reveal.stdout}</Terminal>}

      {reveal.kind === 'compile' &&
        (reveal.compiles ? (
          <Terminal label={`${t('rustcSays')}: ${t('compilesAndPrints')}`} tone="ok">
            {reveal.stdout}
          </Terminal>
        ) : (
          <Terminal label={t('rustcSays')} tone="error">
            {reveal.rendered}
          </Terminal>
        ))}

      {reveal.kind === 'fix' && (
        <div className="result-block">
          <h3>{t('referenceSolution')}</h3>
          <CodeBlock code={reveal.solution} />
        </div>
      )}

      {RUBRIC_KINDS.includes(problem.kind) && <RubricGrade step={step} onUpdate={onUpdate} />}

      {(answer.kind === 'compile' || answer.kind === 'panic') && answer.reason && (
        <ReasonFeedback step={step} onUpdate={onUpdate} />
      )}

      {reveal.kind === 'review' && reveal.improved && (
        <div className="result-block">
          <h3>{t('improved')}</h3>
          <CodeBlock code={reveal.improved.code} />
          <Markdown>{reveal.improved.note}</Markdown>
        </div>
      )}

      <div className="result-block explain">
        <h3>{t('explanation')}</h3>
        <Markdown>{reveal.explain}</Markdown>
      </div>

      {sandboxCode && <Sandbox key={sandboxCode} code={sandboxCode} />}

      <div className="result-actions">
        <button type="button" className="button button-quiet" onClick={onReset}>
          <RotateCcw size={14} aria-hidden />
          {t('tryAgain')}
        </button>
      </div>
    </section>
  );
}
