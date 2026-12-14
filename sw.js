// Service Worker: App-Dateien zwischenspeichern, damit die App offline startet und installierbar ist.
// Bei jeder Änderung an den App-Dateien VERSION erhöhen.
const VERSION = 'paeckliste-v2.4.0';
const SHELL = [
  './', 'index.html', 'style.css', 'app.js', 'core.js', 'logic.js', 'countries.js', 'sources.js', 'install.js', 'seed.json', 'qr-code.png',
  'modules/uebersicht.js', 'modules/packliste.js', 'modules/wetter.js', 'modules/hinweise.js', 'modules/waehrung.js',
  'manifest.webmanifest', 'icon.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Eigene Dateien: zuerst aus dem Netz (damit Updates sofort ankommen), offline aus dem Zwischenspeicher.
// Fremde Adressen (Wetter, Kurse, Reisehinweise) gehen direkt ans Netz; die App speichert deren Daten selbst.
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(e.request, copy)); }
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || caches.match('index.html'))),
  );
});
