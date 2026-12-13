// Externe Datenquellen, die über den Server laufen (CORS, Caching, HTML bereinigen).
// fetchFn ist austauschbar, damit sich alles ohne Netz testen lässt.

const AA_BASE = 'https://www.auswaertiges-amt.de/opendata';
const FX_BASE = 'https://open.er-api.com/v6/latest';
const HOUR = 3600e3;

// Einfacher Zwischenspeicher im Arbeitsspeicher: key -> { at, value }
export function createCache() {
  const store = new Map();
  return async (key, ttl, load) => {
    const hit = store.get(key);
    if (hit && Date.now() - hit.at < ttl) return hit.value;
    try {
      const value = await load();
      store.set(key, { at: Date.now(), value });
      return value;
    } catch (err) {
      // Lieber veraltete Daten als gar keine
      if (hit) return { ...hit.value, stale: true };
      throw err;
    }
  };
}

async function getJson(url, fetchFn) {
  const r = await fetchFn(url, { headers: { Accept: 'application/json' } });
  if (!r.ok) throw Object.assign(new Error(`Quelle antwortet mit ${r.status}`), { status: 502 });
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

export function createAA({ fetchFn = fetch, cache = createCache() } = {}) {
  const list = () => cache('aa:list', 6 * HOUR, async () => {
    const r = (await getJson(`${AA_BASE}/travelwarning`, fetchFn)).response;
    if (!r?.contentList) throw Object.assign(new Error('Das Auswärtige Amt liefert gerade keine Daten'), { status: 502 });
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
export function createFx({ fetchFn = fetch, cache = createCache() } = {}) {
  return (base) => {
    const b = String(base).toUpperCase();
    if (!/^[A-Z]{3}$/.test(b)) throw Object.assign(new Error('Ungültige Währung'), { status: 400 });
    return cache(`fx:${b}`, 12 * HOUR, async () => {
      const j = await getJson(`${FX_BASE}/${b}`, fetchFn);
      if (j.result !== 'success') throw Object.assign(new Error('Wechselkurse nicht verfügbar'), { status: 502 });
      return { base: j.base_code, rates: j.rates, updated: ts(j.time_last_update_unix), next: ts(j.time_next_update_unix) };
    });
  };
}
