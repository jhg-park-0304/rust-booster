import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { createApp } from './app.ts';
import { ContentError, loadContent, loadFacts, ROOT } from './content.ts';
import { buildCrates, CratesError } from './crates.ts';
import { rustcVersion } from './rust.ts';

const PORT = Number(process.env.PORT ?? 4317);
const DEV_WEB_PORT = 5173;
const dev = process.env.RB_DEV === '1';

let content;
let facts;
try {
  content = loadContent();
  facts = loadFacts(content);
} catch (err) {
  if (!(err instanceof ContentError)) throw err;
  console.error(`\nCould not load the curriculum:\n${err.message}\n`);
  process.exit(1);
}

const app = createApp({ content, facts, ports: dev ? [PORT, DEV_WEB_PORT] : [PORT] });

const dist = path.join(ROOT, 'dist');
if (!dev) {
  if (!existsSync(path.join(dist, 'index.html'))) {
    console.error('\nThe web app has not been built yet. Run `pnpm build` first, or use `pnpm dev`.\n');
    process.exit(1);
  }
  app.use('*', serveStatic({ root: path.relative(process.cwd(), dist) || '.' }));
  // Client-side routes resolve to the single page. A missing file or API route
  // stays a 404, and the page is read each time so a rebuild needs no restart.
  app.get('*', (c) => {
    const { pathname } = new URL(c.req.url);
    if (pathname.startsWith('/api/') || path.extname(pathname)) return c.notFound();
    return c.html(readFileSync(path.join(dist, 'index.html'), 'utf8'));
  });
}

const rustc = await rustcVersion();

// 127.0.0.1 only: this server runs code, so it must not be reachable from the network.
serve({ fetch: app.fetch, port: PORT, hostname: '127.0.0.1' }, () => {
  const url = `http://localhost:${dev ? DEV_WEB_PORT : PORT}`;
  console.log(`\nRust Booster is running at ${url}`);
  console.log(`  curriculum: ${content.problems.size} problems, verified with ${facts.rustc}`);
  if (!rustc)
    console.log('  rustc was not found on PATH. Reading works, but "fix" problems need Rust: https://rustup.rs');
  else if (rustc !== facts.rustc)
    console.log(`  your toolchain is ${rustc}; error messages may differ slightly from the verified ones`);
  console.log('');
});

// A chapter that uses crates needs them built before its code can run. Doing it
// now means the first submission does not wait for it. The server works meanwhile.
if (rustc && content.chapters.some((chapter) => chapter.def.crates.length > 0))
  buildCrates().catch((err) => console.error(err instanceof CratesError ? `${err.message}\n` : err));
