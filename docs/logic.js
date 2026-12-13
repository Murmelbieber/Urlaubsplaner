// Packlisten-Logik und Wetter. Läuft im Browser und (für Tests) in Node.

export const TAGS = {
  ausland: 'Ausland (Pass nötig)',
  'ausserhalb-eu': 'Ausserhalb Europa',
  strand: 'Strand / Meer',
  pool: 'Pool',
  sonne: 'Viel Sonne',
  wueste: 'Wüste',
  kultur: 'Kultur / Städte',
  wandern: 'Wandern',
  schnorcheln: 'Schnorcheln / Tauchen',
  ski: 'Ski / Schnee',
  adapter: 'Steckdosen-Adapter nötig',
  muecken: 'Mücken',
  camping: 'Camping',
  business: 'Geschäftlich',
};

export const CATEGORIES = [
  'Dokumente', 'Kleidung', 'Hygiene', 'Gesundheit', 'Technik', 'Strand & Freizeit', 'Kinder', 'Sonstiges',
];

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const has = (c, t) => c.tags.includes(t);

// Grundkatalog. scope: "person" = jede Person packt es selbst, "shared" = einmal pro Reisegruppe.
// when(c) entscheidet, ob es gebraucht wird; qty(c) wie viele. c = Kontext (siehe buildContext).
export const CATALOG = [
  // Dokumente
  { name: 'Reisepass', cat: 'Dokumente', scope: 'person', when: (c) => has(c, 'ausland') || has(c, 'ausserhalb-eu') },
  { name: 'Identitätskarte', cat: 'Dokumente', scope: 'person', when: (c) => !has(c, 'ausserhalb-eu') },
  { name: 'Krankenkassenkarte', cat: 'Dokumente', scope: 'person' },
  { name: 'Kreditkarte / Bankkarte', cat: 'Dokumente', scope: 'person', adultsOnly: true },
  { name: 'Bargeld in Landeswährung', cat: 'Dokumente', scope: 'shared', when: (c) => has(c, 'ausland') },
  { name: 'Buchungsbestätigungen (Flug, Hotel)', cat: 'Dokumente', scope: 'shared' },
  { name: 'Reiseversicherung (Police, Notfallnummer)', cat: 'Dokumente', scope: 'shared', when: (c) => has(c, 'ausland') },
  { name: 'Führerschein', cat: 'Dokumente', scope: 'shared', when: (c) => c.adults > 0 },

  // Kleidung
  { name: 'Unterwäsche', cat: 'Kleidung', scope: 'person', qty: (c) => clamp(c.days + 1, 2, 10) },
  { name: 'Socken', cat: 'Kleidung', scope: 'person', qty: (c) => clamp(c.days + 1, 2, 10) },
  { name: 'T-Shirts', cat: 'Kleidung', scope: 'person', when: (c) => c.w.tmaxMax >= 16, qty: (c) => clamp(c.days, 2, 8) },
  { name: 'Langarmshirts', cat: 'Kleidung', scope: 'person', when: (c) => c.w.tminMin < 18 || c.w.tmaxMin < 20, qty: (c) => clamp(Math.ceil(c.days / 3), 1, 4) },
  { name: 'Pullover / Fleece', cat: 'Kleidung', scope: 'person', when: (c) => c.w.tminMin < 16 },
  { name: 'Warme Jacke', cat: 'Kleidung', scope: 'person', when: (c) => c.w.tminMin < 8 },
  { name: 'Leichte Jacke', cat: 'Kleidung', scope: 'person', when: (c) => c.w.tminMin >= 8 && c.w.tminMin < 18 },
  { name: 'Mütze, Handschuhe, Schal', cat: 'Kleidung', scope: 'person', when: (c) => c.w.tminMin < 3 || has(c, 'ski') },
  { name: 'Regenjacke', cat: 'Kleidung', scope: 'person', when: (c) => c.w.rainDays >= 1 },
  { name: 'Kurze Hosen / Röcke', cat: 'Kleidung', scope: 'person', when: (c) => c.w.tmaxMax >= 23, qty: (c) => clamp(Math.ceil(c.days / 2), 1, 4) },
  { name: 'Lange Hosen', cat: 'Kleidung', scope: 'person', qty: (c) => clamp(Math.ceil(c.days / 4), 1, 3) },
  { name: 'Schlafkleidung', cat: 'Kleidung', scope: 'person' },
  { name: 'Badekleidung', cat: 'Kleidung', scope: 'person', when: (c) => has(c, 'strand') || has(c, 'pool'), qty: (c) => (c.days > 4 ? 2 : 1) },
  { name: 'Sonnenhut / Kappe', cat: 'Kleidung', scope: 'person', when: (c) => c.w.tmaxMax >= 24 || c.w.uvMax >= 6 || has(c, 'sonne') },
  { name: 'Sonnenbrille', cat: 'Kleidung', scope: 'person', when: (c) => c.w.uvMax >= 5 || has(c, 'sonne') || has(c, 'ski') },
  { name: 'Sandalen', cat: 'Kleidung', scope: 'person', when: (c) => c.w.tmaxMax >= 22 },
  { name: 'Bequeme Schuhe', cat: 'Kleidung', scope: 'person' },
  { name: 'Wanderschuhe', cat: 'Kleidung', scope: 'person', when: (c) => has(c, 'wandern') },
  { name: 'Wasserfeste Schuhe / Stiefel', cat: 'Kleidung', scope: 'person', when: (c) => c.w.rainDays >= Math.max(2, c.days / 2) || has(c, 'ski') },
  { name: 'Schickes Outfit', cat: 'Kleidung', scope: 'person', adultsOnly: true, when: (c) => c.days >= 5 || has(c, 'business') },

  // Hygiene
  { name: 'Zahnbürste', cat: 'Hygiene', scope: 'person' },
  { name: 'Zahnpasta', cat: 'Hygiene', scope: 'shared' },
  { name: 'Duschgel & Shampoo', cat: 'Hygiene', scope: 'shared' },
  { name: 'Deo', cat: 'Hygiene', scope: 'person', adultsOnly: true },
  { name: 'Haarbürste / Kamm', cat: 'Hygiene', scope: 'person' },
  { name: 'Rasierzeug', cat: 'Hygiene', scope: 'person', adultsOnly: true },
  { name: 'Sonnencreme (LSF 50)', cat: 'Hygiene', scope: 'shared', when: (c) => c.w.uvMax >= 4 || c.w.tmaxMax >= 22 || has(c, 'sonne') || has(c, 'ski'),
    qty: (c) => clamp(Math.ceil((c.people * c.days) / 8), 1, 6), unit: 'Tube(n)' },
  { name: 'After-Sun', cat: 'Hygiene', scope: 'shared', when: (c) => c.w.uvMax >= 6 || has(c, 'strand') },
  { name: 'Lippenpflege mit LSF', cat: 'Hygiene', scope: 'person', when: (c) => c.w.uvMax >= 6 || has(c, 'wueste') || has(c, 'ski') },
  { name: 'Mückenschutz', cat: 'Hygiene', scope: 'shared', when: (c) => has(c, 'muecken') || (c.w.tminMin >= 15 && c.w.rainDays >= 2) },
  { name: 'Taschentücher', cat: 'Hygiene', scope: 'shared' },

  // Gesundheit
  { name: 'Reiseapotheke (Pflaster, Desinfektion)', cat: 'Gesundheit', scope: 'shared' },
  { name: 'Schmerz- und Fiebermittel', cat: 'Gesundheit', scope: 'shared' },
  { name: 'Mittel gegen Durchfall', cat: 'Gesundheit', scope: 'shared', when: (c) => has(c, 'ausserhalb-eu') || c.days >= 7 },
  { name: 'Desinfektionsgel für Hände', cat: 'Gesundheit', scope: 'shared', when: (c) => has(c, 'ausserhalb-eu') },
  { name: 'Persönliche Medikamente', cat: 'Gesundheit', scope: 'person' },
  { name: 'Mittel gegen Reiseübelkeit', cat: 'Gesundheit', scope: 'shared', when: (c) => c.kids > 0 },
  { name: 'Fieberthermometer', cat: 'Gesundheit', scope: 'shared', when: (c) => c.kids > 0 },

  // Technik
  { name: 'Handy & Ladekabel', cat: 'Technik', scope: 'person', adultsOnly: true },
  { name: 'Powerbank', cat: 'Technik', scope: 'shared' },
  { name: 'Kopfhörer', cat: 'Technik', scope: 'person' },
  { name: 'Reiseadapter', cat: 'Technik', scope: 'shared', when: (c) => has(c, 'adapter'), qty: (c) => clamp(Math.ceil(c.people / 2), 1, 3) },
  { name: 'Mehrfachstecker', cat: 'Technik', scope: 'shared', when: (c) => c.people >= 3 },

  // Strand & Freizeit
  { name: 'Tagesrucksack', cat: 'Strand & Freizeit', scope: 'person', adultsOnly: true },
  { name: 'Trinkflasche', cat: 'Strand & Freizeit', scope: 'person', when: (c) => c.w.tmaxMax >= 25 || has(c, 'wandern') || has(c, 'wueste') },
  { name: 'Strandtuch', cat: 'Strand & Freizeit', scope: 'person', when: (c) => has(c, 'strand') || has(c, 'pool') },
  { name: 'Schnorchelset (Maske, Schnorchel)', cat: 'Strand & Freizeit', scope: 'person', when: (c) => has(c, 'schnorcheln') },
  { name: 'Wasserdichte Handyhülle', cat: 'Strand & Freizeit', scope: 'shared', when: (c) => has(c, 'strand') },
  { name: 'Buch / E-Reader', cat: 'Strand & Freizeit', scope: 'person', adultsOnly: true, when: (c) => c.days >= 3 },
  { name: 'Regenschirm', cat: 'Strand & Freizeit', scope: 'shared', when: (c) => c.w.rainDays >= 1 && has(c, 'kultur') },
  { name: 'Stirnlampe', cat: 'Strand & Freizeit', scope: 'person', when: (c) => has(c, 'camping') || has(c, 'wandern') },

  // Kinder
  { name: 'Kuscheltier', cat: 'Kinder', scope: 'person', kidsOnly: true },
  { name: 'Spiele / Malsachen für unterwegs', cat: 'Kinder', scope: 'shared', when: (c) => c.kids > 0 },
  { name: 'Kinder-Sonnencreme', cat: 'Kinder', scope: 'shared', when: (c) => c.kids > 0 && (c.w.uvMax >= 4 || has(c, 'sonne')) },
  { name: 'Schwimmhilfe', cat: 'Kinder', scope: 'person', kidsOnly: true, when: (c) => has(c, 'strand') || has(c, 'pool') },

  // Sonstiges
  { name: 'Snacks für die Anreise', cat: 'Sonstiges', scope: 'shared' },
  { name: 'Wäscheleine & Reisewaschmittel', cat: 'Sonstiges', scope: 'shared', when: (c) => c.days >= 8 },
  { name: 'Wäschesack für Schmutzwäsche', cat: 'Sonstiges', scope: 'shared', when: (c) => c.days >= 3 },
];

// ---------- Datum ----------
export const iso = (d) => d.toISOString().slice(0, 10);
export function addDays(isoDate, n) {
  const d = new Date(isoDate + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return iso(d);
}
export function dayCount(start, end) {
  return Math.round((new Date(end + 'T00:00:00Z') - new Date(start + 'T00:00:00Z')) / 86400000) + 1;
}

// ---------- Wetter (Open-Meteo, ohne API-Schlüssel) ----------
const FORECAST_DAYS = 16;
const DAILY = 'temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max';

async function getJson(url, fetchFn) {
  const r = await fetchFn(url);
  if (!r.ok) throw new Error(`Wetterdienst antwortet mit ${r.status}`);
  return r.json();
}

function toDays(json, source, shiftYears = 0) {
  const d = json.daily;
  return d.time.map((t, i) => ({
    date: shiftYears ? addYears(t, shiftYears) : t,
    tmax: d.temperature_2m_max[i],
    tmin: d.temperature_2m_min[i],
    rain: d.precipitation_sum[i],
    rainProb: d.precipitation_probability_max?.[i] ?? null,
    uv: d.uv_index_max?.[i] ?? null,
    wind: d.wind_speed_10m_max[i],
    source,
  }));
}

function addYears(isoDate, n) {
  const [y, m, d] = isoDate.split('-');
  return `${Number(y) + n}-${m}-${d}`;
}

// Holt für jeden Reisetag Wetterdaten: Vorhersage, falls innerhalb von 16 Tagen,
// sonst die Messwerte vom selben Datum im Vorjahr als Schätzung.
export async function fetchWeather(lat, lon, start, end, { today = iso(new Date()), fetchFn = fetch } = {}) {
  const lastForecast = addDays(today, FORECAST_DAYS - 1);
  const days = [];
  const fcStart = start < today ? today : start;
  const fcEnd = end < lastForecast ? end : lastForecast;

  if (fcStart <= fcEnd) {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&timezone=auto`
      + `&daily=${DAILY},precipitation_probability_max,uv_index_max&start_date=${fcStart}&end_date=${fcEnd}`;
    days.push(...toDays(await getJson(url, fetchFn), 'vorhersage'));
  }
  // Tage ausserhalb der Vorhersage (zu weit in der Zukunft oder bereits vorbei)
  const missing = [];
  for (let d = start; d <= end; d = addDays(d, 1)) if (!days.some((x) => x.date === d)) missing.push(d);
  if (missing.length) {
    const a = addYears(missing[0], -1);
    const b = addYears(missing.at(-1), -1);
    const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lon}&timezone=auto`
      + `&daily=${DAILY}&start_date=${a}&end_date=${b}`;
    const hist = toDays(await getJson(url, fetchFn), 'vorjahr', 1);
    days.push(...hist.filter((x) => missing.includes(x.date)));
  }
  return days.sort((x, y) => x.date.localeCompare(y.date));
}

export function summarizeWeather(days) {
  const v = (k) => days.map((d) => d[k]).filter((x) => x != null);
  const max = (a, f = -Infinity) => (a.length ? Math.max(...a) : f);
  const min = (a, f = Infinity) => (a.length ? Math.min(...a) : f);
  const avg = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);
  const tmax = v('tmax');
  const tmin = v('tmin');
  return {
    tmaxMax: max(tmax, 20),
    tmaxMin: min(tmax, 20),
    tmaxAvg: avg(tmax) ?? 20,
    tminMin: min(tmin, 12),
    tminAvg: avg(tmin) ?? 12,
    rainDays: days.filter((d) => (d.rain ?? 0) >= 1 || (d.rainProb ?? 0) >= 60).length,
    // UV gibt es nur in der Vorhersage; sonst aus Temperatur grob schätzen
    uvMax: max(v('uv'), max(tmax, 20) >= 28 ? 8 : max(tmax, 20) >= 22 ? 5 : 3),
    windMax: max(v('wind'), 0),
    forecastDays: days.filter((d) => d.source === 'vorhersage').length,
    estimateDays: days.filter((d) => d.source === 'vorjahr').length,
  };
}

// ---------- Packliste ----------
export function buildContext({ destination, days, travellers, weather }) {
  const kids = travellers.filter((p) => p.kind === 'kind').length;
  return {
    days,
    tags: destination.tags || [],
    people: travellers.length,
    adults: travellers.length - kids,
    kids,
    w: weather,
  };
}

const fits = (item, person) =>
  !(item.adultsOnly && person.kind === 'kind') && !(item.kidsOnly && person.kind !== 'kind');

// Liefert { shared: [...], persons: { [personId]: [...] } }.
// Jeder Eintrag: { key, name, cat, qty, unit, origin }
// Gemeinsame Dinge bekommen einen Vorschlag, wer sie einpackt (assignee).
export function buildPackingList({ destination, days, travellers, weather }) {
  const c = buildContext({ destination, days, travellers, weather });
  const extras = (destination.items || []).map((x) => ({ ...x, origin: destination.name }));
  const all = [...CATALOG.map((x) => ({ ...x, origin: 'Standard' })), ...extras];
  const adults = travellers.filter((p) => p.kind !== 'kind');
  const carriers = adults.length ? adults : travellers;

  const shared = [];
  const persons = Object.fromEntries(travellers.map((p) => [p.id, []]));
  let rr = 0;

  for (const item of all) {
    if (item.when && !item.when(c)) continue;
    if (item.scope === 'shared') {
      if (item.adultsOnly && !c.adults) continue;
      if (item.kidsOnly && !c.kids) continue;
      const qty = item.qty ? item.qty(c) : Number(item.count) || 1;
      // Verantwortliche abwechselnd verteilen, damit nicht alles bei einer Person landet
      const assignee = carriers.length ? carriers[rr++ % carriers.length].id : null;
      shared.push({ key: 's:' + item.name, name: item.name, cat: item.cat, qty, unit: item.unit, origin: item.origin, assignee });
    } else {
      for (const p of travellers) {
        if (!fits(item, p)) continue;
        const qty = item.qty ? item.qty({ ...c, people: 1 }) : Number(item.count) || 1;
        persons[p.id].push({ key: `p:${p.id}:${item.name}`, name: item.name, cat: item.cat, qty, unit: item.unit, origin: item.origin });
      }
    }
  }
  return { shared, persons, context: c };
}

// ---------- Wetter vor Ort (aktuell + 7 Tage) ----------
// WMO-Wettercodes von Open-Meteo -> [Symbol, Beschreibung]
export const WEATHER_CODES = {
  0: ['☀️', 'Klar'], 1: ['🌤️', 'Überwiegend klar'], 2: ['⛅', 'Teilweise bewölkt'], 3: ['☁️', 'Bedeckt'],
  45: ['🌫️', 'Nebel'], 48: ['🌫️', 'Reifnebel'],
  51: ['🌦️', 'Leichter Niesel'], 53: ['🌦️', 'Niesel'], 55: ['🌧️', 'Starker Niesel'], 56: ['🌧️', 'Gefrierender Niesel'], 57: ['🌧️', 'Gefrierender Niesel'],
  61: ['🌦️', 'Leichter Regen'], 63: ['🌧️', 'Regen'], 65: ['🌧️', 'Starker Regen'], 66: ['🌧️', 'Gefrierender Regen'], 67: ['🌧️', 'Gefrierender Regen'],
  71: ['🌨️', 'Leichter Schneefall'], 73: ['🌨️', 'Schneefall'], 75: ['❄️', 'Starker Schneefall'], 77: ['🌨️', 'Schneegriesel'],
  80: ['🌦️', 'Regenschauer'], 81: ['🌧️', 'Regenschauer'], 82: ['⛈️', 'Heftige Schauer'], 85: ['🌨️', 'Schneeschauer'], 86: ['🌨️', 'Schneeschauer'],
  95: ['⛈️', 'Gewitter'], 96: ['⛈️', 'Gewitter mit Hagel'], 99: ['⛈️', 'Gewitter mit Hagel'],
};
export const weatherLabel = (code) => WEATHER_CODES[code] ?? ['🌡️', 'Unbekannt'];

export async function fetchLocalWeather(lat, lon, { fetchFn = fetch } = {}) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&timezone=auto&forecast_days=7`
    + '&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day'
    + '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max,sunrise,sunset';
  const j = await getJson(url, fetchFn);
  const d = j.daily;
  return {
    timezone: j.timezone,
    utcOffsetSeconds: j.utc_offset_seconds,
    current: {
      time: j.current.time, temp: j.current.temperature_2m, feels: j.current.apparent_temperature,
      humidity: j.current.relative_humidity_2m, code: j.current.weather_code, wind: j.current.wind_speed_10m,
    },
    days: d.time.map((t, i) => ({
      date: t, code: d.weather_code[i], tmax: d.temperature_2m_max[i], tmin: d.temperature_2m_min[i],
      rainProb: d.precipitation_probability_max?.[i] ?? null, uv: d.uv_index_max?.[i] ?? null,
      sunrise: d.sunrise?.[i]?.slice(11) ?? null, sunset: d.sunset?.[i]?.slice(11) ?? null,
    })),
  };
}

// ---------- Währung ----------
// rates: Kurse zur Basis (1 Basis = rates[X] X). Rechnet amount von "from" nach "to".
export function convert(amount, from, to, fx) {
  if (!fx?.rates) return null;
  const r = (c) => (c === fx.base ? 1 : fx.rates[c]);
  if (r(from) == null || r(to) == null) return null;
  return (amount / r(from)) * r(to);
}

// Praktische Beträge für eine Umrechnungstabelle in der Landeswährung (1, 2, 5 … gestaffelt)
export function niceAmounts(ratePerHome) {
  const steps = [1, 2, 5];
  const out = [];
  let mag = 10 ** Math.floor(Math.log10(Math.max(ratePerHome, 0.0001)));
  while (out.length < 7) {
    for (const s of steps) if (out.length < 7 && s * mag >= ratePerHome * 0.5) out.push(s * mag);
    mag *= 10;
  }
  return out;
}
