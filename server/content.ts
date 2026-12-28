// Loads the curriculum from content/ and validates it against the schema.

import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml } from 'yaml';
import type { z } from 'zod';
import type { Locale } from '../shared/types.ts';
import { cratesStamp } from './crates.ts';
import { loadRepos, RepoError, type Repo } from './repos.ts';
import {
  ChapterDef,
  DOC_TESTS,
  ENTRY_FILE,
  FactsFile,
  INPUT_SLOT,
  LessonDef,
  LIB_FILE,
  MANIFEST_FILE,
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
  /** The crates its chapter gives to every problem: see crates.ts. */
  crates: readonly string[];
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
  repos: Map<string, Repo>;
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

function checkProblem(def: ProblemDef, file: string, repos: Map<string, Repo>): void {
  const fail = (msg: string) => {
    throw new ContentError(`${path.relative(ROOT, file)}: ${msg}`);
  };

  // The title is shown as plain text, in the page and in the step list.
  if (def.title.ko.includes('`') || def.title.en.includes('`')) fail('a title is plain text: write it without backticks');

  if (def.kind === 'cli' && (def.expect.exit === undefined) !== (def.expect.ends === false))
    fail('expect.exit is required, except with `ends: false`, where the program has no exit code');

  if (def.kind === 'trace' || def.kind === 'compile' || def.kind === 'fix' || def.kind === 'tests' || def.kind === 'cli') {
    if ((def.code === undefined) === (def.files === undefined)) fail('set exactly one of code and files');
    // In test mode the files are a cargo package, which may be a library.
    const testMode = def.kind === 'tests' || ((def.kind === 'compile' || def.kind === 'fix') && def.test === true);
    if (def.files) {
      const paths = def.files.map((f) => f.path);
      if (new Set(paths).size !== paths.length) fail('files has the same path twice');
      // In a workspace the crate roots are in the members' directories, and only cargo can build it.
      const manifest = def.files.find((f) => f.path === MANIFEST_FILE)?.code ?? '';
      const workspace = /^\[workspace\]/m.test(manifest);
      const has = (root: string) => paths.some((p) => p === root || (workspace && p.endsWith(`/${root}`)));
      if (testMode && !has(LIB_FILE) && !has(ENTRY_FILE)) fail(`files must include ${LIB_FILE} or ${ENTRY_FILE}`);
      if (!testMode && !has(ENTRY_FILE)) fail(`files must include the crate root ${ENTRY_FILE}`);
      const runs = def.kind === 'cli' ? [def.run] : def.kind === 'fix' ? def.runs : undefined;
      if (workspace && !testMode && !runs) fail('a workspace is built by cargo: use test mode, a cli problem or a fix with runs');
      for (const run of runs ?? []) {
        if (workspace && !run.package) fail('in a workspace, package must name the member whose program runs');
        if (run.package && !paths.includes(`${run.package}/${ENTRY_FILE}`))
          fail(`package "${run.package}" needs ${run.package}/${ENTRY_FILE} among files`);
      }
      if (def.kind === 'compile' && !def.expect.compiles && !paths.includes(def.expect.file ?? ''))
        fail('expect.file must name one of files when expect.compiles is false');
      if (def.kind === 'fix' && !paths.includes(def.edit ?? '')) fail('edit must name one of files');
    } else if ((def.kind === 'fix' && def.edit) || (def.kind === 'compile' && def.expect.file)) {
      fail('edit and expect.file are only for problems with files');
    }
  }

  switch (def.kind) {
    case 'locate': {
      const repo = repos.get(def.repo);
      if (!repo) return fail(`no repository "${def.repo}" under content/repos`);
      for (const f of [def.start.file, def.find.file, def.expect.file])
        if (!repo.files.includes(f)) fail(`${def.repo} has no file "${f}"`);
      break;
    }
    case 'compile':
      if (def.test && def.expect.compiles)
        fail('a test-mode compile problem must fail to compile; ask what the tests report with a tests problem');
      if (def.expect.compiles && def.expect.stdout === undefined)
        fail('expect.stdout is required when expect.compiles is true');
      if (!def.expect.compiles && (!def.expect.error || !def.expect.line))
        fail('expect.error and expect.line are required when expect.compiles is false');
      break;
    case 'fix':
      if (def.test && def.runs) fail('set at most one of test and runs');
      if (def.starter.error && def.starter.fails) fail('set only one of starter.error and starter.fails');
      // A program judged by its runs may build and still be wrong, with no error to name.
      if (!def.runs && !def.starter.error && !def.starter.fails)
        fail('set exactly one of starter.error and starter.fails');
      if (def.starter.fails && !def.test) fail('starter.fails is only for test mode');
      if (def.test && def.expect) fail('a test-mode fix has no expect: the goal is that every test passes');
      if (def.runs && def.expect) fail('a fix with runs has no expect: each run states its own');
      if (!def.test && !def.runs && !def.expect) fail('expect.stdout is required');
      break;
    case 'tests': {
      const paths = def.files?.map((f) => f.path);
      const ids = def.expect.map((e) => `${e.file ?? ''} ${e.test}`);
      if (new Set(ids).size !== ids.length) fail('expect lists the same test twice');
      for (const e of def.expect) {
        if (paths && e.file !== DOC_TESTS && !paths.includes(e.file ?? ''))
          fail(`expect: "${e.test}" must name the file of its crate, or ${DOC_TESTS}`);
        if (!paths && e.file) fail('expect.file is only for problems with files');
      }
      break;
    }
    case 'panic':
      if (def.code.split(INPUT_SLOT).length !== 2) fail(`code must contain ${INPUT_SLOT} exactly once`);
      break;
    case 'review':
      if (def.test && (def.harness !== undefined || def.expect || def.improved?.harness || def.improved?.expect))
        fail('a test-mode review has no harness and no expect: its tests must pass');
      if (def.test && def.run) fail('a test-mode review has no run');
      if (def.data && !def.run) fail('data is only for a review with run');
      if (!def.test && !def.expect) fail('expect.stdout is required');
      if (!def.test && def.harness === undefined && !def.run)
        fail('harness is required, unless the code is a whole program started with run');
      break;
    case 'compare':
    case 'design': {
      if (def.kind === 'compare' && def.test && (def.expect || def.run))
        fail('a test-mode compare has no expect and no run: the tests of every variant must pass');
      if (def.kind === 'compare' && def.run && !def.expect) fail('run needs expect.stdout: what every variant prints for it');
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

  let repos: Map<string, Repo>;
  try {
    repos = loadRepos();
  } catch (err) {
    throw err instanceof RepoError ? new ContentError(err.message) : err;
  }

  const chapterDirs = readdirSync(CONTENT_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(path.join(CONTENT_DIR, d.name, 'chapter.yaml')))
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
        crates: chapterDef.crates,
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
        checkProblem(problem, file, repos);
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
  return { chapters, lessons, problems, repos };
}

/**
 * Facts are tied to the exact definition they were measured from, and for a
 * locate problem also to the repository snapshot and index it was checked in.
 * A problem that can use crates is tied to their exact versions as well.
 */
export function hashProblem(def: ProblemDef, repos: Map<string, Repo>, crates: readonly string[] = []): string {
  const hash = createHash('sha256').update(JSON.stringify(def));
  if (def.kind === 'locate') hash.update(repos.get(def.repo)?.stamp ?? '');
  if (crates.length > 0) hash.update(`${crates.join(',')} ${cratesStamp()}`);
  return hash.digest('hex').slice(0, 16);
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
  for (const [problemId, { def, lesson }] of content.problems) {
    const entry = file.problems[problemId];
    if (!entry || entry.hash !== hashProblem(def, content.repos, lesson.crates) || entry.facts.kind !== def.kind)
      stale.push(problemId);
    else byProblem.set(problemId, entry.facts);
  }
  if (stale.length > 0)
    throw new ContentError(
      `content/facts.json is out of date for: ${stale.join(', ')}. Run \`pnpm verify\`.`,
    );
  return { rustc: file.rustc, byProblem };
}

export { ContentError };
