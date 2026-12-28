import { Check, CircleAlert, ListChecks, LoaderCircle, RotateCcw, X } from 'lucide-react';
import type { ReactNode } from 'react';
import type { FileLine, ProblemStep, Status } from '../../shared/types.ts';
import { RUBRIC_KINDS } from '../../shared/types.ts';
import { CodeBlock } from '../components/CodeBlock.tsx';
import { Markdown } from '../components/Markdown.tsx';
import { Terminal } from '../components/Terminal.tsx';
import type { Translate } from '../i18n.ts';
import { useApp } from '../state.tsx';
import { hopText } from './LocateForm.tsx';
import { ReasonFeedback } from './ReasonFeedback.tsx';
import { RubricGrade } from './RubricGrade.tsx';
import { RunView } from './RunView.tsx';
import { Sandbox } from './Sandbox.tsx';

interface Props {
  step: ProblemStep;
  onUpdate: (next: ProblemStep) => void;
  onReset: () => void;
  /** Opens a place in the repository browser of a locate problem. */
  onOpenPlace?: (at: FileLine) => void;
}

/** One sentence under the verdict that says what exactly was right or wrong. */
function verdictDetail(step: ProblemStep, t: Translate, selfGraded: boolean): string | undefined {
  const { state, reveal, problem } = step;
  if (!state || !reveal) return undefined;
  const { detail, status } = state.result;

  if (detail.kind === 'compile' && reveal.kind === 'compile') {
    if (!detail.verdictCorrect) return t(reveal.compiles ? 'compileVerdictWrongCompiles' : 'compileVerdictWrongFails');
    const place = (file: string | undefined, line: number | undefined) =>
      file ? t('fileLineRef', { file, line: line ?? '' }) : t('lineRef', { lines: line ?? '' });
    const primary = place(reveal.primaryFile, reveal.primaryLine);
    if (detail.line === 'related' && state.answer.kind === 'compile')
      return t('compileLineRelated', { primary, picked: place(state.answer.file, state.answer.line) });
    if (detail.line === 'wrong') return t('compileLineWrong', { primary });
  }
  if (detail.kind === 'locate' && reveal.kind === 'locate') {
    if (!detail.fileCorrect) {
      const picked = state.answer.kind === 'locate' ? `${state.answer.file}:${state.answer.line}` : '';
      return t('locateWrong', { picked, file: reveal.file, line: reveal.line });
    }
    if (!detail.lineCorrect) return t('locateFileRight', { line: reveal.line });
  }
  if ((detail.kind === 'compare' || detail.kind === 'design') && 'best' in reveal) {
    if (!detail.choiceCorrect) return t('choiceWrong', { best: reveal.best });
    if (status === null) return t(selfGraded ? 'choiceRightSelf' : 'choiceRightGrading');
  }
  if (detail.kind === 'review' && status === null) return t(selfGraded ? 'reviewSelf' : 'gradingReview');
  if (detail.kind === 'cli' && status !== 'correct') {
    const exitPart = problem.kind === 'cli' && problem.asksEnds ? t('cliEndPart') : 'exit code';
    const wrong = [!detail.stdout && 'stdout', !detail.stderr && 'stderr', !detail.exit && exitPart].filter(Boolean);
    return t('cliWrong', { parts: wrong.join(', ') });
  }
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

export function ResultPanel({ step, onUpdate, onReset, onOpenPlace }: Props) {
  const { t, meta } = useApp();
  const { problem, state, reveal } = step;
  if (!state || !reveal) return null;

  const tone = state.result.status ?? 'grading';
  // With no LLM connected, an ungraded answer waits for the learner, not for a grader.
  const selfGraded = tone === 'grading' && meta?.activeProvider === null;
  const detail = verdictDetail(step, t, selfGraded);
  const answer = state.answer;

  // The sandbox runs one file, so crates of several files do not get one.
  let sandboxCode: string | undefined;
  // Code written to be run with `cargo test` has no `main` to run.
  const sandboxTests =
    problem.kind === 'tests' ||
    ((problem.kind === 'compile' || problem.kind === 'fix' || problem.kind === 'compare') && problem.test === true);
  if ((problem.kind === 'trace' || problem.kind === 'compile' || problem.kind === 'tests') && !problem.files)
    sandboxCode = problem.code;
  else if (problem.kind === 'cli' && !problem.files) sandboxCode = problem.code;
  else if (problem.kind === 'panic') sandboxCode = problem.code.replace('INPUT', problem.cases[0].input);
  else if (problem.kind === 'fix' && answer.kind === 'fix' && !problem.files) sandboxCode = answer.code;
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

      {reveal.kind === 'locate' && (
        <div className="result-block">
          <h3>{t('routeTitle')}</h3>
          <p className="muted">{t('routeLead')}</p>
          <ol className="route">
            {reveal.route.map((hop, i) => (
              <li key={i} data-step={hop.step}>
                <button type="button" className="route-place" onClick={() => onOpenPlace?.(hop)}>
                  {hop.file}:{hop.line}
                </button>
                <code className="route-code">{hop.text}</code>
                <span className="route-note">{hopText(hop, t)}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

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

      {reveal.kind === 'tests' && problem.kind === 'tests' && (
        <Terminal label={`$ ${problem.command}`}>{reveal.output}</Terminal>
      )}

      {reveal.kind === 'cli' && problem.kind === 'cli' && (
        <div className="result-block">
          <h3>{t('cliActual')}</h3>
          <RunView
            command={problem.command}
            stdout={reveal.stdout}
            stderr={reveal.stderr}
            exit={reveal.exit}
            redirect={problem.redirect}
          />
        </div>
      )}

      {reveal.kind === 'fix' && (
        <div className="result-block">
          <h3>{problem.kind === 'fix' && problem.edit ? `${t('referenceSolution')}: ${problem.edit}` : t('referenceSolution')}</h3>
          <CodeBlock code={reveal.solution} />
        </div>
      )}

      {RUBRIC_KINDS.includes(problem.kind) && <RubricGrade step={step} onUpdate={onUpdate} />}

      {(answer.kind === 'compile' || answer.kind === 'panic' || answer.kind === 'tests' || answer.kind === 'cli') &&
        answer.reason && (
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

      {sandboxCode && (
        <Sandbox
          key={sandboxCode}
          problem={problem.id}
          code={sandboxCode}
          test={sandboxTests}
          command={problem.kind === 'cli' ? { args: problem.args, env: problem.env, release: problem.release } : undefined}
        />
      )}

      <div className="result-actions">
        <button type="button" className="button button-quiet" onClick={onReset}>
          <RotateCcw size={14} aria-hidden />
          {t('tryAgain')}
        </button>
      </div>
    </section>
  );
}
