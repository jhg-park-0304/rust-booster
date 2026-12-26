import { Check, X } from 'lucide-react';
import { useState } from 'react';
import type { TestOutcome, TestsProblem } from '../../shared/types.ts';
import { CodeBlock } from '../components/CodeBlock.tsx';
import { Terminal } from '../components/Terminal.tsx';
import type { StringKey } from '../i18n.ts';
import { useApp } from '../state.tsx';
import { CrateBrowser } from './CrateBrowser.tsx';
import type { FormProps } from './ProblemView.tsx';

const LABEL: Record<TestOutcome, StringKey> = { pass: 'testPass', fail: 'testFail', skip: 'testSkip' };

/** Predict what `cargo test` reports for each test of the code on screen. */
export function TestsForm({ problem, step, busy, onSubmit }: FormProps<TestsProblem>) {
  const { t, meta } = useApp();
  const answered = step.state?.answer.kind === 'tests' ? step.state.answer : undefined;
  const reveal = step.reveal?.kind === 'tests' ? step.reveal : undefined;
  const [picks, setPicks] = useState<Record<string, TestOutcome>>(() => answered?.outcomes ?? {});
  const [reason, setReason] = useState(answered?.reason ?? '');
  const ready = problem.tests.every((test) => picks[test.id] !== undefined);

  return (
    <>
      {problem.files ? (
        <CrateBrowser
          files={problem.files}
          initial={{ file: problem.files.some((f) => f.path === 'src/lib.rs') ? 'src/lib.rs' : problem.files[0].path }}
        />
      ) : (
        <CodeBlock code={problem.code} />
      )}
      <Terminal label={t('command')}>{`$ ${problem.command}`}</Terminal>
      <form
        className="answer"
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit({ kind: 'tests', outcomes: picks, reason: reason.trim() || undefined });
        }}
      >
        {!answered && <p className="field-hint">{t('testPickAll')}</p>}
        <ul className="cases">
          {problem.tests.map((test) => {
            const actual = reveal?.tests.find((r) => r.id === test.id);
            const right = actual ? actual.outcome === picks[test.id] : undefined;
            return (
              <li key={test.id} className="case" data-right={right}>
                <span className="case-test">
                  {test.file && <span className="case-file">{test.file}</span>}
                  <code className="case-input">{test.name}</code>
                </span>
                <div className="segmented" role="radiogroup" aria-label={`${t('test')} ${test.name}`}>
                  {problem.outcomes.map((outcome) => (
                    <button
                      key={outcome}
                      type="button"
                      role="radio"
                      aria-checked={picks[test.id] === outcome}
                      disabled={!!answered}
                      onClick={() => setPicks({ ...picks, [test.id]: outcome })}
                    >
                      {t(LABEL[outcome])}
                    </button>
                  ))}
                </div>
                {actual && (
                  <p className="case-actual">
                    {right ? (
                      <Check size={15} className="icon-ok" aria-label={t('correct')} />
                    ) : (
                      <X size={15} className="icon-bad" aria-label={t('incorrect')} />
                    )}
                    <span>
                      <strong>{t(actual.ignored ? 'testSkipIgnored' : LABEL[actual.outcome])}</strong>
                    </span>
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
