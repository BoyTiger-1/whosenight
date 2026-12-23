// Serves app/dist from a sub-path, the way a project page is hosted.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../dist/', import.meta.url)), types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
export async function serve() {
  if (!existsSync(join(root, 'index.html'))) throw new Error('Run "npm run build" first.');
  const server = createServer(async (q, r) => { const path = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (!path.startsWith('/some/folder/')) { r.writeHead(404).end(); return; } const rel = normalize(path.slice(13) || 'index.html'); try { if (rel.startsWith('..')) throw 0; const b = await readFile(join(root, rel)); r.writeHead(200, { 'content-type': types[extname(rel)] ?? 'application/octet-stream' }).end(b); } catch { r.writeHead(404).end(); } });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok)); return { url: `http://127.0.0.1:${server.address().port}/some/folder/`, close: () => server.close() };
}
export const chrome = () => process.env.CHROME || `${homedir()}/Library/Caches/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-mac-arm64/chrome-headless-shell`;
