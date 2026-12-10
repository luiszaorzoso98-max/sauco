// Servicio de trabajo: guarda la app en el dispositivo para que funcione sin conexión.
// Al publicar una versión nueva (o un informe nuevo), cambia VERSION para que los móviles se actualicen.
const VERSION = 'sauco-0.9.62';
const ARCHIVOS = [
  './', './index.html', './styles.css', './manifest.webmanifest', './plano_pb.jpg',
  './js/app.js', './js/modelo.js', './js/visor.js', './js/mundos.js', './js/novedades.js', './js/uso.js',
  './vendor/three.min.js', './vendor/OrbitControls.js', './vendor/BufferGeometryUtils.js', './vendor/RoomEnvironment.js',
  './datos/avance.json', './datos/situacion.svg', './datos/barrio.json', './datos/servicios.json', './js/barrio.js', './js/intro.js', './js/intro-pre.js', './js/casa.js', './casa/garaje.jpg', './casa/baja.jpg',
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

// Notificación de informe nuevo (la manda Supabase, función sauco-avisa, cuando GitHub publica el informe)
self.addEventListener('push', ev => {
  let d = {};
  try { d = ev.data ? ev.data.json() : {}; } catch { d = { texto: ev.data ? ev.data.text() : '' }; }
  ev.waitUntil((async () => {
    await self.registration.showNotification(d.titulo || 'Sauco', {
      body: d.texto || 'Hay un informe de obra nuevo.', icon: 'iconos/sauco-s-192.png', badge: 'iconos/sauco-s-192.png',
      tag: 'informe', renotify: true, lang: 'es', data: { url: './?novedades=1' },
    });
    if (self.navigator.setAppBadge) await self.navigator.setAppBadge(1).catch(() => {});
  })());
});
self.addEventListener('notificationclick', ev => {
  ev.notification.close();
  const destino = new URL('./?novedades=1', self.registration.scope).href;
  ev.waitUntil((async () => {
    const ventanas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const abierta = ventanas.find(c => c.url.startsWith(self.registration.scope));
    if (abierta) { await abierta.focus(); abierta.postMessage({ novedades: true }); return; }
    await self.clients.openWindow(destino);
  })());
});

// Red primero (siempre la última versión); sin conexión, la copia guardada.
// Las fotos se guardan según se ven, para poder verlas después sin conexión.
const claveDe = url => { const u = new URL(url); return u.origin + u.pathname; };
self.addEventListener('fetch', ev => {
  const pet = ev.request, url = new URL(pet.url);
  if (pet.method !== 'GET' || url.origin !== location.origin) return;
  const clave = claveDe(pet.url);
  const guardar = res => {
    if (res.ok && res.type === 'basic') { const copia = res.clone(); caches.open(VERSION).then(c => c.put(clave, copia)); }
    return res;
  };
  // Librerías, iconos y fotos no cambian sin cambiar de nombre o de versión: primero la copia guardada, sin esperar a la red
  if (/\/(vendor|iconos|fotos)\//.test(url.pathname)) {
    return ev.respondWith(caches.match(clave).then(r => r ?? fetch(pet).then(guardar)));
  }
  // El resto, red primero para tener siempre lo último; si la red tarda más de 3 s o falla, la copia guardada
  const red = fetch(pet, { cache: 'no-cache' }).then(guardar);
  const copia = () => caches.match(clave).then(r => r ?? caches.match(claveDe(new URL('./index.html', self.registration.scope).href)));
  ev.respondWith(Promise.race([
    red,
    new Promise(ok => setTimeout(ok, 3000)).then(() => caches.match(clave)).then(r => r ?? red),
  ]).catch(copia));
});
