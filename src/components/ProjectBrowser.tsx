import { ArrowLeft, X } from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import type { CodeLink, FileLine } from '../../shared/types.ts';
import { langOfPath } from '../highlight.ts';
import { useApp } from '../state.tsx';
import { CodeBlock, type LineLink, type LineMark } from './CodeBlock.tsx';
import { FileTree } from './FileTree.tsx';

export interface BrowserFile {
  path: string;
  code: string;
  /** Where the names in the file lead, when that may be shown. */
  links?: CodeLink[];
}

interface Place {
  file: string;
  line?: number;
}

interface Props {
  /** Accessible name, e.g. the repository's name. */
  label: string;
  files: string[];
  load: (path: string) => BrowserFile | Promise<BrowserFile>;
  /** Files are loaded again when this changes, e.g. once links are allowed. */
  loadKey?: string;
  initial: Place;
  /** Folders open at first. */
  initiallyOpen?: string[];
  /** Opens a file at a line from outside; `seq` re-triggers the same place. */
  jump?: FileLine & { seq: number };
  /** Lines become buttons that report the place clicked. */
  onPick?: (at: FileLine) => void;
  picked?: FileLine;
  marks?: Record<string, Record<number, LineMark>>;
  /** Shown above the tree and the code, e.g. where the snapshot comes from. */
  header?: ReactNode;
  /** Small crates grow with their code instead of scrolling inside a fixed box. */
  compact?: boolean;
  /** The one file shown as `editor` instead of as read-only code. */
  editable?: string;
  editor?: ReactNode;
}

/** `scheduler.rs` says little when five files are called `mod.rs`. */
function tabName(file: string): string {
  return file.split('/').slice(-2).join('/');
}

/** A read-only view of a set of files: a tree, tabs and the open file. */
export function ProjectBrowser({
  label,
  files,
  load,
  loadKey = '',
  initial,
  initiallyOpen,
  jump,
  onPick,
  picked,
  marks,
  header,
  compact,
  editable,
  editor,
}: Props) {
  const { t } = useApp();
  const [at, setAt] = useState<Place & { seq: number }>({ ...initial, seq: 0 });
  const [tabs, setTabs] = useState<string[]>([initial.file]);
  const [history, setHistory] = useState<Place[]>([]);
  const [cache, setCache] = useState<Record<string, BrowserFile>>({});
  const [error, setError] = useState<string | null>(null);

  const open = (place: Place, remember = true) => {
    if (remember && (place.file !== at.file || place.line !== undefined))
      setHistory((prev) => [...prev.slice(-30), { file: at.file, line: at.line }]);
    setTabs((prev) => (prev.includes(place.file) ? prev : [...prev, place.file]));
    setAt((prev) => ({ ...place, seq: prev.seq + 1 }));
  };

  const [jumpSeen, setJumpSeen] = useState(jump?.seq);
  if (jump && jump.seq !== jumpSeen) {
    setJumpSeen(jump.seq);
    open(jump);
  }

  const key = `${loadKey}\u0000${at.file}`;
  const file = cache[key];
  useEffect(() => {
    if (file) return;
    let live = true;
    setError(null);
    Promise.resolve(load(at.file))
      .then((next) => live && setCache((prev) => ({ ...prev, [key]: next })))
      .catch((err: Error) => live && setError(err.message === 'offline' ? t('offline') : err.message));
    return () => {
      live = false;
    };
    // `load` is recreated on every render of the caller; the key says when to reload.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, file]);

  const links = useMemo(() => {
    if (!file?.links) return undefined;
    const byLine: Record<number, LineLink[]> = {};
    for (const link of file.links) {
      const { to } = link;
      (byLine[link.line] ??= []).push({
        col: link.col,
        len: link.len,
        title: to
          ? t('goToDefinition', { file: to.file, line: to.line })
          : t('definedInCrate', { crate: link.external ?? '' }),
        onFollow: to ? () => open(to) : undefined,
      });
    }
    return byLine;
    // `open` only reads state through setters, apart from `at`, which the key covers.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file, at.file, at.line, t]);

  const closeTab = (path: string) => {
    const rest = tabs.filter((f) => f !== path);
    setTabs(rest);
    if (path === at.file) open({ file: rest[Math.max(0, tabs.indexOf(path) - 1)] }, false);
  };

  const back = () => {
    const previous = history.at(-1);
    if (!previous) return;
    setHistory((prev) => prev.slice(0, -1));
    open(previous, false);
  };

  const showEditor = editable === at.file && editor !== undefined;

  return (
    <section className="browser" data-compact={compact ? '' : undefined} aria-label={label}>
      {header && <div className="browser-head">{header}</div>}
      <div className="browser-main">
        <div className="browser-tree">
          <FileTree
            files={files}
            selected={at.file}
            onSelect={(path) => open({ file: path })}
            label={t('browserFiles')}
            initiallyOpen={initiallyOpen}
            editable={editable}
            editableLabel={t('editableFile')}
          />
        </div>
        <div className="browser-pane" data-picking={onPick && !picked ? '' : undefined}>
          <div className="browser-bar">
            <button
              type="button"
              className="icon-button"
              onClick={back}
              disabled={history.length === 0}
              aria-label={t('browserBack')}
              title={t('browserBack')}
            >
              <ArrowLeft size={15} aria-hidden />
            </button>
            <div className="browser-tabs" role="tablist" aria-label={t('browserOpenFiles')}>
              {tabs.map((path) => (
                <span key={path} className="browser-tab" data-active={path === at.file || undefined}>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={path === at.file}
                    title={path}
                    onClick={() => open({ file: path })}
                  >
                    {tabName(path)}
                  </button>
                  {tabs.length > 1 && (
                    <button
                      type="button"
                      className="browser-tab-close"
                      aria-label={t('browserCloseTab', { file: path })}
                      onClick={() => closeTab(path)}
                    >
                      <X size={12} aria-hidden />
                    </button>
                  )}
                </span>
              ))}
            </div>
          </div>
          <p className="browser-path">{at.file}</p>
          <div className="browser-code">
            {error ? (
              <p className="form-error" role="alert">
                {error}
              </p>
            ) : showEditor ? (
              editor
            ) : file ? (
              <CodeBlock
                code={file.code.trimEnd()}
                lang={langOfPath(at.file)}
                fill={!compact}
                marks={marks?.[at.file]}
                links={links}
                reveal={at.line ? { line: at.line, seq: at.seq } : undefined}
                onLineClick={onPick ? (line) => onPick({ file: at.file, line }) : undefined}
                selectedLine={picked?.file === at.file ? picked.line : undefined}
                lineLabel={(line) => t('fileLineRef', { file: at.file, line })}
              />
            ) : (
              <p className="muted browser-loading">{t('browserLoading')}</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
