// Caché sin conexión para Palanca. Rutas relativas al alcance para funcionar también en subcarpetas.
// INICIO-CACHE
const VERSION = 'dfee9b85d2';
const ARCHIVOS = [
  './app.js',
  './datos/alimentos.json',
  './datos/catalogo.js',
  './datos/datos.js',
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
  './estilo/niveles.css',
  './estilo/piezas.css',
  './estilo/progreso.css',
  './estilo/tarjetas.css',
  './iconos/180.png',
  './iconos/192.png',
  './iconos/512-mascara.png',
  './iconos/512.png',
  './iconos/icono.svg',
  './index.html',
  './logica/ean.js',
  './logica/entreno.js',
  './logica/escaneo.js',
  './logica/importar.js',
  './logica/logica.js',
  './logica/logros.js',
  './logica/medidas.js',
  './logica/menu.js',
  './logica/niveles.js',
  './logica/nutricion.js',
  './logica/plan.js',
  './logica/rangos.js',
  './logica/recordatorio.js',
  './logica/rutinas.js',
  './logica/tarjetas.js',
  './manifest.webmanifest',
  './nucleo/dibujos.js',
  './nucleo/emblemas.js',
  './nucleo/fotos.js',
  './nucleo/instalar.js',
  './nucleo/mapa.js',
  './nucleo/movimiento.js',
  './nucleo/nucleo.js',
  './nucleo/tiempo.js',
  './nucleo/vision.js',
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
          .filter((clave) => clave !== CACHE && clave !== CACHE_VISION)
          .map((clave) => caches.delete(clave)),
      ))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (e) => {
  if (e.data === 'saltar') self.skipWaiting();
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const base = obtenerBase();
  const url = new URL(e.request.url);
  if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname)) return;

  const relativa = url.pathname.slice(base.pathname.length);
  if (relativa.startsWith('api/')) return;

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

  // Modelos de visión en caché aparte para no descargarlos otra vez al actualizar la app
  if (relativa.startsWith('vision/')) {
    e.respondWith(
      caches.open(CACHE_VISION).then(async (cache) => {
        const guardado = await cache.match(e.request);
        if (guardado) return guardado;
        const respuesta = await fetch(e.request);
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
