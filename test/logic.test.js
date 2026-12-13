import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildPackingList, summarizeWeather, fetchWeather, dayCount } from '../docs/logic.js';

const seed = JSON.parse(fs.readFileSync(new URL('../docs/seed.json', import.meta.url)));
const egypt = seed.destinations[0];
const hot = [{ date: '2026-12-10', tmax: 24, tmin: 13, rain: 0, uv: 6, wind: 20, source: 'vorhersage' }];
const people = [{ id: 'a', name: 'A', kind: 'erwachsen' }, { id: 'b', name: 'B', kind: 'erwachsen' }, { id: 'k', name: 'K', kind: 'kind' }];

test('gemeinsame Dinge nur einmal, persönliche pro Person', () => {
  const l = buildPackingList({ destination: egypt, days: 7, travellers: people, weather: summarizeWeather(hot) });
  const names = l.shared.map((s) => s.name);
  assert.equal(names.filter((n) => n === 'Zahnpasta').length, 1);
  assert.ok(names.includes('Reiseadapter'));
  for (const p of people) assert.ok(l.persons[p.id].some((i) => i.name === 'Zahnbürste'));
  assert.ok(!l.persons.k.some((i) => i.name === 'Rasierzeug'), 'Kind bekommt kein Rasierzeug');
  assert.ok(l.persons.k.some((i) => i.name === 'Kuscheltier'));
  assert.ok(l.shared.every((s) => s.assignee !== 'k'), 'Kinder bekommen keine gemeinsamen Sachen zugeteilt');
  assert.ok(l.persons.a.some((i) => i.name.startsWith('Visum')), 'Ägypten-spezifisch');
});

test('Wetter steuert Kleidung', () => {
  const cold = summarizeWeather([{ tmax: 4, tmin: -3, rain: 5, wind: 30 }]);
  const l = buildPackingList({ destination: { name: 'X', tags: [] }, days: 3, travellers: [people[0]], weather: cold });
  const n = l.persons.a.map((i) => i.name);
  assert.ok(n.includes('Warme Jacke') && n.includes('Regenjacke') && n.includes('Mütze, Handschuhe, Schal'));
  assert.ok(!n.includes('Sandalen'));
});

test('Wetter: Vorhersage und Vorjahr gemischt', async () => {
  const urls = [];
  const mk = (start, n) => ({ daily: {
    time: Array.from({ length: n }, (_, i) => { const d = new Date(start); d.setUTCDate(d.getUTCDate() + i); return d.toISOString().slice(0, 10); }),
    temperature_2m_max: Array(n).fill(25), temperature_2m_min: Array(n).fill(15), precipitation_sum: Array(n).fill(0), wind_speed_10m_max: Array(n).fill(10) } });
  const fetchFn = async (u) => { urls.push(u); const s = new URL(u).searchParams; return { ok: true, json: async () => mk(s.get('start_date'), dayCount(s.get('start_date'), s.get('end_date'))) }; };
  const days = await fetchWeather(1, 2, '2026-12-15', '2026-12-25', { today: '2026-12-05', fetchFn });
  assert.equal(days.length, 11);
  assert.equal(days.filter((d) => d.source === 'vorhersage').length, 6);
  assert.ok(urls[1].includes('start_date=2025-12-21'));
});
