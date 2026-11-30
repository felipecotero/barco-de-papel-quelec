'use strict';

const alcance = self.registration.scope;
const prefijo = 'quelec-inventario-entregas-' + new URL(alcance).pathname + '-';
const cacheActual = prefijo + 'I55-javeriana';
const direccion = ruta => new URL(ruta, alcance).href;
const recursos = [
  'index.html', 'estilos.css', 'catalogo.js', 'corte-javeriana.js', 'archivo.js', 'asignaciones.js', 'exportar.js', 'inventario.js', 'offline.js',
  '../shared/brand.css', '../assets/logo-grulla.svg', '../assets/fonts/Montserrat-Regular.woff2',
  '../assets/fonts/Montserrat-SemiBold.woff2', '../assets/fonts/Montserrat-Bold.woff2'
].map(direccion);
const permitidos = new Set(recursos);

self.addEventListener('install', evento => {
  evento.waitUntil((async () => {
    // Se instala el conjunto sólo si están disponibles todos los archivos de esta versión.
    const cache = await caches.open(cacheActual);
    await cache.addAll(recursos.map(url => new Request(url, {
      cache: 'reload', credentials: 'omit', referrerPolicy: 'no-referrer'
    })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', evento => {
  evento.waitUntil((async () => {
    const anteriores = (await caches.keys()).filter(nombre => nombre.startsWith(prefijo) && nombre !== cacheActual);
    await Promise.all(anteriores.map(nombre => caches.delete(nombre)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', evento => {
  if (evento.request.method !== 'GET') return;
  const url = new URL(evento.request.url);
  url.search = '';
  const recurso = url.href === alcance ? direccion('index.html') : url.href;
  if (permitidos.has(recurso)) evento.respondWith(leerRecurso(recurso));
});

async function leerRecurso(url) {
  const control = new AbortController();
  const limite = setTimeout(() => control.abort(), 4500);
  let respuesta;
  try {
    respuesta = await fetch(url, {
      cache: 'no-cache', credentials: 'omit', referrerPolicy: 'no-referrer', signal: control.signal
    });
    if (respuesta.ok) return respuesta;
  } catch {
    // En modo avión o con señal intermitente se usa la última instalación completa.
  } finally {
    clearTimeout(limite);
  }
  const cache = await caches.open(cacheActual);
  return (await cache.match(url)) || respuesta || Response.error();
}
