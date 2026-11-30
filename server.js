const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const {
  SAMPLE_HOSPITAL,
  SAMPLE_SLOTS,
  DEPARTMENTS,
  FACILITIES
} = require('./src/hospitalData');
const {
  createInitialState,
  processTurn,
  getWelcomePrompt,
  normalizeLanguage
} = require('./src/assistantEngine');

const PUBLIC_DIR = path.join(__dirname, 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 65536) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function serveStatic(reqPath, res) {
  const safePath = reqPath === '/' ? '/index.html' : reqPath;
  const resolved = path.normalize(path.join(PUBLIC_DIR, safePath));
  if (!resolved.startsWith(PUBLIC_DIR)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  fs.readFile(resolved, (err, content) => {
    if (err) {
      if (err.code === 'ENOENT') {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not Found');
      } else {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Internal Server Error');
      }
      return;
    }
    const ext = path.extname(resolved).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff'
    });
    res.end(content);
  });
}

function createServer() {
  return http.createServer(async (req, res) => {
    const urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = urlObj.pathname;

    try {
      if (req.method === 'GET' && pathname === '/api/health') {
        sendJson(res, 200, {
          status: 'ok',
          service: 'aarogya-voice',
          mode: 'demo-only',
          persistence: 'temporary-browser-memory-only',
          requiresApiKey: false
        });
        return;
      }

      if (req.method === 'GET' && pathname === '/api/hospital-info') {
        sendJson(res, 200, {
          hospital: SAMPLE_HOSPITAL,
          slots: SAMPLE_SLOTS,
          departments: DEPARTMENTS,
          facilities: FACILITIES
        });
        return;
      }

      if (req.method === 'POST' && pathname === '/api/assistant/init') {
        const body = await readJsonBody(req);
        const lang = normalizeLanguage(body.language);
        const state = createInitialState(lang);
        sendJson(res, 200, {
          state,
          reply: getWelcomePrompt(lang),
          spokenText: getWelcomePrompt(lang)
        });
        return;
      }

      if (req.method === 'POST' && pathname === '/api/assistant/turn') {
        const body = await readJsonBody(req);
        const result = processTurn(body.state, {
          text: body.text,
          language: body.language,
          confidence: body.confidence,
          signal: body.signal,
          editField: body.editField
        });
        sendJson(res, 200, result);
        return;
      }

      if (req.method === 'GET' || req.method === 'HEAD') {
        serveStatic(pathname, res);
        return;
      }

      sendJson(res, 405, { error: 'Method Not Allowed' });
    } catch (err) {
      const status = err.message === 'Invalid JSON' ? 400 : err.message === 'Payload too large' ? 413 : 500;
      sendJson(res, status, { error: err.message || 'Server error' });
    }
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  const host = process.env.HOST || '0.0.0.0';
  const server = createServer();
  server.listen(port, host, () => {
    console.log(`Aarogya Voice prototype listening on http://${host}:${port}`);
  });
}

module.exports = { createServer };
