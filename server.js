// Kindred — minimal Node.js HTTP server.
// No framework, no extra dependencies — built-in modules only.
//
// Routes:
//   GET /api/seed   → returns data.json as JSON (no user input in path)
//   GET *           → serves static files from this directory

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
  '.ico':  'image/x-icon',
};

function send(res, status, contentType, body) {
  res.writeHead(status, { 'Content-Type': contentType });
  res.end(body);
}

// Hardcoded path — no user input involved at all.
function handleSeedApi(res) {
  const seedPath = path.join(ROOT, 'data.json');
  fs.readFile(seedPath, 'utf8', (err, data) => {
    if (err) return send(res, 500, 'text/plain', 'Internal server error');
    send(res, 200, MIME['.json'], data);
  });
}

// Serves static files with explicit traversal rejection before any path ops.
function handleStaticFile(rawPathname, res) {
  // Reject directory traversal sequences up-front, before any path operation.
  if (rawPathname.includes('..')) {
    return send(res, 403, 'text/plain', 'Forbidden');
  }

  const relative = rawPathname === '/' ? 'index.html' : rawPathname.slice(1);
  const filePath = path.resolve(ROOT, relative);

  // Defence-in-depth: resolved path must still be inside ROOT.
  if (!filePath.startsWith(ROOT + path.sep)) {
    return send(res, 403, 'text/plain', 'Forbidden');
  }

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
