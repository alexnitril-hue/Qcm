// Garde le jeu dans le téléphone pour jouer sans connexion.
// Changer VERSION à chaque mise à jour des fichiers.
const VERSION = 'qcm-v3';
const FICHIERS = ['./', 'index.html', 'questions.json', 'manifest.webmanifest', 'fredoka.woff2', 'icon-192.png', 'icon-512.png', 'icon-512-maskable.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Polices Google : gardées après le premier chargement
  if (url.host === 'fonts.googleapis.com' || url.host === 'fonts.gstatic.com') {
    e.respondWith(caches.open(VERSION).then(c => c.match(req).then(r => r || fetch(req).then(n => { c.put(req, n.clone()); return n; }).catch(() => r))));
    return;
  }
  if (url.origin !== location.origin) return;
  // Fichiers du jeu : réseau d'abord (pour les mises à jour), sinon la copie gardée
  e.respondWith(fetch(req).then(n => { const copie = n.clone(); caches.open(VERSION).then(c => c.put(req, copie)); return n; })
    .catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});
