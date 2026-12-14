// Modul Reisehinweise: Reise- und Sicherheitshinweise des Auswärtigen Amts für das Zielland.
import { app, esc, $, $$, fmtStamp, tripContext, tripHeader, loading } from '../core.js';
import { travelAdvice } from '../sources.js';

// Einstufung als Kurztext für Übersicht und Banner
export function adviceLevel(a) {
  if (a.warning) return { cls: 'danger', text: 'Reisewarnung für das ganze Land' };
  if (a.partialWarning) return { cls: 'warn', text: 'Teilreisewarnung für einzelne Regionen' };
  if (a.situationWarning) return { cls: 'warn', text: 'Sicherheitslage: vor Reisen wird gewarnt' };
  if (a.situationPartWarning) return { cls: 'warn', text: 'Sicherheitslage: Warnung für einzelne Regionen' };
  return { cls: 'ok', text: 'Keine Reisewarnung' };
}

export async function fetchAdvice(country) {
  const a = await travelAdvice(country);
  if (!a) throw new Error('Für dieses Land gibt es keine Hinweise');
  return a;
}

export async function render(id) {
  const ctx = tripContext(id);
  if (!ctx) return;
  const { dest } = ctx;

  if (!dest.country) {
    app.innerHTML = `${tripHeader(ctx, 'hinweise')}
      <section class="card"><p>Für <b>${esc(dest.name)}</b> ist noch kein Land hinterlegt.
      Trage unter <a href="#/orte/${esc(dest.id)}">Orte</a> den Ländercode ein (z.B. EG für Ägypten), dann erscheinen hier die Hinweise.</p></section>`;
    return;
  }

  loading('Reisehinweise werden geladen…');
  let a;
  try {
    a = await fetchAdvice(dest.country);
  } catch (err) {
    app.innerHTML = `${tripHeader(ctx, 'hinweise')}<section class="card"><p class="error">Reisehinweise nicht verfügbar: ${esc(err.message)}</p>
      <div class="actions left"><a class="btn ghost" href="https://www.auswaertiges-amt.de/" target="_blank" rel="noopener">Reisehinweise beim Auswärtigen Amt</a>
      <a class="btn ghost" href="https://www.eda.admin.ch/eda/de/home/vertretungen-und-reisehinweise.html" target="_blank" rel="noopener">Reisehinweise EDA (Schweiz)</a></div></section>`;
    return;
  }

  const lvl = adviceLevel(a);
  app.innerHTML = `
    ${tripHeader(ctx, 'hinweise')}
    <section class="card">
      <div class="banner ${lvl.cls}"><b>${esc(lvl.text)}</b></div>
      <h2>${esc(a.title)}</h2>
      <p class="muted small">Gültig seit ${a.effective ? fmtStamp(a.effective) : '–'} · zuletzt geändert ${a.lastModified ? fmtStamp(a.lastModified) : '–'}${a.stale ? ' · <b>Offline: zuletzt gespeicherter Stand</b>' : ''}</p>
      <div class="actions left no-print">
        <button class="btn ghost" id="expand">Alles aufklappen</button>
        <a class="btn ghost" href="${esc(a.url)}" target="_blank" rel="noopener">Beim Auswärtigen Amt öffnen</a>
        <a class="btn ghost" href="https://www.eda.admin.ch/eda/de/home/vertretungen-und-reisehinweise.html" target="_blank" rel="noopener">Reisehinweise EDA (Schweiz)</a>
      </div>
    </section>
    <section class="card aa-content" id="aa"></section>
    <p class="muted small">Quelle: Auswärtiges Amt, Reise- und Sicherheitshinweise (Open-Data-Schnittstelle). Massgeblich ist die Originalseite.</p>`;

  // Den Text in aufklappbare Abschnitte je Überschrift gliedern
  const box = $('#aa');
  const tmp = document.createElement('div');
  tmp.innerHTML = a.html; // serverseitig bereinigt
  let current = null;
  for (const node of [...tmp.childNodes]) {
    if (/^H[2-4]$/.test(node.nodeName)) {
      current = document.createElement('details');
      const sum = document.createElement('summary');
      sum.textContent = node.textContent.trim();
      current.append(sum);
      box.append(current);
    } else if (current) current.append(node);
    else box.append(node);
  }
  box.querySelector('details')?.setAttribute('open', '');
  $('#expand').addEventListener('click', () => {
    const all = $$('#aa details');
    const open = all.some((d) => !d.open);
    all.forEach((d) => { d.open = open; });
    $('#expand').textContent = open ? 'Alles zuklappen' : 'Alles aufklappen';
  });
}
