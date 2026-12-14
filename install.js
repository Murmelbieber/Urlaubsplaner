// App installieren, Offline-Status und Teilen (QR-Code mit App-Link).
// Die Leiste erscheint auf der Startseite; der Zustand wird hier zentral gehalten.
import { esc, toast } from './core.js';

export const APP_URL = 'https://murmelbieber.github.io/Urlaubsplaner/';

const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let deferred = null;
let offlineReady = false;
let onChange = () => {};

addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; onChange(); });
addEventListener('appinstalled', () => { deferred = null; onChange(); toast('Päckliste ist installiert'); });

// Service Worker: App-Dateien offline speichern. Bei einer neuen Version einmal neu laden.
export function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  if (location.protocol !== 'https:' && location.hostname !== 'localhost') return;
  const hadSW = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadSW && !reloaded) { reloaded = true; location.reload(); }
  });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' })
    .then(() => navigator.serviceWorker.ready)
    .then(() => { offlineReady = true; onChange(); })
    .catch((err) => console.warn('Service Worker:', err));
}

// HTML der Leiste; nach dem Einfügen bindAppBar(root) aufrufen.
export function appBar() {
  const showIos = ios && !standalone();
  return `
    <div class="appbar no-print" id="appbar">
      <button class="btn" id="installBtn" ${deferred && !standalone() ? '' : 'hidden'}>📲 App installieren</button>
      <button class="btn ghost" id="shareBtn">Teilen</button>
      <span class="offline" id="offlineState" ${offlineReady ? '' : 'hidden'}>✓ Offline bereit</span>
    </div>
    ${showIos ? `<p class="hint small no-print">📲 <b>Als App installieren:</b> In Safari unten auf <b>Teilen</b> (Quadrat mit Pfeil) tippen und <b>„Zum Home-Bildschirm“</b> wählen.</p>` : ''}
    <dialog class="qrdlg" id="qrdlg" aria-labelledby="qrh">
      <img src="qr-code.png" width="320" height="364" alt="QR-Code: ${esc(APP_URL)}">
      <h2 id="qrh">Päckliste weitergeben</h2>
      <p class="muted small">Mit der Handykamera scannen oder den Link schicken. Jede Person hat ihre eigenen Daten auf ihrem Gerät.</p>
      <div class="actions"><button class="btn" id="shareLink">Link teilen</button><button class="btn ghost" id="qrClose">Schliessen</button></div>
    </dialog>`;
}

export function bindAppBar(root) {
  const $ = (s) => root.querySelector(s);
  if (!$('#appbar')) return;
  onChange = () => {
    if (!root.isConnected || !$('#appbar')) return;
    $('#installBtn').hidden = !(deferred && !standalone());
    $('#offlineState').hidden = !offlineReady;
  };
  $('#installBtn').addEventListener('click', async () => {
    if (!deferred) return;
    deferred.prompt();
    await deferred.userChoice.catch(() => {});
    deferred = null;
    onChange();
  });
  const dlg = $('#qrdlg');
  $('#shareBtn').addEventListener('click', () => (dlg.showModal ? dlg.showModal() : dlg.setAttribute('open', '')));
  $('#qrClose').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  $('#shareLink').addEventListener('click', async () => {
    if (navigator.share) {
      try { await navigator.share({ title: 'Päckliste', text: 'Reise-App: Packliste, Wetter, Reisehinweise und Währung', url: APP_URL }); } catch { /* abgebrochen */ }
      return;
    }
    try { await navigator.clipboard.writeText(APP_URL); toast('Link kopiert'); } catch { prompt('Link zur App:', APP_URL); }
  });
}
