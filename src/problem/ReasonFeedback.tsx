import { LoaderCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ProblemStep } from '../../shared/types.ts';
import { api } from '../api.ts';
import { Markdown } from '../components/Markdown.tsx';
import { useApp } from '../state.tsx';

const requested = new Set<string>();

/** The LLM's read of the reason a learner wrote next to a compile or panic answer. */
export function ReasonFeedback({ step, onUpdate }: { step: ProblemStep; onUpdate: (next: ProblemStep) => void }) {
  const { t, locale, meta } = useApp();
  const { problem, state } = step;
  const [loading, setLoading] = useState(false);
  const feedback = state?.reasonFeedback;
  const connected = meta ? meta.activeProvider !== null : false;
  const key = `${problem.id}:${state?.attempts}`;

  useEffect(() => {
    if (feedback || !connected || requested.has(key)) return;
    requested.add(key);
    setLoading(true);
    api
      .reasonFeedback(problem.id, locale)
      .then((res) => onUpdate({ ...step, state: res.state }))
      // This feedback is a bonus; without it the verified result still stands.
      .catch(() => {})
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feedback, connected, key]);

  if (!feedback && !loading) return null;
  return (
    <div className="result-block">
      <h3>{t('reasonFeedback')}</h3>
      {feedback ? (
        <Markdown>{feedback}</Markdown>
      ) : (
        <p className="muted">
          <LoaderCircle size={14} aria-hidden data-spin /> {t('reasonFeedbackLoading')}
        </p>
      )}
    </div>
  );
}
