// Entrar con Google (OpenID Connect por redirección, sin secreto de cliente) y la copia en la nube.
// Hay un Durable Object por persona, con su correo, sus sesiones y las últimas versiones de su copia.
// El que se llama «yo» es la puerta (atiende los intentos de entrar de todos) y guarda la cuenta principal: la que se enlazó con el código.
import { json, alto, mismoCodigo, propio, leerTexto, leerJson } from './comun.js';
import { paraCopia, vacio } from '../public/logica/copia.js';

const AUTORIZAR = 'https://accounts.google.com/o/oauth2/v2/auth'; // de https://accounts.google.com/.well-known/openid-configuration
const CERTIFICADOS = 'https://www.googleapis.com/oauth2/v3/certs';
const EMISORES = ['https://accounts.google.com', 'accounts.google.com'];
const FLUJO = 600, SESION = 180 * 86400; // segundos
const CANJE = 5 * 60e3, INTENTOS = 5, FLUJOS_POR_ORIGEN = 5, MAXIMO_FLUJOS = 100;
const MAXIMO_COPIA = 6e6, TROZO = 5e5, VERSIONES = 5; // en SQLite cada valor admite 2 MB
const MISMO_RATO = 10 * 60e3; // cambios seguidos cuentan como una sola versión

const texto = new TextEncoder();
const aB64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const deB64 = (t) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const azar = () => aB64(crypto.getRandomValues(new Uint8Array(32)));
export const resumir = async (t) => aB64(await crypto.subtle.digest('SHA-256', texto.encode(t)));

export const galleta = (req, nombre) => (req.headers.get('cookie') || '').split(';').map((c) => c.trim().split('=')).find(([k]) => k === nombre)?.[1] || '';
// Dónde vive la sesión de esta petición. Una cuenta aparte lleva su id delante en la galleta; la principal, no
export const casa = (req) => { const id = /^([\w-]{43})\./.exec(galleta(req, '__Host-sesion'))?.[1]; return id ? `u:${id}` : 'yo'; };
// __Host-: solo https, de este dominio exacto y para toda la app
const ponerGalleta = (nombre, valor, segundos, sitio = 'Lax') => `${nombre}=${valor}; Path=/; Max-Age=${segundos}; HttpOnly; Secure; SameSite=${sitio}`;

/* ---------- El id_token ---------- */
let certificados = { vence: 0, llaves: [] };
export const olvidarCertificados = () => { certificados = { vence: 0, llaves: [] }; };

async function llaveDe(kid) {
  const busca = () => certificados.llaves.find((k) => k.kid === kid);
  if (Date.now() >= certificados.vence || !busca()) {
    const r = await fetch(CERTIFICADOS, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error(`certificados ${r.status}`);
    const segundos = Number(/max-age=(\d+)/.exec(r.headers.get('cache-control') || '')?.[1]) || 3600;
    certificados = { vence: Date.now() + segundos * 1000, llaves: (await r.json()).keys || [] };
  }
  return busca();
}

// Devuelve lo que afirma el token solo si la firma, el emisor, el destinatario, la fecha, el nonce y el correo son correctos
export async function verificar(token, { clientId, nonce, ahora = Date.now() }) {
  const partes = String(token || '').split('.');
  if (partes.length !== 3 || token.length > 5000) throw new Error('formato');
  const [cabeza, datos] = partes.slice(0, 2).map((p) => JSON.parse(new TextDecoder().decode(deB64(p))));
  if (cabeza.alg !== 'RS256') throw new Error('algoritmo');
  const jwk = await llaveDe(cabeza.kid);
  if (!jwk) throw new Error('llave');
  const llave = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  if (!(await crypto.subtle.verify('RSASSA-PKCS1-v1_5', llave, deB64(partes[2]), texto.encode(`${partes[0]}.${partes[1]}`)))) throw new Error('firma');
  if (!EMISORES.includes(datos.iss)) throw new Error('emisor');
  if (!clientId || datos.aud !== clientId) throw new Error('destinatario');
  if (!(datos.exp * 1000 > ahora)) throw new Error('vencido');
  if (!nonce || datos.nonce !== nonce) throw new Error('nonce');
  if (String(datos.email_verified) !== 'true' || typeof datos.sub !== 'string' || !datos.sub) throw new Error('correo');
  return datos;
}

/* ---------- La página del número ---------- */
// Se ve cuando Google vuelve a un navegador distinto del que pidió entrar (el iPhone con la app instalada). Sin scripts
function paginaNumero(numero) {
  const nonce = azar();
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="robots" content="noindex"><title>Palanca</title><style nonce="${nonce}">
@font-face { font-family: A; src: url(/estilo/archivo.woff2); font-weight: 100 900; font-stretch: 62% 125%; }
* { box-sizing: border-box; }
body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 20px; background: radial-gradient(circle at 80% 10%, #e2d2ff, transparent 55%), radial-gradient(circle at 5% 95%, #bfeee2, transparent 45%), #e8e8f1; color: #1b1636; font: 500 17px/1.45 A, system-ui, sans-serif; }
main { width: 100%; max-width: 360px; padding: 26px 22px; border-radius: 26px; background: #fbfbfe; box-shadow: 0 22px 38px -22px rgb(27 22 54 / .45); text-align: center; }
h1 { margin: 0 0 8px; font-size: 30px; font-weight: 850; line-height: 1.1; }
p { margin: 0; }
#numero { margin: 18px 0; padding: 16px 4px; border-radius: 16px; background: linear-gradient(168deg, #763ede, #5420b8); color: #fff; font-size: 44px; font-weight: 800; letter-spacing: .12em; text-indent: .12em; font-variant-numeric: tabular-nums; user-select: all; }
.aviso { color: #464060; font-size: 15px; }
</style></head><body><main><h1>Falta un paso</h1><p>Vuelve a Palanca y escribe este número.</p><p id="numero">${numero}</p><p class="aviso">No se lo des a nadie. Si no estabas entrando a Palanca, cierra esta página.</p></main></body></html>`;
  return new Response(html, { headers: {
    'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', 'x-content-type-options': 'nosniff',
    'content-security-policy': `default-src 'none'; style-src 'nonce-${nonce}'; font-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
  } });
}

/* ---------- Durable Object ---------- */
export class Cuenta {
  constructor(state, env) { this.guarda = state.storage; this.env = env; }

  async leer(clave, si) { return (await this.guarda.get(clave)) ?? si; }

  async sesion(req) {
    const valor = galleta(req, '__Host-sesion');
    if (!valor) return null;
    const hash = await resumir(valor), sesiones = await this.leer('sesiones', {});
    return sesiones[hash] > Date.now() ? hash : null;
  }

  async estado(req) {
    const disponible = Boolean(this.env.GOOGLE_CLIENT_ID);
    if (!disponible) return json({ disponible });
    const dueno = await this.guarda.get('dueno'), hash = await this.sesion(req), sesion = Boolean(hash);
    const r = json({ disponible, vinculada: Boolean(dueno), sesion, ...(sesion && { correo: dueno.correo, ia: casa(req) === 'yo' }) });
    if (!sesion) return r;
    // Mientras se use la app, la sesión no vence: se alarga como mucho una vez al día
    const sesiones = await this.leer('sesiones', {}), hasta = Date.now() + SESION * 1000;
    if (hasta - sesiones[hash] > 86400e3) {
      await this.guarda.put('sesiones', { ...sesiones, [hash]: hasta });
      const con = new Response(r.body, r);
      con.headers.append('set-cookie', ponerGalleta('__Host-sesion', galleta(req, '__Host-sesion'), SESION));
      return con;
    }
    return r;
  }

  // Prepara un intento: state y nonce de un solo uso, atados a este navegador, que vencen en 10 minutos
  async entrar(req) {
    if (!propio(req)) throw alto('Pide el inicio de sesión desde la app.', 403);
    if (!this.env.GOOGLE_CLIENT_ID) throw alto('Esta copia no tiene Google configurado.', 404);
    const { codigo } = (await leerJson(req, 2000)) || {};
    const dado = String(codigo || '') || req.headers.get('x-codigo') || '';
    const conCodigo = Boolean(this.env.CODIGO) && (await mismoCodigo(dado, this.env.CODIGO));
    const estado = azar(), nonce = azar(), atado = azar(), canje = azar();
    const nuevo = { estado, nonce, atado: await resumir(atado), canje: await resumir(canje), origen: await resumir(req.headers.get('cf-connecting-ip') || ''), conCodigo, vence: Date.now() + FLUJO * 1000 };
    // Cada origen guarda pocos intentos: quien pide muchos solo desaloja los suyos
    const vivos = (await this.leer('flujos', [])).filter((f) => f.vence > Date.now());
    const suyos = vivos.filter((f) => f.origen === nuevo.origen).slice(1 - FLUJOS_POR_ORIGEN), ajenos = vivos.filter((f) => f.origen !== nuevo.origen);
    await this.guarda.put('flujos', [...ajenos, ...suyos, nuevo].slice(-MAXIMO_FLUJOS));
    const url = new URL(AUTORIZAR);
    url.search = new URLSearchParams({ client_id: this.env.GOOGLE_CLIENT_ID, response_type: 'id_token', response_mode: 'form_post', scope: 'openid email', redirect_uri: new URL('/api/cuenta/vuelta', req.url).href, state: estado, nonce, prompt: 'select_account' });
    const r = json({ url: url.href, canje });
    // Google vuelve con un POST desde su sitio: solo una cookie SameSite=None viaja en él
    r.headers.append('set-cookie', ponerGalleta('__Host-flujo', atado, FLUJO, 'None'));
    return r;
  }

  volver(resultado, ...galletas) {
    const headers = new Headers({ location: `/?cuenta=${resultado}`, 'cache-control': 'no-store' });
    for (const g of [ponerGalleta('__Host-flujo', '', 0, 'None'), ...galletas]) headers.append('set-cookie', g);
    return new Response(null, { status: 303, headers });
  }

  // La cuenta principal se queda en este objeto; las demás van cada una al suyo. Devuelve la cookie de la sesión nueva
  async recibir({ sub, correo }, conCodigo) {
    const dueno = await this.guarda.get('dueno');
    if (dueno ? dueno.sub === sub : conCodigo) return this.abrirSesion({ sub, correo });
    const id = await resumir(sub), suya = this.env.CUENTA.get(this.env.CUENTA.idFromName(`u:${id}`));
    const r = await suya.fetch(new Request('https://cuenta/_abrir', { method: 'POST', body: JSON.stringify({ sub, correo, id }) }));
    if (!r.ok) throw new Error(`abrir ${r.status}`);
    return r.text();
  }

  async abrirSesion({ sub, correo, id }) {
    await this.guarda.put('dueno', { sub, correo });
    const valor = (id ? `${id}.` : '') + azar(), hash = await resumir(valor), sesiones = Object.entries(await this.leer('sesiones', {})).filter(([, vence]) => vence > Date.now());
    await this.guarda.put('sesiones', Object.fromEntries([...sesiones, [hash, Date.now() + SESION * 1000]].slice(-10)));
    return ponerGalleta('__Host-sesion', valor, SESION);
  }

  // Aquí llega Google. Cualquier falla vuelve a la app con un motivo y sin guardar nada
  async vuelta(req) {
    const forma = new URLSearchParams(await leerTexto(req, 10000));
    const flujos = await this.leer('flujos', []), flujo = flujos.find((f) => f.estado === forma.get('state'));
    if (!flujo) return this.volver('vencido');
    await this.guarda.put('flujos', flujos.filter((f) => f !== flujo)); // un solo uso, salga como salga
    if (flujo.vence <= Date.now()) return this.volver('vencido');
    if (!forma.get('id_token')) return this.volver('cancelado');
    let quien;
    try { quien = await verificar(forma.get('id_token'), { clientId: this.env.GOOGLE_CLIENT_ID, nonce: flujo.nonce }); } catch (e) {
      console.log('cuenta', e.message);
      return this.volver('token');
    }
    const persona = { sub: quien.sub, correo: String(quien.email || '') };
    // Sin la cookie del intento este navegador no es el que pidió entrar: nada de sesión aquí, solo un número para llevar allá
    if ((await resumir(galleta(req, '__Host-flujo'))) !== flujo.atado) return this.pedirNumero(flujo, persona);
    return this.volver('entraste', await this.recibir(persona, flujo.conCodigo));
  }

  async pedirNumero(flujo, persona) {
    const numero = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1e6).padStart(6, '0');
    const espera = { canje: flujo.canje, numero: await resumir(numero), persona, conCodigo: flujo.conCodigo, intentos: INTENTOS, vence: Date.now() + CANJE };
    const vivos = (await this.leer('canjes', [])).filter((c) => c.vence > Date.now());
    await this.guarda.put('canjes', [...vivos, espera].slice(-10));
    return paginaNumero(numero);
  }

  // La app que pidió entrar cambia su secreto y el número que leyó la persona por la sesión
  async canjear(req) {
    if (!propio(req)) throw alto('Confirma el número desde la app.', 403);
    const cuerpo = (await leerJson(req, 1000)) || {};
    const canje = await resumir(String(cuerpo.canje || '')), numero = await resumir(String(cuerpo.numero || ''));
    const vivos = (await this.leer('canjes', [])).filter((c) => c.vence > Date.now()), espera = vivos.find((c) => c.canje === canje);
    const vencido = () => alto('Ese intento ya venció. Entra otra vez con Google.', 410);
    if (!espera) throw vencido();
    const resto = vivos.filter((c) => c !== espera);
    if (espera.numero !== numero) {
      const quedan = espera.intentos - 1;
      await this.guarda.put('canjes', quedan ? [...resto, { ...espera, intentos: quedan }] : resto);
      if (!quedan) throw vencido();
      throw alto(`Ese número no coincide. ${quedan === 1 ? 'Te queda 1 intento' : `Te quedan ${quedan} intentos`}.`, 403);
    }
    await this.guarda.put('canjes', resto);
    const r = json({ ok: true });
    r.headers.append('set-cookie', await this.recibir(espera.persona, espera.conCodigo));
    return r;
  }

  async salir(req) {
    if (!propio(req)) throw alto('Cierra la sesión desde la app.', 403);
    const hash = await this.sesion(req);
    if (hash) {
      const sesiones = await this.leer('sesiones', {});
      delete sesiones[hash];
      await this.guarda.put('sesiones', sesiones);
    }
    const r = json({ ok: true });
    r.headers.append('set-cookie', ponerGalleta('__Host-sesion', '', 0));
    return r;
  }

  // Borra todo lo de esta persona. Los intentos de entrar no son suyos: en la puerta son de todos
  async eliminar(req) {
    if (!propio(req)) throw alto('Elimina la cuenta desde la app.', 403);
    if (!(await this.sesion(req))) throw alto('Tu sesión venció. Entra otra vez con Google.', 401);
    for (const v of await this.leer('versiones', [])) await this.borrarTrozos(v);
    for (const k of ['versiones', 'rev', 'borrada', 'sesiones', 'dueno']) await this.guarda.delete(k);
    const r = json({ ok: true });
    r.headers.append('set-cookie', ponerGalleta('__Host-sesion', '', 0));
    return r;
  }

  async borrarTrozos(version) {
    for (let i = 0; i < version.trozos; i++) await this.guarda.delete(`copia:${version.rev}:${i}`);
  }

  async abrirVersion(version) {
    let t = '';
    for (let i = 0; i < version.trozos; i++) t += await this.guarda.get(`copia:${version.rev}:${i}`);
    return JSON.parse(t);
  }

  async copia(req) {
    if (!(await this.sesion(req))) throw alto('Tu sesión venció. Entra otra vez con Google.', 401);
    if (req.method !== 'GET' && !propio(req)) throw alto('Guarda la copia desde la app.', 403);
    // El cuerpo se lee antes que rev y versiones: mientras llega, otra petición puede cambiarlos
    const crudo = req.method === 'PUT' ? await leerTexto(req, MAXIMO_COPIA, 'Tus datos pasan del tamaño que admite la copia. Descarga una copia en Tus datos.') : '';
    const url = new URL(req.url), versiones = await this.leer('versiones', []), rev = await this.leer('rev', 0);
    const borrada = await this.leer('borrada', 0); // rev del último borrado: los demás teléfonos quedan en pausa
    const lista = () => versiones.map(({ rev, fecha, sesiones }) => ({ rev, fecha, sesiones })).reverse();
    if (req.method === 'GET') {
      if (url.searchParams.has('meta')) return json({ rev, versiones: lista(), ahora: Date.now(), ...(borrada && { borrada }) });
      const pedida = url.searchParams.get('rev');
      const v = pedida ? versiones.find((x) => x.rev === Number(pedida)) : versiones.at(-1);
      if (pedida && !v) throw alto('Esa versión ya no está.', 404);
      return json({ rev: pedida ? v.rev : rev, fecha: v?.fecha ?? null, modificado: v?.modificado ?? 0, datos: v ? await this.abrirVersion(v) : null });
    }
    if (req.method === 'DELETE') {
      for (const v of versiones) await this.borrarTrozos(v);
      await this.guarda.put('versiones', []);
      await this.guarda.put('rev', rev + 1);
      await this.guarda.put('borrada', rev + 1);
      return json({ ok: true, rev: rev + 1 });
    }
    if (req.method !== 'PUT') throw alto('Ruta no válida.', 404);
    let cuerpo;
    try { cuerpo = JSON.parse(crudo); } catch { throw alto('No entendí la copia.'); }
    const datos = cuerpo?.datos;
    if (!datos || typeof datos !== 'object' || !Array.isArray(datos.sesiones)) throw alto('No entendí la copia.');
    if (cuerpo.base !== rev) return json({ error: 'La copia cambió desde otro lado.', rev }, 409);
    if (borrada && !versiones.length && !cuerpo.explicita) return json({ error: 'Borraste la copia de la nube. Toca «Copiar ahora» para guardarla otra vez.', rev, borrada }, 409);
    const limpios = paraCopia(datos);
    if (vacio(limpios) && versiones.length) throw alto('Esa copia está vacía y no reemplaza la que hay.', 409);
    const t = JSON.stringify(limpios), trozos = Math.ceil(t.length / TROZO), nueva = rev + 1;
    for (let i = 0; i < trozos; i++) await this.guarda.put(`copia:${nueva}:${i}`, t.slice(i * TROZO, (i + 1) * TROZO));
    const ahora = Date.now(), ultima = versiones.at(-1);
    // Para que las 5 versiones no sean los últimos 5 toques: una de hace poco se reemplaza, salvo que la nueva traiga menos entrenos
    const junta = ultima && ahora - ultima.desde < MISMO_RATO && limpios.sesiones.length >= ultima.sesiones;
    const version = { rev: nueva, fecha: ahora, desde: junta ? ultima.desde : ahora, modificado: Math.min(ahora, Number(cuerpo.modificado) || ahora), trozos, sesiones: limpios.sesiones.length };
    const todas = [...(junta ? versiones.slice(0, -1) : versiones), version], quedan = todas.slice(-VERSIONES);
    await this.guarda.put('versiones', quedan);
    await this.guarda.put('rev', nueva);
    for (const v of [...versiones, version].filter((v) => !quedan.includes(v))) await this.borrarTrozos(v);
    return json({ rev: nueva, fecha: version.fecha });
  }

  async fetch(req) {
    const ruta = new URL(req.url).pathname;
    try {
      // Solo la usa el Worker: las rutas de fuera siempre empiezan por /api/
      if (ruta === '/_sesion') return new Response(null, { status: (await this.sesion(req)) ? 204 : 401 });
      if (ruta === '/_abrir') return new Response(await this.abrirSesion(await req.json()));
      if (ruta === '/api/cuenta' && req.method === 'GET') return await this.estado(req);
      if (ruta === '/api/cuenta' && req.method === 'DELETE') return await this.eliminar(req);
      if (ruta === '/api/copia') return await this.copia(req);
      const hacer = req.method === 'POST' && { '/api/cuenta/entrar': 'entrar', '/api/cuenta/vuelta': 'vuelta', '/api/cuenta/canjear': 'canjear', '/api/cuenta/salir': 'salir' }[ruta];
      return hacer ? await this[hacer](req) : json({ error: 'Ruta no válida.' }, 404);
    } catch (e) {
      if (e.mostrar) return json({ error: e.message }, e.mostrar);
      console.log('error', ruta, e.message);
      return json({ error: 'No pude con la cuenta. Intenta otra vez.' }, 500);
    }
  }
}
