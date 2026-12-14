// Modul Währung: Live-Kurs, Umrechner in beide Richtungen und Hinweise zu Bargeld und Karte.
import { convert, niceAmounts } from '../logic.js';
import { CURRENCY_NAMES, HOME_CURRENCIES } from '../countries.js';
import { exchangeRates } from '../sources.js';
import { app, esc, $, fmtStamp, homeCurrency, setHomeCurrency, tripContext, tripHeader, loading } from '../core.js';

export const fetchRates = (base) => exchangeRates(base);
const name = (c) => (CURRENCY_NAMES[c] ? `${CURRENCY_NAMES[c]} (${c})` : c);
export const money = (x, c) => (x == null ? '–' : new Intl.NumberFormat('de-CH', {
  style: 'currency', currency: c, minimumFractionDigits: 0, maximumFractionDigits: x >= 100 ? 0 : 2,
}).format(x));

export async function render(id) {
  const ctx = tripContext(id);
  if (!ctx) return;
  const { dest } = ctx;
  const home = homeCurrency();
  const local = dest.currency;

  if (!local) {
    app.innerHTML = `${tripHeader(ctx, 'waehrung')}
      <section class="card"><p>Für <b>${esc(dest.name)}</b> ist noch keine Währung hinterlegt. Trage sie unter <a href="#/orte/${esc(dest.id)}">Orte</a> ein (z.B. EGP).</p></section>`;
    return;
  }

  loading('Wechselkurs wird geladen…');
  let fx;
  try { fx = await fetchRates(home); } catch (err) {
    app.innerHTML = `${tripHeader(ctx, 'waehrung')}<section class="card"><p class="error">Wechselkurs nicht verfügbar: ${esc(err.message)}</p></section>`;
    return;
  }
  const rate = convert(1, home, local, fx);
  if (rate == null) {
    app.innerHTML = `${tripHeader(ctx, 'waehrung')}<section class="card"><p class="error">Für ${esc(local)} gibt es keinen Kurs.</p></section>`;
    return;
  }

  const table = niceAmounts(rate).map((amt) => `<tr><td>${money(amt, local)}</td><td>${money(convert(amt, local, home, fx), home)}</td></tr>`).join('');

  app.innerHTML = `
    ${tripHeader(ctx, 'waehrung')}
    <section class="card">
      <h2>${name(local)}</h2>
      <p class="rate"><b>1 ${esc(home)} = ${new Intl.NumberFormat('de-CH', { maximumFractionDigits: 4 }).format(rate)} ${esc(local)}</b>
        <span class="muted">· 1 ${esc(local)} = ${new Intl.NumberFormat('de-CH', { maximumFractionDigits: 4 }).format(1 / rate)} ${esc(home)}</span></p>
      <div class="convert">
        <label>${esc(local)} <input type="number" inputmode="decimal" min="0" step="any" id="amtLocal" value="${niceAmounts(rate)[1]}"></label>
        <span aria-hidden="true">⇄</span>
        <label>${esc(home)} <input type="number" inputmode="decimal" min="0" step="any" id="amtHome"></label>
        <label>Heimwährung <select id="home">${HOME_CURRENCIES.concat(HOME_CURRENCIES.includes(home) ? [] : [home]).map((c) => `<option ${c === home ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
      </div>
      <p class="muted small">Stand ${fx.updated ? fmtStamp(fx.updated) : '–'}${fx.stale ? ' (offline, zuletzt gespeichert)' : ''}. Mittelkurs: Bank, Wechselstube und Kartenanbieter rechnen mit Aufschlag.</p>
    </section>
    <section class="card">
      <h3>Spickzettel für unterwegs</h3>
      <table class="fx"><thead><tr><th>${esc(local)}</th><th>${esc(home)}</th></tr></thead><tbody>${table}</tbody></table>
    </section>
    <section class="card">
      <h3>Bargeld und Karte</h3>
      ${dest.moneyNotes ? `<p>${esc(dest.moneyNotes)}</p>` : ''}
      <ul class="tips">
        <li>Bei Kartenzahlung und am Automaten immer in <b>${esc(local)}</b> abrechnen lassen, nicht in ${esc(home)} (dynamische Währungsumrechnung ist teurer).</li>
        <li>Vor der Reise klären, welche Gebühren die eigene Karte im Ausland kostet, und die Karte für das Land freischalten.</li>
        <li>Etwas Reserve in einer zweiten Währung (Euro oder US-Dollar) getrennt vom Portemonnaie aufbewahren.</li>
      </ul>
    </section>
    <p class="muted small"><a href="https://www.exchangerate-api.com" target="_blank" rel="noopener">Rates By Exchange Rate API</a></p>`;

  const L = $('#amtLocal');
  const H = $('#amtHome');
  const fmt = (x) => (x == null ? '' : String(Math.round(x * 100) / 100));
  L.addEventListener('input', () => { H.value = fmt(convert(Number(L.value), local, home, fx)); });
  H.addEventListener('input', () => { L.value = fmt(convert(Number(H.value), home, local, fx)); });
  L.dispatchEvent(new Event('input'));
  $('#home').addEventListener('change', (e) => { setHomeCurrency(e.target.value); render(id); });
}
