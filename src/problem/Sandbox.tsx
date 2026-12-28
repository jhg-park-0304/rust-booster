import { Play } from 'lucide-react';
import { useState } from 'react';
import type { RustRun } from '../../shared/types.ts';
import { shellWord, splitWords } from '../../shared/words.ts';
import { api } from '../api.ts';
import { CodeEditor } from '../components/CodeEditor.tsx';
import { Terminal } from '../components/Terminal.tsx';
import { useApp } from '../state.tsx';

interface Props {
  /** The problem this code comes from. */
  problem: string;
  code: string;
  test?: boolean;
  /** Set for a command line program: the words and variables it is started with. */
  command?: { args: string[]; env: Record<string, string>; release?: boolean };
}

/** Lets the learner change the code and see what rustc really does with it. */
export function Sandbox({ problem, code: initial, test = false, command }: Props) {
  const { t } = useApp();
  const [code, setCode] = useState(initial);
  const [args, setArgs] = useState(command?.args.map(shellWord).join(' ') ?? '');
  const env = Object.entries(command?.env ?? {}).map(([name, value]) => `${name}=${shellWord(value)} `).join('');
  // Offered where the problem is about the profile, so that both can be tried.
  const [release, setRelease] = useState(command?.release ?? false);
  const [run, setRun] = useState<RustRun | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const execute = async () => {
    setBusy(true);
    setError(null);
    try {
      // No shell runs this. Quotes are read here so that an argument can hold spaces.
      setRun(await api.run(problem, code, test, command && { args: splitWords(args), env: command.env, release }));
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
      <p className="muted">{t(test ? 'sandboxLeadTests' : command ? 'sandboxLeadCli' : 'sandboxLead')}</p>
      <CodeEditor value={code} onChange={setCode} label={t('fixEditorLabel')} />
      {command?.release !== undefined && (
        <label className="sandbox-profile">
          <input type="checkbox" checked={release} onChange={(e) => setRelease(e.target.checked)} />
          <code>--release</code>
          <span className="muted">{t('sandboxRelease')}</span>
        </label>
      )}
      {command && (
        <label className="sandbox-args">
          <code>$ {env}cargo run {release ? '--release ' : ''}--</code>
          <input
            type="text"
            value={args}
            spellCheck={false}
            autoComplete="off"
            aria-label={t('sandboxArgs')}
            onChange={(e) => setArgs(e.target.value)}
          />
        </label>
      )}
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
          <Terminal
            label={run.exitCode == null ? t('programOutput') : `${t('programOutput')} · exit code ${run.exitCode}`}
            tone={run.panicked || run.timedOut ? 'error' : 'neutral'}
          >
            {/* A program that never ends has still written something before it was stopped. */}
            {run.timedOut
              ? `${(run.stdout + run.stderr).trimEnd()}\n\n${t('timedOut')}`.trimStart()
              : (run.stdout + run.stderr).trimEnd() || t('noOutput')}
          </Terminal>
        ))}
      </div>
    </details>
  );
}
