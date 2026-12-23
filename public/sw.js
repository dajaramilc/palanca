// Caché sin conexión para Palanca. Rutas relativas al alcance para funcionar también en subcarpetas.
// INICIO-CACHE
const VERSION = '91a8b22fbf';
const ARCHIVOS = [
  './app.js',
  './datos/alimentos.json',
  './datos/catalogo.js',
  './datos/datos.js',
  './datos/maniqui.js',
  './datos/poses.js',
  './datos/programas.js',
  './estilo/archivo.woff2',
  './estilo/base.css',
  './estilo/biblioteca.css',
  './estilo/coach.css',
  './estilo/comida.css',
  './estilo/cuerpo.css',
  './estilo/dieta.css',
  './estilo/ejercicio.css',
  './estilo/entreno.css',
  './estilo/escaneo.css',
  './estilo/escena.css',
  './estilo/hoy.css',
  './estilo/inicio.css',
  './estilo/legal.css',
  './estilo/negro.css',
  './estilo/niveles.css',
  './estilo/oscuro.css',
  './estilo/piezas.css',
  './estilo/progreso.css',
  './estilo/tarjetas.css',
  './iconos/180.png',
  './iconos/192.png',
  './iconos/512-mascara.png',
  './iconos/512.png',
  './iconos/icono.svg',
  './index.html',
  './logica/acciones.js',
  './logica/avisos.js',
  './logica/copia.js',
  './logica/ean.js',
  './logica/entreno.js',
  './logica/escaneo.js',
  './logica/importar.js',
  './logica/logica.js',
  './logica/logros.js',
  './logica/medidas.js',
  './logica/menu.js',
  './logica/mfp.js',
  './logica/niveles.js',
  './logica/nutricion.js',
  './logica/plan.js',
  './logica/rangos.js',
  './logica/recordatorio.js',
  './logica/rutinas.js',
  './logica/tarjetas.js',
  './manifest.webmanifest',
  './nucleo/avisos.js',
  './nucleo/cuenta.js',
  './nucleo/dibujos.js',
  './nucleo/emblemas.js',
  './nucleo/fotos.js',
  './nucleo/instalar.js',
  './nucleo/maniqui.js',
  './nucleo/mapa.js',
  './nucleo/movimiento.js',
  './nucleo/nucleo.js',
  './nucleo/tiempo.js',
  './nucleo/vision.js',
  './tema.js',
  './vistas/ajustes.js',
  './vistas/alimentos.js',
  './vistas/biblioteca.js',
  './vistas/bienvenida.js',
  './vistas/coach.js',
  './vistas/comida.js',
  './vistas/cuerpo.js',
  './vistas/dieta.js',
  './vistas/ejercicio.js',
  './vistas/entreno.js',
  './vistas/escaneo.js',
  './vistas/hoy.js',
  './vistas/inicio.js',
  './vistas/intervalos.js',
  './vistas/niveles.js',
  './vistas/progreso.js',
  './vistas/tarjetas.js',
];
// FIN-CACHE

const CACHE = `palanca-${VERSION}`;
const CACHE_VISION = 'palanca-vision-1';
const CACHE_MANIQUI = 'palanca-maniqui-2';

// En servidores que redirigen /index.html a /, Safari rechaza respuestas con redirected=true al navegar
async function limpiarRespuesta(respuesta) {
  if (!respuesta.redirected) return respuesta;
  const cuerpo = await respuesta.blob();
  return new Response(cuerpo, {
    status: respuesta.status,
    statusText: respuesta.statusText,
    headers: respuesta.headers,
  });
}

function obtenerBase() {
  return new URL(self.registration.scope);
}

self.addEventListener('install', (e) => {
  const base = obtenerBase();
  e.waitUntil(
    caches.open(CACHE).then(async (cache) => {
      for (const ruta of ARCHIVOS) {
        const destino = new URL(ruta, base);
        const pedido = ruta === './index.html' ? base : new Request(destino.href, { cache: 'reload' });
        const respuesta = await fetch(pedido);
        if (!respuesta.ok) throw new Error(`No se pudo guardar ${ruta} (${respuesta.status})`);
        await cache.put(destino.href, await limpiarRespuesta(respuesta));
      }
    }),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((claves) => Promise.all(
        claves
          .filter((clave) => clave !== CACHE && clave !== CACHE_VISION && clave !== CACHE_MANIQUI)
          .map((clave) => caches.delete(clave)),
      ))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (e) => {
  if (e.data === 'saltar') self.skipWaiting();
});

// Todo push muestra una notificación (iOS quita el permiso si no). La nueva reemplaza a la anterior de su mismo grupo
self.addEventListener('push', (e) => {
  let aviso = {};
  try { aviso = e.data?.json() || {}; } catch { /* se muestra el texto genérico */ }
  const tag = aviso.tag === 'palanca-comida' ? 'palanca-comida' : 'palanca';
  e.waitUntil((async () => {
    try { for (const vieja of await self.registration.getNotifications({ tag })) vieja.close(); } catch { /* queda el reemplazo por tag */ }
    await self.registration.showNotification(aviso.titulo || 'Palanca', {
      body: aviso.cuerpo || 'Abre Palanca y mira qué toca hoy.',
      tag,
      renotify: true,
      icon: new URL('./iconos/192.png', obtenerBase()).href,
    });
  })());
});

// Al tocarla se enfoca la app en Hoy, o se abre. Solo direcciones propias: no se usa nada que venga en el aviso
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const base = obtenerBase();
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (ventanas) => {
      const ventana = ventanas.find((v) => v.url.startsWith(base.href));
      if (!ventana) return self.clients.openWindow(base.href);
      ventana.postMessage('ir-hoy');
      return ventana.focus();
    }),
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const base = obtenerBase();
  const url = new URL(e.request.url);
  if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname)) return;

  const relativa = url.pathname.slice(base.pathname.length);
  if (relativa.startsWith('api/')) return;

  if (/^(privacidad|terminos)(\.html)?$/.test(relativa)) return; // páginas sueltas: siempre de la red

  // Navegación: responde siempre con index.html guardado en caché
  if (e.request.mode === 'navigate') {
    e.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const guardado = (await cache.match(new URL('./index.html', base).href)) || (await cache.match(base.href));
        if (guardado) return guardado;
        return fetch(e.request);
      }),
    );
    return;
  }

  // Modelos de visión e imágenes del maniquí en cachés aparte para no descargarlos otra vez al actualizar la app
  if (relativa.startsWith('vision/') || relativa.startsWith('maniqui/')) {
    e.respondWith(
      caches.open(relativa.startsWith('vision/') ? CACHE_VISION : CACHE_MANIQUI).then(async (cache) => {
        const guardado = await cache.match(e.request);
        if (guardado) return guardado;
        const respuesta = await fetch(e.request, { cache: 'reload' }); // lo guardado por el navegador puede ser de una versión anterior
        if (respuesta.ok) await cache.put(e.request, respuesta.clone());
        return respuesta;
      }),
    );
    return;
  }

  // Archivos propios de la app: primero caché, red como respaldo
  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const guardado = await cache.match(e.request, { ignoreSearch: true });
      if (guardado) return guardado;
      const respuesta = await fetch(e.request);
      if (respuesta.ok && relativa !== 'sw.js' && !relativa.startsWith('arranque/')) {
        await cache.put(e.request, respuesta.clone());
      }
      return respuesta;
    }),
  );
});
