import { Check, MousePointerClick } from 'lucide-react';
import { useRef, useState } from 'react';
import type { CompileProblem, FileLine } from '../../shared/types.ts';
import { CodeBlock, type LineMark } from '../components/CodeBlock.tsx';
import { useApp } from '../state.tsx';
import { CrateBrowser } from './CrateBrowser.tsx';
import type { FormProps } from './ProblemView.tsx';

export function CompileForm({ problem, step, busy, onSubmit }: FormProps<CompileProblem>) {
  const { t, meta } = useApp();
  const answered = step.state?.answer.kind === 'compile' ? step.state.answer : undefined;
  const reveal = step.reveal?.kind === 'compile' ? step.reveal : undefined;
  const [compiles, setCompiles] = useState<boolean | null>(answered?.compiles ?? null);
  const [line, setLine] = useState<number | undefined>(answered?.line);
  // Only crates of several files have a file to pick; a single file has none.
  const [file, setFile] = useState<string | undefined>(answered?.file);
  const [reason, setReason] = useState(answered?.reason ?? '');
  const { files } = problem;
  const SINGLE = '';

  // Once answered, the code shows where rustc points and why.
  let marksByFile: Record<string, Record<number, LineMark>> | undefined;
  if (reveal && !reveal.compiles) {
    const marks: Record<string, Record<number, LineMark>> = {};
    const at = (f: string | undefined) => (marks[f ?? SINGLE] ??= {});
    for (const related of reveal.relatedLines) at(related.file)[related.line] = { tone: 'related', note: related.label };
    if (reveal.primaryLine) at(reveal.primaryFile)[reveal.primaryLine] = { tone: 'error', note: t('errorLine') };
    if (answered?.line && !at(answered.file)[answered.line])
      at(answered.file)[answered.line] = { tone: 'chosen', note: t('yourLine') };
    marksByFile = marks;
  }
  const pickedPlace: FileLine | undefined = file !== undefined && line !== undefined ? { file, line } : undefined;

  const picking = !answered && compiles === false;
  const needsLine = picking && line === undefined;
  const [nudge, setNudge] = useState(false);
  const codeRef = useRef<HTMLDivElement>(null);

  // "Does not compile" is only half an answer: the line is picked in the code,
  // which sits above the buttons and may have scrolled out of view.
  const showCode = () => codeRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });

  return (
    <>
      <div ref={codeRef} className="pick-target" data-picking={needsLine || undefined}>
        {files ? (
          <CrateBrowser
            files={files}
            // After the answer, open on the line rustc reports.
            initial={
              reveal && !reveal.compiles && reveal.primaryFile
                ? { file: reveal.primaryFile, line: reveal.primaryLine }
                : undefined
            }
            marks={marksByFile}
            onPick={
              picking
                ? (at) => {
                    setFile(at.file);
                    setLine(at.line);
                    setNudge(false);
                  }
                : undefined
            }
            picked={picking ? pickedPlace : undefined}
          />
        ) : (
        <CodeBlock
          code={problem.code}
          marks={marksByFile?.[SINGLE]}
          onLineClick={
            picking
              ? (n) => {
                  setLine(n);
                  setNudge(false);
                }
              : undefined
          }
          selectedLine={picking ? line : undefined}
          lineLabel={(n) => t('lineRef', { lines: n })}
        />
        )}
      </div>
      <form
        className="answer"
        onSubmit={(e) => {
          e.preventDefault();
          if (compiles === null) return;
          if (needsLine) {
            // Say what is missing instead of leaving a dead button.
            setNudge(true);
            showCode();
            codeRef.current?.querySelector<HTMLButtonElement>('button.code-line')?.focus({ preventScroll: true });
            return;
          }
          onSubmit({
            kind: 'compile',
            compiles,
            line: compiles ? undefined : line,
            file: compiles ? undefined : file,
            reason: reason.trim() || undefined,
          });
        }}
      >
        <div className="choice-row" role="radiogroup" aria-label={t('rustcSays')}>
          <button
            type="button"
            role="radio"
            className="choice"
            aria-checked={compiles === true}
            disabled={!!answered}
            onClick={() => {
              setCompiles(true);
              setNudge(false);
            }}
          >
            {t('compiles')}
          </button>
          <button
            type="button"
            role="radio"
            className="choice"
            aria-checked={compiles === false}
            disabled={!!answered}
            onClick={() => {
              setCompiles(false);
              if (line === undefined) showCode();
            }}
          >
            {t('notCompiles')}
          </button>
        </div>

        {picking && (
          <p className="pick-callout" data-done={line !== undefined || undefined} role="status">
            {line === undefined ? <MousePointerClick size={16} aria-hidden /> : <Check size={16} aria-hidden />}
            {line === undefined
              ? t('pickLine')
              : file !== undefined
                ? t('locatePicked', { file, line })
                : t('pickedLine', { line })}
          </p>
        )}

        {(!answered || answered.reason) && (
          <label className="field">
            <span className="field-label">{t('reasonOptional')}</span>
            <textarea
              rows={2}
              value={reason}
              readOnly={!!answered}
              onChange={(e) => setReason(e.target.value)}
            />
            {!answered && meta?.activeProvider && <span className="field-hint">{t('reasonOptionalHint')}</span>}
          </label>
        )}

        {!answered && (
          <div className="answer-actions">
            <button type="submit" className="button button-primary" disabled={busy || compiles === null}>
              {busy ? t('submitting') : t('submit')}
            </button>
            {nudge && needsLine && (
              <p className="form-error" role="alert">
                {t('pickLineFirst')}
              </p>
            )}
          </div>
        )}
      </form>
    </>
  );
}
