import { useRef, useState } from 'react';
import type { ReviewProblem } from '../../shared/types.ts';
import { CodeBlock, type LineMark } from '../components/CodeBlock.tsx';
import { Terminal } from '../components/Terminal.tsx';
import { useApp } from '../state.tsx';
import type { FormProps } from './ProblemView.tsx';

export function ReviewForm({ problem, step, busy, onSubmit }: FormProps<ReviewProblem>) {
  const { t } = useApp();
  const answered = step.state?.answer.kind === 'review' ? step.state.answer : undefined;
  const reveal = step.reveal?.kind === 'review' ? step.reveal : undefined;
  const [text, setText] = useState(answered?.review ?? '');
  const box = useRef<HTMLTextAreaElement>(null);

  // Clicking a line starts a comment about it, as in a real review tool.
  const cite = (line: number) => {
    setText((current) => `${current}${current && !current.endsWith('\n') ? '\n' : ''}L${line}: `);
    requestAnimationFrame(() => {
      const el = box.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
    });
  };

  let marks: Record<number, LineMark> | undefined;
  if (reveal) {
    marks = {};
    for (const decoy of reveal.decoys) for (const line of decoy.lines) marks[line] = { tone: 'decoy' };
    for (const issue of reveal.issues) for (const line of issue.lines) marks[line] = { tone: 'issue' };
  }

  return (
    <>
      <CodeBlock
        code={problem.code}
        marks={marks}
        onLineClick={answered ? undefined : cite}
        lineLabel={(n) => t('lineRef', { lines: n })}
      />
      {problem.sample && <Terminal label={`$ ${problem.sample.command}`}>{problem.sample.stdout}</Terminal>}
      <form
        className="answer"
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit({ kind: 'review', review: text.trim() });
        }}
      >
        <label className="field">
          <span className="field-label">{answered ? t('yourAnswer') : t('reviewLabel')}</span>
          <textarea
            ref={box}
            rows={answered ? Math.max(4, text.split('\n').length + 1) : 9}
            value={text}
            readOnly={!!answered}
            onChange={(e) => setText(e.target.value)}
          />
          {!answered && <span className="field-hint">{t('reviewHint')}</span>}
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
