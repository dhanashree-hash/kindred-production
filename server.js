// Kindred — minimal Node.js HTTP server.
// No framework, no extra dependencies — built-in modules only.
//
// Routes:
//   GET /api/seed  → returns data.json as JSON
//   GET *          → serves static files via an explicit allowlist
//                    (no user-controlled path is ever used in a file operation)

const http = require('http');
const fs   = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const ROOT = path.resolve(__dirname);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js':   'application/javascript; charset=utf-8',
  '.css':  'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

// Explicit allowlist — only these paths can be served.
// User input never touches the filesystem directly.
const STATIC_FILES = new Map([
  ['/',               'index.html'],
  ['/index.html',     'index.html'],
  ['/styles.css',     'styles.css'],
  ['/js/app.js',      'js/app.js'],
  ['/js/config.js',   'js/config.js'],
  ['/js/screens.js',  'js/screens.js'],
  ['/js/selectors.js','js/selectors.js'],
  ['/js/store.js',    'js/store.js'],
]);

function send(res, status, contentType, body) {
  res.writeHead(status, { 'Content-Type': contentType });
  res.end(body);
}

// Seed data endpoint — hardcoded path, zero user input involved.
function handleSeedApi(res) {
  fs.readFile(path.join(ROOT, 'data.json'), 'utf8', (err, data) => {
    if (err) return send(res, 500, 'text/plain', 'Internal server error');
    send(res, 200, MIME['.json'], data);
  });
}

// Static file endpoint — resolves only against the allowlist above.
function handleStaticFile(pathname, res) {
  const allowed = STATIC_FILES.get(pathname);
  if (!allowed) return send(res, 404, 'text/plain', 'Not found');

  // Safe: `allowed` comes from the hardcoded Map above, not from user input.
  const filePath = path.join(ROOT, allowed);
  fs.readFile(filePath, (err, data) => {
    if (err) return send(res, 404, 'text/plain', 'Not found');
    send(res, 200, MIME[path.extname(filePath)] || 'text/plain', data);
  });
}

const server = http.createServer((req, res) => {
  if (req.method !== 'GET') return send(res, 405, 'text/plain', 'Method not allowed');

  const pathname = req.url.split('?')[0];

  if (pathname === '/api/seed') return handleSeedApi(res);

  handleStaticFile(pathname, res);
});

server.listen(PORT, () => {
  console.log(`Kindred running at http://localhost:${PORT}`);
});
