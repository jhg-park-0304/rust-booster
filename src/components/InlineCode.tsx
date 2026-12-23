import { Fragment } from 'react';

/** Plain text in which `backticks` mark code. Nothing else is interpreted. */
export function InlineCode({ children }: { children: string }) {
  return (
    <>
      {children.split('`').map((part, i) => (i % 2 === 1 ? <code key={i}>{part}</code> : <Fragment key={i}>{part}</Fragment>))}
    </>
  );
}
