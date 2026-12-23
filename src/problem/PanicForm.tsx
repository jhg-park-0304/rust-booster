import { Check, X } from 'lucide-react';
import { useState } from 'react';
import type { PanicProblem } from '../../shared/types.ts';
import { CodeBlock } from '../components/CodeBlock.tsx';
import { useApp } from '../state.tsx';
import type { FormProps } from './ProblemView.tsx';

export function PanicForm({ problem, step, busy, onSubmit }: FormProps<PanicProblem>) {
  const { t, meta } = useApp();
  const answered = step.state?.answer.kind === 'panic' ? step.state.answer : undefined;
  const reveal = step.reveal?.kind === 'panic' ? step.reveal : undefined;
  const [picks, setPicks] = useState<Record<string, boolean>>(() =>
    answered ? Object.fromEntries(problem.cases.map((c) => [c.id, answered.panics.includes(c.id)])) : {},
  );
  const [reason, setReason] = useState(answered?.reason ?? '');
  const ready = problem.cases.every((c) => picks[c.id] !== undefined);

  return (
    <>
      <CodeBlock code={problem.code} slot="INPUT" />
      <form
        className="answer"
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit({
            kind: 'panic',
            panics: problem.cases.filter((c) => picks[c.id]).map((c) => c.id),
            reason: reason.trim() || undefined,
          });
        }}
      >
        {!answered && <p className="field-hint">{t('panicPickAll')}</p>}
        <ul className="cases">
          {problem.cases.map((c) => {
            const actual = reveal?.cases.find((r) => r.id === c.id);
            const right = actual ? actual.panics === picks[c.id] : undefined;
            return (
              <li key={c.id} className="case" data-right={right}>
                <code className="case-input">{c.input}</code>
                <div className="segmented" role="radiogroup" aria-label={`${t('input')} ${c.input}`}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={picks[c.id] === true}
                    disabled={!!answered}
                    onClick={() => setPicks({ ...picks, [c.id]: true })}
                  >
                    {t('panics')}
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={picks[c.id] === false}
                    disabled={!!answered}
                    onClick={() => setPicks({ ...picks, [c.id]: false })}
                  >
                    {t('survives')}
                  </button>
                </div>
                {actual && (
                  <p className="case-actual">
                    {right ? (
                      <Check size={15} className="icon-ok" aria-label={t('correct')} />
                    ) : (
                      <X size={15} className="icon-bad" aria-label={t('incorrect')} />
                    )}
                    {actual.panics ? (
                      <span>
                        <strong>{t('panics')}</strong> <code>{actual.message}</code>
                      </span>
                    ) : (
                      <span>
                        <strong>{t('survives')}</strong> <code>{actual.stdout}</code>
                      </span>
                    )}
                  </p>
                )}
              </li>
            );
          })}
        </ul>

        {(!answered || answered.reason) && (
          <label className="field">
            <span className="field-label">{t('reasonOptional')}</span>
            <textarea rows={2} value={reason} readOnly={!!answered} onChange={(e) => setReason(e.target.value)} />
            {!answered && meta?.activeProvider && <span className="field-hint">{t('reasonOptionalHint')}</span>}
          </label>
        )}

        {!answered && (
          <button type="submit" className="button button-primary" disabled={busy || !ready}>
            {busy ? t('submitting') : t('submit')}
          </button>
        )}
      </form>
    </>
  );
}
