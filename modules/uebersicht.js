// Modul Übersicht: Kacheln mit dem Wichtigsten aus jedem Modul und die geplanten Module.
import { summarizeWeather, convert } from '../logic.js';
import { app, esc, round, homeCurrency, MODULES, tripContext, tripHeader, loadWeather } from '../core.js';
import { tripList } from './packliste.js';
import { fetchAdvice, adviceLevel } from './hinweise.js';
import { fetchRates } from './waehrung.js';

export async function render(id) {
  const ctx = tripContext(id);
  if (!ctx) return;
  const { trip, dest } = ctx;
  const base = `#/reise/${esc(trip.id)}`;
  const today = new Date().toISOString().slice(0, 10);
  const until = Math.round((new Date(trip.start) - new Date(today)) / 86400e3);
  const when = until > 1 ? `Noch ${until} Tage bis zur Abreise` : until === 1 ? 'Morgen geht es los' : until === 0 ? 'Heute geht es los'
    : today <= trip.end ? 'Gute Reise! Ihr seid unterwegs.' : 'Diese Reise ist vorbei.';

  // Kacheln, deren Inhalt nachgeladen wird: { text, cls }
  const tile = {
    advice: { text: dest.country ? 'Wird geladen…' : 'Land beim Ort eintragen' },
    fx: { text: dest.currency ? 'Wird geladen…' : 'Währung beim Ort eintragen' },
  };
  const onPage = () => location.hash.replace(/\/$/, '') === base;
  const draw = () => {
    if (!onPage()) return;
    const { done, total } = tripList(ctx);
    const w = summarizeWeather(trip.weather || []);
    app.innerHTML = `
      ${tripHeader(ctx, '', `<p class="countdown">${when}</p>`)}
      <div class="tiles">
        <a class="tile" href="${base}/packliste"><span class="ticon">🧳</span><b>Packliste</b>
          <span>${done} von ${total} gepackt</span>
          <span class="bar"><span style="width:${total ? (100 * done) / total : 0}%"></span></span></a>
        <a class="tile" href="${base}/wetter"><span class="ticon">🌤️</span><b>Wetter</b>
          <span>${trip.weather?.length ? `${round(w.tminMin)}° – ${round(w.tmaxMax)}°, ${w.rainDays} Regentage` : 'Wird geladen…'}</span></a>
        <a class="tile ${tile.advice.cls || ''}" href="${base}/hinweise"><span class="ticon">🛂</span><b>Reisehinweise</b>
          <span>${esc(tile.advice.text)}</span></a>
        <a class="tile" href="${base}/waehrung"><span class="ticon">💱</span><b>Währung</b>
          <span>${esc(tile.fx.text)}</span></a>
      </div>
      ${dest.notes ? `<section class="card"><h3>Hinweise zum Ort</h3><p>${esc(dest.notes)}</p></section>` : ''}
      <section class="card">
        <h3>Demnächst</h3>
        <ul class="soon">${MODULES.filter((m) => !m.ready).map((m) => `<li><span aria-hidden="true">${m.icon}</span><div><b>${esc(m.label)}</b><span class="muted">${esc(m.text)}</span></div></li>`).join('')}</ul>
      </section>`;
  };
  draw();

  if (dest.country) {
    fetchAdvice(dest.country).then((a) => { tile.advice = adviceLevel(a); }, () => { tile.advice = { text: 'Nicht verfügbar' }; }).then(draw);
  }
  if (dest.currency) {
    const home = homeCurrency();
    fetchRates(home).then((fx) => {
      const r = convert(1, home, dest.currency, fx);
      tile.fx = { text: r == null ? 'Kein Kurs' : `1 ${home} = ${r.toFixed(r >= 10 ? 1 : 3)} ${dest.currency}` };
    }, () => { tile.fx = { text: 'Nicht verfügbar' }; }).then(draw);
  }
  if (!trip.weather?.length || trip.weatherFor !== `${dest.lat},${dest.lon},${trip.start},${trip.end}`) {
    loadWeather(trip, dest).then(draw, () => {});
  }
}
