// Permite abrir la app sin internet. Cambia VERSION al publicar cambios.
const VERSION = 'avaluos-v21';
const BASE = [
  './', 'index.html', 'config.js', 'logo.png', 'manifest.webmanifest',
  'icon-192.png', 'icon-512.png', 'apple-touch-icon.png',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.2/dist/umd/supabase.js',
  'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js', 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(BASE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if(req.method !== 'GET' || url.hostname.endsWith('supabase.co')) return;   // datos: siempre en línea
  const esPagina = req.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/') || url.pathname.endsWith('config.js');
  if(esPagina){
    // primero internet (para recibir actualizaciones); si no contesta en 4 segundos, la copia guardada
    const copia = () => caches.match(req, {ignoreSearch: true}).then(r => r || caches.match('index.html'));
    const red = fetch(req).then(r => { if(r.ok){ const c = r.clone(); caches.open(VERSION).then(k => k.put(req, c)); } return r; });
    e.respondWith(new Promise((ok, mal) => {
      const t = setTimeout(() => copia().then(r => { if(r) ok(r); }), 4000);
      red.then(r => { clearTimeout(t); ok(r); }, x => { clearTimeout(t); copia().then(r => r ? ok(r) : mal(x)); });
    }));
  } else {
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => {
      if(res.ok && (url.origin === location.origin || url.hostname === 'cdn.jsdelivr.net')){ const c = res.clone(); caches.open(VERSION).then(k => k.put(req, c)); }
      return res;
    })));
  }
});
