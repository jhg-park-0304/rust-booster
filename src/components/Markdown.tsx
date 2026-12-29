import { Children, isValidElement, memo, type ComponentProps, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { Lang } from '../highlight.ts';
import { CodeBlock } from './CodeBlock.tsx';

const LANGS: Record<string, Lang> = { rust: 'rust', rs: 'rust', python: 'python', py: 'python' };

function Pre({ children }: ComponentProps<'pre'>) {
  const child = Children.toArray(children)[0];
  if (isValidElement<{ className?: string; children?: ReactNode }>(child)) {
    const name = /language-([\w-]+)/.exec(child.props.className ?? '')?.[1] ?? '';
    const code = String(child.props.children ?? '').replace(/\n$/, '');
    return <CodeBlock code={code} lang={LANGS[name] ?? 'text'} lineNumbers={false} />;
  }
  return <pre>{children}</pre>;
}

function Anchor({ href, children }: ComponentProps<'a'>) {
  return (
    <a href={href} target="_blank" rel="noreferrer noopener">
      {children}
    </a>
  );
}

function Table({ children }: ComponentProps<'table'>) {
  return (
    <div className="table-wrap" tabIndex={0}>
      <table>{children}</table>
    </div>
  );
}

const components = { pre: Pre, a: Anchor, table: Table };
// `singleTilde: false`: Korean text writes ranges as "1~9", and two of them in a line are not a strikethrough.
const remarkPlugins: ComponentProps<typeof ReactMarkdown>['remarkPlugins'] = [[remarkGfm, { singleTilde: false }]];

/** Renders Markdown. Raw HTML in the source is not rendered, only shown as text. */
export const Markdown = memo(function Markdown({ children, className }: { children: string; className?: string }) {
  return (
    <div className={`md${className ? ` ${className}` : ''}`}>
      <ReactMarkdown remarkPlugins={remarkPlugins} components={components}>
        {children}
      </ReactMarkdown>
    </div>
  );
});
