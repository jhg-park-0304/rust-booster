import type { CurriculumLesson, CurriculumView } from '../shared/types.ts';

/** Probes are warm-ups, so progress counts only the problems after the card. */
export function lessonProgress(lesson: CurriculumLesson): { done: number; total: number } {
  const counted = lesson.problems.filter((p) => !p.probe);
  return {
    done: counted.filter((p) => p.status !== undefined || p.pending).length,
    total: counted.length,
  };
}

/** The first lesson that still has unanswered problems, or the first lesson. */
export function resumeLesson(curriculum: CurriculumView): CurriculumLesson | undefined {
  const lessons = curriculum.chapters.flatMap((c) => c.lessons);
  return (
    lessons.find((l) => {
      const p = lessonProgress(l);
      return p.done < p.total;
    }) ?? lessons[0]
  );
}

export function hasStarted(curriculum: CurriculumView): boolean {
  return curriculum.chapters.some((c) => c.lessons.some((l) => l.problems.some((p) => p.status || p.pending)));
}
