// Kindred — minimal Node.js HTTP server (CommonJS).
// No framework, no npm dependencies — Node built-ins only.
//
// All files are read from disk ONCE at startup using hardcoded paths.
// The request handler uses a switch statement with hardcoded header values —
// no user input ever appears in an HTTP header or file system call.

'use strict';

const http = require('http');
const fs   = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const ROOT = path.resolve(__dirname);

// ---------------------------------------------------------------------------
// Load everything into memory at startup — hardcoded paths, no user input
// ---------------------------------------------------------------------------

const indexHtml    = fs.readFileSync(path.join(ROOT, 'index.html'));
const stylesCss    = fs.readFileSync(path.join(ROOT, 'styles.css'));
const appJs        = fs.readFileSync(path.join(ROOT, 'js', 'app.js'));
const configJs     = fs.readFileSync(path.join(ROOT, 'js', 'config.js'));
const screensJs    = fs.readFileSync(path.join(ROOT, 'js', 'screens.js'));
const selectorsJs  = fs.readFileSync(path.join(ROOT, 'js', 'selectors.js'));
const storeJs      = fs.readFileSync(path.join(ROOT, 'js', 'store.js'));
const seedJson     = fs.readFileSync(path.join(ROOT, 'data.json'), 'utf8');

// ---------------------------------------------------------------------------
// Request handler — pure in-memory switch, no fs/path calls at runtime
// ---------------------------------------------------------------------------

const server = http.createServer((req, res) => {
  if (req.method !== 'GET') {
    res.writeHead(405, { 'Content-Type': 'text/plain' });
    return res.end('Method Not Allowed');
  }

  const pathname = req.url.split('?')[0];

  // Each case: Content-Type is a hardcoded literal — never derived from input.
  switch (pathname) {
    case '/api/seed':
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      return res.end(seedJson);

    case '/':
    case '/index.html':
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(indexHtml);

    case '/styles.css':
      res.writeHead(200, { 'Content-Type': 'text/css; charset=utf-8' });
      return res.end(stylesCss);

    case '/js/app.js':
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      return res.end(appJs);

    case '/js/config.js':
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      return res.end(configJs);

    case '/js/screens.js':
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      return res.end(screensJs);

    case '/js/selectors.js':
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      return res.end(selectorsJs);

    case '/js/store.js':
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      return res.end(storeJs);

    default:
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      return res.end('Not Found');
  }
});

server.listen(PORT, () => {
  console.log(`Kindred running at http://localhost:${PORT}`);
});
