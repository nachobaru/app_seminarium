// Guarda Seminarium en el móvil para que abra sin conexión. Solo afecta a /app_seminarium/:
// Liturgia y Trayectos tienen su propio funcionamiento. Al cambiar un fichero, sube VERSION.
const VERSION = "sm-30";
const FICHEROS = ["./", "index.html", "estilo.css", "app.js", "tema.js", "arranque.js", "arranque.css", "fuentes/eb-garamond-400.woff2", "fuentes/eb-garamond-600.woff2", "fuentes/eb-garamond-400-italic.woff2", "modulos.js", "tareas-datos.js", "tareas.js", "ausencias-datos.js", "ausencias.js", "calendario-datos.js", "cumpleanos-datos.js", "calendario.js", "lavadoras-datos.js", "lavadoras.js", "horas.js", "manifest.webmanifest", "icono-180.png",
  "escudo-marca.png", "icono-32.png", "icono-180.png", "icono-192.png", "icono-512.png", "icono-maskable-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FICHEROS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((k) => Promise.all(k.filter((x) => x.startsWith("sm-") && x !== VERSION).map((x) => caches.delete(x))))
    .then(() => self.clients.claim()));
});

// Primero la red (para recibir mejoras); sin conexión, la copia guardada. Solo lo de esta app.
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  // Los textos de la Liturgia de las Horas (librería Breviarium, versión fija en la dirección): primero la copia guardada.
  // Esa caché no empieza por «sm-», así que no se borra al subir VERSION.
  if (e.request.method === "GET" && url.origin === "https://cdn.jsdelivr.net" && url.pathname.startsWith("/npm/breviarium@")) {
    e.respondWith(caches.open("breviarium-1").then((c) => c.match(e.request).then((h) => h
      || fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; }))));
    return;
  }
  if (e.request.method !== "GET" || url.origin !== location.origin || !url.pathname.startsWith(new URL("./", location).pathname)) return;
  e.respondWith(fetch(e.request)
    .then((r) => { const copia = r.clone(); caches.open(VERSION).then((c) => c.put(e.request, copia)); return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true })));
});
