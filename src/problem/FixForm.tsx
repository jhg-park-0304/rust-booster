import { RotateCcw } from 'lucide-react';
import { useState } from 'react';
import type { FixProblem } from '../../shared/types.ts';
import { CodeEditor } from '../components/CodeEditor.tsx';
import { InlineCode } from '../components/InlineCode.tsx';
import { Terminal } from '../components/Terminal.tsx';
import { useApp } from '../state.tsx';
import { CrateBrowser } from './CrateBrowser.tsx';
import type { FormProps } from './ProblemView.tsx';
import { RunView } from './RunView.tsx';

export function FixForm({ problem, step, busy, onSubmit }: FormProps<FixProblem>) {
  const { t } = useApp();
  const { state } = step;
  const answered = state?.answer.kind === 'fix' ? state.answer : undefined;
  const detail = state?.result.detail.kind === 'fix' ? state.result.detail : undefined;
  const solved = state?.result.status === 'correct';
  const [code, setCode] = useState(answered?.code ?? problem.code);

  let message: string | undefined;
  if (detail && !solved) {
    const { run } = detail;
    if (!run.compiled) message = t('fixCompileFailed');
    else if (run.timedOut) message = t('timedOut');
    else if (run.panicked) message = t('fixPanicked');
    else if (!detail.stdoutMatches)
      message = t(problem.test ? 'fixTestsFailed' : problem.runs ? 'fixRunsWrong' : 'fixWrongOutput');
    else message = t(problem.test ? 'fixTestViolations' : 'fixViolations');
  }

  return (
    <>
      <div className="fix-grid" data-crate={problem.files || problem.runs ? '' : undefined}>
        <div>
          {problem.files && problem.edit ? (
            <CrateBrowser
              files={problem.files}
              initial={{ file: problem.edit }}
              editable={problem.edit}
              editor={
                <CodeEditor
                  value={code}
                  onChange={setCode}
                  label={t('fixEditorLabel')}
                  readOnly={solved}
                  rustSyntax={problem.edit.endsWith('.rs')}
                />
              }
            />
          ) : (
            <CodeEditor value={code} onChange={setCode} label={t('fixEditorLabel')} readOnly={solved} />
          )}
        </div>
        <div className="fix-side">
          {problem.runs ? (
            <div className="constraints">
              <h3>{t('goal')}</h3>
              <p>{t('fixRunsGoal')}</p>
              <div className="run-list">
                {problem.runs.map((run) => (
                  <RunView key={run.command} {...run} />
                ))}
              </div>
            </div>
          ) : problem.test ? (
            <div className="constraints">
              <h3>{t('goal')}</h3>
              <p>
                <InlineCode>{t('fixTestGoal')}</InlineCode>
              </p>
            </div>
          ) : (
            <Terminal label={t('expectedOutput')}>{problem.expectedStdout}</Terminal>
          )}
          {problem.constraints.length > 0 && (
            <div className="constraints">
              <h3>{t('constraints')}</h3>
              <ul>
                {problem.constraints.map((c) => (
                  <li key={c}>
                    <InlineCode>{c}</InlineCode>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {!solved && (
        <div className="answer-actions">
          <button
            type="button"
            className="button button-primary"
            disabled={busy || !code.trim()}
            onClick={() => onSubmit({ kind: 'fix', code })}
          >
            {busy ? t(problem.test ? 'runningTests' : 'running') : t(problem.test ? 'runTestsAndSubmit' : 'runAndSubmit')}
          </button>
          <button
            type="button"
            className="button button-quiet"
            disabled={busy || code === problem.code}
            onClick={() => setCode(problem.code)}
          >
            <RotateCcw size={14} aria-hidden />
            {t('resetCode')}
          </button>
          {state && <span className="attempts">{t('attempts', { n: state.attempts })}</span>}
        </div>
      )}

      {detail && !solved && (
        <div className="fix-feedback" role="status">
          <p className="fix-message">{message}</p>
          {detail.violations.length > 0 && (
            <ul className="violations">
              {detail.violations.map((v) => (
                <li key={v}>
                  <InlineCode>{v}</InlineCode>
                </li>
              ))}
            </ul>
          )}
          {!detail.run.compiled ? (
            <Terminal label={t('compileError')} tone="error">
              {detail.run.rendered}
            </Terminal>
          ) : detail.runs ? (
            <div className="run-list">
              {detail.runs
                .filter((run) => !run.ok)
                .map((run) => (
                  <RunView
                    key={run.command}
                    command={run.command}
                    stdout={run.timedOut ? t('timedOut') : run.stdout}
                    stderr={run.stderr}
                    exit={run.exit}
                    tone="error"
                  />
                ))}
            </div>
          ) : detail.run.tests ? (
            <Terminal label="$ cargo test" tone={detail.stdoutMatches ? 'ok' : 'error'}>
              {detail.run.timedOut ? t('testsTimedOut') : detail.run.stdout || t('noOutput')}
            </Terminal>
          ) : (
            <Terminal label={t('programOutput')} tone={detail.stdoutMatches ? 'ok' : 'error'}>
              {(detail.run.stdout + detail.run.stderr).trimEnd() || t('noOutput')}
            </Terminal>
          )}
        </div>
      )}
    </>
  );
}
