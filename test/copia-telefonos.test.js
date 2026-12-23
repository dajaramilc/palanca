// El cliente de verdad contra el servidor de verdad, con dos teléfonos: borrados, choques, restaurar, número de Google y avisos
import test from 'node:test';
import assert from 'node:assert/strict';
import { ORIGEN, certificados, entorno, token } from './ayuda-cuenta.js';
import { estadoInicial } from '../public/logica/logica.js';

/* ---------- Un teléfono de mentira: solo cambia lo que hay en localStorage y las cookies ---------- */
let servidor, actual, antes, reloj = 0, asignada = '';
const pedidos = [];
const nodo = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : k === 'open' ? false : k === 'dataset' || k === 'style' ? {} : nodo), apply: () => nodo, set: () => true });
const vacio = () => ({ mapa: new Map(), cookie: {} });
actual = vacio();
globalThis.localStorage = { getItem: (k) => actual.mapa.get(k) ?? null, setItem: (k, v) => actual.mapa.set(k, String(v)), removeItem: (k) => actual.mapa.delete(k) };
globalThis.window = globalThis;
globalThis.addEventListener = () => {};
globalThis.matchMedia = () => ({ matches: true, addEventListener() {} });
globalThis.requestAnimationFrame = () => {};
globalThis.location = { href: `${ORIGEN}/`, search: '', assign: (u) => { asignada = u; } };
globalThis.history = { replaceState() {} };
const worker = { getRegistration: async () => ({ pushManager: { getSubscription: async () => ({ toJSON: () => ({ endpoint: 'https://web.push.apple.com/a' }), options: {}, unsubscribe: async () => true }) } }), addEventListener() {}, startMessages() {} };
Object.defineProperty(globalThis, 'navigator', { value: { userAgent: '', platform: '', serviceWorker: worker }, configurable: true });
globalThis.Notification = { permission: 'granted' };
globalThis.PushManager = function () {};
globalThis.document = { baseURI: `${ORIGEN}/`, visibilityState: 'visible', activeElement: null, querySelector: (s) => (s === '#cuenta-codigo' || s.startsWith('[data-f') ? null : nodo), querySelectorAll: () => [], addEventListener() {}, dispatchEvent() {}, createElement: () => nodo, documentElement: nodo, body: nodo };
globalThis.fetch = async (u, o = {}) => {
  const url = new URL(u);
  if (url.hostname.endsWith('googleapis.com')) return certificados();
  const ruta = url.pathname.slice(5) + url.search, metodo = o.method || 'GET', tel = actual;
  pedidos.push(`${metodo} ${ruta}`);
  if (ruta.startsWith('avisos')) return Response.json({ ok: true });
  await antes?.(metodo, ruta);
  const r = await servidor.pedir(ruta, { metodo, cuerpo: o.body, codigo: o.headers?.['x-codigo'] || '', cookie: Object.entries(tel.cookie).map(([k, v]) => `${k}=${v}`).join('; ') });
  for (const c of r.headers.getSetCookie()) { const [k, v] = c.split(';')[0].split('='); tel.cookie[k] = v; }
  if (reloj && ruta === 'copia?meta=1') return Response.json({ ...(await r.json()), ahora: Date.now() + reloj });
  return r;
};

const N = await import('../public/nucleo/nucleo.js');
const C = await import('../public/nucleo/cuenta.js');

const dia = (n) => new Date(2026, 11, n, 12).getTime();
const sesion = (n, extra) => ({ fecha: dia(n), nombre: 'A', min: 20, items: [], ...extra });
const estado = (cambio = {}) => ({ ...estadoInicial(), perfil: { nombre: 'Diego', dias: 3, objetivo: 'fuerza' }, ...cambio });
const cuenta = (t = actual) => JSON.parse(t.mapa.get('palanca.cuenta') || '{}');
const mundo = () => { servidor = entorno(); antes = null; reloj = 0; };
function usar(t) { actual = t; N.poner(JSON.parse(t.mapa.get('palanca.v1'))); }
async function telefono(datos = estadoInicial()) {
  const cookie = (await servidor.sesionNueva()).split('=');
  const t = { mapa: new Map([['palanca.v1', JSON.stringify(datos)], ['palanca.cuenta', JSON.stringify({ disponible: true, sesion: true })]]), cookie: { [cookie[0]]: cookie[1] } };
  return t;
}
async function copiar(t, cambio) { usar(t); if (cambio) { cambio(N.S); N.guardar(); } await C.sincronizar(); }
const sesionesDe = (s) => s.sesiones.map((x) => new Date(x.fecha).getDate());
const enNube = async (t, rev) => (await (await servidor.pedir(`copia${rev ? `?rev=${rev}` : ''}`, { cookie: `__Host-sesion=${t.cookie['__Host-sesion']}` })).json()).datos;
const metaDe = async (t) => (await servidor.pedir('copia?meta=1', { cookie: `__Host-sesion=${t.cookie['__Host-sesion']}` })).json();
const porFuera = async (t, datos, modificado) => servidor.pedir('copia', { metodo: 'PUT', cuerpo: { base: (await metaDe(t)).rev, datos, modificado }, cookie: `__Host-sesion=${t.cookie['__Host-sesion']}` });
// Una sola vez, justo antes de esa petición
const justoAntes = (metodo, ruta, hacer) => { antes = async (m, r) => { if (m === metodo && r.startsWith(ruta)) { antes = null; await hacer(); } }; };
async function dos(datos) {
  mundo();
  const a = await telefono(datos), b = await telefono();
  await copiar(a); await copiar(b);
  return [a, b];
}

/* ---------- La copia ---------- */
test('ajustes en un teléfono y un entreno en el otro: nada se pisa', async () => {
  const [a, b] = await dos(estado({ sesiones: [sesion(1)] }));
  await copiar(a, (s) => { s.perfil.nombre = 'Dieguito'; s.favoritos.push('dom'); s.programa = { id: 'p', hechas: 0 }; });
  usar(b); N.S.sesiones.push(sesion(2)); N.guardar();
  b.mapa.set('palanca.cuenta', JSON.stringify({ ...cuenta(b), modificado: Date.now() + 1000 })); // B anotó después: aun así no pisa lo que no tocó
  await C.sincronizar();
  await copiar(a);
  for (const d of [await enNube(a), JSON.parse(a.mapa.get('palanca.v1')), JSON.parse(b.mapa.get('palanca.v1'))]) {
    assert.deepEqual([d.perfil.nombre, d.favoritos, d.programa?.id, sesionesDe(d)], ['Dieguito', ['dom'], 'p', [1, 2]]);
  }
});

test('borrar en un teléfono no resucita cuando el otro tiene cambios', async () => {
  const [a, b] = await dos(estado({ sesiones: [sesion(1), sesion(2)], rutinas: [{ id: 'r1' }], comidas: [{ id: 'c1', t: dia(1), dia: '2026-12-01' }], notas: { dom: 'x' } }));
  await copiar(a, (s) => { s.sesiones.splice(0, 1); s.rutinas = []; delete s.notas.dom; });
  await copiar(b, (s) => { s.sesiones.push(sesion(3)); s.comidas = []; });
  await copiar(a);
  for (const d of [await enNube(a), JSON.parse(a.mapa.get('palanca.v1')), JSON.parse(b.mapa.get('palanca.v1'))]) {
    assert.deepEqual([sesionesDe(d), d.rutinas, d.notas, d.comidas], [[2, 3], [], {}, []]);
  }
});

test('un 409 a mitad de una unión no pierde nada ni pisa lo de antes', async () => {
  const [a, b] = await dos(estado({ sesiones: [sesion(1)] }));
  await copiar(a, (s) => { s.sesiones.push(sesion(2)); });
  usar(b); N.S.sesiones.push(sesion(3)); N.guardar();
  justoAntes('PUT', 'copia', () => porFuera(a, { ...estado(), sesiones: [sesion(1), sesion(2), sesion(4)] }));
  await C.sincronizar();
  assert.deepEqual(sesionesDe(N.S), [1, 2, 3, 4]);
  assert.deepEqual(sesionesDe(await enNube(b)), [1, 2, 3, 4]);
  assert.deepEqual(sesionesDe(JSON.parse(b.mapa.get('palanca.antes'))), [1, 3]); // lo de antes de unir, no una mezcla a medias
});

test('lo que se anota mientras se sube no se pierde, ni al subir ni al unir', async () => {
  const [a, b] = await dos(estado({ sesiones: [sesion(1)] }));
  usar(a); N.S.sesiones.push(sesion(2)); N.guardar();
  justoAntes('PUT', 'copia', () => { N.S.sesiones.push(sesion(3)); N.guardar(); });
  await C.sincronizar();
  await C.sincronizar();
  assert.deepEqual(sesionesDe(await enNube(a)), [1, 2, 3]);

  usar(b); N.S.sesiones.push(sesion(4)); N.guardar();
  justoAntes('PUT', 'copia', () => { N.S.sesiones.push(sesion(5)); N.S.favoritos.push('dom'); N.guardar(); });
  await C.sincronizar();
  assert.deepEqual([sesionesDe(N.S), N.S.favoritos], [[1, 2, 3, 4, 5], ['dom']]);
  await C.sincronizar();
  assert.deepEqual(sesionesDe(await enNube(b)), [1, 2, 3, 4, 5]);
});

test('restaurar no se revierte aunque la nube cambie a mitad', async () => {
  mundo();
  const a = await telefono(estado({ sesiones: [sesion(1)] }));
  await copiar(a);
  await porFuera(a, { ...estado(), sesiones: [sesion(1), sesion(2)] }); // con menos de 10 minutos y más entrenos reemplaza
  await porFuera(a, estado({ sesiones: [sesion(9)], favoritos: ['x'] }));
  await copiar(a);
  const vieja = (await metaDe(a)).versiones.at(-1);
  assert.equal(vieja.sesiones, 2);
  justoAntes('PUT', 'copia', () => porFuera(a, { ...estado(), sesiones: [sesion(1), sesion(2), sesion(3)] }));
  await N.accion('cuentaRestaurar', String(vieja.rev));
  await C.sincronizar();
  assert.deepEqual(sesionesDe(N.S), [1, 2]);
  assert.deepEqual(sesionesDe(await enNube(a)), [1, 2]);
});

test('restaurar espera la copia que iba en camino, y deshacer sube lo de antes', async () => {
  mundo();
  const a = await telefono(estado({ sesiones: [sesion(1)] }));
  await copiar(a);
  await porFuera(a, estado({ sesiones: [sesion(1), sesion(2), sesion(3)], favoritos: ['dom'] }));
  await porFuera(a, estado({ sesiones: [sesion(7)] })); // menos entrenos: versión aparte
  usar(a);
  antes = async (m, r) => { if (m === 'GET' && r === 'copia') { antes = null; await new Promise((s) => setTimeout(s, 60)); } };
  const enCamino = C.sincronizar();
  await N.accion('cuentaRestaurar', String((await metaDe(a)).versiones.at(-1).rev));
  await enCamino; await C.sincronizar();
  assert.deepEqual(sesionesDe(N.S), [1, 2, 3]);
  assert.deepEqual(sesionesDe(await enNube(a)), [1, 2, 3]);
  await N.accion('cuentaDeshacer');
  await C.sincronizar();
  assert.deepEqual(sesionesDe(N.S), [7]); // lo que había justo antes de restaurar (ya había bajado)
  assert.deepEqual(sesionesDe(await enNube(a)), [7]);
});

test('borrar la nube deja al otro teléfono en pausa hasta que toque «Copiar ahora»', async () => {
  const [a, b] = await dos(estado({ sesiones: [sesion(1)] }));
  usar(a); await N.accion('cuentaBorrarNube');
  await copiar(b, (s) => { s.sesiones.push(sesion(2)); });
  assert.equal(cuenta(b).pausada, true);
  assert.equal(await enNube(a), null);
  usar(a); await N.accion('cuentaCopiar');
  assert.deepEqual(sesionesDe(await enNube(a)), [1]);
  await N.accion('cuentaBorrarNube'); await N.accion('cuentaCopiar'); // otra vez, y ya llena cuando el otro vuelve
  usar(b); await C.sincronizar();
  assert.deepEqual(sesionesDe(await enNube(a)), [1]);
  await N.accion('cuentaCopiar');
  assert.equal(cuenta(b).pausada, false);
  assert.deepEqual(sesionesDe(await enNube(a)), [1, 2]);
});

test('un teléfono con el reloj adelantado no gana los choques con datos viejos', async () => {
  const [a] = await dos(estado({ sesiones: [sesion(1)] }));
  const atraso = -864e5; // el reloj de A va un día por delante del servidor
  const nube = await enNube(a);
  await porFuera(a, { ...nube, perfil: { ...nube.perfil, nombre: 'De B' } }, Date.now() + atraso - 60e3); // B, con la hora bien
  usar(a); N.S.perfil.nombre = 'De A'; N.guardar();
  a.mapa.set('palanca.cuenta', JSON.stringify({ ...cuenta(a), modificado: Date.now() - 3600e3 })); // anotado una hora antes, según su reloj
  reloj = atraso; await C.sincronizar(); reloj = 0;
  assert.equal((await enNube(a)).perfil.nombre, 'De B');
});

/* ---------- Entrar ---------- */
test('entrar no pide código', async () => {
  mundo();
  actual = { mapa: new Map([['palanca.v1', JSON.stringify(estado())], ['palanca.cuenta', JSON.stringify({ disponible: true })]]), cookie: {} };
  usar(actual);
  assert.doesNotMatch(C.bloqueEntrar(), /código/i);
  asignada = '';
  await N.accion('cuentaEntrar');
  assert.match(asignada, /^https:\/\/accounts\.google\.com\//);
});

test('si en el teléfono entra otra persona, los datos no se mezclan', async () => {
  mundo();
  const a = await telefono(estado({ sesiones: [sesion(1), sesion(2)] }));
  usar(a); await C.consultar(); await C.sincronizar();
  assert.equal(cuenta(a).de, 'diego@example.com');
  // Ana entra en ese mismo teléfono
  const [k, v] = (await servidor.sesionNueva({ sub: '222', codigo: '', cambio: { email: 'ana@example.com' } })).split('=');
  a.cookie[k] = v;
  await C.consultar(); await C.sincronizar();
  assert.equal(cuenta(a).ajena, true);
  assert.match(C.bloqueAjena(), /ana@example\.com[\s\S]*diego@example\.com/);
  assert.equal(await enNube(a), null); // nada de Diego llegó a la nube de Ana
  assert.deepEqual(sesionesDe(N.S), [1, 2]);
  // El botón de borrar y cambiar pinta pantallas: se prueba en el navegador
  // Diego vuelve a entrar en otro y su copia sigue intacta
  const b = await telefono(); await copiar(b);
  assert.deepEqual(sesionesDe(N.S), [1, 2]);
});

test('app instalada: guarda el canje aparte, pide el número y con él queda dentro', async (t) => {
  mundo();
  actual = { mapa: new Map([['palanca.v1', JSON.stringify(estado({ codigo: 'prueba' }))], ['palanca.cuenta', JSON.stringify({ disponible: true })]]), cookie: {} };
  usar(actual);
  await N.accion('cuentaEntrar');
  const guardado = JSON.parse(actual.mapa.get('palanca.canje'));
  assert.ok(guardado.canje && guardado.vence > Date.now() + 9 * 60e3 && guardado.vence <= Date.now() + 10 * 60e3);
  assert.ok(!actual.mapa.get('palanca.v1').includes(guardado.canje));
  assert.match(C.bloqueEntrar(), /autocomplete="one-time-code"[\s\S]*Confirmar[\s\S]*Cancelar/);
  // Google vuelve en Safari, sin la cookie del intento
  const url = new URL(asignada), forma = new URLSearchParams({ state: url.searchParams.get('state'), id_token: await token({ nonce: url.searchParams.get('nonce') }) });
  const v = await servidor.pedir('cuenta/vuelta', { cuerpo: forma.toString(), tipo: 'application/x-www-form-urlencoded' });
  const numero = /id="numero">(\d{6})</.exec(await v.text())[1];
  await assert.rejects(C.canjear(String((Number(numero) + 1) % 1e6).padStart(6, '0')), /no coincide/);
  assert.ok(actual.mapa.get('palanca.canje'));
  await C.canjear(numero);
  assert.equal(cuenta().sesion, true);
  assert.equal(actual.mapa.get('palanca.canje'), undefined);
  // Cancelar y vencido devuelven el botón
  actual.mapa.set('palanca.cuenta', JSON.stringify({ disponible: true }));
  actual.mapa.set('palanca.canje', JSON.stringify({ canje: 'x', vence: Date.now() - 1 }));
  assert.match(C.bloqueEntrar(), /Continuar con Google/);
  actual.mapa.set('palanca.canje', JSON.stringify({ canje: 'x', vence: Date.now() + 1e5 }));
  N.accion('cuentaCancelar');
  assert.match(C.bloqueEntrar(), /Continuar con Google/);
});

/* ---------- Avisos después de la copia ---------- */
test('los avisos esperan la primera pasada de la cuenta, pero no para siempre', async (t) => {
  const A = await import('../public/nucleo/avisos.js');
  mundo();
  actual = { mapa: new Map([['palanca.v1', JSON.stringify(estado({ codigo: 'prueba' }))], ['palanca.avisos', JSON.stringify({ on: true })]]), cookie: {} };
  usar(actual);
  const enviados = () => pedidos.filter((p) => p === 'POST avisos').length, respiro = () => new Promise((r) => setImmediate(r));
  const inicial = enviados();
  let llego;
  A.iniciarAvisos(new Promise((r) => { llego = r; }));
  for (let i = 0; i < 5; i++) await respiro();
  assert.equal(enviados(), inicial);
  llego();
  for (let i = 0; i < 20; i++) await respiro();
  assert.equal(enviados(), inicial + 1);

  t.mock.timers.enable({ apis: ['setTimeout'] });
  A.iniciarAvisos(new Promise(() => {}));
  t.mock.timers.tick(15e3);
  for (let i = 0; i < 20; i++) await respiro();
  assert.equal(enviados(), inicial + 2);
});
