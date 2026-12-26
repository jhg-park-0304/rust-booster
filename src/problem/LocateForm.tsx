import { Check, Lock, MousePointerClick, Unlock } from 'lucide-react';
import { useState } from 'react';
import type { FileLine, LocateProblem, RouteHop } from '../../shared/types.ts';
import { api } from '../api.ts';
import type { LineMark } from '../components/CodeBlock.tsx';
import { ProjectBrowser } from '../components/ProjectBrowser.tsx';
import type { Translate } from '../i18n.ts';
import { useApp } from '../state.tsx';
import type { FormProps } from './ProblemView.tsx';

/** One sentence saying what a step of the route does. */
export function hopText(hop: RouteHop, t: Translate): string {
  switch (hop.step) {
    case 'start':
      return t('hopStart');
    case 'crate':
      return t('hopCrate', { name: hop.name ?? '', loads: hop.loads ?? '' });
    case 'root':
      return t('hopRoot', { loads: hop.loads ?? '' });
    case 'root-default':
      return t('hopRootDefault', { loads: hop.loads ?? '' });
    case 're-export':
      return t('hopReexport', { name: hop.name ?? '' });
    case 'mod':
      return t('hopMod', { name: hop.name ?? '', loads: hop.loads ?? '' });
    case 'inline-mod':
      return t('hopInlineMod', { name: hop.name ?? '' });
    case 'def':
      return t('hopDef', { name: hop.name ?? '' });
  }
}

export function LocateForm({
  problem,
  step,
  busy,
  onSubmit,
  jump,
}: FormProps<LocateProblem> & { jump?: FileLine & { seq: number } }) {
  const { t } = useApp();
  const { repo, start } = problem;
  const answered = step.state?.answer.kind === 'locate' ? step.state.answer : undefined;
  const reveal = step.reveal?.kind === 'locate' ? step.reveal : undefined;
  const [picked, setPicked] = useState<FileLine | undefined>(
    answered && { file: answered.file, line: answered.line },
  );
  const [nudge, setNudge] = useState(false);

  const marks: Record<string, Record<number, LineMark>> = {};
  const mark = (at: FileLine, value: LineMark) => ((marks[at.file] ??= {})[at.line] = value);
  mark(start, { tone: 'related', note: problem.name ? t('locateStartName', { name: problem.name }) : t('locateStart') });
  if (reveal) {
    if (answered) mark(answered, { tone: 'chosen', note: t('yourLine') });
    // The route is shown on the code itself, one note per step.
    reveal.route.forEach((hop, i) => {
      if (hop.step !== 'start') mark(hop, { tone: 'related', note: `${i + 1}. ${hopText(hop, t)}` });
    });
    mark(reveal, { tone: 'target', note: t('locateTarget') });
  }

  return (
    <>
      <ProjectBrowser
        label={repo.name}
        files={repo.files}
        load={(path) => api.repoFile(repo.id, path, problem.id)}
        loadKey={answered ? 'answered' : 'open'}
        initial={start}
        initiallyOpen={['src']}
        jump={jump}
        onPick={answered ? undefined : (at) => {
          setPicked(at);
          setNudge(false);
        }}
        picked={answered ? undefined : picked}
        marks={marks}
        header={
          <>
            <p className="browser-source">
              <a href={`${repo.url}/tree/${repo.commit}`} target="_blank" rel="noreferrer noopener">
                {repo.name}
              </a>
              <span>
                {t('repoSnapshot', { commit: repo.commit.slice(0, 7), license: repo.license })}
              </span>
            </p>
            <p className="browser-lock" data-open={answered ? '' : undefined}>
              {answered ? <Unlock size={13} aria-hidden /> : <Lock size={13} aria-hidden />}
              {t(answered ? 'locateUnlocked' : 'locateLocked')}
            </p>
          </>
        }
      />

      {!answered && (
        <form
          className="answer"
          onSubmit={(e) => {
            e.preventDefault();
            if (!picked) {
              setNudge(true);
              return;
            }
            onSubmit({ kind: 'locate', ...picked });
          }}
        >
          <p className="pick-callout" data-done={picked ? '' : undefined} role="status">
            {picked ? <Check size={16} aria-hidden /> : <MousePointerClick size={16} aria-hidden />}
            {picked ? t('locatePicked', { file: picked.file, line: picked.line }) : t('locatePick')}
          </p>
          <div className="answer-actions">
            <button type="submit" className="button button-primary" disabled={busy}>
              {busy ? t('submitting') : t('submit')}
            </button>
            {nudge && !picked && (
              <p className="form-error" role="alert">
                {t('locatePickFirst')}
              </p>
            )}
          </div>
        </form>
      )}
    </>
  );
}
