// Päckliste – Reise-App. Router, Startseite, Personen und Orte.
// Die Module einer Reise (Packliste, Wetter, Reisehinweise, Währung …) liegen in ./modules.
import { TAGS, CATEGORIES, dayCount, addDays, iso } from './logic.js';
import { CURRENCY_BY_COUNTRY } from './countries.js';
import {
  app, state, esc, $, $$, fmtLong, fmtStamp, toast, save, remove, personName, destOf, loadState, loadSeed, replaceState, exportState,
  homeCurrency, setHomeCurrency,
} from './core.js';
import { HOME_CURRENCIES } from './countries.js';
import * as uebersicht from './modules/uebersicht.js';
import * as packliste from './modules/packliste.js';
import * as wetter from './modules/wetter.js';
import * as hinweise from './modules/hinweise.js';
import * as waehrung from './modules/waehrung.js';

const TRIP_MODULES = { '': uebersicht, packliste, wetter, hinweise, waehrung };

// ---------- Router ----------
// #/  #/personen  #/orte  #/orte/:id  #/daten  #/reise/:id  #/reise/:id/:modul
async function route() {
  const [, view, id, mod = ''] = location.hash.replace(/^#/, '').split('/');
  $$('[data-nav]', document).forEach((a) => a.classList.toggle('active',
    a.dataset.nav === (view === 'reise' || !view ? 'reisen' : view)));
  window.scrollTo(0, 0);
  try {
    if (view === 'personen') return renderPersons();
    if (view === 'daten') return renderData();
    if (view === 'orte') return id ? renderDestination(id) : renderDestinations();
    if (view === 'reise' && id) return await (TRIP_MODULES[mod] ?? uebersicht).render(id);
    return renderHome();
  } catch (err) {
    console.error(err);
    app.innerHTML = `<p class="error">${esc(err.message)}</p>`;
  }
}

// ---------- Startseite: neue Reise + Liste ----------
function renderHome() {
  const today = iso(new Date());
  const trips = [...state.trips].sort((a, b) => b.start.localeCompare(a.start));
  app.innerHTML = `
    <section class="card">
      <h1>Neue Reise</h1>
      ${state.persons.length ? '' : `<p class="hint">Lege zuerst unter <a href="#/personen">Personen</a> an, wer mitreisen kann.</p>`}
      <form id="newTrip" class="grid">
        <label>Reiseziel
          <select name="destinationId" required>
            ${state.destinations.map((d) => `<option value="${esc(d.id)}">${esc(d.name)}${d.place ? ' – ' + esc(d.place) : ''}</option>`).join('')}
          </select>
        </label>
        <label>Abreise <input type="date" name="start" required value="${addDays(today, 7)}"></label>
        <label>Rückreise <input type="date" name="end" required value="${addDays(today, 14)}"></label>
        <fieldset class="span">
          <legend>Wer reist mit?</legend>
          <div class="chips">
            ${state.persons.map((p) => `<label class="chip"><input type="checkbox" name="who" value="${esc(p.id)}" checked> ${esc(p.name)}${p.kind === 'kind' ? ' <small>(Kind)</small>' : ''}</label>`).join('') || '<span class="muted">Noch keine Personen.</span>'}
          </div>
        </fieldset>
        <div class="span actions">
          <a href="#/orte/neu" class="btn ghost">+ Neuen Ort hinzufügen</a>
          <button class="btn" ${state.persons.length ? '' : 'disabled'}>Reise anlegen</button>
        </div>
      </form>
    </section>
    <section>
      <h2>Meine Reisen</h2>
      ${trips.length ? `<ul class="trips">${trips.map((t) => {
        const d = destOf(t);
        const total = Object.keys(t.checked || {}).filter((k) => t.checked[k]).length;
        return `<li><a href="#/reise/${esc(t.id)}">
          <strong>${esc(d?.name ?? 'Gelöschter Ort')}</strong>
          <span>${fmtLong(t.start)} – ${fmtLong(t.end)} · ${dayCount(t.start, t.end)} Tage</span>
          <span class="muted">${t.travellers.map(personName).map(esc).join(', ')}${total ? ` · ${total} gepackt` : ''}</span>
        </a></li>`;
      }).join('')}</ul>` : '<p class="muted">Noch keine Reisen geplant.</p>'}
    </section>`;

  $('#newTrip').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const travellers = f.getAll('who');
    if (!travellers.length) return toast('Bitte mindestens eine Person auswählen.');
    if (f.get('end') < f.get('start')) return toast('Die Rückreise liegt vor der Abreise.');
    const trip = await save('trips', {
      destinationId: f.get('destinationId'), start: f.get('start'), end: f.get('end'),
      travellers, checked: {}, assign: {}, custom: [],
    });
    location.hash = `#/reise/${trip.id}`;
  });
}

// ---------- Personen ----------
function renderPersons() {
  app.innerHTML = `
    <section class="card">
      <h1>Personen</h1>
      <p class="muted">Wer mitreisen kann. Bei jeder Reise wählst du aus, wer dabei ist. Gemeinsame Sachen (Zahnpasta, Reiseapotheke, Adapter …) werden dann nur einmal eingeplant und einer Person zugeteilt.</p>
      <ul class="persons">
        ${state.persons.map((p) => `
          <li>
            <input value="${esc(p.name)}" data-name="${esc(p.id)}" aria-label="Name">
            <select data-kind="${esc(p.id)}" aria-label="Alter">
              <option value="erwachsen" ${p.kind !== 'kind' ? 'selected' : ''}>Erwachsen</option>
              <option value="kind" ${p.kind === 'kind' ? 'selected' : ''}>Kind</option>
            </select>
            <button class="icon" data-del="${esc(p.id)}" title="Löschen">✕</button>
          </li>`).join('')}
      </ul>
      <form id="addPerson" class="row">
        <input name="name" placeholder="Name" required>
        <select name="kind"><option value="erwachsen">Erwachsen</option><option value="kind">Kind</option></select>
        <button class="btn">Hinzufügen</button>
      </form>
    </section>`;

  $('#addPerson').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    await save('persons', { name: f.get('name').trim(), kind: f.get('kind') });
    renderPersons();
    $('#addPerson input').focus();
  });
  $$('[data-name]').forEach((inp) => inp.addEventListener('change', async () => {
    const p = state.persons.find((x) => x.id === inp.dataset.name);
    await save('persons', { ...p, name: inp.value.trim() || p.name });
    toast('Gespeichert');
  }));
  $$('[data-kind]').forEach((sel) => sel.addEventListener('change', async () => {
    const p = state.persons.find((x) => x.id === sel.dataset.kind);
    await save('persons', { ...p, kind: sel.value });
    toast('Gespeichert');
  }));
  $$('[data-del]').forEach((b) => b.addEventListener('click', async () => {
    const p = state.persons.find((x) => x.id === b.dataset.del);
    if (!confirm(`${p.name} löschen?`)) return;
    await remove('persons', p.id);
    renderPersons();
  }));
}

// ---------- Orte ----------
function renderDestinations() {
  app.innerHTML = `
    <section class="card">
      <h1>Orte</h1>
      <ul class="trips">
        ${state.destinations.map((d) => `<li><a href="#/orte/${esc(d.id)}">
          <strong>${esc(d.name)}</strong><span>${esc(d.place || '')}</span>
          <span class="muted">${(d.tags || []).map((t) => esc(TAGS[t] || t)).join(' · ')}</span></a></li>`).join('')}
      </ul>
      <div class="actions"><a class="btn" href="#/orte/neu">+ Neuen Ort hinzufügen</a></div>
    </section>`;
}

function renderDestination(id) {
  const isNew = id === 'neu';
  const d = isNew ? { name: '', place: '', lat: null, lon: null, country: '', currency: '', tags: ['ausland'], notes: '', moneyNotes: '', items: [] }
    : structuredClone(state.destinations.find((x) => x.id === id));
  if (!d) { app.innerHTML = '<p>Ort nicht gefunden.</p>'; return; }

  const itemRows = () => d.items.map((it, i) => `
    <li class="row">
      <input value="${esc(it.name)}" data-iname="${i}" aria-label="Gegenstand">
      <select data-icat="${i}">${CATEGORIES.map((c) => `<option ${c === it.cat ? 'selected' : ''}>${c}</option>`).join('')}</select>
      <select data-iscope="${i}"><option value="person" ${it.scope !== 'shared' ? 'selected' : ''}>pro Person</option><option value="shared" ${it.scope === 'shared' ? 'selected' : ''}>gemeinsam</option></select>
      <button type="button" class="icon" data-idel="${i}" title="Entfernen">✕</button>
    </li>`).join('');

  app.innerHTML = `
    <section class="card">
      <h1>${isNew ? 'Neuer Ort' : esc(d.name)}</h1>
      <form id="destForm" class="grid">
        <label class="span">Ort suchen
          <div class="row"><input id="geoQuery" placeholder="z.B. Mallorca, Lissabon, Zermatt" value="${esc(isNew ? '' : d.place || d.name)}"><button type="button" class="btn ghost" id="geoBtn">Suchen</button></div>
        </label>
        <ul id="geoResults" class="geo span"></ul>
        <label>Name <input name="name" required value="${esc(d.name)}" placeholder="z.B. Mallorca"></label>
        <label>Region / Stadt <input name="place" value="${esc(d.place)}"></label>
        <label>Breitengrad <input name="lat" type="number" step="any" required value="${d.lat ?? ''}"></label>
        <label>Längengrad <input name="lon" type="number" step="any" required value="${d.lon ?? ''}"></label>
        <label>Land (Code) <input name="country" maxlength="2" pattern="[A-Za-z]{2}" placeholder="z.B. EG" value="${esc(d.country || '')}"></label>
        <label>Währung <input name="currency" maxlength="3" pattern="[A-Za-z]{3}" placeholder="z.B. EGP" value="${esc(d.currency || '')}"></label>
        <fieldset class="span"><legend>Eigenschaften</legend>
          <div class="chips">${Object.entries(TAGS).map(([k, v]) => `<label class="chip"><input type="checkbox" name="tags" value="${k}" ${d.tags.includes(k) ? 'checked' : ''}> ${v}</label>`).join('')}</div>
        </fieldset>
        <label class="span">Hinweise <textarea name="notes" rows="3" placeholder="Steckdosen, Einreise, Kleiderordnung …">${esc(d.notes)}</textarea></label>
        <label class="span">Geld vor Ort <textarea name="moneyNotes" rows="2" placeholder="Bargeld oder Karte, Trinkgeld, Geldautomaten …">${esc(d.moneyNotes || '')}</textarea></label>
        <fieldset class="span"><legend>Zusätzliche Gegenstände für diesen Ort</legend>
          <ul class="items-edit">${itemRows()}</ul>
          <div class="row"><input id="newItem" placeholder="z.B. Schnorchelset"><button type="button" class="btn ghost" id="addItem">+ Gegenstand</button></div>
        </fieldset>
        <div class="span actions">
          ${isNew ? '' : '<button type="button" class="btn danger" id="delDest">Ort löschen</button>'}
          <button class="btn">Speichern</button>
        </div>
      </form>
    </section>`;

  const form = $('#destForm');
  const syncItems = () => {
    $$('[data-iname]').forEach((x) => { d.items[x.dataset.iname].name = x.value; });
    $$('[data-icat]').forEach((x) => { d.items[x.dataset.icat].cat = x.value; });
    $$('[data-iscope]').forEach((x) => { d.items[x.dataset.iscope].scope = x.value; });
  };
  const bindItems = () => $$('[data-idel]').forEach((b) => b.addEventListener('click', () => {
    syncItems();
    d.items.splice(Number(b.dataset.idel), 1);
    $('.items-edit').innerHTML = itemRows();
    bindItems();
  }));
  bindItems();
  $('#addItem').addEventListener('click', () => {
    const v = $('#newItem').value.trim();
    if (!v) return;
    syncItems();
    d.items.push({ name: v, cat: 'Sonstiges', scope: 'person' });
    $('.items-edit').innerHTML = itemRows();
    bindItems();
    $('#newItem').value = '';
  });
  $('#newItem').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('#addItem').click(); } });

  const search = async () => {
    const q = $('#geoQuery').value.trim();
    if (!q) return;
    $('#geoResults').innerHTML = '<li class="muted">Suche…</li>';
    try {
      const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?count=6&language=de&name=${encodeURIComponent(q)}`).then((x) => x.json());
      const res = r.results || [];
      $('#geoResults').innerHTML = res.length ? res.map((g, i) => `<li><button type="button" data-geo="${i}">${esc(g.name)}<span class="muted">${esc([g.admin1, g.country].filter(Boolean).join(', '))}</span></button></li>`).join('') : '<li class="muted">Nichts gefunden.</li>';
      $$('[data-geo]').forEach((b) => b.addEventListener('click', () => {
        const g = res[b.dataset.geo];
        form.lat.value = g.latitude.toFixed(4);
        form.lon.value = g.longitude.toFixed(4);
        form.place.value = [g.name, g.admin1].filter(Boolean).join(', ');
        if (g.country_code) {
          form.country.value = g.country_code.toUpperCase();
          form.currency.value = CURRENCY_BY_COUNTRY[form.country.value] || form.currency.value;
        }
        if (!form.name.value) form.name.value = g.country && g.country !== g.name ? `${g.name}` : g.name;
        $('#geoResults').innerHTML = `<li class="muted">Übernommen: ${esc(g.name)}, ${esc(g.country || '')}</li>`;
      }));
    } catch (err) {
      $('#geoResults').innerHTML = `<li class="error">Suche fehlgeschlagen: ${esc(err.message)}</li>`;
    }
  };
  $('#geoBtn').addEventListener('click', search);
  $('#geoQuery').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); search(); } });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    syncItems();
    const f = new FormData(form);
    const saved = await save('destinations', {
      ...d, name: f.get('name').trim(), place: f.get('place').trim(),
      lat: Number(f.get('lat')), lon: Number(f.get('lon')),
      country: f.get('country').trim().toUpperCase(), currency: f.get('currency').trim().toUpperCase(),
      tags: f.getAll('tags'), notes: f.get('notes').trim(), moneyNotes: f.get('moneyNotes').trim(),
      items: d.items.filter((i) => i.name.trim()),
    });
    toast('Ort gespeichert');
    location.hash = isNew ? '#/' : `#/orte/${saved.id}`;
    if (!isNew) route();
  });
  $('#delDest')?.addEventListener('click', async () => {
    const used = state.trips.filter((t) => t.destinationId === d.id).length;
    if (!confirm(used ? `${used} Reise(n) nutzen diesen Ort. Trotzdem löschen?` : 'Ort löschen?')) return;
    await remove('destinations', d.id);
    location.hash = '#/orte';
  });
}

// ---------- Daten: Sicherung, Import, Einstellungen ----------
function renderData() {
  const last = localStorage.getItem('paeckliste:letzteSicherung');
  app.innerHTML = `
    <section class="card">
      <h1>Daten</h1>
      <p>Alle Reisen, Personen und Orte liegen <b>nur auf diesem Gerät</b> im Browser. Nichts wird hochgeladen.
      Mach ab und zu eine Sicherung, besonders bevor du Browserdaten löschst oder das Handy wechselst.</p>
      <p class="muted small">${state.trips.length} Reisen · ${state.persons.length} Personen · ${state.destinations.length} Orte
        · letzte Sicherung: ${last ? fmtStamp(last) : 'noch keine'}</p>
      <div class="actions left">
        <button class="btn" id="export">Sicherung herunterladen</button>
        <label class="btn ghost file">Sicherung laden <input type="file" id="import" accept=".json,application/json" hidden></label>
      </div>
      ${location.protocol === 'file:' ? '' : `<p><a href="paeckliste-offline.html" download>Päckliste als Datei herunterladen</a>
        <span class="muted small">(eine HTML-Datei, läuft ohne Internet und ohne Installation im Browser)</span></p>`}
      <p class="muted small">Eine Sicherung ist eine JSON-Datei. Damit kannst du die Daten auch auf ein anderes Gerät übertragen.
        Auch die <code>db.json</code> der Server-Version (v1/v2) lässt sich hier laden.</p>
    </section>
    <section class="card">
      <h2>Einstellungen</h2>
      <label>Heimwährung für Umrechnungen
        <select id="homeCur">${HOME_CURRENCIES.map((c) => `<option ${c === homeCurrency() ? 'selected' : ''}>${c}</option>`).join('')}</select>
      </label>
    </section>
    <section class="card">
      <h2>Zurücksetzen</h2>
      <p class="muted">Löscht alle Reisen und Personen auf diesem Gerät und stellt die mitgelieferten Orte wieder her.</p>
      <div class="actions left"><button class="btn danger" id="reset">Alles löschen</button></div>
    </section>`;

  $('#export').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(exportState(), null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `paeckliste-sicherung-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    localStorage.setItem('paeckliste:letzteSicherung', new Date().toISOString());
    renderData();
  });
  $('#import').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!['persons', 'destinations', 'trips'].every((k) => Array.isArray(data[k]))) throw new Error('Das ist keine Päckliste-Sicherung.');
      if (!confirm(`Sicherung mit ${data.trips.length} Reisen und ${data.persons.length} Personen laden? Die Daten auf diesem Gerät werden ersetzt.`)) return;
      replaceState(data);
      toast('Sicherung geladen');
      location.hash = '#/';
    } catch (err) {
      toast('Laden fehlgeschlagen: ' + err.message);
    }
  });
  $('#homeCur').addEventListener('change', (e) => { setHomeCurrency(e.target.value); toast('Gespeichert'); });
  $('#reset').addEventListener('click', async () => {
    if (!confirm('Wirklich alle Daten auf diesem Gerät löschen?')) return;
    replaceState(await loadSeed());
    location.hash = '#/';
  });
}

// ---------- Start ----------
await loadState();
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch((err) => console.warn('Service Worker:', err));
}
window.addEventListener('hashchange', route);
route();
