// One shared Shiki highlighter, loaded on first use. Tokens carry both theme
// colours so switching theme needs no re-highlighting.

import { createHighlighterCore, type HighlighterCore } from 'shiki/core';
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript';

export type Lang = 'rust' | 'python' | 'toml' | 'text';

/** The language a file is highlighted as, from its name. */
export function langOfPath(path: string): Lang {
  if (path.endsWith('.rs')) return 'rust';
  if (path.endsWith('.toml')) return 'toml';
  return 'text';
}

export interface Token {
  text: string;
  light?: string;
  dark?: string;
  italic?: boolean;
}

let highlighter: Promise<HighlighterCore> | undefined;

function getHighlighter(): Promise<HighlighterCore> {
  highlighter ??= createHighlighterCore({
    themes: [import('shiki/themes/github-light.mjs'), import('shiki/themes/github-dark.mjs')],
    langs: [import('shiki/langs/rust.mjs'), import('shiki/langs/python.mjs'), import('shiki/langs/toml.mjs')],
    engine: createJavaScriptRegexEngine(),
  });
  return highlighter;
}

const cache = new Map<string, Token[][]>();

// Both GitHub themes draw comments in a grey that is too faint on this app's
// code background, and comments here carry part of the explanation.
const COMMENT_GREY = '#6a737d';

function readable(color: string | undefined): string | undefined {
  return color?.toLowerCase() === COMMENT_GREY ? 'var(--syn-comment)' : color;
}

export function plainTokens(code: string): Token[][] {
  return code.split('\n').map((line) => [{ text: line }]);
}

export function cachedTokens(code: string, lang: Lang): Token[][] | undefined {
  return cache.get(`${lang}\u0000${code}`);
}

export async function tokenize(code: string, lang: Lang): Promise<Token[][]> {
  if (lang === 'text') return plainTokens(code);
  const key = `${lang}\u0000${code}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const hl = await getHighlighter();
  const lines = hl.codeToTokensWithThemes(code, {
    lang,
    themes: { light: 'github-light', dark: 'github-dark' },
  });
  const tokens = lines.map((line) =>
    line.map((t) => ({
      text: t.content,
      light: readable(t.variants.light?.color),
      dark: readable(t.variants.dark?.color),
      italic: ((t.variants.light?.fontStyle ?? 0) & 1) === 1,
    })),
  );
  if (cache.size > 300) cache.clear();
  cache.set(key, tokens);
  return tokens;
}
