// The learner's answers, grades and settings, kept in one JSON file under
// .data/ so they survive restarts and stay on this machine.

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { ProblemState, Settings } from '../shared/types.ts';
import { ROOT } from './content.ts';

const DATA_DIR = process.env.RB_DATA_DIR ?? path.join(ROOT, '.data');
const FILE = path.join(DATA_DIR, 'progress.json');

interface Store {
  version: 1;
  settings: Settings;
  problems: Record<string, ProblemState>;
}

const DEFAULTS: Store = {
  version: 1,
  settings: { provider: 'auto', model: '' },
  problems: {},
};

function read(): Store {
  if (!existsSync(FILE)) return structuredClone(DEFAULTS);
  try {
    const parsed = JSON.parse(readFileSync(FILE, 'utf8')) as Partial<Store>;
    return {
      version: 1,
      settings: { ...DEFAULTS.settings, ...parsed.settings },
      problems: parsed.problems ?? {},
    };
  } catch (err) {
    // Never overwrite a file we could not read: keep it aside for the learner.
    const backup = `${FILE}.unreadable-${Date.now()}`;
    renameSync(FILE, backup);
    console.warn(`Could not read ${FILE} (${(err as Error).message}). Moved it to ${backup}.`);
    return structuredClone(DEFAULTS);
  }
}

let store = read();

function persist(): void {
  mkdirSync(DATA_DIR, { recursive: true });
  const tmp = `${FILE}.tmp`;
  writeFileSync(tmp, `${JSON.stringify(store, null, 2)}\n`);
  renameSync(tmp, FILE);
}

export const progress = {
  get(problemId: string): ProblemState | undefined {
    return store.problems[problemId];
  },
  set(problemId: string, state: ProblemState): void {
    store.problems[problemId] = state;
    persist();
  },
  reset(problemId: string): void {
    delete store.problems[problemId];
    persist();
  },
  settings(): Settings {
    return store.settings;
  },
  setSettings(settings: Settings): void {
    store.settings = settings;
    persist();
  },
};
