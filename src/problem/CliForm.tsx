import { Check, X } from 'lucide-react';
import { useId, useState } from 'react';
import type { CliProblem, StderrKind } from '../../shared/types.ts';
import { CodeBlock } from '../components/CodeBlock.tsx';
import { Terminal } from '../components/Terminal.tsx';
import type { StringKey } from '../i18n.ts';
import { useApp } from '../state.tsx';
import { CrateBrowser } from './CrateBrowser.tsx';
import type { FormProps } from './ProblemView.tsx';

const STDERR: StderrKind[] = ['none', 'message', 'panic'];
const STDERR_LABEL: Record<StderrKind, StringKey> = {
  none: 'stderrNone',
  message: 'stderrMessage',
  panic: 'stderrPanic',
};

/** Predict what a command line program does when it is started a given way. */
export function CliForm({ problem, step, busy, onSubmit }: FormProps<CliProblem>) {
  const { t, meta } = useApp();
  const answered = step.state?.answer.kind === 'cli' ? step.state.answer : undefined;
  const detail = step.state?.result.detail.kind === 'cli' ? step.state.result.detail : undefined;
  const reveal = step.reveal?.kind === 'cli' ? step.reveal : undefined;
  const [stdout, setStdout] = useState(answered?.stdout ?? '');
  const [stderr, setStderr] = useState<StderrKind | undefined>(answered?.stderr);
  const [exit, setExit] = useState(answered && answered.exit !== null ? String(answered.exit) : '');
  // Only asked where a program may never end; everywhere else it is taken to end.
  const [ends, setEnds] = useState<boolean | undefined>(
    problem.asksEnds ? (answered ? answered.exit !== null : undefined) : true,
  );
  const [reason, setReason] = useState(answered?.reason ?? '');
  const exitId = useId();

  const typed = /^\d{1,3}$/.test(exit.trim()) ? Number(exit.trim()) : undefined;
  const exitCode = ends === false ? null : typed !== undefined && typed <= 255 ? typed : undefined;
  const ready = stderr !== undefined && ends !== undefined && exitCode !== undefined;

  const mark = (right: boolean) =>
    right ? (
      <Check size={15} className="icon-ok" aria-label={t('correct')} />
    ) : (
      <X size={15} className="icon-bad" aria-label={t('incorrect')} />
    );

  return (
    <>
      {problem.files ? <CrateBrowser files={problem.files} /> : <CodeBlock code={problem.code} />}
      <Terminal label={t('command')}>{`$ ${problem.command}`}</Terminal>
      <form
        className="answer"
        onSubmit={(e) => {
          e.preventDefault();
          if (stderr === undefined || ends === undefined || exitCode === undefined) return;
          onSubmit({ kind: 'cli', stdout, stderr, exit: exitCode, reason: reason.trim() || undefined });
        }}
      >
        <label className="field">
          <span className="field-label">
            {problem.redirect ? t('cliStdoutTo', { file: problem.redirect }) : t('cliStdout')}
          </span>
          <textarea
            className="mono"
            rows={Math.max(3, stdout.split('\n').length)}
            value={stdout}
            readOnly={!!answered}
            spellCheck={false}
            autoComplete="off"
            onChange={(e) => setStdout(e.target.value)}
          />
          {!answered && <span className="field-hint">{t('cliStdoutHint')}</span>}
          {detail && reveal && (
            <span className="case-actual">
              {mark(detail.stdout)}
              <span>{t(detail.stdout ? 'cliStdoutRight' : 'cliStdoutWrong')}</span>
            </span>
          )}
        </label>

        <ul className="cases">
          <li className="case" data-right={detail && reveal ? detail.stderr : undefined}>
            <span className="case-label">{problem.redirect ? t('cliStderrTerminal') : t('cliStderr')}</span>
            <div className="segmented" role="radiogroup" aria-label="stderr">
              {STDERR.map((kind) => (
                <button
                  key={kind}
                  type="button"
                  role="radio"
                  aria-checked={stderr === kind}
                  disabled={!!answered}
                  onClick={() => setStderr(kind)}
                >
                  {t(STDERR_LABEL[kind])}
                </button>
              ))}
            </div>
            {detail && reveal && (
              <p className="case-actual">
                {mark(detail.stderr)}
                <span>
                  <strong>{t(STDERR_LABEL[reveal.stderrKind])}</strong>
                </span>
              </p>
            )}
          </li>
          {problem.asksEnds && (
            <li
              className="case"
              data-right={answered && reveal ? (answered.exit === null) === (reveal.exit === null) : undefined}
            >
              <span className="case-label">{t('cliEnds')}</span>
              <div className="segmented" role="radiogroup" aria-label={t('cliEnds')}>
                {[true, false].map((value) => (
                  <button
                    key={String(value)}
                    type="button"
                    role="radio"
                    aria-checked={ends === value}
                    disabled={!!answered}
                    onClick={() => setEnds(value)}
                  >
                    {t(value ? 'cliEndsYes' : 'cliEndsNo')}
                  </button>
                ))}
              </div>
              {answered && reveal && (
                <p className="case-actual">
                  {mark((answered.exit === null) === (reveal.exit === null))}
                  <span>
                    <strong>{t(reveal.exit === null ? 'cliEndsNo' : 'cliEndsYes')}</strong>
                  </span>
                </p>
              )}
            </li>
          )}
          {/* A program that never ends has no exit code to predict. After a wrong "never ends",
              the row comes back to show the code the program did end with. */}
          {(ends !== false || (reveal && reveal.exit !== null)) && (
            <li className="case" data-right={detail && reveal ? detail.exit : undefined}>
              <label className="case-label" htmlFor={exitId}>
                exit code
              </label>
              <input
                id={exitId}
                className="exit-input"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                maxLength={3}
                placeholder="0–255"
                value={exit}
                readOnly={!!answered}
                onChange={(e) => setExit(e.target.value.replace(/\D/g, ''))}
              />
              {detail && reveal && (
                <p className="case-actual">
                  {mark(detail.exit)}
                  <span>
                    <strong>{reveal.exit ?? t('cliNoExit')}</strong>
                  </span>
                </p>
              )}
            </li>
          )}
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
