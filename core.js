// Gemeinsame Helfer für alle Module: Zustand, API, Formatierung, Reise-Kopf mit Modul-Navigation.
import { fetchWeather, dayCount } from './logic.js';

export const app = document.getElementById('app');
export const state = { persons: [], destinations: [], trips: [] };

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = (sel, root = app) => root.querySelector(sel);
export const $$ = (sel, root = app) => [...root.querySelectorAll(sel)];
export const fmtDate = (d) => new Date(d + 'T00:00:00').toLocaleDateString('de-CH', { weekday: 'short', day: 'numeric', month: 'short' });
export const fmtLong = (d) => new Date(d + 'T00:00:00').toLocaleDateString('de-CH', { day: 'numeric', month: 'long', year: 'numeric' });
export const fmtStamp = (s) => new Date(s).toLocaleString('de-CH', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
export const round = (x) => (x == null || !Number.isFinite(x) ? '–' : Math.round(x));

export function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove('show'), 2600);
}

// ---------- Daten auf dem Gerät ----------
// Alles liegt in localStorage unter einem Schlüssel. Beim ersten Start kommen die mitgelieferten Orte aus seed.json.
const KEY = 'paeckliste:daten';
const COLLECTIONS = ['persons', 'destinations', 'trips'];

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify({ persons: state.persons, destinations: state.destinations, trips: state.trips }));
  } catch (err) {
    toast('Speichern fehlgeschlagen: ' + err.message);
    throw err;
  }
}

// Mitgelieferte Orte: in der Offline-Datei eingebettet, sonst aus seed.json
export const loadSeed = async () => (globalThis.__SEED__ ? structuredClone(globalThis.__SEED__) : fetch('seed.json').then((r) => r.json()));

export async function loadState() {
  let data = null;
  try { data = JSON.parse(localStorage.getItem(KEY)); } catch { /* beschädigt: neu anfangen */ }
  if (!data) {
    data = await loadSeed();
    replaceState(data);
  } else {
    for (const c of COLLECTIONS) state[c] = Array.isArray(data[c]) ? data[c] : [];
  }
  // Den Browser bitten, die Daten nicht bei Platzmangel zu löschen
  navigator.storage?.persist?.().catch(() => {});
}

// Alle Daten ersetzen (Import, Zurücksetzen)
export function replaceState(data) {
  for (const c of COLLECTIONS) state[c] = Array.isArray(data?.[c]) ? data[c] : [];
  persist();
}

export const exportState = () => ({
  app: 'paeckliste', version: 2, exportedAt: new Date().toISOString(),
  persons: state.persons, destinations: state.destinations, trips: state.trips,
});

const newId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));

export async function save(coll, obj) {
  const list = state[coll];
  const i = obj.id ? list.findIndex((x) => x.id === obj.id) : -1;
  const saved = i >= 0 ? { ...obj, id: list[i].id, createdAt: list[i].createdAt }
    : { ...obj, id: obj.id || newId(), createdAt: new Date().toISOString() };
  if (i >= 0) list[i] = saved; else list.push(saved);
  persist();
  return saved;
}

export async function remove(coll, id) {
  state[coll] = state[coll].filter((x) => x.id !== id);
  persist();
}

export const personName = (id) => state.persons.find((p) => p.id === id)?.name ?? 'Unbekannt';
export const destOf = (trip) => state.destinations.find((d) => d.id === trip.destinationId);

// Heimwährung (pro Gerät gespeichert)
export const homeCurrency = () => localStorage.getItem('homeCurrency') || 'CHF';
export const setHomeCurrency = (c) => localStorage.setItem('homeCurrency', c);

// ---------- Module einer Reise ----------
// ready: false = auf der Roadmap, wird in der Übersicht als „Demnächst“ gezeigt.
export const MODULES = [
  { id: '', label: 'Übersicht', icon: '🧭', ready: true },
  { id: 'packliste', label: 'Packliste', icon: '🧳', ready: true },
  { id: 'wetter', label: 'Wetter', icon: '🌤️', ready: true },
  { id: 'hinweise', label: 'Reisehinweise', icon: '🛂', ready: true },
  { id: 'waehrung', label: 'Währung', icon: '💱', ready: true },
  { id: 'teilen', label: 'Teilen', icon: '👥', ready: false, text: 'Reise mit Mitreisenden teilen und gemeinsam abhaken (braucht einen Server).' },
  { id: 'elefand', label: 'Elefand', icon: '📝', ready: false, text: 'Registrierung in der Krisenvorsorgeliste mit vorausgefüllten Reisedaten.' },
  { id: 'warnungen', label: 'Örtliche Warnungen', icon: '⚠️', ready: false, text: 'Unwetter- und Sicherheitswarnungen, laufend aktualisiert während der Reise, mit Benachrichtigung.' },
  { id: 'knigge', label: 'Knigge', icon: '🤝', ready: false, text: 'Kleidung, Trinkgeld, Fotografieren, Verhalten als Paar, Religion und Feiertage.' },
  { id: 'verkehr', label: 'Öffentlicher Verkehr', icon: '🚌', ready: false, text: 'Tickets kaufen und bezahlen, Taxi und Ride-Apps, Preise.' },
  { id: 'dokumente', label: 'Reisedokumente', icon: '📂', ready: false, text: 'Pässe, Visa, Tickets und Buchungen ablegen und mit Mitreisenden teilen.' },
  { id: 'reiseplan', label: 'Reiseplan', icon: '🗺️', ready: false, text: 'Route mit Zwischenstopps, Verkehrsmitteln, Übernachtungen und Hotelreservierungen.' },
  { id: 'infos', label: 'Länderinfos', icon: '🔌', ready: false, text: 'Notrufnummern, Botschaft, Einreise, Impfungen, Steckdosen, Zeitverschiebung.' },
];

// Liefert { trip, dest, travellers, days } oder zeigt eine Meldung und liefert null.
export function tripContext(id) {
  const trip = state.trips.find((t) => t.id === id);
  if (!trip) { app.innerHTML = '<p>Reise nicht gefunden.</p>'; return null; }
  const dest = destOf(trip);
  if (!dest) { app.innerHTML = '<p>Der Ort dieser Reise wurde gelöscht.</p>'; return null; }
  trip.checked ??= {}; trip.assign ??= {}; trip.custom ??= [];
  const travellers = trip.travellers.map((pid) => state.persons.find((p) => p.id === pid)).filter(Boolean);
  return { trip, dest, travellers, days: dayCount(trip.start, trip.end) };
}

export function tripHeader({ trip, dest, travellers, days }, active, extra = '') {
  return `
    <section class="card trip-head">
      <div>
        <h1>${esc(dest.name)} <small class="muted">${esc(dest.place || '')}</small></h1>
        <p>${fmtLong(trip.start)} – ${fmtLong(trip.end)} · ${days} ${days === 1 ? 'Tag' : 'Tage'} · ${travellers.map((p) => esc(p.name)).join(', ')}</p>
      </div>
      ${extra}
    </section>
    <nav class="modules no-print" aria-label="Module">
      ${MODULES.filter((m) => m.ready).map((m) => `<a href="#/reise/${esc(trip.id)}${m.id ? '/' + m.id : ''}" class="${m.id === active ? 'active' : ''}"><span aria-hidden="true">${m.icon}</span> ${m.label}</a>`).join('')}
    </nav>`;
}

// Wetter im Reisezeitraum, wird 6 Stunden in der Reise gespeichert.
export async function loadWeather(trip, dest, force = false) {
  const key = `${dest.lat},${dest.lon},${trip.start},${trip.end}`;
  const fresh = trip.weather && trip.weatherFor === key && Date.now() - new Date(trip.weatherAt) < 6 * 3600e3;
  if (fresh && !force) return;
  trip.weather = await fetchWeather(dest.lat, dest.lon, trip.start, trip.end);
  trip.weatherAt = new Date().toISOString();
  trip.weatherFor = key;
  await save('trips', trip);
}

export const loading = (text) => { app.innerHTML = `<p class="muted">${esc(text)}</p>`; };
