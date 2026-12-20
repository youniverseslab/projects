// Service worker de PROjects: permite abrir la app sin conexión.
// Primero la red (así nunca se queda una versión vieja) y, si no hay conexión, la copia guardada.
// Solo atiende lo suyo (/projects/…) y el kit común (/kit/…), y solo borra sus propias cachés («projects-…»):
// la dirección la comparten las demás apps del Lab. La lista de proyectos no pasa por aquí (va a la API de
// GitHub y a la copia del dispositivo, yv-projects-copia). Al añadir un archivo, ponerlo en ARCHIVOS y subir CACHE.
const CACHE = "projects-v2";
const BASE = new URL("./", self.registration.scope).pathname;
const ARCHIVOS = ["./", "index.html", "css/projects.css", "js/projects.js", "img/projects.svg", "/kit/kit.css", "/kit/kit.js"];
const nuestro = (p) => p.startsWith(BASE) || p.startsWith("/kit/");

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("projects-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin || !nuestro(url.pathname)) return;
  e.respondWith((async () => {
    try {
      const res = await fetch(req.mode === "navigate" ? req : new Request(req, { cache: "no-cache" }));
      if (res.ok && res.type === "basic") { const copia = res.clone(); caches.open(CACHE).then((c) => c.put(req, copia)).catch(() => {}); }
      return res;
    } catch (err) {
      const hit = await caches.match(req, { ignoreSearch: req.mode === "navigate" });
      if (hit) return hit;
      if (req.mode === "navigate") { const inicio = await caches.match("./") || await caches.match("index.html"); if (inicio) return inicio; }
      throw err;
    }
  })());
});
