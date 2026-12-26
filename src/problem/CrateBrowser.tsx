import type { ReactNode } from 'react';
import type { FileLine, ProjectFile } from '../../shared/types.ts';
import type { LineMark } from '../components/CodeBlock.tsx';
import { ProjectBrowser } from '../components/ProjectBrowser.tsx';
import { useApp } from '../state.tsx';

interface Props {
  files: ProjectFile[];
  /** The file shown first; the crate root when omitted. */
  initial?: { file: string; line?: number };
  onPick?: (at: FileLine) => void;
  picked?: FileLine;
  marks?: Record<string, Record<number, LineMark>>;
  editable?: string;
  editor?: ReactNode;
}

/** The files of a small crate that ships inside a problem. */
export function CrateBrowser({ files, initial, ...rest }: Props) {
  const { t } = useApp();
  const paths = files.map((f) => f.path);
  // Every folder starts open: the layout of the crate is what is being read.
  const folders = [...new Set(paths.flatMap((p) => p.split('/').slice(0, -1).map((_, i, all) => all.slice(0, i + 1).join('/'))))];
  return (
    <ProjectBrowser
      label={t('crateLabel')}
      files={paths}
      load={(path) => files.find((f) => f.path === path)!}
      initial={initial ?? { file: paths.includes('src/main.rs') ? 'src/main.rs' : paths[0] }}
      initiallyOpen={folders}
      compact
      {...rest}
    />
  );
}
