// Servidor de Palanca: guarda las llaves de la IA y reparte cada pregunta a su tema. Lo demás son archivos estáticos.
import { json, mismoCodigo, propio, leerTexto } from './comun.js';
import { coach, ajustar, APUNTES } from './coach.js';
import { escaneo } from './escaneo.js';
import { comida } from './comida.js';
import { casa } from './cuenta.js';
export { Avisos } from './avisos.js';
export { Cuenta } from './cuenta.js';

const RUTAS = { coach, ajustar, escaneo, comida };
const TOPES = { coach: 3e5, ajustar: 3e5, escaneo: 9e6, comida: 9e6 }; // en bytes; las fotos van en base64
const FALLAS = {
  401: 'La llave de la IA no es válida. Revísala en el servidor.',
  402: 'La cuenta de Claude no tiene saldo. Recárgala en platform.claude.com.',
  429: 'Se acabó el cupo de la IA por ahora. Espera un minuto; si sigue igual, vuelve mañana.',
  503: 'La IA está saturada en este momento. Intenta en un minuto.',
  504: 'La IA tardó demasiado. Intenta otra vez.',
};

const cuenta = (env, nombre) => env.CUENTA.get(env.CUENTA.idFromName(nombre));

// De quién es la sesión de Google: 'yo' (la cuenta principal), 'u:…' (las demás) o '' si no hay
async function sesionDe(env, req) {
  const cookie = req.headers.get('cookie') || '';
  if (!cookie.includes('__Host-sesion=')) return '';
  const nombre = casa(req);
  return (await cuenta(env, nombre).fetch(new Request(new URL('/_sesion', req.url), { headers: { cookie } }))).ok ? nombre : '';
}

// Códigos para invitados, cada uno con su propia llave (CODIGO_2 y GEMINI_API_KEY_2, CODIGO_3 y GEMINI_API_KEY_3…): quien escribe uno gasta solo ese cupo.
// Sin su llave no abre nada, para que nunca caiga en la de quien publicó la app
const abre = async (dado, codigo) => Boolean(codigo) && mismoCodigo(dado, codigo);
const INVITADOS = [2, 3, 4, 5];
async function invitadoDe(env, dado) {
  for (const n of INVITADOS) if (env[`GEMINI_API_KEY_${n}`] && (await abre(dado, env[`CODIGO_${n}`]))) return n;
  return 0;
}
const delInvitado = (env, n) => ({ ...env, GEMINI_API_KEY: env[`GEMINI_API_KEY_${n}`], NVIDIA_API_KEY: undefined, ANTHROPIC_API_KEY: undefined });

export default {
  async fetch(req, env) {
    const { pathname } = new URL(req.url);
    if (!pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    if (/^\/api\/cuenta\/(entrar|vuelta|canjear)$/.test(pathname)) return cuenta(env, 'yo').fetch(req);
    if (pathname === '/api/cuenta' && req.method === 'DELETE') {
      const r = await cuenta(env, casa(req)).fetch(req);
      if (r.ok) await env.AVISOS.get(env.AVISOS.idFromName(casa(req))).fetch(new Request('https://avisos/_borrar', { method: 'POST' }));
      return r;
    }
    if (/^\/api\/(cuenta(\/salir)?|copia)$/.test(pathname)) return cuenta(env, casa(req)).fetch(req);
    const dado = req.headers.get('x-codigo') || '', principal = await abre(dado, env.CODIGO);
    const invitado = principal ? 0 : await invitadoDe(env, dado), conCodigo = principal || invitado > 0;
    const quien = await sesionDe(env, req);
    if (!conCodigo) {
      if (!quien) return json({ error: 'El código de acceso no coincide.' }, 401);
      if (req.method !== 'GET' && !propio(req)) return json({ error: 'Haz esa petición desde la app.' }, 403);
    }
    // Las notificaciones de cada persona van en su Durable Object. Sin Google configurado hay una sola persona: la del código
    if (/^\/api\/avisos(-prueba|-quitar|-vista)?$/.test(pathname)) {
      if (!quien && env.GOOGLE_CLIENT_ID) return json({ error: 'Entra con Google para usar las notificaciones.' }, 403);
      return env.AVISOS.get(env.AVISOS.idFromName(quien || (invitado ? (invitado === 2 ? 'invitado' : `invitado-${invitado}`) : 'yo'))).fetch(req);
    }
    // La IA gasta el cupo de quien publicó la app: solo con el código o en la cuenta principal
    if (!conCodigo && quien !== 'yo') return json({ error: dado ? 'El código de acceso no coincide.' : 'La IA no está activa en tu cuenta. Se activa con un código de acceso.' }, 403);
    if (pathname === '/api/estado') return json({ ok: true, apuntes: APUNTES });
    const nombre = pathname.slice(5), ruta = Object.hasOwn(RUTAS, nombre) && RUTAS[nombre];
    if (!ruta || req.method !== 'POST') return json({ error: 'Ruta no válida.' }, 404);
    let cuerpo;
    try { cuerpo = JSON.parse(await leerTexto(req, TOPES[nombre], TOPES[nombre] > 1e6 ? 'Las fotos pesan demasiado. Tómalas otra vez con la cámara de la app.' : undefined)); } catch (e) {
      return json({ error: e.mostrar ? e.message : 'No entendí la petición.' }, e.mostrar || 400);
    }
    try { return await ruta(invitado ? delInvitado(env, invitado) : env, cuerpo || {}); } catch (e) {
      if (e.mostrar) return json({ error: e.message }, e.mostrar);
      console.log('error', pathname, e.message, e.estado || '');
      return json({ error: FALLAS[e.estado] || 'La IA no pudo responder. Intenta otra vez.' }, 502);
    }
  },
};
