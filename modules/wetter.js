// Modul Wetter: aktuelles Wetter und 7-Tage-Vorhersage am Ziel, dazu das Wetter im Reisezeitraum.
import { summarizeWeather, fetchLocalWeather, weatherLabel } from '../logic.js';
import { app, esc, $, fmtDate, round, toast, tripContext, tripHeader, loadWeather, loading } from '../core.js';

const localCache = new Map(); // "lat,lon" -> { at, data }

async function local(dest, force) {
  const key = `${dest.lat},${dest.lon}`;
  const hit = localCache.get(key);
  if (hit && !force && Date.now() - hit.at < 30 * 60e3) return hit.data;
  const data = await fetchLocalWeather(dest.lat, dest.lon);
  localCache.set(key, { at: Date.now(), data });
  return data;
}

// Ortszeit am Ziel und Unterschied zur Zeit auf diesem Gerät
function timeInfo(offsetSeconds) {
  const now = new Date();
  const there = new Date(now.getTime() + offsetSeconds * 1000);
  const diffH = (offsetSeconds + now.getTimezoneOffset() * 60) / 3600;
  const clock = there.toISOString().slice(11, 16);
  const diff = diffH === 0 ? 'gleiche Zeit wie hier' : `${diffH > 0 ? '+' : '−'}${Math.abs(diffH)} h gegenüber hier`;
  return { clock, diff };
}

export async function render(id, opts = {}) {
  const ctx = tripContext(id);
  if (!ctx) return;
  const { trip, dest } = ctx;
  loading(`Wetter für ${dest.name} wird geladen…`);

  const [loc, period] = await Promise.allSettled([local(dest, opts.force), loadWeather(trip, dest, opts.force)]);
  if (period.status === 'rejected') toast('Wetter im Reisezeitraum nicht verfügbar: ' + period.reason.message);

  const wdays = trip.weather || [];
  const w = summarizeWeather(wdays);
  const src = w.forecastDays && w.estimateDays ? `${w.forecastDays} Tage Vorhersage, ${w.estimateDays} Tage geschätzt aus dem Vorjahr`
    : w.forecastDays ? 'Wettervorhersage' : wdays.length ? 'Noch keine Vorhersage: Schätzung aus den Messwerten vom Vorjahr' : 'Keine Wetterdaten';

  let now = `<section class="card"><h2>Jetzt in ${esc(dest.place || dest.name)}</h2><p class="error">Aktuelles Wetter nicht verfügbar: ${esc(loc.reason?.message)}</p></section>`;
  if (loc.status === 'fulfilled') {
    const L = loc.value;
    const [icon, label] = weatherLabel(L.current.code);
    const t = timeInfo(L.utcOffsetSeconds);
    now = `
      <section class="card">
        <h2>Jetzt in ${esc(dest.place || dest.name)}</h2>
        <div class="now">
          <div class="now-main"><span class="big-icon" aria-hidden="true">${icon}</span><div><b class="big">${round(L.current.temp)}°</b><span>${esc(label)}</span></div></div>
          <dl class="facts">
            <div><dt>Gefühlt</dt><dd>${round(L.current.feels)}°</dd></div>
            <div><dt>Feuchte</dt><dd>${round(L.current.humidity)} %</dd></div>
            <div><dt>Wind</dt><dd>${round(L.current.wind)} km/h</dd></div>
            <div><dt>Ortszeit</dt><dd>${t.clock} <small class="muted">(${t.diff})</small></dd></div>
            <div><dt>Sonne</dt><dd>${esc(L.days[0]?.sunrise ?? '–')} – ${esc(L.days[0]?.sunset ?? '–')}</dd></div>
          </dl>
        </div>
        <h3>Nächste 7 Tage</h3>
        <div class="days">${L.days.map((d) => {
          const [i, l] = weatherLabel(d.code);
          return `<div class="day" title="${esc(l)}"><span>${fmtDate(d.date)}</span><span class="wicon">${i}</span><b>${round(d.tmax)}°</b><span class="muted">${round(d.tmin)}°</span>
            <span class="rain">${d.rainProb != null ? `💧 ${round(d.rainProb)} %` : ''}</span>${d.uv != null ? `<span class="rain">UV ${round(d.uv)}</span>` : ''}</div>`;
        }).join('')}</div>
      </section>`;
  }

  app.innerHTML = `
    ${tripHeader(ctx, 'wetter')}
    ${now}
    <section class="card weather">
      <h2>Im Reisezeitraum</h2>
      <div class="weather-sum">
        <div><b>${round(w.tminMin)}° – ${round(w.tmaxMax)}°</b><span>Temperatur</span></div>
        <div><b>${w.rainDays}</b><span>Regentage</span></div>
        <div><b>${round(w.uvMax)}</b><span>UV max.</span></div>
        <div><b>${round(w.windMax)}</b><span>Wind km/h</span></div>
      </div>
      <p class="muted small">${src}. Gestrichelte Tage sind Schätzungen.</p>
      ${wdays.length ? `<div class="days">${wdays.map((d) => `
        <div class="day ${d.source}" title="${d.source === 'vorjahr' ? 'Schätzung aus dem Vorjahr' : 'Vorhersage'}">
          <span>${fmtDate(d.date)}</span><b>${round(d.tmax)}°</b><span class="muted">${round(d.tmin)}°</span>
          <span class="rain">${(d.rain ?? 0) >= 1 ? '☔ ' + d.rain.toFixed(0) + ' mm' : (d.tmax ?? 0) >= 25 ? '☀︎' : '⛅'}</span>
        </div>`).join('')}</div>` : ''}
    </section>
    <p class="muted small">Daten: <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>. <button class="link" id="refresh">Aktualisieren</button></p>`;

  $('#refresh').addEventListener('click', () => render(id, { force: true }));
}
