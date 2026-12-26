import { useRef, useState } from 'react';
import type { Answer, FileLine, ProblemStep } from '../../shared/types.ts';
import { api } from '../api.ts';
import { Markdown } from '../components/Markdown.tsx';
import { kindKey } from '../i18n.ts';
import { useApp } from '../state.tsx';
import { ChoiceForm } from './ChoiceForm.tsx';
import { CliForm } from './CliForm.tsx';
import { CompileForm } from './CompileForm.tsx';
import { FixForm } from './FixForm.tsx';
import { LocateForm } from './LocateForm.tsx';
import { PanicForm } from './PanicForm.tsx';
import { ResultPanel } from './ResultPanel.tsx';
import { ReviewForm } from './ReviewForm.tsx';
import { TestsForm } from './TestsForm.tsx';
import { TraceForm } from './TraceForm.tsx';

interface Props {
  step: ProblemStep;
  onUpdate: (next: ProblemStep) => void;
}

export interface FormProps<P> {
  problem: P;
  step: ProblemStep;
  busy: boolean;
  onSubmit: (answer: Answer) => void;
}

export function ProblemView({ step, onUpdate }: Props) {
  const { t, locale } = useApp();
  const { problem, state, reveal } = step;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // A place the result panel asks the repository browser above it to open.
  const [jump, setJump] = useState<FileLine & { seq: number }>();
  const bodyRef = useRef<HTMLDivElement>(null);

  const openInBrowser = (at: FileLine) => {
    setJump((prev) => ({ ...at, seq: (prev?.seq ?? 0) + 1 }));
    bodyRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };

  const fail = (err: unknown) => {
    const message = err instanceof Error ? err.message : String(err);
    setError(message === 'offline' ? t('offline') : message);
  };

  const submit = async (answer: Answer) => {
    setBusy(true);
    setError(null);
    try {
      const res = await api.submit(problem.id, locale, answer);
      onUpdate({ problem, state: res.state, reveal: res.reveal });
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const reset = async () => {
    setError(null);
    try {
      await api.reset(problem.id);
      onUpdate({ problem });
    } catch (err) {
      fail(err);
    }
  };

  const form = { step, busy, onSubmit: submit };

  return (
    <article className="problem">
      <header className="problem-head">
        <div className="problem-tags">
          <span className="stage-badge" data-stage={problem.stage}>
            {problem.stage}
          </span>
          <span className="problem-kind">{t(kindKey(problem.kind))}</span>
          {problem.probe && <span className="pill">{t('warmup')}</span>}
        </div>
        <h2>{problem.title}</h2>
      </header>

      {problem.probe && !state && <p className="probe-note">{t('probeNote')}</p>}
      <Markdown className="prompt">{problem.prompt}</Markdown>
      {problem.notes && (
        <details className="notes" open>
          <summary>{t('syntaxNotes')}</summary>
          <Markdown>{problem.notes}</Markdown>
        </details>
      )}

      {/* Re-mount the form after "try again" so its inputs start empty. */}
      <div key={state ? 'answered' : 'open'} className="problem-body" ref={bodyRef}>
        {problem.kind === 'trace' && <TraceForm problem={problem} {...form} />}
        {problem.kind === 'locate' && <LocateForm problem={problem} jump={jump} {...form} />}
        {problem.kind === 'compile' && <CompileForm problem={problem} {...form} />}
        {problem.kind === 'fix' && <FixForm problem={problem} {...form} />}
        {problem.kind === 'tests' && <TestsForm problem={problem} {...form} />}
        {problem.kind === 'cli' && <CliForm problem={problem} {...form} />}
        {problem.kind === 'panic' && <PanicForm problem={problem} {...form} />}
        {(problem.kind === 'compare' || problem.kind === 'design') && <ChoiceForm problem={problem} {...form} />}
        {problem.kind === 'review' && <ReviewForm problem={problem} {...form} />}
      </div>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      {state && reveal && <ResultPanel step={step} onUpdate={onUpdate} onReset={reset} onOpenPlace={openInBrowser} />}
    </article>
  );
}
