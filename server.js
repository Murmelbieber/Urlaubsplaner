// Päckliste – optionaler kleiner Webserver ohne Abhängigkeiten.
// Die App läuft komplett im Browser (Daten auf dem Gerät). Dieser Server liefert nur die App-Dateien aus,
// z.B. für den Betrieb im Heimnetz statt über GitHub Pages.
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
// Nur die App ausliefern, nicht Tests, Skripte oder Server-Dateien
const HIDDEN = /^\/(test|scripts|node_modules|\.)|^\/(server\.js|package\.json|Dockerfile|docker-compose\.yml|paeckliste\.service)$/;
const PORT = Number(process.env.PORT || 8080);
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
};

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/health') { res.writeHead(200); return res.end('ok'); }
  const rel = url.pathname.endsWith('/') ? url.pathname + 'index.html' : decodeURIComponent(url.pathname);
  if (HIDDEN.test(rel)) { res.writeHead(404); return res.end(); }
  const file = path.normalize(path.join(ROOT, rel));
  if (!file.startsWith(ROOT + path.sep)) { res.writeHead(403); return res.end(); }
  try {
    const data = await fs.readFile(file);
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Nicht gefunden');
  }
}).listen(PORT, () => console.log(`Päckliste läuft auf Port ${PORT}`));
