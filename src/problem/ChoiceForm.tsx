import { useState } from 'react';
import type { CompareProblem, DesignProblem } from '../../shared/types.ts';
import { CodeBlock } from '../components/CodeBlock.tsx';
import { InlineCode } from '../components/InlineCode.tsx';
import { Terminal } from '../components/Terminal.tsx';
import { useApp } from '../state.tsx';
import type { FormProps } from './ProblemView.tsx';

/** Compare and Design share one shape: pick an option, then justify it. */
export function ChoiceForm({ problem, step, busy, onSubmit }: FormProps<CompareProblem | DesignProblem>) {
  const { t } = useApp();
  const { answer } = step.state ?? {};
  const answered = answer?.kind === 'compare' || answer?.kind === 'design' ? answer : undefined;
  const best = step.reveal?.kind === 'compare' || step.reveal?.kind === 'design' ? step.reveal.best : undefined;
  const [choice, setChoice] = useState(answered?.choice ?? '');
  const [reason, setReason] = useState(answered?.reason ?? '');

  const options =
    problem.kind === 'compare'
      ? problem.variants.map((v) => ({ id: v.id, title: undefined as string | undefined, code: v.code }))
      : problem.options;

  return (
    <form
      className="answer"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ kind: problem.kind, choice, reason: reason.trim() });
      }}
    >
      <div className="options" data-layout={problem.kind} role="radiogroup" aria-label={t('choose')}>
        {options.map((option) => {
          const selected = choice === option.id;
          return (
            <div
              key={option.id}
              className="option"
              data-selected={selected || undefined}
              data-best={best === option.id || undefined}
            >
              <div className="option-head">
                <button
                  type="button"
                  role="radio"
                  className="option-pick"
                  aria-checked={selected}
                  disabled={!!answered}
                  onClick={() => setChoice(option.id)}
                >
                  <span className="option-id">{option.id}</span>
                  {option.title && (
                    <span className="option-title">
                      <InlineCode>{option.title}</InlineCode>
                    </span>
                  )}
                </button>
                <span className="option-flags">
                  {answered && selected && <span className="pill">{t('chosen')}</span>}
                  {best === option.id && (
                    <span className="pill" data-tone="ok">
                      {t('bestChoice')}
                    </span>
                  )}
                </span>
              </div>
              {option.code && <CodeBlock code={option.code} lineNumbers={problem.kind === 'compare'} />}
            </div>
          );
        })}
      </div>

      {problem.kind === 'compare' && problem.sample && (
        <Terminal label={`$ ${problem.sample.command}`}>{problem.sample.stdout}</Terminal>
      )}

      <label className="field">
        <span className="field-label">{t('whyThis')}</span>
        <textarea rows={5} value={reason} readOnly={!!answered} onChange={(e) => setReason(e.target.value)} />
        {!answered && <span className="field-hint">{t('whyThisHint')}</span>}
      </label>

      {!answered && (
        <button type="submit" className="button button-primary" disabled={busy || !choice || !reason.trim()}>
          {busy ? t('submitting') : t('submit')}
        </button>
      )}
    </form>
  );
}
