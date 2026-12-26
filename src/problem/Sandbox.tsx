import { Play } from 'lucide-react';
import { useState } from 'react';
import type { RustRun } from '../../shared/types.ts';
import { api } from '../api.ts';
import { CodeEditor } from '../components/CodeEditor.tsx';
import { Terminal } from '../components/Terminal.tsx';
import { useApp } from '../state.tsx';

/** Lets the learner change the code and see what rustc really does with it. */
export function Sandbox({ code: initial, test = false }: { code: string; test?: boolean }) {
  const { t } = useApp();
  const [code, setCode] = useState(initial);
  const [run, setRun] = useState<RustRun | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const execute = async () => {
    setBusy(true);
    setError(null);
    try {
      setRun(await api.run(code, test));
    } catch (err) {
      const message = (err as Error).message;
      setError(message === 'offline' ? t('offline') : message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <details className="sandbox">
      <summary>{t('sandbox')}</summary>
      <div className="sandbox-body">
      <p className="muted">{t(test ? 'sandboxLeadTests' : 'sandboxLead')}</p>
      <CodeEditor value={code} onChange={setCode} label={t('fixEditorLabel')} />
      <div className="answer-actions">
        <button type="button" className="button" onClick={execute} disabled={busy || !code.trim()}>
          <Play size={14} aria-hidden />
          {busy ? t(test ? 'runningTests' : 'running') : t(test ? 'runTests' : 'run')}
        </button>
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {run &&
        (!run.compiled ? (
          <Terminal label={t('compileError')} tone="error">
            {run.rendered}
          </Terminal>
        ) : run.tests ? (
          <Terminal label="$ cargo test" tone={run.tests.failed > 0 || run.timedOut ? 'error' : 'ok'}>
            {run.timedOut ? t('testsTimedOut') : run.stdout || t('noOutput')}
          </Terminal>
        ) : (
          <Terminal label={t('programOutput')} tone={run.panicked || run.timedOut ? 'error' : 'neutral'}>
            {run.timedOut ? t('timedOut') : (run.stdout + run.stderr).trimEnd() || t('noOutput')}
          </Terminal>
        ))}
      </div>
    </details>
  );
}
