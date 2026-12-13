// Päckliste – kleiner Server ohne Abhängigkeiten.
// Liefert die Weboberfläche aus, speichert Personen, Orte und Reisen in einer JSON-Datei
// und holt Reisehinweise (Auswärtiges Amt) und Wechselkurse mit Zwischenspeicher.
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createAA, createFx } from './lib/external.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(ROOT, 'public');
const DATA_DIR = process.env.DATA_DIR || path.join(ROOT, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const SEED_FILE = path.join(ROOT, 'seed.json');
const PORT = Number(process.env.PORT || 8080);
const COLLECTIONS = new Set(['persons', 'destinations', 'trips']);
const travelAdvice = createAA();
const exchangeRates = createFx();

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
};

let db;
let writing = Promise.resolve();

async function loadDb() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    db = JSON.parse(await fs.readFile(DB_FILE, 'utf8'));
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
    db = JSON.parse(await fs.readFile(SEED_FILE, 'utf8'));
    await saveDb();
  }
  for (const c of COLLECTIONS) db[c] ??= [];
  // Neue Felder (Land, Währung, Geld-Hinweise) bei mitgelieferten Orten nachtragen
  const seed = JSON.parse(await fs.readFile(SEED_FILE, 'utf8'));
  let changed = false;
  for (const s of seed.destinations) {
    const d = db.destinations.find((x) => x.id === s.id);
    if (!d) continue;
    for (const k of ['country', 'currency', 'moneyNotes']) {
      if (d[k] == null && s[k] != null) { d[k] = s[k]; changed = true; }
    }
  }
  if (changed) await saveDb();
}

function saveDb() {
  // Schreibvorgänge nacheinander und atomar (temp-Datei + rename).
  writing = writing.then(async () => {
    const tmp = DB_FILE + '.tmp';
    await fs.writeFile(tmp, JSON.stringify(db, null, 2));
    await fs.rename(tmp, DB_FILE);
  });
  return writing;
}

function send(res, status, body, type = 'application/json; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

async function readBody(req) {
  let size = 0;
  const chunks = [];
  for await (const c of req) {
    size += c.length;
    if (size > 1_000_000) throw Object.assign(new Error('Anfrage zu gross'), { status: 413 });
    chunks.push(c);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
  } catch {
    throw Object.assign(new Error('Ungültiges JSON'), { status: 400 });
  }
}

async function handleApi(req, res, parts) {
  if (parts.length === 1 && parts[0] === 'state' && req.method === 'GET') {
    return send(res, 200, db);
  }
  if (parts[0] === 'health') return send(res, 200, { ok: true });
  if (parts[0] === 'reisehinweise' && parts[1] && req.method === 'GET') {
    if (!/^[a-z]{2}$/i.test(parts[1])) return send(res, 400, { error: 'Ländercode ungültig' });
    const advice = await travelAdvice(parts[1]);
    return advice ? send(res, 200, advice) : send(res, 404, { error: 'Für dieses Land gibt es keine Hinweise' });
  }
  if (parts[0] === 'kurse' && parts[1] && req.method === 'GET') {
    return send(res, 200, await exchangeRates(parts[1]));
  }

  const [coll, id] = parts;
  if (!COLLECTIONS.has(coll)) return send(res, 404, { error: 'Unbekannt' });
  const list = db[coll];

  if (!id) {
    if (req.method === 'GET') return send(res, 200, list);
    if (req.method === 'POST') {
      const item = await readBody(req);
      item.id = crypto.randomUUID();
      item.createdAt = new Date().toISOString();
      list.push(item);
      await saveDb();
      return send(res, 201, item);
    }
  } else {
    const idx = list.findIndex((x) => x.id === id);
    if (idx === -1) return send(res, 404, { error: 'Nicht gefunden' });
    if (req.method === 'GET') return send(res, 200, list[idx]);
    if (req.method === 'PUT') {
      const item = { ...(await readBody(req)), id, createdAt: list[idx].createdAt };
      list[idx] = item;
      await saveDb();
      return send(res, 200, item);
    }
    if (req.method === 'DELETE') {
      list.splice(idx, 1);
      await saveDb();
      return send(res, 204, '');
    }
  }
  return send(res, 405, { error: 'Methode nicht erlaubt' });
}

async function serveStatic(res, urlPath) {
  const rel = urlPath === '/' ? '/index.html' : decodeURIComponent(urlPath);
  const file = path.normalize(path.join(PUBLIC, rel));
  if (!file.startsWith(PUBLIC + path.sep)) return send(res, 403, 'Verboten', 'text/plain');
  try {
    const data = await fs.readFile(file);
    send(res, 200, data, MIME[path.extname(file)] || 'application/octet-stream');
  } catch {
    // Single-Page-App: unbekannte Pfade auf index.html
    const data = await fs.readFile(path.join(PUBLIC, 'index.html'));
    send(res, 200, data, MIME['.html']);
  }
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    if (url.pathname.startsWith('/api/')) {
      const parts = url.pathname.slice(5).split('/').filter(Boolean);
      return await handleApi(req, res, parts);
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { error: 'Methode nicht erlaubt' });
    return await serveStatic(res, url.pathname);
  } catch (err) {
    console.error(err);
    send(res, err.status || 500, { error: err.message || 'Serverfehler' });
  }
});

await loadDb();
server.listen(PORT, () => console.log(`Päckliste läuft auf Port ${PORT}`));
