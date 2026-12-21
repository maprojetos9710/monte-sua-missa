const CACHE = "msm-v16";
const ARQUIVOS = ["./", "index.html", "css/estilo.css", "js/app.js", "js/liturgia.js", "js/tema.js", "js/cantos.js", "js/missa.js", "js/minhas.js", "js/anuncios.js", "js/conta.js", "privacidade.html", "termos.html", "contato.html", "js/config.js", "js/supabase.js", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS))); self.skipWaiting(); });
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return r; })
    .catch(() => caches.match(e.request)));
});
