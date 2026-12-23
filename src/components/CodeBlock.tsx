import { Fragment, useEffect, useState, type ReactNode } from 'react';
import { cachedTokens, plainTokens, tokenize, type Lang, type Token } from '../highlight.ts';

export interface LineMark {
  tone: 'error' | 'related' | 'chosen' | 'issue' | 'decoy';
  /** Shown under the line. */
  note?: string;
}

interface Props {
  code: string;
  lang?: Lang;
  lineNumbers?: boolean;
  marks?: Record<number, LineMark>;
  /** Makes every line a button. */
  onLineClick?: (line: number) => void;
  selectedLine?: number;
  /** A word to render as a placeholder slot, e.g. `INPUT`. */
  slot?: string;
  /** Accessible name for a clickable line, given its number. */
  lineLabel?: (line: number) => string;
}

function useTokens(code: string, lang: Lang): Token[][] {
  const [tokens, setTokens] = useState(() => cachedTokens(code, lang) ?? plainTokens(code));
  useEffect(() => {
    let live = true;
    setTokens(cachedTokens(code, lang) ?? plainTokens(code));
    tokenize(code, lang)
      .then((next) => live && setTokens(next))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [code, lang]);
  return tokens;
}

function renderToken(token: Token, key: number, slot: string | undefined): ReactNode {
  const style = token.light
    ? ({ '--tl': token.light, '--td': token.dark ?? token.light } as React.CSSProperties)
    : undefined;
  let content: ReactNode = token.text;
  if (slot && token.text.includes(slot)) {
    const parts = token.text.split(slot);
    content = parts.map((part, i) => (
      <Fragment key={i}>
        {part}
        {i < parts.length - 1 && <mark className="code-slot">{slot}</mark>}
      </Fragment>
    ));
  }
  return (
    <span key={key} className="tok" style={style} data-italic={token.italic || undefined}>
      {content}
    </span>
  );
}

export function CodeBlock({
  code,
  lang = 'rust',
  lineNumbers = true,
  marks,
  onLineClick,
  selectedLine,
  slot,
  lineLabel,
}: Props) {
  const tokens = useTokens(code, lang);

  return (
    <div className="code" data-clickable={onLineClick ? '' : undefined} data-numbers={lineNumbers ? '' : undefined}>
      <div className="code-scroll" tabIndex={onLineClick ? undefined : 0}>
        <div className="code-body">
          {tokens.map((line, i) => {
            const n = i + 1;
            const mark = marks?.[n];
            const tone = mark?.tone ?? (selectedLine === n ? 'chosen' : undefined);
            const inner = (
              <>
                {lineNumbers && (
                  <span className="ln" aria-hidden>
                    {n}
                  </span>
                )}
                <span className="lc">
                  {line.map((token, k) => renderToken(token, k, slot))}
                  {'\n'}
                </span>
              </>
            );
            return (
              <Fragment key={i}>
                {onLineClick ? (
                  <button
                    type="button"
                    className="code-line"
                    data-tone={tone}
                    aria-pressed={selectedLine === n}
                    aria-label={lineLabel?.(n)}
                    onClick={() => onLineClick(n)}
                  >
                    {inner}
                  </button>
                ) : (
                  <div className="code-line" data-tone={tone}>
                    {inner}
                  </div>
                )}
                {mark?.note && (
                  <div className="code-note" data-tone={mark.tone}>
                    {mark.note}
                  </div>
                )}
              </Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
}
