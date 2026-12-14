// Modul Packliste: gemeinsame Sachen nur einmal, persönliche pro Person, gesteuert von Ort und Wetter.
import { CATEGORIES, buildPackingList, summarizeWeather } from '../logic.js';
import {
  app, esc, $, $$, round, toast, save, remove, personName, tripContext, tripHeader, loadWeather, loading,
} from '../core.js';

// Packliste einer Reise inkl. eigener Einträge und Zuteilungen. Auch für die Übersicht genutzt.
export function tripList({ trip, dest, travellers, days }) {
  const w = summarizeWeather(trip.weather || []);
  const list = buildPackingList({ destination: dest, days, travellers, weather: w });

  // Eigene Einträge ergänzen
  for (const c of trip.custom) {
    const entry = { key: 'c:' + c.id, name: c.name, cat: c.cat || 'Sonstiges', qty: 1, origin: 'Eigener Eintrag', custom: c.id };
    if (c.scope === 'shared') list.shared.push({ ...entry, assignee: c.owner || travellers[0]?.id });
    else if (list.persons[c.owner]) list.persons[c.owner].push(entry);
  }
  for (const s of list.shared) if (trip.assign[s.key] && trip.travellers.includes(trip.assign[s.key])) s.assignee = trip.assign[s.key];
  const keys = [...list.shared, ...Object.values(list.persons).flat()].map((x) => x.key);
  return { list, w, total: keys.length, done: keys.filter((k) => trip.checked[k]).length };
}

export async function render(id, opts = {}) {
  const ctx = tripContext(id);
  if (!ctx) return;
  const { trip, dest, travellers } = ctx;

  if (!opts.skipWeather) {
    loading(`Wetter für ${dest.name} wird geladen…`);
    try { await loadWeather(trip, dest, opts.force); } catch (err) { toast('Wetter nicht verfügbar: ' + err.message); }
  }

  const wdays = trip.weather || [];
  const { list, w } = tripList(ctx);

  const view = opts.view ?? render.view ?? 'alle';
  render.view = travellers.some((p) => p.id === view) ? view : 'alle';

  const allKeys = [...list.shared, ...Object.values(list.persons).flat()].map((x) => x.key);
  const done = allKeys.filter((k) => trip.checked[k]).length;

  const itemRow = (it, sharedRow) => `
    <li class="item ${trip.checked[it.key] ? 'done' : ''}">
      <label><input type="checkbox" data-key="${esc(it.key)}" ${trip.checked[it.key] ? 'checked' : ''}>
        <span class="name">${it.qty > 1 ? `<b>${it.qty}×</b> ` : ''}${esc(it.name)}</span>
        ${it.origin !== 'Standard' ? `<span class="tag">${esc(it.origin)}</span>` : ''}
      </label>
      ${sharedRow ? `<select data-assign="${esc(it.key)}" aria-label="Wer packt ${esc(it.name)}?">
        ${travellers.map((p) => `<option value="${esc(p.id)}" ${p.id === it.assignee ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
      </select>` : ''}
      ${it.custom ? `<button class="icon" data-del-custom="${esc(it.custom)}" title="Eintrag löschen">✕</button>` : ''}
    </li>`;

  const byCat = (items, sharedRows) => CATEGORIES
    .map((cat) => [cat, items.filter((i) => i.cat === cat)])
    .concat([['Weitere', items.filter((i) => !CATEGORIES.includes(i.cat))]])
    .filter(([, arr]) => arr.length)
    .map(([cat, arr]) => `<h4>${esc(cat)}</h4><ul class="items">${arr.map((i) => itemRow(i, sharedRows)).join('')}</ul>`).join('');

  let body;
  if (render.view === 'alle') {
    body = `
      <section class="card"><h3>Gemeinsam <small class="muted">– wird nur einmal eingepackt</small></h3>${byCat(list.shared, true) || '<p class="muted">Nichts.</p>'}</section>
      ${travellers.map((p) => `<section class="card"><h3>${esc(p.name)}</h3>${byCat(list.persons[p.id], false)}</section>`).join('')}`;
  } else {
    const p = travellers.find((x) => x.id === render.view);
    const mine = list.shared.filter((s) => s.assignee === p.id);
    body = `
      <section class="card"><h3>Persönliche Sachen von ${esc(p.name)}</h3>${byCat(list.persons[p.id], false)}</section>
      <section class="card"><h3>${esc(p.name)} packt für alle</h3>${byCat(mine, true) || '<p class="muted">Keine gemeinsamen Sachen zugeteilt.</p>'}</section>`;
  }

  const src = w.forecastDays && w.estimateDays ? `${w.forecastDays} Tage Vorhersage, ${w.estimateDays} Tage geschätzt aus dem Vorjahr`
    : w.forecastDays ? 'Wettervorhersage' : wdays.length ? 'Noch keine Vorhersage: Schätzung aus den Messwerten vom Vorjahr' : 'Keine Wetterdaten';

  const progress = `<div class="progress" title="${done} von ${allKeys.length} gepackt"><span style="width:${allKeys.length ? (100 * done) / allKeys.length : 0}%"></span><em>${done}/${allKeys.length}</em></div>`;
  app.innerHTML = `
    ${tripHeader(ctx, 'packliste', progress)}

    <section class="card weather compact">
      <div class="weather-sum">
        <div><b>${round(w.tminMin)}° – ${round(w.tmaxMax)}°</b><span>Temperatur</span></div>
        <div><b>${w.rainDays}</b><span>Regentage</span></div>
        <div><b>${round(w.uvMax)}</b><span>UV max.</span></div>
        <div><b>${round(w.windMax)}</b><span>Wind km/h</span></div>
      </div>
      <p class="muted small">${src}. Die Liste richtet sich nach diesem Wetter. <a href="#/reise/${esc(trip.id)}/wetter">Wetter im Detail</a> · <button class="link" id="refreshWeather">Aktualisieren</button></p>
      ${dest.notes ? `<p class="notes">ℹ️ ${esc(dest.notes)}</p>` : ''}
    </section>

    <div class="tabs no-print">
      <button data-view="alle" class="${render.view === 'alle' ? 'active' : ''}">Alle</button>
      ${travellers.map((p) => `<button data-view="${esc(p.id)}" class="${render.view === p.id ? 'active' : ''}">${esc(p.name)}</button>`).join('')}
    </div>

    ${body}

    <section class="card no-print">
      <h3>Eigenen Eintrag hinzufügen</h3>
      <form id="addCustom" class="grid">
        <label class="span2">Was? <input name="name" required placeholder="z.B. Kamera"></label>
        <label>Kategorie <select name="cat">${CATEGORIES.map((c) => `<option>${c}</option>`).join('')}</select></label>
        <label>Für <select name="owner">
          <option value="shared">Gemeinsam</option>
          ${travellers.map((p) => `<option value="${esc(p.id)}" ${render.view === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
        </select></label>
        <div class="actions span"><button class="btn">Hinzufügen</button></div>
      </form>
    </section>

    <div class="actions no-print">
      <button class="btn ghost" id="print">Drucken</button>
      <button class="btn ghost" id="resetChecks">Häkchen zurücksetzen</button>
      <button class="btn danger" id="deleteTrip">Reise löschen</button>
    </div>`;

  const rerender = () => render(id, { skipWeather: true });

  $$('input[data-key]').forEach((cb) => cb.addEventListener('change', async () => {
    trip.checked[cb.dataset.key] = cb.checked;
    if (!cb.checked) delete trip.checked[cb.dataset.key];
    cb.closest('.item').classList.toggle('done', cb.checked);
    const n = allKeys.filter((k) => trip.checked[k]).length;
    $('.progress span').style.width = `${(100 * n) / allKeys.length}%`;
    $('.progress em').textContent = `${n}/${allKeys.length}`;
    await save('trips', trip).catch((e) => toast(e.message));
  }));
  $$('select[data-assign]').forEach((sel) => sel.addEventListener('change', async () => {
    trip.assign[sel.dataset.assign] = sel.value;
    await save('trips', trip);
    toast(`${personName(sel.value)} packt das ein.`);
    rerender();
  }));
  $$('[data-view]').forEach((b) => b.addEventListener('click', () => { render.view = b.dataset.view; rerender(); }));
  $$('[data-del-custom]').forEach((b) => b.addEventListener('click', async () => {
    trip.custom = trip.custom.filter((c) => c.id !== b.dataset.delCustom);
    await save('trips', trip);
    rerender();
  }));
  $('#addCustom').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const owner = f.get('owner');
    trip.custom.push({
      id: Math.random().toString(36).slice(2, 10), name: f.get('name').trim(), cat: f.get('cat'),
      scope: owner === 'shared' ? 'shared' : 'person', owner: owner === 'shared' ? null : owner,
    });
    await save('trips', trip);
    rerender();
  });
  $('#refreshWeather').addEventListener('click', () => render(id, { force: true }));
  $('#print').addEventListener('click', () => window.print());
  $('#resetChecks').addEventListener('click', async () => {
    if (!confirm('Alle Häkchen dieser Reise entfernen?')) return;
    trip.checked = {};
    await save('trips', trip);
    rerender();
  });
  $('#deleteTrip').addEventListener('click', async () => {
    if (!confirm('Diese Reise wirklich löschen?')) return;
    await remove('trips', id);
    location.hash = '#/';
  });
}
