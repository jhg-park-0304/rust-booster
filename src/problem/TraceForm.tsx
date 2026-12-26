import { useState } from 'react';
import type { TraceProblem } from '../../shared/types.ts';
import { CodeBlock } from '../components/CodeBlock.tsx';
import { useApp } from '../state.tsx';
import { CrateBrowser } from './CrateBrowser.tsx';
import type { FormProps } from './ProblemView.tsx';

export function TraceForm({ problem, step, busy, onSubmit }: FormProps<TraceProblem>) {
  const { t } = useApp();
  const answered = step.state?.answer.kind === 'trace' ? step.state.answer : undefined;
  const [text, setText] = useState(answered?.stdout ?? '');

  return (
    <>
      {problem.files ? <CrateBrowser files={problem.files} /> : <CodeBlock code={problem.code} />}
      <form
        className="answer"
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit({ kind: 'trace', stdout: text });
        }}
      >
        <label className="field">
          <span className="field-label">{answered ? t('yourAnswer') : t('predictedOutput')}</span>
          <textarea
            className="mono"
            rows={Math.max(3, text.split('\n').length)}
            value={text}
            readOnly={!!answered}
            spellCheck={false}
            autoComplete="off"
            onChange={(e) => setText(e.target.value)}
          />
          {!answered && <span className="field-hint">{t('predictedOutputHint')}</span>}
        </label>
        {!answered && (
          <button type="submit" className="button button-primary" disabled={busy || !text.trim()}>
            {busy ? t('submitting') : t('submit')}
          </button>
        )}
      </form>
    </>
  );
}
