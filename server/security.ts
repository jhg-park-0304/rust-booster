// This server compiles and runs code, so it must only ever answer the app's own
// page. Binding to 127.0.0.1 keeps other machines out; these checks keep other
// web pages out (cross-site requests and DNS rebinding).

import type { MiddlewareHandler } from 'hono';

export function localOnly(ports: number[]): MiddlewareHandler {
  const hosts = new Set(ports.flatMap((p) => [`localhost:${p}`, `127.0.0.1:${p}`, `[::1]:${p}`]));
  const origins = new Set([...hosts].map((h) => `http://${h}`));

  return async (c, next) => {
    // A page on another domain that resolves to 127.0.0.1 still sends its own Host.
    const host = c.req.header('host');
    if (!host || !hosts.has(host)) return c.json({ error: 'forbidden host' }, 403);

    // Browsers attach Origin to every cross-site request and to same-site writes.
    const origin = c.req.header('origin');
    if (origin && !origins.has(origin)) return c.json({ error: 'forbidden origin' }, 403);

    const site = c.req.header('sec-fetch-site');
    if (site && site !== 'same-origin' && site !== 'none') return c.json({ error: 'forbidden site' }, 403);

    if (c.req.method !== 'GET' && c.req.method !== 'HEAD') {
      // A JSON content type cannot be sent cross-site without a preflight,
      // and this server never answers one.
      const type = c.req.header('content-type') ?? '';
      if (!type.startsWith('application/json')) return c.json({ error: 'expected application/json' }, 415);
    }
    await next();
  };
}
