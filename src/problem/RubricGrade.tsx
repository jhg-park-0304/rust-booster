import { LoaderCircle } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import type { GradePoint, ProblemStep, ReviewIssue } from '../../shared/types.ts';
import { api } from '../api.ts';
import { InlineCode } from '../components/InlineCode.tsx';
import { Markdown } from '../components/Markdown.tsx';
import type { StringKey } from '../i18n.ts';
import { useApp } from '../state.tsx';

interface Props {
  step: ProblemStep;
  onUpdate: (next: ProblemStep) => void;
}

interface Item {
  id: string;
  core: boolean;
  body: ReactNode;
}

const STATUS_KEY: Record<GradePoint['status'], StringKey> = {
  hit: 'gradeHit',
  partial: 'gradePartial',
  miss: 'gradeMiss',
};

/** Requests already sent, so a re-render never grades the same answer twice. */
const requested = new Set<string>();

function IssueBody({ issue, lineRef }: { issue: ReviewIssue; lineRef: string | undefined }) {
  const { t } = useApp();
  return (
    <>
      <p className="issue-title">
        <span className="pill" data-tone={issue.severity}>
          {t(`severity_${issue.severity}`)}
        </span>
        <strong>
          <InlineCode>{issue.title}</InlineCode>
        </strong>
        {lineRef && <span className="issue-lines">{lineRef}</span>}
      </p>
      <Markdown>{issue.detail}</Markdown>
    </>
  );
}

export function RubricGrade({ step, onUpdate }: Props) {
  const { t, locale, meta } = useApp();
  const { problem, state, reveal } = step;
  const [phase, setPhase] = useState<'idle' | 'grading' | 'self'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [ticks, setTicks] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const grade = state?.grade;
  const connected = meta ? meta.activeProvider !== null : undefined;
  const key = `${problem.id}:${state?.attempts}`;

  const runGrade = async () => {
    setPhase('grading');
    setError(null);
    try {
      const res = await api.grade(problem.id, locale);
      onUpdate({ ...step, state: res.state });
      setPhase('idle');
    } catch (err) {
      setError((err as Error).message);
      setPhase('idle');
    }
  };

  // Grade automatically, once, as soon as an ungraded answer is on screen.
  useEffect(() => {
    if (grade || connected !== true || requested.has(key)) return;
    requested.add(key);
    void runGrade();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grade, connected, key]);

  if (!state || !reveal) return null;

  const lineRef = (lines: number[]) => (lines.length > 0 ? t('lineRef', { lines: lines.join(', ') }) : undefined);

  const items: Item[] =
    reveal.kind === 'review'
      ? reveal.issues.map((issue) => ({
          id: issue.id,
          core: issue.severity === 'major',
          body: <IssueBody issue={issue} lineRef={lineRef(issue.lines)} />,
        }))
      : reveal.kind === 'compare' || reveal.kind === 'design'
        ? reveal.rubric.map((r) => ({ id: r.id, core: r.core, body: <Markdown>{r.point}</Markdown> }))
        : [];

  const saveSelf = async () => {
    setSaving(true);
    setError(null);
    try {
      const res = await api.selfAssess(problem.id, ticks);
      onUpdate({ ...step, state: res.state });
      setPhase('idle');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const selfMode = !grade && (phase === 'self' || connected === false);
  const grading = phase === 'grading';

  return (
    <div className="result-block rubric">
      <div className="rubric-head">
        <h3>{reveal.kind === 'review' ? t('issues') : t('rubric')}</h3>
        {grade && <span className="rubric-source">{t(grade.source === 'llm' ? 'gradedByLlm' : 'gradedBySelf')}</span>}
        {grading && (
          <span className="rubric-source">
            <LoaderCircle size={14} aria-hidden data-spin />
            {t('grading')}
          </span>
        )}
      </div>

      {selfMode && (
        <p className="rubric-lead">{connected === false ? t('selfAssessNoLlm') : t('selfAssessLead')}</p>
      )}

      <ul className="rubric-list">
        {items.map((item) => {
          const point = grade?.points.find((p) => p.id === item.id);
          return (
            <li key={item.id} className="rubric-item" data-status={point?.status}>
              {selfMode && (
                <input
                  type="checkbox"
                  aria-label={t('gradeHit')}
                  checked={ticks.includes(item.id)}
                  onChange={(e) =>
                    setTicks(e.target.checked ? [...ticks, item.id] : ticks.filter((id) => id !== item.id))
                  }
                />
              )}
              <div className="rubric-body">
                {item.body}
                {point?.note && (
                  <p className="rubric-note">
                    <InlineCode>{point.note}</InlineCode>
                  </p>
                )}
              </div>
              <div className="rubric-flags">
                {point && (
                  <span className="pill" data-tone={point.status}>
                    {t(STATUS_KEY[point.status])}
                  </span>
                )}
                {!item.core && <span className="pill">{t('bonus')}</span>}
              </div>
            </li>
          );
        })}
      </ul>

      {reveal.kind === 'review' && reveal.decoys.length > 0 && (
        <>
          <h3 className="rubric-sub">{t('decoys')}</h3>
          <ul className="rubric-list">
            {reveal.decoys.map((decoy) => (
              <li key={decoy.id} className="rubric-item" data-decoy>
                <div className="rubric-body">
                  <p className="issue-title">
                    <strong>
                      <InlineCode>{decoy.title}</InlineCode>
                    </strong>
                    {lineRef(decoy.lines) && <span className="issue-lines">{lineRef(decoy.lines)}</span>}
                  </p>
                  <Markdown>{decoy.detail}</Markdown>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {grade && grade.incorrectClaims.length > 0 && (
        <div className="claims">
          <h3 className="rubric-sub">{t('incorrectClaims')}</h3>
          <ul>
            {grade.incorrectClaims.map((claim) => (
              <li key={claim}>
                <InlineCode>{claim}</InlineCode>
              </li>
            ))}
          </ul>
        </div>
      )}

      {grade?.summary && (
        <div className="grade-summary">
          <h3 className="rubric-sub">{t('feedback')}</h3>
          <p>
            <InlineCode>{grade.summary}</InlineCode>
          </p>
        </div>
      )}

      {error && (
        <p className="form-error" role="alert">
          {t('gradeFailed', { error })}
        </p>
      )}

      <div className="rubric-actions">
        {selfMode && (
          <button type="button" className="button button-primary" onClick={saveSelf} disabled={saving}>
            {t('saveSelfAssess')}
          </button>
        )}
        {!grade && !grading && connected && (error || phase === 'self') && (
          <button type="button" className="button" onClick={runGrade}>
            {t('retry')}
          </button>
        )}
        {!grade && !grading && connected && error && phase !== 'self' && (
          <button type="button" className="button button-quiet" onClick={() => setPhase('self')}>
            {t('selfAssessInstead')}
          </button>
        )}
        {grade?.source === 'self' && connected && !grading && (
          <button type="button" className="button button-quiet" onClick={runGrade}>
            {t('regrade')}
          </button>
        )}
      </div>
    </div>
  );
}
