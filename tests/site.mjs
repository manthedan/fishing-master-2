/* A copy of the site to test: a folder, or a commit, whose web/ is taken out of git and
   laid beside. And a server that sends it the way its real host does: compressed, and
   asked about again on every visit. The pages are isolated, so their clocks are fine. */
import { execFileSync } from 'node:child_process'; import { createHash } from 'node:crypto'; import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'; import { createServer } from 'node:http'; import { tmpdir } from 'node:os'; import path from 'node:path'; import { brotliCompressSync } from 'node:zlib';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' };

export const folder = (name = path.join(import.meta.dirname, '../web')) => {
  for (const f of [name, path.join(name, 'web')]) if (existsSync(path.join(f, 'index.html'))) return path.resolve(f);
  const out = mkdtempSync(path.join(tmpdir(), 'fm-old-')); process.once('exit', () => rmSync(out, { recursive: true, force: true }));
  execFileSync('tar', ['-x', '-C', out], { input: execFileSync('git', ['archive', name, 'web'], { cwd: path.join(import.meta.dirname, '..'), maxBuffer: 1 << 28 }) }); return path.join(out, 'web');
};

// roots: { '/old/': folder, ... }. pages: { '/': html }, for pages of the test's own.
export const serve = async (roots, pages = {}) => {
  const kept = new Map(), find = url => {
    if (kept.has(url)) return kept.get(url);
    const root = Object.keys(roots).find(r => url.startsWith(r)), file = root && path.join(roots[root], url.slice(root.length) || 'index.html'), body = pages[url] ?? (file && existsSync(file) ? readFileSync(file) : null); if (body === null) return null;
    const type = TYPES[path.extname(file || '.html')] || 'text/html; charset=utf-8', text = !/png|jpeg/.test(type), it = { type, text, body: text ? brotliCompressSync(body) : body, tag: `"${createHash('sha1').update(body).digest('hex')}"` }; kept.set(url, it); return it;
  };
  for (const [r, dir] of Object.entries(roots)) for (const f of readdirSync(dir, { recursive: true, withFileTypes: true })) if (f.isFile()) find(r + path.relative(dir, path.join(f.parentPath, f.name))); // pressed before the clock starts
  const server = createServer((q, a) => {
    const it = find(q.url.split('?')[0]); if (!it) return a.writeHead(404).end();
    const head = { 'content-type': it.type, etag: it.tag, 'cache-control': 'public, max-age=0, must-revalidate', 'cross-origin-opener-policy': 'same-origin', 'cross-origin-embedder-policy': 'require-corp', 'cross-origin-resource-policy': 'same-origin', ...it.text && { 'content-encoding': 'br' } };
    if (q.headers['if-none-match'] === it.tag) a.writeHead(304, head).end(); else a.writeHead(200, { ...head, 'content-length': it.body.length }).end(it.body);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r)); return { url: `http://127.0.0.1:${server.address().port}`, close: () => server.close() };
};
