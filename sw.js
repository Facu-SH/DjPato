/* DjPato: hace que la web abra sin conexión.

   La primera vez guarda los archivos en el teléfono. Después abre siempre desde
   esa copia: al toque, haya señal o no. Cada vez que se abre con señal baja la
   última versión por atrás, y esa es la que se ve la próxima vez que se abre. */
'use strict';

var CACHE = 'djpato';
var ARCHIVOS = ['./', 'styles.css', 'camelot.js', 'app.js', 'manifest.webmanifest', 'icons/favicon.svg'];

// Baja todo y recién ahí lo guarda: si algo falla, queda la copia anterior entera.
function actualizar() {
  return Promise.all(ARCHIVOS.map(function (url) {
    return fetch(url, { cache: 'no-cache' }).then(function (respuesta) {
      if (!respuesta.ok) throw new Error(url + ': ' + respuesta.status);
      return respuesta;
    });
  })).then(function (respuestas) {
    return caches.open(CACHE).then(function (cache) {
      return Promise.all(respuestas.map(function (respuesta, i) {
        return cache.put(ARCHIVOS[i], respuesta);
      }));
    });
  });
}

self.addEventListener('install', function (e) {
  e.waitUntil(actualizar().then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', function (e) {
  var pedido = e.request;
  if (pedido.method !== 'GET' || new URL(pedido.url).origin !== location.origin) return;
  // La página es una sola: cualquier navegación abre la copia guardada.
  var buscado = pedido.mode === 'navigate' ? './' : pedido;
  e.respondWith(
    caches.match(buscado, { ignoreSearch: true }).then(function (guardado) {
      return guardado || fetch(pedido);
    })
  );
});

// app.js avisa cuando la página terminó de cargar: recién ahí se busca la versión
// nueva, para no mezclar archivos de dos versiones en la misma apertura.
self.addEventListener('message', function (e) {
  if (e.data === 'actualizar') e.waitUntil(actualizar().catch(function () { /* sin señal: queda la copia */ }));
});
