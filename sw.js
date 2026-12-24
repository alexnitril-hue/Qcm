// Garde le jeu dans le téléphone pour jouer sans connexion.
// Changer VERSION à chaque mise à jour des fichiers.
const VERSION = 'qcm-v4';
const FICHIERS = ['./', 'index.html', 'questions.json', 'manifest.webmanifest', 'fredoka.woff2', 'icon-192.png', 'icon-512.png', 'icon-512-maskable.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

const garder = r => { if (r && r.ok) { const c = r.clone(); caches.open(VERSION).then(x => x.put(r.url, c)).catch(() => {}); } return r; };

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  // Police et icônes : lues directement dans le téléphone (elles changent avec VERSION)
  if (/\.(woff2|png|webmanifest)$/.test(url.pathname)) {
    e.respondWith(caches.match(req, { ignoreSearch: true }).then(r => r || fetch(req).then(garder)));
    return;
  }
  // Questions : la copie du téléphone tout de suite, mise à jour en arrière-plan pour la prochaine fois
  if (url.pathname.endsWith('/questions.json')) {
    const maj = fetch(req, { cache: 'no-cache' }).then(garder);
    e.respondWith(caches.match(req, { ignoreSearch: true }).then(r => { if (r) { e.waitUntil(maj.catch(() => {})); return r; } return maj; }));
    return;
  }
  // Page : réseau d'abord pour les mises à jour, mais 3 s au plus, sinon la copie gardée
  const reseau = fetch(req, { cache: 'no-cache' }).then(garder);
  const copie = () => caches.match(req, { ignoreSearch: true }).then(r => r || (req.mode === 'navigate' ? caches.match('index.html') : undefined));
  e.respondWith(new Promise(res => {
    let fini = 0; const rendre = r => { if (!fini && r) { fini = 1; res(r); } };
    const t = setTimeout(() => copie().then(rendre), 3000);
    reseau.then(r => { clearTimeout(t); rendre(r); }, () => { clearTimeout(t); copie().then(r => { rendre(r); if (!r) res(Response.error()); }); });
  }));
});
