// Opens the ready-built app (the dist folder) on your own computer. Needs Node and nothing else.
//   node serve.mjs            http://localhost:5180
//   PORT=6000 node serve.mjs  another port
//   node serve.mjs --quiet    doesn't open the browser
import { spawn } from 'node:child_process';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(fileURLToPath(new URL('.', import.meta.url)), 'dist');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff', '.png': 'image/png', '.wasm': 'application/wasm' };
if (!existsSync(join(root, 'index.html'))) {
  console.error('There is no dist folder yet. Run: npm install && npm run build');
  process.exit(1);
}

const server = createServer((req, res) => {
  let path;
  try {
    path = normalize(decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname));
  } catch {
    res.writeHead(400).end();
    return;
  }
  let file = join(root, path);
  const inside = file === root || file.startsWith(root + sep);
  // pages such as /chart/e01 are drawn by the app itself, so they all get index.html
  if (!inside || !existsSync(file) || !statSync(file).isFile()) {
    if (extname(path)) {
      res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
      return;
    }
    file = join(root, 'index.html');
  }
  res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache' });
  if (req.method === 'HEAD') res.end();
  else createReadStream(file).pipe(res);
});

let port = Number(process.env.PORT) || 5180;
server.on('error', (e) => {
  if (e.code === 'EADDRINUSE' && port < 5200) server.listen(++port, 'localhost');
  else {
    console.error(e.message);
    process.exit(1);
  }
});
server.on('listening', () => {
  const url = `http://localhost:${port}`;
  console.log(`\n  Graphit is running at ${url}\n  Leave this window open while you use it. Press Ctrl+C to stop.\n`);
  if (process.argv.includes('--quiet')) return;
  const open = process.platform === 'darwin' ? ['open', [url]] : process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : ['xdg-open', [url]];
  spawn(...open, { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
});
server.listen(port, 'localhost');
