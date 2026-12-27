// Serve the built editor without retaining the Vite development server.
import { createServer } from 'node:http';
import { readFile, realpath } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { root } from './profiles.mjs';
import { setup } from './setup.mjs';

const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon',
  '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.woff': 'font/woff',
  '.wasm': 'application/wasm', '.txt': 'text/plain', '.xml': 'application/xml',
};

export async function serve(port) {
  if (!/^[1-9]\d{0,4}$/.test(port) || Number(port) > 65535) throw new Error('Invalid port');
  setup('prepare');
  const dir = await realpath(resolve(root, 'dist'));
  const host = '127.0.0.1';
  const url = 'http://' + host + ':' + port + '/';
  const allowed = new Set([new URL(url).host, new URL(url.replace(host, 'localhost')).host]);
  const server = createServer(async (req, res) => {
    if (!allowed.has(req.headers.host)) return res.writeHead(403).end();
    if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405).end();
    let path;
    try {
      path = decodeURIComponent(req.url.split('?')[0]);
    } catch {
      return res.writeHead(400).end();
    }
    if (!path.startsWith('/') || path.includes('\\') || path.includes('\0') ||
        path.split('/').some(seg => seg.startsWith('.'))) return res.writeHead(404).end();
    if (path.endsWith('/')) path += 'index.html';
    try {
      const file = await realpath(resolve(dir, '.' + path));
      if (!file.startsWith(dir + sep)) return res.writeHead(403).end();
      const data = await readFile(file);
      res.writeHead(200, {
        'Content-Type': types[extname(file)] || 'application/octet-stream',
        'Content-Length': data.length, 'Cache-Control': 'no-cache',
        'X-SakuraGame-Tool': 'Material2D', 'X-Content-Type-Options': 'nosniff',
      }).end(req.method === 'HEAD' ? undefined : data);
    } catch (error) {
      res.writeHead(error.code === 'ENOENT' || error.code === 'EISDIR' ? 404 : 500).end();
    }
  });
  server.listen(Number(port), host, () => console.log('Material2D ' + url));
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  await serve((args[0] === '--port' ? args[1] : args[0]) ?? 7010);
}
