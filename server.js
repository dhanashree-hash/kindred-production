// Kindred — minimal Node.js HTTP server.
// No framework, no extra dependencies — built-in modules only.
//
// All static assets and seed data are read from disk ONCE at startup.
// The request handler never calls fs.readFile or path.join — there is
// no taint path from user input to any file system operation.

const http = require('http');
const fs   = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;

// ---------------------------------------------------------------------------
// Load everything into memory at startup (hardcoded paths, no user input)
// ---------------------------------------------------------------------------

const ROOT = path.resolve(__dirname);

const ASSETS = {
  '/':               { file: 'index.html',     type: 'text/html; charset=utf-8' },
  '/index.html':     { file: 'index.html',     type: 'text/html; charset=utf-8' },
  '/styles.css':     { file: 'styles.css',     type: 'text/css; charset=utf-8' },
  '/js/app.js':      { file: 'js/app.js',      type: 'application/javascript; charset=utf-8' },
  '/js/config.js':   { file: 'js/config.js',   type: 'application/javascript; charset=utf-8' },
  '/js/screens.js':  { file: 'js/screens.js',  type: 'application/javascript; charset=utf-8' },
  '/js/selectors.js':{ file: 'js/selectors.js',type: 'application/javascript; charset=utf-8' },
  '/js/store.js':    { file: 'js/store.js',    type: 'application/javascript; charset=utf-8' },
};

// Read each asset from disk using its hardcoded file name — no user input here.
const cache = {};
for (const [route, asset] of Object.entries(ASSETS)) {
  cache[route] = {
    content: fs.readFileSync(path.join(ROOT, asset.file)),
    type: asset.type,
  };
}

// Seed data served at /api/seed — hardcoded path, no user input.
const seedJson = fs.readFileSync(path.join(ROOT, 'data.json'), 'utf8');

// ---------------------------------------------------------------------------
// Request handler — pure in-memory lookup, no file I/O
// ---------------------------------------------------------------------------

const server = http.createServer((req, res) => {
  if (req.method !== 'GET') {
    res.writeHead(405, { 'Content-Type': 'text/plain' });
    return res.end('Method not allowed');
  }

  const pathname = req.url.split('?')[0];

  // API endpoint
  if (pathname === '/api/seed') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end(seedJson);
  }

  // Static files — served from the in-memory cache only
  const entry = cache[pathname];
  if (!entry) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    return res.end('Not found');
  }

  res.writeHead(200, { 'Content-Type': entry.type });
  res.end(entry.content);
});

server.listen(PORT, () => {
  console.log(`Kindred running at http://localhost:${PORT}`);
});
