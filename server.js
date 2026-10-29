// Kindred — minimal Node.js HTTP server.
// No framework, no extra dependencies — built-in modules only.
//
// Routes:
//   GET /api/seed   → returns data.json (the app's seed data)
//   GET *           → serves static files from this directory

const http = require('http');
const fs   = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;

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

const server = http.createServer((req, res) => {
  // ── API ──────────────────────────────────────────────────────────────────
  if (req.method === 'GET' && req.url === '/api/seed') {
    fs.readFile(path.join(ROOT, 'data.json'), 'utf8', (err, data) => {
      if (err) return send(res, 500, 'text/plain', 'Internal server error');
      send(res, 200, MIME['.json'], data);
    });
    return;
  }

  // ── Static files ─────────────────────────────────────────────────────────
  const urlPath  = req.url === '/' ? '/index.html' : req.url.split('?')[0];
  const filePath = path.normalize(path.join(ROOT, urlPath));

  // Path traversal guard — reject anything that escapes the project root.
  if (!filePath.startsWith(ROOT + path.sep) && filePath !== ROOT) {
    return send(res, 403, 'text/plain', 'Forbidden');
  }

  fs.readFile(filePath, (err, data) => {
    if (err) return send(res, 404, 'text/plain', 'Not found');
    const ext = path.extname(filePath);
    send(res, 200, MIME[ext] || 'text/plain', data);
  });
});

server.listen(PORT, () => {
  console.log(`Kindred running at http://localhost:${PORT}`);
});
