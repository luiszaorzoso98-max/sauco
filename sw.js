// Servicio de trabajo: guarda la app en el dispositivo para que funcione sin conexión.
// Al publicar una versión nueva (o un informe nuevo), cambia VERSION para que los móviles se actualicen.
const VERSION = 'sauco-0.9.14';
const ARCHIVOS = [
  './', './index.html', './styles.css', './manifest.webmanifest', './plano_pb.jpg',
  './js/app.js', './js/modelo.js', './js/visor.js',
  './vendor/three.min.js', './vendor/OrbitControls.js', './vendor/BufferGeometryUtils.js', './vendor/RoomEnvironment.js',
  './datos/avance.json', './datos/situacion.svg', './datos/barrio.json', './js/barrio.js',
  './iconos/sauco-s-180.png', './iconos/sauco-s-192.png', './iconos/sauco-s-512.png',
];

self.addEventListener('install', ev => {
  ev.waitUntil(caches.open(VERSION).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', ev => {
  ev.waitUntil(caches.keys()
    .then(claves => Promise.all(claves.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Red primero (siempre la última versión); sin conexión, la copia guardada.
// Las fotos se guardan según se ven, para poder verlas después sin conexión.
const claveDe = url => { const u = new URL(url); return u.origin + u.pathname; };
self.addEventListener('fetch', ev => {
  const pet = ev.request, url = new URL(pet.url);
  if (pet.method !== 'GET' || url.origin !== location.origin) return;
  const clave = claveDe(pet.url);
  ev.respondWith(
    fetch(pet, { cache: 'no-cache' })
      .then(res => {
        if (res.ok && res.type === 'basic') { const copia = res.clone(); caches.open(VERSION).then(c => c.put(clave, copia)); }
        return res;
      })
      .catch(() => caches.match(clave).then(r => r ?? caches.match(claveDe(new URL('./index.html', self.registration.scope).href)))),
  );
});
