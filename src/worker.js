// Servidor de Palanca: guarda la llave de Gemini y reparte cada pregunta a su tema. Lo demás son archivos estáticos.
import { json, mismoCodigo, propio, leerTexto } from './comun.js';
import { coach, ajustar, APUNTES } from './coach.js';
import { escaneo } from './escaneo.js';
import { comida } from './comida.js';
export { Avisos } from './avisos.js';
export { Cuenta } from './cuenta.js';

const RUTAS = { coach, ajustar, escaneo, comida };
const TOPES = { coach: 3e5, ajustar: 3e5, escaneo: 9e6, comida: 9e6 }; // en bytes; las fotos van en base64
const FALLAS = {
  429: 'Se acabó el cupo gratuito de Gemini por ahora. Espera un minuto; si sigue igual, vuelve mañana.',
  503: 'Gemini está saturado en este momento. Intenta en un minuto.',
  504: 'Gemini tardó demasiado. Intenta otra vez.',
};

// La cuenta y la copia las atiende su Durable Object: uno solo
const cuenta = (env) => env.CUENTA.get(env.CUENTA.idFromName('yo'));

// La sesión de Google vale en lugar del código
async function conSesion(env, req) {
  const cookie = req.headers.get('cookie') || '';
  if (!cookie.includes('__Host-sesion=')) return false;
  return (await cuenta(env).fetch(new Request(new URL('/_sesion', req.url), { headers: { cookie } }))).ok;
}

export default {
  async fetch(req, env) {
    const { pathname } = new URL(req.url);
    if (!pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    if (/^\/api\/(cuenta(\/(entrar|vuelta|canjear|salir))?|copia)$/.test(pathname)) return cuenta(env).fetch(req);
    if (!env.CODIGO || !(await mismoCodigo(req.headers.get('x-codigo') || '', env.CODIGO))) {
      if (!(await conSesion(env, req))) return json({ error: 'El código de acceso no coincide.' }, 401);
      if (req.method !== 'GET' && !propio(req)) return json({ error: 'Haz esa petición desde la app.' }, 403);
    }
    if (pathname === '/api/estado') return json({ ok: true, apuntes: APUNTES });
    // Las rutas de notificaciones las atiende su Durable Object: uno solo
    if (/^\/api\/avisos(-prueba|-quitar|-vista)?$/.test(pathname)) return env.AVISOS.get(env.AVISOS.idFromName('yo')).fetch(req);
    const nombre = pathname.slice(5), ruta = Object.hasOwn(RUTAS, nombre) && RUTAS[nombre];
    if (!ruta || req.method !== 'POST') return json({ error: 'Ruta no válida.' }, 404);
    let cuerpo;
    try { cuerpo = JSON.parse(await leerTexto(req, TOPES[nombre], TOPES[nombre] > 1e6 ? 'Las fotos pesan demasiado. Tómalas otra vez con la cámara de la app.' : undefined)); } catch (e) {
      return json({ error: e.mostrar ? e.message : 'No entendí la petición.' }, e.mostrar || 400);
    }
    try { return await ruta(env, cuerpo || {}); } catch (e) {
      if (e.mostrar) return json({ error: e.message }, e.mostrar);
      console.log('error', pathname, e.message, e.estado || '');
      return json({ error: FALLAS[e.estado] || 'La IA no pudo responder. Intenta otra vez.' }, 502);
    }
  },
};
