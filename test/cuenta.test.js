// Entrar con Google (tokens falsos con llaves propias), la sesión, CSRF, la copia en la nube y la unión de datos
import test from 'node:test';
import assert from 'node:assert/strict';
import { verificar, resumir } from '../src/cuenta.js';
import { paraCopia, vacio, unir, decidir, huella, indice } from '../public/logica/copia.js';
import { ORIGEN, CLIENTE, otro, token, conGoogle, entorno } from './ayuda-cuenta.js';
import { estadoInicial } from '../public/logica/logica.js';

/* ---------- El token ---------- */
test('token: acepta el bueno, guarda las llaves y rechaza firma, emisor, destinatario, fecha, nonce y correo', async (t) => {
  const pedidos = conGoogle(t), op = { clientId: CLIENTE, nonce: 'n' };
  assert.equal((await verificar(await token(), op)).sub, '111');
  assert.equal((await verificar(await token({ iss: 'accounts.google.com', email_verified: 'true' }), op)).sub, '111');
  assert.equal(pedidos.length, 1);
  assert.match(pedidos[0], /googleapis\.com\/oauth2\/v3\/certs/);
  for (const [malo, motivo] of [
    [await token({}, { llave: otro.privateKey }), /firma/],
    [await token({ iss: 'https://evil.example' }), /emisor/],
    [await token({ aud: 'otro-cliente' }), /destinatario/],
    [await token({ exp: Math.floor(Date.now() / 1000) - 10 }), /vencido/],
    [await token({ nonce: 'otro' }), /nonce/],
    [await token({ email_verified: false }), /correo/],
    [await token({}, { alg: 'none' }), /algoritmo/],
    [await token({}, { kid: 'k9' }), /llave/],
    ['a.b', /formato/],
  ]) await assert.rejects(verificar(malo, op), motivo);
  await assert.rejects(verificar(await token(), { clientId: '', nonce: 'n' }), /destinatario/);
});

/* ---------- Durable Object, sesión y CSRF ---------- */
test('sin GOOGLE_CLIENT_ID no hay cuentas', async () => {
  const { pedir, entrar } = entorno({ cliente: '' });
  assert.deepEqual(await (await pedir('cuenta')).json(), { disponible: false });
  assert.equal((await entrar()).status, 404);
});

test('entrar: la URL y las cookies son las correctas', async (t) => {
  conGoogle(t);
  const { mapa, pedir, entrar, cookieDe } = entorno();
  assert.equal((await pedir('cuenta/entrar', { cuerpo: { codigo: 'prueba' }, origen: 'https://evil.example' })).status, 403);
  assert.equal((await pedir('cuenta/entrar', { cuerpo: 'codigo=prueba', tipo: 'text/plain' })).status, 403);
  assert.equal(mapa.size, 0);

  const e = await entrar();
  assert.equal(e.url.origin + e.url.pathname, 'https://accounts.google.com/o/oauth2/v2/auth');
  assert.deepEqual(['client_id', 'response_type', 'response_mode', 'scope', 'redirect_uri'].map((k) => e.url.searchParams.get(k)), [CLIENTE, 'id_token', 'form_post', 'openid email', `${ORIGEN}/api/cuenta/vuelta`]);
  assert.match(e.flujo, /HttpOnly; Secure; SameSite=None/);
  assert.equal(e.respuesta.status, 303);
  assert.equal(e.resultado, '/?cuenta=entraste');
  assert.match(e.sesion, /^__Host-sesion=[\w-]{43}; Path=\/; Max-Age=15552000; HttpOnly; Secure; SameSite=Lax$/);
  // Solo se guarda el hash de la sesión
  const valor = cookieDe(e.sesion).split('=')[1];
  assert.ok(mapa.get('sesiones')[await resumir(valor)]);
  assert.ok(!JSON.stringify([...mapa]).includes(valor));
  assert.deepEqual(await (await pedir('cuenta', { cookie: cookieDe(e.sesion) })).json(), { disponible: true, vinculada: true, sesion: true, correo: 'diego@example.com', ia: true });
  assert.deepEqual(await (await pedir('cuenta')).json(), { disponible: true, vinculada: true, sesion: false });
  // state y nonce de un solo uso
  assert.equal((await e.volver()).headers.get('location'), '/?cuenta=vencido');
});

test('entrar: nonce repetido, otro navegador y flujo vencido no guardan nada', async (t) => {
  conGoogle(t);
  const { mapa, pedir, entrar, galletas, cookieDe } = entorno();
  const primera = await entrar();
  assert.equal((await entrar({ sinCookie: true })).sesion, undefined); // otro navegador: pide el número

  // El mismo id_token en un intento nuevo: el nonce ya no coincide
  const r = await pedir('cuenta/entrar', { cuerpo: {} }), url = new URL((await r.json()).url);
  const forma = new URLSearchParams({ state: url.searchParams.get('state'), id_token: primera.forma.get('id_token') });
  const repetido = await pedir('cuenta/vuelta', { cuerpo: forma.toString(), tipo: 'application/x-www-form-urlencoded', cookie: cookieDe(galletas(r)['__Host-flujo']) });
  assert.equal(repetido.headers.get('location'), '/?cuenta=token');

  const viejo = await pedir('cuenta/entrar', { cuerpo: {} }), u = new URL((await viejo.json()).url);
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() + 11 * 60e3 });
  const tarde = await pedir('cuenta/vuelta', { cuerpo: new URLSearchParams({ state: u.searchParams.get('state'), id_token: 'x' }).toString(), tipo: 'application/x-www-form-urlencoded', cookie: cookieDe(galletas(viejo)['__Host-flujo']) });
  assert.equal(tarde.headers.get('location'), '/?cuenta=vencido');
});

const DATOS = (n = 1) => ({ perfil: { nombre: 'D' }, sesiones: Array.from({ length: n }, (_, i) => ({ fecha: i + 1, items: [] })) });

test('sesión y CSRF: la sesión vale en lugar del código, y escribir exige Origin propio y JSON', async (t) => {
  conGoogle(t);
  const { pedir, entrar, cookieDe } = entorno();
  const cookie = cookieDe((await entrar()).sesion);
  assert.equal((await pedir('estado')).status, 401);
  assert.equal((await pedir('estado', { cookie: '__Host-sesion=inventada' })).status, 401);
  assert.equal((await pedir('estado', { cookie })).status, 200);
  assert.equal((await pedir('coach', { cuerpo: {}, cookie, origen: 'https://evil.example' })).status, 403);
  assert.equal((await pedir('coach', { cuerpo: '{}', cookie, tipo: 'text/plain' })).status, 403);

  assert.equal((await pedir('copia')).status, 401);
  assert.equal((await pedir('copia', { codigo: 'prueba' })).status, 401); // el código no abre la copia
  const put = { metodo: 'PUT', cuerpo: { base: 0, datos: DATOS() }, cookie };
  assert.equal((await pedir('copia', { ...put, origen: 'https://evil.example' })).status, 403);
  assert.equal((await pedir('copia', { ...put, tipo: 'text/plain' })).status, 403);
  assert.equal((await pedir('copia', { metodo: 'DELETE', cuerpo: {}, cookie, origen: 'https://evil.example' })).status, 403);
  assert.equal((await pedir('copia', put)).status, 200);

  assert.equal((await pedir('cuenta/salir', { cuerpo: {}, cookie, origen: 'https://evil.example' })).status, 403);
  const salida = await pedir('cuenta/salir', { cuerpo: {}, cookie });
  assert.match(salida.headers.get('set-cookie'), /__Host-sesion=; .*Max-Age=0/);
  assert.equal((await pedir('estado', { cookie })).status, 401); // revocada
  assert.equal((await pedir('copia', { cookie })).status, 401);
});

test('copia: revisiones, choque, 5 versiones, trozos, sin código ni fotos, y borrar', async (t) => {
  conGoogle(t);
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() });
  const { mapa, pedir, entrar, cookieDe } = entorno();
  const cookie = cookieDe((await entrar()).sesion);
  const ver = async (q = '') => (await pedir(`copia${q}`, { cookie })).json();
  const guardar = async (base, datos) => { const r = await pedir('copia', { metodo: 'PUT', cuerpo: { base, datos, modificado: 5 }, cookie }); return { status: r.status, ...(await r.json()) }; };
  const despues = () => t.mock.timers.tick(11 * 60e3);
  assert.deepEqual(await ver(), { rev: 0, fecha: null, modificado: 0, datos: null });

  const grande = { ...DATOS(1), codigo: 'secreto', fotos: ['data:x'], activa: {}, chat: [{ texto: 'á'.repeat(1.2e6) }] };
  assert.equal((await guardar(0, grande)).rev, 1);
  assert.equal([...mapa.keys()].filter((k) => k.startsWith('copia:1:')).length, 3); // partida en trozos
  const vuelta = await ver();
  assert.equal(vuelta.datos.chat[0].texto.length, 1.2e6);
  assert.deepEqual([vuelta.datos.codigo, vuelta.datos.fotos, vuelta.datos.activa, vuelta.modificado], [undefined, undefined, undefined, 5]);

  assert.deepEqual([(await guardar(0, DATOS(2))).status, (await guardar(0, DATOS(2))).rev], [409, 1]);
  assert.equal((await guardar(1, { sesiones: [] })).status, 409); // vacío no reemplaza
  assert.equal((await guardar(1, { nada: true })).status, 400);
  assert.equal((await guardar(1, { sesiones: [], chat: 'a'.repeat(6e6) })).status, 413);

  for (let i = 2; i <= 7; i++) { despues(); await guardar(i - 1, DATOS(i)); }
  let meta = await ver('?meta=1');
  assert.deepEqual(meta.versiones.map((v) => v.rev), [7, 6, 5, 4, 3]);
  assert.ok(![...mapa.keys()].some((k) => /^copia:[12]:/.test(k)));
  assert.equal((await ver('?rev=4')).datos.sesiones.length, 4);
  assert.equal((await pedir('copia?rev=1', { cookie })).status, 404);

  // Cambios seguidos son una sola versión, salvo que traigan menos entrenos
  await guardar(7, DATOS(8));
  meta = await ver('?meta=1');
  assert.deepEqual(meta.versiones.map((v) => v.rev), [8, 6, 5, 4, 3]);
  await guardar(8, DATOS(2));
  assert.deepEqual((await ver('?meta=1')).versiones.map((v) => v.sesiones), [2, 8, 6, 5, 4]);

  const borrado = await (await pedir('copia', { metodo: 'DELETE', cuerpo: {}, cookie })).json();
  assert.equal(borrado.rev, 10);
  assert.deepEqual([(await ver()).datos, ![...mapa.keys()].some((k) => k.startsWith('copia:'))], [null, true]);
});

/* ---------- Unión de datos ---------- */
const dia = (n) => new Date(2026, 11, n, 12).getTime();
const estado = (cambio = {}) => ({ ...estadoInicial(), perfil: { nombre: 'Diego', dias: 3 }, ...cambio });
const sesion = (n, extra) => ({ fecha: dia(n), nombre: 'A', items: [], ...extra });
const lado = (datos, modificado = 0) => ({ datos: paraCopia(datos), modificado });

test('paraCopia: ni el código, ni las fotos, ni lo que está en marcha', () => {
  const c = paraCopia({ ...estado(), codigo: 'x', activa: {}, intervalo: {}, fotos: [1] });
  assert.deepEqual(['codigo', 'activa', 'intervalo', 'fotos'].filter((k) => k in c), []);
  assert.equal(huella({ a: 1, b: { c: 2, d: 3 } }), huella({ b: { d: 3, c: 2 }, a: 1 }));
  assert.ok(vacio(paraCopia(estadoInicial())) && vacio(null) && !vacio(estado()) && !vacio({ sesiones: [sesion(1)] }));
});

test('unir: historiales por fecha, lo más nuevo del resto y sin pisar con vacíos', () => {
  const vieja = estado({ sesiones: [sesion(1), sesion(3, { min: 10 })], peso: [{ t: dia(1), kg: 70 }], comidas: [{ id: 'a', t: dia(1), dia: '2026-12-01' }], agua: { '2026-12-01': 500 }, notas: { flexion: 'codos' }, rutinas: [{ id: 'r1' }], chat: [{ id: 'm' }], turno: 1 });
  const nueva = estado({ perfil: { nombre: 'Dieguito', dias: 4 }, sesiones: [sesion(2), sesion(3, { min: 25 })], otras: [{ fecha: dia(2), tipo: 'Trote' }], medidas: [{ t: dia(2), cintura: 80 }], comidas: [{ id: 'b', t: dia(2), dia: '2026-12-02' }], agua: { '2026-12-02': 750 }, chat: [], turno: 2 });
  const r = unir(nueva, vieja);
  assert.deepEqual(r.sesiones.map((s) => [new Date(s.fecha).getDate(), s.min]), [[1, undefined], [2, undefined], [3, 25]]);
  assert.deepEqual([r.peso.length, r.medidas.length, r.otras.length, r.comidas.map((c) => c.id), r.rutinas.length], [1, 1, 1, ['a', 'b'], 1]);
  assert.deepEqual(r.agua, { '2026-12-01': 500, '2026-12-02': 750 });
  assert.deepEqual([r.perfil.nombre, r.turno, r.notas.flexion, r.chat.length], ['Dieguito', 2, 'codos', 1]);
  assert.deepEqual(unir(estado({ perfil: null }), vieja).perfil, vieja.perfil);
});

test('decidir: vacío descarga, el más completo gana, los choques se unen y los borrados se respetan', () => {
  const uno = estado({ sesiones: [sesion(1)] }), dos = estado({ sesiones: [sesion(1), sesion(2)] }), tres = estado({ sesiones: [sesion(3)] }), nada = estadoInicial();
  const base = (d, rev = 3) => ({ rev, huella: huella(paraCopia(d)) });
  const que = (local, remoto, b, rev = 4) => decidir({ local: lado(local), remoto: remoto && lado(remoto), base: b, rev }).accion;
  assert.equal(que(nada, dos, {}), 'bajar');
  assert.equal(que(nada, dos, base(dos, 4)), 'bajar'); // aunque nadie más haya cambiado la nube
  assert.equal(que(uno, null, {}, 0), 'subir');
  assert.equal(que(nada, null, {}, 0), 'nada');
  assert.equal(que(uno, nada, {}), 'subir');
  assert.equal(que(dos, uno, {}), 'subir');
  assert.equal(que(uno, dos, {}), 'bajar');
  assert.equal(que(uno, uno, {}), 'nada');
  assert.equal(que(uno, dos, base(uno)), 'bajar'); // aquí no cambió nada
  assert.equal(que(uno, dos, base(dos, 4)), 'subir'); // borré un entreno aquí: no resucita
  assert.equal(que(dos, dos, base(dos, 4)), 'nada');
  const choque = decidir({ local: lado(uno, 10), remoto: lado(tres, 20), base: {}, rev: 4 });
  assert.equal(choque.accion, 'unir');
  assert.equal(choque.datos.sesiones.length, 2);
});

/* ---------- El teléfono, con y sin conexión ---------- */
test('en el teléfono: sin conexión no cambia nada ni molesta; al volver se copia', async (t) => {
  const guardado = new Map([['palanca.v1', JSON.stringify({ ...estado({ sesiones: [sesion(1)] }), codigo: 'secreto' })], ['palanca.cuenta', JSON.stringify({ disponible: true, sesion: true })]]);
  const nodo = new Proxy(function () {}, { get: (_, k) => (k === 'dataset' || k === 'style' ? {} : k === 'querySelector' || k === 'getElementById' ? () => nodo : typeof k === 'symbol' ? undefined : () => nodo) });
  const antes = { localStorage: globalThis.localStorage, document: globalThis.document, window: globalThis.window, matchMedia: globalThis.matchMedia };
  t.after(() => Object.assign(globalThis, antes));
  globalThis.localStorage = { getItem: (k) => guardado.get(k) ?? null, setItem: (k, v) => guardado.set(k, String(v)), removeItem: (k) => guardado.delete(k) };
  globalThis.matchMedia = () => ({ matches: true, addEventListener() {} });
  globalThis.window = globalThis;
  globalThis.addEventListener ||= () => {};
  globalThis.document = { baseURI: `${ORIGEN}/`, querySelector: () => nodo, querySelectorAll: () => [], addEventListener() {}, dispatchEvent() {}, createElement: () => nodo, documentElement: nodo, body: nodo, visibilityState: 'visible' };
  let red = false, subido;
  t.mock.method(console, 'warn', () => {});
  t.mock.method(globalThis, 'fetch', async (u, o) => {
    if (!red) throw new TypeError('sin red');
    if (o.method === 'PUT') { subido = JSON.parse(o.body); return Response.json({ rev: 1, fecha: 9 }); }
    return Response.json(String(u).includes('meta') ? { rev: 0, versiones: [] } : { rev: 0, datos: null });
  });
  const { sincronizar, consultar } = await import('../public/nucleo/cuenta.js');
  await consultar();
  await sincronizar();
  assert.equal(JSON.parse(guardado.get('palanca.cuenta')).sesion, true); // sigue adentro
  assert.equal(subido, undefined);
  red = true;
  await sincronizar();
  assert.equal(subido.base, 0);
  assert.equal(subido.datos.sesiones.length, 1);
  assert.equal(subido.datos.codigo, undefined);
  assert.equal(JSON.parse(guardado.get('palanca.cuenta')).rev, 1);
});

/* ---------- Volver a la app instalada con un número ---------- */
const leerNumero = async (r) => /id="numero"[^>]*>(\d{6})</.exec(await r.text())?.[1];
const otroNumero = (n) => String((Number(n) + 1) % 1e6).padStart(6, '0');

test('canje: sin la cookie no hay sesión ni dueño, solo un número en una página sin scripts', async (t) => {
  conGoogle(t);
  const { mapa, entrar } = entorno();
  const e = await entrar({ sinCookie: true });
  assert.equal(e.respuesta.status, 200);
  assert.equal(e.sesion, undefined);
  assert.equal(mapa.get('dueno'), undefined);
  assert.equal(mapa.get('sesiones'), undefined);
  const h = e.respuesta.headers;
  assert.match(h.get('content-type'), /text\/html/);
  assert.equal(h.get('cache-control'), 'no-store');
  assert.match(h.get('content-security-policy'), /default-src 'none'.*frame-ancestors 'none'/);
  assert.doesNotMatch(h.get('content-security-policy'), /unsafe|script-src/);
  const html = await e.respuesta.text(), numero = /id="numero"[^>]*>(\d{6})</.exec(html)[1];
  assert.doesNotMatch(html, /<script/i);
  assert.match(html, /Vuelve a Palanca y escribe este número/);
  assert.match(html, /No se lo des a nadie\. Si no estabas entrando a Palanca, cierra esta página/);
  assert.ok(!JSON.stringify([...mapa]).includes(numero)); // solo el hash
  assert.ok(!JSON.stringify([...mapa]).includes(e.canje));
  assert.equal((await e.volver()).headers.get('location'), '/?cuenta=vencido'); // state de un solo uso
});

test('canje: con el número correcto da la sesión en ese navegador, una sola vez', async (t) => {
  conGoogle(t);
  const { mapa, pedir, entrar, galletas, cookieDe } = entorno();
  const e = await entrar({ sinCookie: true }), numero = await leerNumero(e.respuesta);
  const canjear = (cuerpo, op) => pedir('cuenta/canjear', { cuerpo, ...op });
  assert.equal((await canjear({ canje: e.canje, numero }, { origen: 'https://evil.example' })).status, 403);
  assert.equal((await canjear({ canje: 'inventado', numero })).status, 410);
  const mal = await canjear({ canje: e.canje, numero: otroNumero(numero) });
  assert.equal(mal.status, 403);
  assert.equal(mal.headers.get('set-cookie'), null);
  const bien = await canjear({ canje: e.canje, numero });
  assert.equal(bien.status, 200);
  const sesion = galletas(bien)['__Host-sesion'];
  assert.match(sesion, /HttpOnly; Secure; SameSite=Lax$/);
  assert.equal(mapa.get('dueno').sub, '111');
  assert.equal((await pedir('estado', { cookie: cookieDe(sesion) })).status, 200);
  assert.equal((await canjear({ canje: e.canje, numero })).status, 410);
});

test('canje: el sexto intento muere aunque el número sea el bueno, y vence a los 5 minutos', async (t) => {
  conGoogle(t);
  const { pedir, entrar } = entorno();
  const e = await entrar({ sinCookie: true }), numero = await leerNumero(e.respuesta);
  const canjear = async (canje, n) => (await pedir('cuenta/canjear', { cuerpo: { canje, numero: n } })).status;
  for (let i = 0; i < 5; i++) assert.equal(await canjear(e.canje, otroNumero(numero)), i < 4 ? 403 : 410);
  assert.equal(await canjear(e.canje, numero), 410);

  const f = await entrar({ sinCookie: true }), n2 = await leerNumero(f.respuesta);
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() + 5 * 60e3 + 1000 });
  assert.equal(await canjear(f.canje, n2), 410);
});

test('canje: otra persona también entra con su número, a su propio espacio', async (t) => {
  conGoogle(t);
  const { pedir, entrar, galletas, cookieDe, casas } = entorno();
  await entrar();
  const e = await entrar({ sub: '222', codigo: '', cambio: { email: 'ana@example.com' }, sinCookie: true });
  const numero = /id="numero">(\d{6})</.exec(await e.respuesta.text())[1];
  const r = await pedir('cuenta/canjear', { cuerpo: { canje: e.canje, numero } });
  assert.equal((await (await pedir('cuenta', { cookie: cookieDe(galletas(r)['__Host-sesion']) })).json()).correo, 'ana@example.com');
  assert.equal(casas.size, 2);
});

/* ---------- Límites del servidor ---------- */
// Un cuerpo por trozos, sin content-length: cuenta cuántos se llegaron a leer
const chorro = (trozo) => {
  let n = 0;
  const cuerpo = new ReadableStream({ pull(c) { if (++n > 200) c.close(); else c.enqueue(new Uint8Array(trozo).fill(97)); } }, { highWaterMark: 0 });
  return { cuerpo, leidos: () => n };
};

test('tope de cuerpo: cada ruta corta a medio camino con 413', async (t) => {
  conGoogle(t);
  const { env, pedir, sesionNueva } = entorno();
  const cookie = await sesionNueva();
  for (const [ruta, tope, op] of [
    ['cuenta/entrar', 2000, {}],
    ['cuenta/vuelta', 10000, { tipo: 'application/x-www-form-urlencoded' }],
    ['cuenta/canjear', 1000, {}],
    ['copia', 6e6, { metodo: 'PUT', cookie }],
    ['coach', 3e5, { codigo: 'prueba' }],
    ['ajustar', 3e5, { codigo: 'prueba' }],
    ['escaneo', 9e6, { codigo: 'prueba' }],
    ['comida', 9e6, { codigo: 'prueba' }],
  ]) {
    const trozo = Math.ceil(tope / 10), c = chorro(trozo);
    const r = await pedir(ruta, { metodo: 'POST', ...op, cuerpo: c.cuerpo });
    assert.equal(r.status, 413, ruta);
    assert.ok(c.leidos() <= 13, `${ruta}: leyó ${c.leidos()} trozos`);
  }
  assert.ok(env);
});

test('cualquiera entra sin código y cada persona ve solo lo suyo; la principal conserva su espacio', async (t) => {
  conGoogle(t);
  const { pedir, entrar, sesionNueva, cookieDe, mapa, casas } = entorno();
  const diego = await sesionNueva(), subir = (cookie, n) => pedir('copia', { metodo: 'PUT', cuerpo: { base: 0, datos: DATOS(n) }, cookie });
  const e = await entrar({ sub: '222', codigo: '', cambio: { email: 'ana@example.com' } }), ana = cookieDe(e.sesion);
  assert.equal(e.resultado, '/?cuenta=entraste');
  assert.deepEqual([(await subir(diego, 3)).status, (await subir(ana, 1)).status], [200, 200]);
  const ver = async (cookie) => (await (await pedir('copia', { cookie })).json()).datos.sesiones.length;
  assert.deepEqual([await ver(diego), await ver(ana)], [3, 1]);
  assert.equal(mapa.get('dueno').sub, '111');
  assert.deepEqual(await (await pedir('cuenta', { cookie: ana })).json(), { disponible: true, vinculada: true, sesion: true, correo: 'ana@example.com', ia: false });
  // Con el id de otra persona pero sin su secreto no se entra
  const id = ana.split('=')[1].split('.')[0];
  for (const falsa of [`${id}.${'a'.repeat(43)}`, ana.split('.')[1], `${'b'.repeat(43)}.${ana.split('.')[1]}`]) assert.equal((await pedir('copia', { cookie: `__Host-sesion=${falsa}` })).status, 401);
  // Borrar o salir no toca a la otra
  await pedir('copia', { metodo: 'DELETE', cuerpo: {}, cookie: ana });
  await pedir('cuenta/salir', { cuerpo: {}, cookie: ana });
  assert.equal((await pedir('copia', { cookie: ana })).status, 401);
  assert.equal(await ver(diego), 3);
  // La misma persona vuelve al mismo espacio
  await entrar({ sub: '222', codigo: '' });
  assert.equal([...casas.values()].filter((c) => c.mapa.has('dueno')).length, 2);
});

test('sin código ni cuenta principal, la primera persona tampoco se queda con la IA', async (t) => {
  conGoogle(t);
  const { pedir, entrar, cookieDe, mapa } = entorno();
  const cookie = cookieDe((await entrar({ codigo: '' })).sesion);
  assert.equal(mapa.get('dueno'), undefined);
  assert.equal((await (await pedir('cuenta', { cookie })).json()).ia, false);
});

test('IA: las demás cuentas necesitan el código, y no pierden la sesión por no tenerlo', async (t) => {
  conGoogle(t);
  const { pedir, entrar, sesionNueva, cookieDe } = entorno();
  const diego = await sesionNueva(), ana = cookieDe((await entrar({ sub: '222', codigo: '' })).sesion);
  assert.equal((await pedir('estado', { cookie: diego })).status, 200);
  for (const ruta of ['coach', 'ajustar', 'escaneo', 'comida']) assert.equal((await pedir(ruta, { cuerpo: {}, cookie: ana })).status, 403, ruta);
  assert.equal((await pedir('estado', { cookie: ana })).status, 403);
  const malo = await pedir('estado', { cookie: ana, codigo: 'malo' });
  assert.deepEqual([malo.status, (await malo.json()).error], [403, 'El código de acceso no coincide.']);
  assert.equal((await pedir('estado', { cookie: ana, codigo: 'prueba' })).status, 200);
});

test('notificaciones: cada cuenta va a su propio objeto, y sin sesión no hay', async (t) => {
  conGoogle(t);
  const { env, pedir, entrar, sesionNueva, cookieDe } = entorno(), nombres = [];
  env.AVISOS = { idFromName: (n) => n, get: (n) => ({ fetch: async () => { nombres.push(n); return Response.json({}); } }) };
  await pedir('avisos', { cookie: await sesionNueva() });
  await pedir('avisos', { cookie: cookieDe((await entrar({ sub: '222', codigo: '' })).sesion), codigo: 'prueba' });
  assert.equal((await pedir('avisos', { codigo: 'prueba' })).status, 403);
  assert.equal(nombres.length, 2);
  assert.equal(nombres[0], 'yo');
  assert.match(nombres[1], /^u:[\w-]{43}$/);
});

test('enlazar: el código escrito manda sobre uno viejo guardado', async () => {
  const { pedir } = entorno();
  assert.equal((await pedir('cuenta/entrar', { cuerpo: { codigo: 'prueba' }, codigo: 'viejo' })).status, 200);
});

test('muchas peticiones ajenas no desalojan el intento de Diego', async (t) => {
  conGoogle(t);
  const { pedir, sesionNueva, galletas, cookieDe } = entorno();
  await sesionNueva();
  const r = await pedir('cuenta/entrar', { cuerpo: {}, ip: '1.1.1.1' }), url = new URL((await r.json()).url);
  for (let i = 0; i < 60; i++) await pedir('cuenta/entrar', { cuerpo: {}, ip: '6.6.6.6' });
  const forma = new URLSearchParams({ state: url.searchParams.get('state'), id_token: await token({ nonce: url.searchParams.get('nonce') }) });
  const v = await pedir('cuenta/vuelta', { cuerpo: forma.toString(), tipo: 'application/x-www-form-urlencoded', cookie: cookieDe(galletas(r)['__Host-flujo']), ip: '1.1.1.1' });
  assert.equal(v.headers.get('location'), '/?cuenta=entraste');
});

test('copia: el modificado nunca pasa del reloj del servidor ni queda en 0', async (t) => {
  conGoogle(t);
  const { pedir, sesionNueva } = entorno();
  const cookie = await sesionNueva();
  const subir = async (base, modificado) => (await pedir('copia', { metodo: 'PUT', cuerpo: { base, datos: DATOS(base + 1), modificado }, cookie })).json();
  const leido = async () => (await (await pedir('copia', { cookie })).json()).modificado;
  await subir(0, Date.now() + 864e5);
  assert.ok((await leido()) <= Date.now());
  await subir(1, undefined);
  assert.ok((await leido()) > Date.now() - 60e3);
  assert.ok((await (await pedir('copia?meta=1', { cookie })).json()).ahora <= Date.now());
});

test('copia: borrar deja una marca y solo una subida pedida a mano la vuelve a llenar', async (t) => {
  conGoogle(t);
  const { pedir, sesionNueva } = entorno();
  const cookie = await sesionNueva();
  const subir = (cuerpo) => pedir('copia', { metodo: 'PUT', cuerpo: { datos: DATOS(), ...cuerpo }, cookie });
  await subir({ base: 0 });
  await pedir('copia', { metodo: 'DELETE', cuerpo: {}, cookie });
  const meta = async () => (await pedir('copia?meta=1', { cookie })).json();
  assert.equal((await meta()).borrada, 2);
  const sola = await subir({ base: 2 });
  assert.equal(sola.status, 409);
  assert.equal((await sola.json()).borrada, 2);
  assert.equal((await subir({ base: 2, explicita: true })).status, 200);
  assert.equal((await meta()).borrada, 2); // la marca queda para los demás teléfonos
  assert.equal((await subir({ base: 3 })).status, 200);
});

test('copia: un PUT lento no pisa al que entró mientras llegaba su cuerpo', async (t) => {
  conGoogle(t);
  const { pedir, sesionNueva } = entorno();
  const cookie = await sesionNueva();
  let soltar;
  const espera = new Promise((r) => { soltar = r; });
  const lento = new ReadableStream({ async start(c) { await espera; c.enqueue(new TextEncoder().encode(JSON.stringify({ base: 1, datos: DATOS(1) }))); c.close(); } });
  const primero = pedir('copia', { metodo: 'PUT', cuerpo: lento, cookie });
  await new Promise((r) => setTimeout(r, 30));
  assert.equal((await pedir('copia', { metodo: 'PUT', cuerpo: { base: 0, datos: DATOS(3) }, cookie })).status, 200);
  soltar();
  assert.equal((await primero).status, 200);
  const meta = await (await pedir('copia?meta=1', { cookie })).json();
  assert.deepEqual(meta.versiones.map((v) => [v.rev, v.sesiones]), [[2, 1], [1, 3]]);
  assert.equal(meta.rev, 2);
});

/* ---------- Unión de tres vías ---------- */
test('unir: con el índice de lo sincronizado, gana quien cambió y lo borrado no vuelve', () => {
  const base = paraCopia(estado({ sesiones: [sesion(1), sesion(2), sesion(3)], niveles: { flexion: 2, remo: 1 }, retos: { r1: { dias: ['a'] } }, programa: { id: 'p', hechas: 1 }, hoy: { dia: 'x' }, favoritos: ['dom'], agua: { d1: 500, d2: 250 } }));
  const antes = indice(base);
  const a = { ...structuredClone(base), sesiones: [sesion(1), sesion(3, { min: 40 })], niveles: { flexion: 3, remo: 1 }, programa: null, hoy: null, favoritos: [], agua: { d1: 500 } };
  const b = { ...structuredClone(base), sesiones: [sesion(1), sesion(2), sesion(3), sesion(4)], niveles: { flexion: 2, remo: 2 }, retos: { r1: { dias: ['a', 'b'] } }, perfil: { nombre: 'Nuevo', dias: 5 } };
  for (const r of [unir(a, b, antes), unir(b, a, antes)]) { // el orden no importa si no cambiaron lo mismo
    assert.deepEqual(r.sesiones.map((s) => [new Date(s.fecha).getDate(), s.min]), [[1, undefined], [3, 40], [4, undefined]]);
    assert.deepEqual(r.niveles, { flexion: 3, remo: 2 });
    assert.deepEqual(r.retos.r1.dias, ['a', 'b']);
    assert.deepEqual([r.programa, r.hoy, r.favoritos, r.agua, r.perfil.nombre], [null, null, [], { d1: 500 }, 'Nuevo']);
  }
  // Si los dos cambiaron lo mismo, el primero (el más nuevo), también cuando lo dejó vacío
  assert.equal(unir({ ...base, programa: null }, { ...base, programa: { id: 'q' } }, antes).programa, null);
  // Borrado en un lado pero cambiado en el otro: se queda
  assert.equal(unir({ ...base, sesiones: [] }, { ...base, sesiones: [sesion(2, { min: 9 })] }, antes).sesiones.length, 1);
});

test('decidir: si solo cambiaron ajustes en un lado y un entreno en el otro, se unen', () => {
  const base = estado({ sesiones: [sesion(1)] }), antes = { rev: 3, huella: huella(paraCopia(base)), indice: indice(paraCopia(base)) };
  const local = { ...base, sesiones: [sesion(1), sesion(2)] }, remoto = { ...base, favoritos: ['dom'], chat: [{ id: 'm' }] };
  const d = decidir({ local: lado(local, 50), remoto: lado(remoto, 10), base: antes, rev: 4 });
  assert.equal(d.accion, 'unir');
  assert.deepEqual([d.datos.sesiones.length, d.datos.favoritos, d.datos.chat.length], [2, ['dom'], 1]);
});

test('la sesión se alarga sola con el uso, como mucho una vez al día', async (t) => {
  conGoogle(t);
  const e = entorno(), cookie = await e.sesionNueva();
  assert.equal((await e.pedir('cuenta', { cookie })).headers.get('set-cookie'), null, 'recién entrado no hace falta');
  const DIA = 86400e3, guardadas = e.mapa.get('sesiones'), [hash] = Object.keys(guardadas);
  e.mapa.set('sesiones', { [hash]: Date.now() + 20 * DIA });
  const r = await e.pedir('cuenta', { cookie });
  assert.equal((await r.json()).sesion, true);
  assert.match(r.headers.get('set-cookie'), /^__Host-sesion=[\w-]{43}; .*Max-Age=15552000; HttpOnly; Secure/);
  assert.equal(r.headers.get('set-cookie').split(';')[0], cookie);
  assert.ok(e.mapa.get('sesiones')[hash] > Date.now() + 179 * DIA);
  e.mapa.set('sesiones', { [hash]: Date.now() - 1 });
  const vencida = await e.pedir('cuenta', { cookie });
  assert.equal((await vencida.json()).sesion, false);
  assert.equal(vencida.headers.get('set-cookie'), null, 'una vencida no revive');
});

test('eliminar la cuenta borra todo lo de esa persona y nada de las demás', async (t) => {
  conGoogle(t);
  const { env, pedir, entrar, sesionNueva, cookieDe, casas, mapa } = entorno(), avisos = [];
  env.AVISOS = { idFromName: (n) => n, get: (n) => ({ fetch: async (r) => { avisos.push([n, new URL(r.url).pathname]); return Response.json({}); } }) };
  const diego = await sesionNueva(), ana = cookieDe((await entrar({ sub: '222', codigo: '' })).sesion);
  for (const cookie of [diego, ana]) await pedir('copia', { metodo: 'PUT', cuerpo: { base: 0, datos: DATOS(2) }, cookie });
  const borrar = (op) => pedir('cuenta', { metodo: 'DELETE', cuerpo: {}, ...op });
  assert.equal((await borrar({ cookie: ana, origen: 'https://evil.example' })).status, 403);
  assert.equal((await borrar({})).status, 401);
  assert.equal(avisos.length, 0);
  assert.match((await borrar({ cookie: ana })).headers.get('set-cookie'), /Max-Age=0/);
  const suya = [...casas.keys()].find((n) => n !== 'yo');
  assert.equal(casas.get(suya).mapa.size, 0);
  assert.deepEqual(avisos, [[suya, '/_borrar']]);
  assert.equal((await pedir('copia', { cookie: ana })).status, 401);
  assert.equal((await pedir('copia', { cookie: diego })).status, 200);
  assert.equal((await borrar({ cookie: diego })).status, 200);
  assert.ok(![...mapa.keys()].some((k) => k.startsWith('copia:') || k === 'dueno'));
});
