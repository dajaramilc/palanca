// Google falso con llaves propias y el servidor de cuentas en memoria: lo comparten las pruebas de cuenta y de la copia
import assert from 'node:assert/strict';
import worker from '../src/worker.js';
import { Cuenta, olvidarCertificados } from '../src/cuenta.js';

export const ORIGEN = 'https://app.test', CLIENTE = 'cliente.apps.googleusercontent.com';
const b64 = (x) => Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)).toString('base64url');
const RSA = { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' };
const par = await crypto.subtle.generateKey(RSA, true, ['sign', 'verify']);
export const otro = await crypto.subtle.generateKey(RSA, true, ['sign', 'verify']);
const JWKS = { keys: [{ ...(await crypto.subtle.exportKey('jwk', par.publicKey)), kid: 'k1' }] };

export async function token(cambio = {}, { llave = par.privateKey, kid = 'k1', alg = 'RS256' } = {}) {
  const base = `${b64({ alg, kid })}.${b64({ iss: 'https://accounts.google.com', aud: CLIENTE, exp: Math.floor(Date.now() / 1000) + 3600, nonce: 'n', sub: '111', email: 'diego@example.com', email_verified: true, ...cambio })}`;
  return `${base}.${Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', llave, new TextEncoder().encode(base))).toString('base64url')}`;
}
export const certificados = () => Response.json(JWKS, { headers: { 'cache-control': 'public, max-age=3600' } });
export const conGoogle = (t) => {
  olvidarCertificados();
  const pedidos = [];
  t.mock.method(globalThis, 'fetch', async (u) => { pedidos.push(String(u)); return certificados(); });
  return pedidos;
};

export function entorno({ cliente = CLIENTE } = {}) {
  const casas = new Map(), env = { CODIGO: 'prueba', GOOGLE_CLIENT_ID: cliente, GEMINI_API_KEY: 'x' };
  // Un objeto por nombre, cada uno con su almacén, como en Cloudflare
  const abrirCasa = (nombre) => {
    if (!casas.has(nombre)) {
      const mapa = new Map();
      const almacen = { async get(k) { return structuredClone(mapa.get(k)); }, async put(k, v) { mapa.set(k, structuredClone(v)); }, async delete(k) { mapa.delete(k); } };
      casas.set(nombre, { mapa, objeto: new Cuenta({ storage: almacen }, env) });
    }
    return casas.get(nombre);
  };
  const { mapa } = abrirCasa('yo');
  env.CUENTA = { idFromName: (n) => n, get: (n) => abrirCasa(n).objeto };
  const pedir = (ruta, { cuerpo, metodo = cuerpo === undefined ? 'GET' : 'POST', cookie = '', origen = ORIGEN, tipo = 'application/json', codigo = '', ip } = {}) => {
    const chorro = cuerpo instanceof ReadableStream;
    return worker.fetch(new Request(`${ORIGEN}/api/${ruta}`, {
      method: metodo, headers: { cookie, 'x-codigo': codigo, ...(ip && { 'cf-connecting-ip': ip }), ...(metodo !== 'GET' && { origin: origen, 'content-type': tipo }) },
      body: cuerpo === undefined ? undefined : chorro || typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo), ...(chorro && { duplex: 'half' }),
    }), env);
  };
  const galletas = (r) => Object.fromEntries(r.headers.getSetCookie().map((c) => [c.split('=')[0], c]));
  const par_ = (c) => c.split(';')[0];
  // Todo el viaje: pedir el inicio, «pasar por Google» y volver
  const entrar = async ({ codigo = 'prueba', sub = '111', cambio = {}, sinCookie = false, ip } = {}) => {
    const r = await pedir('cuenta/entrar', { cuerpo: { codigo }, ip });
    if (r.status !== 200) return { status: r.status, ...(await r.json()) };
    const j = await r.json(), url = new URL(j.url), flujo = galletas(r)['__Host-flujo'];
    const forma = new URLSearchParams({ state: url.searchParams.get('state'), id_token: await token({ sub, nonce: url.searchParams.get('nonce'), ...cambio }) });
    const volver = () => pedir('cuenta/vuelta', { cuerpo: forma.toString(), origen: 'https://accounts.google.com', tipo: 'application/x-www-form-urlencoded', cookie: sinCookie ? '' : par_(flujo) });
    const v = await volver();
    return { url, canje: j.canje, flujo, forma, volver, respuesta: v, resultado: v.headers.get('location'), sesion: galletas(v)['__Host-sesion'] };
  };
  const sesionNueva = async (op) => { const e = await entrar(op); assert.ok(e.sesion, 'no entró'); return par_(e.sesion); };
  return { env, mapa, casas, pedir, entrar, sesionNueva, galletas, cookieDe: par_ };
}
