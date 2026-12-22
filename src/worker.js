// Servidor de Palanca: guarda la llave de Gemini y reparte cada pregunta a su tema. Lo demás son archivos estáticos.
import { json } from './comun.js';
import { coach, ajustar, APUNTES } from './coach.js';
import { escaneo } from './escaneo.js';
import { comida } from './comida.js';

const RUTAS = { coach, ajustar, escaneo, comida };
const MAXIMO = 9e6; // tres fotos en base64
const FALLAS = {
  429: 'Se acabó el cupo gratuito de Gemini por ahora. Espera un minuto; si sigue igual, vuelve mañana.',
  503: 'Gemini está saturado en este momento. Intenta en un minuto.',
  504: 'Gemini tardó demasiado. Intenta otra vez.',
};

async function mismoCodigo(a, b) {
  const h = (t) => crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
  const [x, y] = (await Promise.all([h(a), h(b)])).map((v) => new Uint8Array(v));
  return x.reduce((d, v, i) => d | (v ^ y[i]), 0) === 0;
}

export default {
  async fetch(req, env) {
    const { pathname } = new URL(req.url);
    if (!pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    if (!env.CODIGO || !(await mismoCodigo(req.headers.get('x-codigo') || '', env.CODIGO))) return json({ error: 'El código de acceso no coincide.' }, 401);
    if (pathname === '/api/estado') return json({ ok: true, apuntes: APUNTES });
    const ruta = Object.hasOwn(RUTAS, pathname.slice(5)) && RUTAS[pathname.slice(5)];
    if (!ruta || req.method !== 'POST') return json({ error: 'Ruta no válida.' }, 404);
    if (Number(req.headers.get('content-length')) > MAXIMO) return json({ error: 'Las fotos pesan demasiado. Tómalas otra vez con la cámara de la app.' }, 413);
    let cuerpo;
    try { cuerpo = await req.json(); } catch { return json({ error: 'No entendí la petición.' }, 400); }
    try { return await ruta(env, cuerpo || {}); } catch (e) {
      if (e.mostrar) return json({ error: e.message }, e.mostrar);
      console.log('error', pathname, e.message, e.estado || '');
      return json({ error: FALLAS[e.estado] || 'La IA no pudo responder. Intenta otra vez.' }, 502);
    }
  },
};
