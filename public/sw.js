// Service worker minimal : met en cache l'application et les données déjà consultées.
const CACHE = 'coran-v10';
self.addEventListener('install', (e) => { self.skipWaiting(); });
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // Récitation : le modèle et le texte de référence sont gardés par le module lui-même (cache « tilawa-models »), pas ici.
  // Le moteur de calcul (dossier runtime/) reste géré comme le reste du site, pour fonctionner hors connexion.
  { const c = new URL(e.request.url).pathname; if (c.includes('/recitation/') && !c.includes('/runtime/')) return; }
  // La page d'accueil est demandée d'abord au réseau : une nouvelle version s'affiche dès le rechargement.
  // Hors ligne, la copie en cache est utilisée.
  if (e.request.mode === 'navigate') {
    e.respondWith(
      caches.open(CACHE).then((c) => fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => c.match(e.request)))
    );
    return;
  }
  // Le fichier des empreintes doit toujours être celui du site en ligne : réseau d'abord, copie en cache hors ligne.
  // Une demande « reload » (nouvel essai après un écart d'empreinte) ignore aussi la copie en cache.
  if (/\/data\/integrite\.json$/.test(e.request.url) || e.request.cache === 'reload') {
    e.respondWith(
      caches.open(CACHE).then((c) => fetch(e.request).then(async (r) => {
        if (r.ok) { c.put(e.request, r.clone()); return r; }
        return (await c.match(e.request)) || r; // réponse en erreur du réseau : la copie gardée vaut mieux que rien
      }).catch(() => c.match(e.request)))
    );
    return;
  }
  e.respondWith(
    caches.open(CACHE).then(async (c) => {
      const reseau = fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; });
      return (await c.match(e.request)) || reseau;
    }).catch(() => fetch(e.request))
  );
});

// Notification « Hadith du jour » envoyée par le serveur : { titre, corps, url } en français. Sur iPhone, chaque message reçu doit
// afficher une notification : sans contenu lisible, on montre un texte neutre qui renvoie vers l'application.
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { /* contenu illisible : texte neutre ci-dessous */ }
  e.waitUntil(self.registration.showNotification(d.titre || 'Hadith du jour', {
    body: d.corps || 'Ouvre l\u2019application pour lire le hadith du jour.',
    icon: './icone-192.png', badge: './icone-192.png', lang: 'fr', tag: 'hadith-du-jour', data: { url: d.url || '#/hadith-du-jour' },
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || '#/hadith-du-jour', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((l) => {
    const f = l[0];
    if (f) return f.focus().then(() => { if ('navigate' in f) return f.navigate(url); });
    return self.clients.openWindow(url);
  }));
});
