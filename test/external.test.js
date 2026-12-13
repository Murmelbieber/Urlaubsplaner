import test from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeHtml, createAA, createFx, createCache } from '../lib/external.js';
import { convert, niceAmounts } from '../public/logic.js';

const res = (body, ok = true) => ({ ok, status: ok ? 200 : 500, json: async () => body });

test('HTML wird bereinigt', () => {
  const dirty = '<h2 class="x">Sicherheit</h2><p onclick="evil()">Text <a href="javascript:alert(1)">x</a> '
    + '<a href="/de/foo?a=1&amp;b=2">Link</a></p><script>alert(1)</script><img src=x onerror=alert(1)>'
    + '<style>p{}</style><!-- c --><iframe src="x"></iframe>1 < 2 > 0<a href="https://ok.example/">ok</a><img src=x onerror=alert(2)';
  const out = sanitizeHtml(dirty);
  assert.ok(out.startsWith('<h2>Sicherheit</h2><p>Text <a>x</a> '));
  assert.ok(out.includes('<a href="https://www.auswaertiges-amt.de/de/foo?a=1&amp;b=2" target="_blank" rel="noopener noreferrer">Link</a>'));
  const tags = out.split('&lt;img')[0]; // alles vor dem als Text maskierten Rest
  for (const bad of ['script', 'onerror', 'onclick', 'javascript', '<img', '<style', '<iframe', 'class=']) assert.ok(!tags.includes(bad), bad);
  assert.ok(!out.includes('<img'));
  assert.ok(out.includes('1 &lt; 2 &gt; 0'));
  assert.ok(out.includes('&lt;img src=x'), 'unvollständiges Tag am Ende wird zu Text');
});

test('Auswärtiges Amt: Land über Ländercode finden', async () => {
  const urls = [];
  const fetchFn = async (u) => {
    urls.push(u);
    if (u.endsWith('/travelwarning')) {
      return res({ response: { contentList: ['1', '212622'], 1: { countryCode: 'DE', title: 'D' },
        212622: { countryCode: 'EG', title: 'Ägypten: Reise- und Sicherheitshinweise', partialWarning: true } } });
    }
    return res({ response: { contentList: ['212622'], 212622: {
      title: 'Ägypten: Reise- und Sicherheitshinweise', countryName: 'Ägypten', partialWarning: true,
      lastModified: 1776946971, effective: 1776758400, content: '<h2>Lage</h2><p>Hinweis<script>x</script></p>' } } });
  };
  const aa = createAA({ fetchFn });
  const a = await aa('eg');
  assert.equal(a.countryName, 'Ägypten');
  assert.equal(a.partialWarning, true);
  assert.equal(a.warning, false);
  assert.equal(a.html, '<h2>Lage</h2><p>Hinweis</p>');
  assert.equal(a.lastModified.slice(0, 4), '2026');
  assert.equal(await aa('XX'), null);
  await aa('EG');
  assert.equal(urls.length, 2, 'Liste und Detail werden zwischengespeichert');
});

test('Zwischenspeicher liefert alte Daten, wenn die Quelle ausfällt', async () => {
  let fail = false;
  const cache = createCache();
  const fx = createFx({ cache, fetchFn: async () => {
    if (fail) throw new Error('offline');
    return res({ result: 'success', base_code: 'CHF', rates: { CHF: 1, EGP: 60 }, time_last_update_unix: 1765584000 });
  } });
  const a = await fx('chf');
  assert.equal(a.rates.EGP, 60);
  fail = true;
  const realNow = Date.now;
  Date.now = () => realNow() + 13 * 3600e3;
  try {
    const b = await fx('CHF');
    assert.equal(b.stale, true);
    assert.equal(b.rates.EGP, 60);
  } finally { Date.now = realNow; }
  assert.throws(() => fx('C1'), /Ungültige Währung/);
});

test('Umrechnen und Spickzettel-Beträge', () => {
  const fx = { base: 'CHF', rates: { CHF: 1, EGP: 60, EUR: 1.07 } };
  assert.equal(convert(2, 'CHF', 'EGP', fx), 120);
  assert.equal(convert(120, 'EGP', 'CHF', fx), 2);
  assert.ok(Math.abs(convert(60, 'EGP', 'EUR', fx) - 1.07) < 1e-9);
  assert.equal(convert(1, 'CHF', 'XXX', fx), null);
  assert.deepEqual(niceAmounts(60), [50, 100, 200, 500, 1000, 2000, 5000]);
  assert.deepEqual(niceAmounts(1.07), [1, 2, 5, 10, 20, 50, 100]);
});
