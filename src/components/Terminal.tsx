import type { ReactNode } from 'react';

interface Props {
  label: string;
  children: ReactNode;
  tone?: 'neutral' | 'error' | 'ok';
}

/** A block of verbatim program or compiler output. */
export function Terminal({ label, children, tone = 'neutral' }: Props) {
  return (
    <figure className="terminal" data-tone={tone}>
      <figcaption>{label}</figcaption>
      <pre tabIndex={0}>{children}</pre>
    </figure>
  );
}
