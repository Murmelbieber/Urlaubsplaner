// Externe Datenquellen (Auswärtiges Amt, Wechselkurse): direkt aus dem Browser abrufen,
// auf dem Gerät zwischenspeichern und HTML bereinigen.
// fetchFn und storage sind austauschbar, damit sich alles ohne Netz testen lässt.

const AA_BASE = 'https://www.auswaertiges-amt.de/opendata';
const FX_BASE = 'https://open.er-api.com/v6/latest';
const HOUR = 3600e3;

// Zwischenspeicher: im Browser in localStorage (bleibt offline erhalten), sonst im Arbeitsspeicher.
function memoryStorage() {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) };
}

export function createCache(storage = globalThis.localStorage ?? memoryStorage()) {
  const read = (key) => { try { return JSON.parse(storage.getItem('cache:' + key)); } catch { return null; } };
  return async (key, ttl, load) => {
    const hit = read(key);
    if (hit && Date.now() - hit.at < ttl) return hit.value;
    try {
      const value = await load();
      try { storage.setItem('cache:' + key, JSON.stringify({ at: Date.now(), value })); } catch { /* Speicher voll */ }
      return value;
    } catch (err) {
      // Lieber veraltete Daten als gar keine (z.B. offline)
      if (hit) return { ...hit.value, stale: true };
      throw err;
    }
  };
}

async function getJson(url, fetchFn) {
  let r;
  try {
    r = await fetchFn(url);
  } catch {
    throw new Error('Quelle nicht erreichbar (offline oder vom Browser blockiert)');
  }
  if (!r.ok) throw new Error(`Quelle antwortet mit ${r.status}`);
  return r.json();
}

// ---------- HTML bereinigen ----------
// Nur einfache Textauszeichnung bleibt erhalten, alle Attribute ausser einem geprüften href fallen weg.
const ALLOWED = new Set(['p', 'br', 'ul', 'ol', 'li', 'strong', 'b', 'em', 'i', 'h2', 'h3', 'h4', 'h5', 'a',
  'table', 'thead', 'tbody', 'tr', 'td', 'th']);

export function sanitizeHtml(html, baseUrl = 'https://www.auswaertiges-amt.de') {
  const src = String(html ?? '')
    .replace(/<(script|style|iframe|object|embed|noscript|template|svg|math)\b[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '');
  const text = (t) => t.replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const tagRe = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)([^<>]*)>/g;
  let out = '';
  let last = 0;
  let m;
  while ((m = tagRe.exec(src))) {
    out += text(src.slice(last, m.index));
    last = tagRe.lastIndex;
    const [, close, rawTag, attrs] = m;
    const tag = rawTag.toLowerCase();
    if (!ALLOWED.has(tag)) continue;
    if (close) { out += `</${tag}>`; continue; }
    if (tag === 'a') {
      const h = attrs.match(/href\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
      let href = (h?.[1] ?? h?.[2] ?? '').trim().replace(/&amp;/g, '&');
      if (href.startsWith('/')) href = baseUrl + href;
      out += /^https?:\/\//i.test(href)
        ? `<a href="${href.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')}" target="_blank" rel="noopener noreferrer">`
        : '<a>';
      continue;
    }
    out += `<${tag}>`;
  }
  return out + text(src.slice(last));
}

// ---------- Auswärtiges Amt: Reise- und Sicherheitshinweise ----------
const ts = (x) => (x == null ? null : new Date(x < 1e12 ? x * 1000 : x).toISOString());

export function createAA({ fetchFn = (u) => fetch(u), cache = createCache() } = {}) {
  const list = () => cache('aa:list', 6 * HOUR, async () => {
    const r = (await getJson(`${AA_BASE}/travelwarning`, fetchFn)).response;
    if (!r?.contentList) throw new Error('Das Auswärtige Amt liefert gerade keine Daten');
    return { items: r.contentList.map((id) => ({ id, ...r[id] })) };
  });

  return async function travelAdvice(countryCode) {
    const cc = String(countryCode).toUpperCase();
    const { items } = await list();
    const entry = items.find((x) => (x.countryCode ?? x.CountryCode)?.toUpperCase() === cc);
    if (!entry) return null;
    return cache(`aa:${entry.id}`, 6 * HOUR, async () => {
      const r = (await getJson(`${AA_BASE}/travelwarning/${encodeURIComponent(entry.id)}`, fetchFn)).response;
      const d = r?.[entry.id] ?? r?.[r?.contentList?.[0]] ?? entry;
      return {
        id: entry.id,
        title: d.title ?? entry.title,
        countryCode: cc,
        countryName: d.countryName ?? d.CountryName ?? entry.countryName,
        warning: !!d.warning,
        partialWarning: !!d.partialWarning,
        situationWarning: !!d.situationWarning,
        situationPartWarning: !!d.situationPartWarning,
        lastModified: ts(d.lastModified),
        effective: ts(d.effective),
        html: sanitizeHtml(d.content),
        url: `https://www.auswaertiges-amt.de/de/-/${encodeURIComponent(entry.id)}`,
        fetchedAt: new Date().toISOString(),
      };
    });
  };
}

// ---------- Wechselkurse (ExchangeRate-API, Open Access, ohne Schlüssel) ----------
export function createFx({ fetchFn = (u) => fetch(u), cache = createCache() } = {}) {
  return (base) => {
    const b = String(base).toUpperCase();
    if (!/^[A-Z]{3}$/.test(b)) throw new Error('Ungültige Währung');
    return cache(`fx:${b}`, 12 * HOUR, async () => {
      const j = await getJson(`${FX_BASE}/${b}`, fetchFn);
      if (j.result !== 'success') throw new Error('Wechselkurse nicht verfügbar');
      return { base: j.base_code, rates: j.rates, updated: ts(j.time_last_update_unix), next: ts(j.time_next_update_unix) };
    });
  };
}

// Für die App: einmal erzeugen, überall nutzen
let aa; let fx;
export const travelAdvice = (country) => (aa ??= createAA())(country);
export const exchangeRates = (base) => (fx ??= createFx())(base);
