import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { cachedTokens, plainTokens, tokenize, type Lang, type Token } from '../highlight.ts';

export interface LineMark {
  tone: 'error' | 'related' | 'chosen' | 'issue' | 'decoy' | 'target';
  /** Shown under the line. */
  note?: string;
}

/** A stretch of one line that leads somewhere, e.g. to a definition. */
export interface LineLink {
  /** 0-based column and length, in UTF-16 units. */
  col: number;
  len: number;
  /** Tooltip, and the accessible name for a link that can be followed. */
  title: string;
  /** Missing when the link only informs, e.g. a name from another crate. */
  onFollow?: () => void;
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
  /** Links per line. Ignored while lines are buttons. */
  links?: Record<number, LineLink[]>;
  /** Scrolls this line into view; `seq` re-triggers for the same line. */
  reveal?: { line: number; seq: number };
  /** Fills its container and scrolls inside it instead of growing. */
  fill?: boolean;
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

/** Cuts the line's tokens at link boundaries and wraps each linked stretch. */
function renderLinked(tokens: Token[], links: LineLink[], slot: string | undefined): ReactNode[] {
  const sorted = [...links].sort((a, b) => a.col - b.col);
  const out: ReactNode[] = [];
  let key = 0;
  let next = 0;
  let inside: ReactNode[] = [];
  const close = () => {
    const link = sorted[next++];
    if (inside.length === 0) return;
    out.push(
      link.onFollow ? (
        <button key={key++} type="button" className="code-link" title={link.title} onClick={link.onFollow}>
          {inside}
        </button>
      ) : (
        <span key={key++} className="code-ext" title={link.title}>
          {inside}
        </span>
      ),
    );
    inside = [];
  };

  let start = 0;
  for (const token of tokens) {
    const end = start + token.text.length;
    const piece = (from: number, to: number) =>
      renderToken({ ...token, text: token.text.slice(from - start, to - start) }, key++, slot);
    let at = start;
    while (at < end) {
      const link = sorted[next];
      if (!link || at < link.col) {
        const stop = link ? Math.min(end, link.col) : end;
        out.push(piece(at, stop));
        at = stop;
        continue;
      }
      const linkEnd = link.col + link.len;
      if (at < linkEnd) {
        const stop = Math.min(end, linkEnd);
        inside.push(piece(at, stop));
        at = stop;
      }
      if (at >= linkEnd) close();
    }
    start = end;
  }
  if (inside.length > 0) close();
  return out;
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
  links,
  reveal,
  fill,
}: Props) {
  const tokens = useTokens(code, lang);
  const scroller = useRef<HTMLDivElement>(null);

  // Centre the revealed line inside the block without moving the page.
  useEffect(() => {
    const box = scroller.current;
    if (!reveal || !box) return;
    const line = box.querySelector<HTMLElement>(`[data-line="${reveal.line}"]`);
    if (!line) return;
    const top = line.offsetTop - box.offsetTop - box.clientHeight / 2 + line.offsetHeight / 2;
    box.scrollTo({ top: Math.max(0, top) });
  }, [reveal?.line, reveal?.seq, code]);

  return (
    <div
      className="code"
      data-clickable={onLineClick ? '' : undefined}
      data-numbers={lineNumbers ? '' : undefined}
      data-fill={fill ? '' : undefined}
    >
      <div className="code-scroll" ref={scroller} tabIndex={onLineClick ? undefined : 0}>
        <div className="code-body">
          {tokens.map((line, i) => {
            const n = i + 1;
            const mark = marks?.[n];
            const tone = mark?.tone ?? (selectedLine === n ? 'chosen' : undefined);
            const lineLinks = onLineClick ? undefined : links?.[n];
            const inner = (
              <>
                {lineNumbers && (
                  <span className="ln" aria-hidden>
                    {n}
                  </span>
                )}
                <span className="lc">
                  {lineLinks ? renderLinked(line, lineLinks, slot) : line.map((token, k) => renderToken(token, k, slot))}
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
                    data-line={n}
                    data-tone={tone}
                    aria-pressed={selectedLine === n}
                    aria-label={lineLabel?.(n)}
                    onClick={() => onLineClick(n)}
                  >
                    {inner}
                  </button>
                ) : (
                  <div className="code-line" data-line={n} data-tone={tone}>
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
