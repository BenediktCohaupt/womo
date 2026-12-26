// Start ohne Netz. Bei JEDER Änderung die Version hochzählen, sonst sehen Geräte die alte App.
// Alle Apps unter benediktcohaupt.github.io teilen sich den Speicher: nur eigene Caches (womo-app-) löschen.
const APP = 'womo-app-v1';
const TEILE = ['womo','gas','heizung','landstrom','batterie','solar','frischwasser','abwasser','toilette','dusche','kuehlschrank','markise','kueche','hubbett','traeger','reifen'];
const FILES = ['./','app.js','sync.js','daten.js','drei.js','laender.json','manifest.webmanifest','icon-180.png?v=1','icon-192.png?v=1',
  ...['three.module.min.js','OrbitControls.js','GLTFLoader.js','BufferGeometryUtils.js','RoomEnvironment.js','meshopt_decoder.module.js',
     'rubik-latin-400-normal.woff2','rubik-latin-500-normal.woff2','rubik-latin-700-normal.woff2','rubik-latin-800-normal.woff2'].map(f => 'lib/' + f),
  ...TEILE.map(f => 'm/' + f + '.glb')];
self.addEventListener('install', e => { e.waitUntil(caches.open(APP).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('womo-app-') && n !== APP).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  const fest = /\/(m|lib)\//.test(u.pathname); // Modelle und Bibliotheken: zuerst aus dem Speicher
  const netz = () => fetch(r).then(x => { if (x.ok) { const k = x.clone(); caches.open(APP).then(c => c.put(r, k)); } return x; });
  e.respondWith(caches.open(APP).then(c => fest ? c.match(r).then(x => x || netz())
    : netz().catch(() => c.match(r).then(x => x || (r.mode === 'navigate' ? c.match('./') : Response.error())))));
});
