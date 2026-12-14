// Baut paeckliste-offline.html: die ganze App in einer einzigen Datei.
// Die Datei kann man herunterladen und ohne Installation und ohne Server im Browser öffnen.
// Aufruf: npm run build:offline (braucht einmalig npm install für esbuild)
import fs from 'node:fs/promises';
import { build } from 'esbuild';

const dir = new URL('../', import.meta.url);
const read = (f) => fs.readFile(new URL(f, dir), 'utf8');

const js = (await build({
  entryPoints: [new URL('app.js', dir).pathname], bundle: true, format: 'esm', write: false, minify: true,
  target: 'es2022', legalComments: 'none',
})).outputFiles[0].text;
const css = await read('style.css');
const seed = JSON.stringify(JSON.parse(await read('seed.json')));
const icon = 'data:image/svg+xml;base64,' + Buffer.from(await read('icon.svg')).toString('base64');
const png = 'data:image/png;base64,' + (await fs.readFile(new URL('icon-180.png', dir))).toString('base64');

const qr = 'data:image/png;base64,' + (await fs.readFile(new URL('qr-code.png', dir))).toString('base64');
let html = await read('index.html');
html = html
  .replace(/<link rel="manifest"[^>]*>\n?/, '')
  .replace('<link rel="stylesheet" href="style.css">', () => `<style>\n${css}</style>`)
  .replace(/href="icon\.svg"/, `href="${icon}"`)
  .replace(/src="icon\.svg"/, `src="${icon}"`)
  .replace(/href="icon-180\.png"/, `href="${png}"`)
  .replace('<script type="module" src="app.js"></script>',
    () => `<script>globalThis.__SEED__ = ${seed.replace(/</g, '\\u003c')};</script>\n  <script type="module">\n${js.replace('src="qr-code.png"', `src="${qr}"`).replace(/<\/script/gi, '<\\/script')}</script>`);
html = html.replace('<head>', '<head>\n  <!-- Päckliste – Offline-Version in einer Datei. Daten bleiben im Browser auf diesem Gerät. -->');
await fs.writeFile(new URL('paeckliste-offline.html', dir), html);
console.log(`paeckliste-offline.html: ${(html.length / 1024).toFixed(0)} KB`);
