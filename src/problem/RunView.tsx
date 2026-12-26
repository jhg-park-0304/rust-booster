import { useApp } from '../state.tsx';

interface Props {
  /** As typed in a shell, without the prompt. */
  command: string;
  /** A stream is left out when it is not part of what is shown. */
  stdout?: string;
  stderr?: string;
  /** `null`: the program was stopped before it exited. Left out to hide the row. */
  exit?: number | null;
  /** The file the command sends standard output to. */
  redirect?: string;
  tone?: 'neutral' | 'error' | 'ok';
}

/** One start of a command line program: what went to each stream, and how it ended. */
export function RunView({ command, stdout, stderr, exit, redirect, tone = 'neutral' }: Props) {
  const { t } = useApp();
  const stream = (label: string, text: string) => (
    <div className="run-row">
      <dt>{label}</dt>
      <dd>{text ? <pre tabIndex={0}>{text}</pre> : <span className="run-none">{t('runNothing')}</span>}</dd>
    </div>
  );
  return (
    <figure className="terminal run" data-tone={tone}>
      <figcaption>
        <code>$ {command}</code>
      </figcaption>
      <dl>
        {stdout !== undefined && stream(redirect ? `stdout → ${redirect}` : 'stdout', stdout)}
        {stderr !== undefined && stream('stderr', stderr)}
        {exit !== undefined && (
          <div className="run-row">
            <dt>exit code</dt>
            <dd>{exit === null ? <span className="run-none">{t('runStopped')}</span> : <code>{exit}</code>}</dd>
          </div>
        )}
      </dl>
    </figure>
  );
}
