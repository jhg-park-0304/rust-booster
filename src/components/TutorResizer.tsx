import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { useApp } from '../state.tsx';

const DEFAULT = 400;
const MIN = 320;
const MAX = 1000;
const LESSON_MIN = 480;
const STEP = 24;

/** The grip on the tutor's left edge: drag it, use the arrow keys, or double-click to reset. */
export function TutorResizer() {
  const { t, tutorWidth, setTutorWidth } = useApp();
  const grip = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; from: number; width: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  const currentWidth = () => grip.current!.parentElement!.getBoundingClientRect().width;

  const clamp = (width: number) => {
    const panel = grip.current!.parentElement!;
    // On narrow windows the panel floats over the lesson and may cover it.
    const floats = getComputedStyle(panel).position === 'fixed';
    const room = floats ? window.innerWidth : panel.parentElement!.clientWidth - LESSON_MIN;
    return Math.round(Math.max(MIN, Math.min(width, room, MAX)));
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const from = currentWidth();
    drag.current = { x: e.clientX, from, width: from };
    setDragging(true);
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || e.clientX === d.x) return;
    d.width = clamp(d.from + d.x - e.clientX);
    // Written straight to the element, so the conversation is not rendered again on every move.
    grip.current!.closest<HTMLElement>('.workspace')!.style.setProperty('--tutor-w', `${d.width}px`);
  };

  const onDragEnd = () => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    setDragging(false);
    if (d.width !== d.from) setTutorWidth(d.width);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const next = {
      ArrowLeft: () => currentWidth() + STEP,
      ArrowRight: () => currentWidth() - STEP,
      Home: () => MIN,
      End: () => MAX,
    }[e.key];
    if (!next) return;
    e.preventDefault();
    setTutorWidth(clamp(next()));
  };

  return (
    <div
      ref={grip}
      className="tutor-resizer"
      role="separator"
      aria-orientation="vertical"
      aria-label={t('tutorResize')}
      aria-valuemin={MIN}
      aria-valuemax={MAX}
      aria-valuenow={tutorWidth ?? DEFAULT}
      title={t('tutorResizeHint')}
      tabIndex={0}
      data-dragging={dragging || undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onLostPointerCapture={onDragEnd}
      onDoubleClick={() => setTutorWidth(null)}
      onKeyDown={onKeyDown}
    />
  );
}
