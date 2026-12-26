// Start ohne Netz. Bei JEDER Änderung die Version hochzählen, sonst sehen Geräte die neue Fassung NIE.
// Alle Apps unter benediktcohaupt.github.io teilen sich den Speicher: nur eigene Caches (womo-app-) löschen.
const APP = 'womo-app-v2';
const TEILE = ['womo','gas','heizung','landstrom','batterie','solar','frischwasser','abwasser','toilette','dusche','kuehlschrank','markise','kueche','hubbett','traeger','reifen'];
const FILES = ['./','app.js','sync.js','daten.js','drei.js','laender.json','manifest.webmanifest','icon-180.png?v=1','icon-192.png?v=1',
  ...['three.module.min.js','OrbitControls.js','GLTFLoader.js','BufferGeometryUtils.js','RoomEnvironment.js','meshopt_decoder.module.js'].map(f => 'lib/' + f),
  ...TEILE.map(f => 'm/' + f + '.glb')];
self.addEventListener('install', e => { e.waitUntil(caches.open(APP).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('womo-app-') && n !== APP).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
// Zuerst der gespeicherte Stand: startet auch bei schwachem Empfang sofort, und alle Dateien stammen aus einer Version.
// Neue Versionen lädt der Browser im Hintergrund, sie gelten ab dem nächsten Öffnen.
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(caches.open(APP).then(async c => (await c.match(r.mode === 'navigate' ? './' : r)) || fetch(r)));
});
