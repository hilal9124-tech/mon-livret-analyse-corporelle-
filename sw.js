/* Mode hors connexion. VERSION et FICHIERS sont écrits par « node outils/version.mjs » : ne les modifie pas à la main. */
const VERSION = '61561086';
const FICHIERS = ["./","styles.css","manifest.webmanifest","js/demarrage.js","js/donnees.js","js/journal.js","js/livret.js","js/recettes.js","js/reglages.js","data/aliments.json","data/cibles.json","data/recettes.json","icones/icone-180.png","icones/icone-192.png","icones/icone-512.png","icones/icone-maskable-512.png"];
const CACHE = 'mon-livret-' + VERSION;

self.addEventListener('install', (e) => {
  // Tout ou rien : si un fichier manque, l'ancienne version reste en place.
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS.map((f) => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('mon-livret-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', (e) => {
  if (e.data === 'installer') self.skipWaiting();
  if (e.data === 'version') e.source.postMessage({ version: VERSION });
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
