// Loads the curriculum from content/ and validates it against the schema.

import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml } from 'yaml';
import type { z } from 'zod';
import type { Locale } from '../shared/types.ts';
import {
  ChapterDef,
  FactsFile,
  INPUT_SLOT,
  LessonDef,
  ProblemDef,
  type ProblemFacts,
} from './schema.ts';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const CONTENT_DIR = path.join(ROOT, 'content');
export const FACTS_PATH = path.join(CONTENT_DIR, 'facts.json');

/** Languages a lesson can be contrasted with. Only Python is written so far. */
export const CONTRAST_LANGS = ['python'] as const;

export interface Lesson {
  def: LessonDef;
  chapterId: string;
  card: Record<Locale, string>;
  contrast: Partial<Record<string, Record<Locale, string>>>;
  probes: ProblemDef[];
  problems: ProblemDef[];
}

export interface Chapter {
  def: ChapterDef;
  lessons: Lesson[];
}

export interface Content {
  chapters: Chapter[];
  lessons: Map<string, Lesson>;
  problems: Map<string, { def: ProblemDef; lesson: Lesson; probe: boolean }>;
}

class ContentError extends Error {}

function readYaml(file: string): unknown {
  return parseYaml(readFileSync(file, 'utf8'));
}

function parseWith<S extends z.ZodType>(schema: S, file: string): z.infer<S> {
  const res = schema.safeParse(readYaml(file));
  if (!res.success) {
    const issues = res.error.issues
      .map((i) => `  ${i.path.map(String).join('.') || '(root)'}: ${i.message}`)
      .join('\n');
    throw new ContentError(`${path.relative(ROOT, file)} is invalid:\n${issues}`);
  }
  return res.data;
}

function readLocalized(dir: string, stem: string): Record<Locale, string> {
  const read = (locale: Locale) => {
    const file = path.join(dir, `${stem}.${locale}.md`);
    if (!existsSync(file)) throw new ContentError(`missing ${path.relative(ROOT, file)}`);
    return readFileSync(file, 'utf8').trim();
  };
  return { ko: read('ko'), en: read('en') };
}

function checkProblem(def: ProblemDef, file: string): void {
  const fail = (msg: string) => {
    throw new ContentError(`${path.relative(ROOT, file)}: ${msg}`);
  };
  switch (def.kind) {
    case 'compile':
      if (def.expect.compiles && def.expect.stdout === undefined)
        fail('expect.stdout is required when expect.compiles is true');
      if (!def.expect.compiles && (!def.expect.error || !def.expect.line))
        fail('expect.error and expect.line are required when expect.compiles is false');
      break;
    case 'panic':
      if (def.code.split(INPUT_SLOT).length !== 2) fail(`code must contain ${INPUT_SLOT} exactly once`);
      break;
    case 'compare':
    case 'design': {
      const ids = (def.kind === 'compare' ? def.variants : def.options).map((v) => v.id);
      if (!ids.includes(def.best)) fail(`best "${def.best}" is not one of ${ids.join(', ')}`);
      break;
    }
    default:
      break;
  }
}

export function loadContent(): Content {
  const chapters: Chapter[] = [];
  const lessons = new Map<string, Lesson>();
  const problems: Content['problems'] = new Map();

  const chapterDirs = readdirSync(CONTENT_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();

  for (const chapterDir of chapterDirs) {
    const chapterPath = path.join(CONTENT_DIR, chapterDir);
    const chapterDef = parseWith(ChapterDef, path.join(chapterPath, 'chapter.yaml'));
    const chapter: Chapter = { def: chapterDef, lessons: [] };

    for (const lessonDir of chapterDef.lessons) {
      const lessonPath = path.join(chapterPath, lessonDir);
      const def = parseWith(LessonDef, path.join(lessonPath, 'lesson.yaml'));
      if (lessons.has(def.id)) throw new ContentError(`duplicate lesson id ${def.id}`);

      const contrast: Lesson['contrast'] = {};
      for (const lang of CONTRAST_LANGS) {
        if (existsSync(path.join(lessonPath, `${lang}.ko.md`)))
          contrast[lang] = readLocalized(lessonPath, lang);
      }

      const lesson: Lesson = {
        def,
        chapterId: chapterDef.id,
        card: readLocalized(lessonPath, 'card'),
        contrast,
        probes: [],
        problems: [],
      };

      const load = (problemId: string, probe: boolean) => {
        const file = path.join(lessonPath, 'problems', `${problemId}.yaml`);
        if (!existsSync(file)) throw new ContentError(`missing ${path.relative(ROOT, file)}`);
        const problem = parseWith(ProblemDef, file);
        if (problem.id !== problemId)
          throw new ContentError(`${path.relative(ROOT, file)}: id "${problem.id}" must match the file name`);
        if (problems.has(problem.id)) throw new ContentError(`duplicate problem id ${problem.id}`);
        checkProblem(problem, file);
        problems.set(problem.id, { def: problem, lesson, probe });
        return problem;
      };
      lesson.probes = def.probes.map((p) => load(p, true));
      lesson.problems = def.problems.map((p) => load(p, false));

      lessons.set(def.id, lesson);
      chapter.lessons.push(lesson);
    }
    chapters.push(chapter);
  }
  return { chapters, lessons, problems };
}

/** Facts are tied to the exact definition they were measured from. */
export function hashProblem(def: ProblemDef): string {
  return createHash('sha256').update(JSON.stringify(def)).digest('hex').slice(0, 16);
}

export interface Facts {
  rustc: string;
  byProblem: Map<string, ProblemFacts>;
}

/**
 * Returns verified facts for every problem, or throws naming the problems whose
 * facts are missing or stale so nobody is served an unverified answer.
 */
export function loadFacts(content: Content): Facts {
  if (!existsSync(FACTS_PATH))
    throw new ContentError('content/facts.json is missing. Run `pnpm verify` to generate it.');
  const file = FactsFile.parse(JSON.parse(readFileSync(FACTS_PATH, 'utf8')));
  const byProblem = new Map<string, ProblemFacts>();
  const stale: string[] = [];
  for (const [problemId, { def }] of content.problems) {
    const entry = file.problems[problemId];
    if (!entry || entry.hash !== hashProblem(def) || entry.facts.kind !== def.kind) stale.push(problemId);
    else byProblem.set(problemId, entry.facts);
  }
  if (stale.length > 0)
    throw new ContentError(
      `content/facts.json is out of date for: ${stale.join(', ')}. Run \`pnpm verify\`.`,
    );
  return { rustc: file.rustc, byProblem };
}

export { ContentError };
