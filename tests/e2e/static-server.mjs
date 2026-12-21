import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const DIST_DIR = path.resolve(process.cwd(), 'dist');
const PORT = Number(process.env.PORT ?? 4399);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
};

function loadRedirects() {
  const file = path.join(DIST_DIR, '_redirects');
  if (!fs.existsSync(file)) {
    return [];
  }
  const rules = [];
  for (const rawLine of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }
    const [from, to, codeRaw] = line.split(/\s+/);
    if (!from || !to) {
      continue;
    }
    const status = Number(codeRaw) || 301;
    rules.push({from, to, status});
  }
  return rules;
}

const REDIRECT_RULES = loadRedirects();

function matchRedirect(pathname) {
  for (const rule of REDIRECT_RULES) {
    if (rule.from.endsWith('/*')) {
      const prefix = rule.from.slice(0, -1);
      if (pathname.startsWith(prefix)) {
        const splat = pathname.slice(prefix.length);
        return {
          status: rule.status,
          location: rule.to.replace(':splat', splat),
        };
      }
    } else if (pathname === rule.from) {
      return {status: rule.status, location: rule.to};
    }
  }
  return null;
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url ?? '/', `http://127.0.0.1:${PORT}`);
  const pathname = decodeURIComponent(url.pathname);
  const rel = pathname.replace(/^\/+/, '');
  let target = path.resolve(DIST_DIR, rel);
  if (!target.startsWith(DIST_DIR)) {
    res.writeHead(403).end('Forbidden');
    return;
  }
  if (fs.existsSync(target) && fs.statSync(target).isDirectory()) {
    target = path.join(target, 'index.html');
  }
  if (!fs.existsSync(target) || !fs.statSync(target).isFile()) {
    const redir = matchRedirect(pathname);
    if (redir) {
      res.writeHead(redir.status, {Location: redir.location});
      res.end();
      return;
    }
    const notFoundPage = path.join(DIST_DIR, '404.html');
    if (fs.existsSync(notFoundPage)) {
      res.writeHead(404, {'Content-Type': 'text/html; charset=utf-8'});
      fs.createReadStream(notFoundPage).pipe(res);
      return;
    }
    res.writeHead(404).end('Not found');
    return;
  }
  const ext = path.extname(target).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME_TYPES[ext] ?? 'application/octet-stream',
  });
  fs.createReadStream(target).pipe(res);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Static test server listening on http://127.0.0.1:${PORT}`);
});
