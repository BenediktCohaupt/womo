// Start ohne Netz. Bei JEDER Änderung die Version hochzählen, sonst sehen Geräte die neue Fassung NIE.
// Alle Apps unter benediktcohaupt.github.io teilen sich den Speicher: nur eigene Caches (womo-app-) löschen.
// Zwei Fächer: APP für Code und Texte (klein), MOD für Modelle und Bibliotheken (6 MB). So lädt eine kleine Änderung unterwegs nicht alles neu.
const APP = 'womo-app-v6', MOD = 'womo-app-m1'; // MOD nur hochzählen, wenn sich etwas in m/ oder lib/ ändert
const TEILE = ['womo','gas','heizung','landstrom','batterie','solar','frischwasser','abwasser','toilette','dusche','kuehlschrank','markise','kueche','hubbett','reifen'];
const FILES = ['./','app.js','sync.js','daten.js','drei.js','laender.json','manifest.webmanifest','icon-180.png?v=1','icon-192.png?v=1'];
const GROSS = [
  ...['three.module.min.js','OrbitControls.js','GLTFLoader.js','BufferGeometryUtils.js','meshopt_decoder.module.js'].map(f => 'lib/' + f),
  ...TEILE.flatMap(f => ['m/' + f + '.bin', 'm/' + f + '-b.webp', ...(f === 'womo' ? ['m/womo-a.webp', 'm/womo-i.webp'] : ['m/' + f + '.webp'])]),
  'm/holz.webp', 'm/relief.webp', 'm/schilder.webp'];
const lege = (n, l) => caches.open(n).then(c => c.addAll(l.map(f => new Request(f, { cache: 'reload' }))).catch(e => caches.delete(n).then(() => { throw e; }))); // unvollständiges Fach gleich wieder löschen
self.addEventListener('install', e => { e.waitUntil(Promise.all([lege(APP, FILES), caches.open(MOD).then(c => c.keys()).then(k => k.length >= GROSS.length || lege(MOD, GROSS))]).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('womo-app-') && n !== APP && n !== MOD).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
// Zuerst der gespeicherte Stand: startet auch bei schwachem Empfang sofort, und alle Dateien stammen aus einer Version.
// Neue Versionen lädt der Browser im Hintergrund; app.js übernimmt sie, sobald es nicht stört.
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith((async () => { for (const n of [APP, MOD]) { const t = await (await caches.open(n)).match(r.mode === 'navigate' ? './' : r); if (t) return t; } return fetch(r); })());
});
