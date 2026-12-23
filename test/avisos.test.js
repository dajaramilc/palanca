// Notificaciones: próxima alarma, las tres reglas, cifrado (RFC 8291), firma VAPID, endpoints y el Durable Object
import test from 'node:test';
import assert from 'node:assert/strict';
import { Avisos, aB64, deB64, instante, fechaEn, debeAvisar, vencidos, proximaAlarma, turnos, diasEn, callado, celebracion, mensaje, endpointValido, revisar, cifrar, crearClaves, firmarVapid } from '../src/avisos.js';
import worker from '../src/worker.js';
import { FRASES, HITOS, elegir, grupoDe, rellenar } from '../src/frases.js';
import { estadoAvisos, preferenciasIniciales } from '../public/logica/avisos.js';
import { estadoInicial, rachaDias } from '../public/logica/logica.js';

const BOGOTA = 'America/Bogota', MADRID = 'Europe/Madrid', NUEVA_YORK = 'America/New_York';
const utc = (t) => new Date(t).toISOString().slice(0, 16);
const prefs = (cambio = {}) => ({ nivel: 'sin', entreno: { on: true, dias: [0, 2, 4], hora: '18:30' }, racha: { on: true }, comida: { on: false, hora: '20:30' }, ...cambio });
const sinNada = { activa: null, racha: 0, tope: 0, limite: null, pausa: null, comida: null };
const CON_RACHA = { ...sinNada, activa: '2026-12-19', racha: 6, tope: 8, limite: '2026-12-22' };
// El 22 de diciembre de 2026 es martes
const datos = (cambio = {}) => ({ preferencias: prefs(), zona: BOGOTA, estado: sinNada, enviados: {}, desde: 0, ...cambio });
const bogota = (fecha, hora) => Date.parse(`${fecha}T${hora}:00-05:00`);

/* ---------- Zonas y cambio de hora ---------- */
test('instante: hora de pared en la zona del teléfono', () => {
  assert.equal(utc(instante('2026-12-22', '18:30', BOGOTA)), '2026-12-22T23:30');
  assert.equal(utc(instante('2026-12-22', '18:30', MADRID)), '2026-12-22T17:30');
  assert.equal(utc(instante('2026-12-23', '00:15', 'Asia/Kolkata')), '2026-12-22T18:45');
  assert.equal(fechaEn(Date.parse('2026-12-23T03:00:00Z'), BOGOTA), '2026-12-22');
});

test('instante: con cambio de hora, la que no existe corre adelante y la repetida usa la primera', () => {
  assert.equal(utc(instante('2027-03-13', '18:30', NUEVA_YORK)), '2027-03-13T23:30');
  assert.equal(utc(instante('2027-03-14', '18:30', NUEVA_YORK)), '2027-03-14T22:30');
  assert.equal(utc(instante('2027-03-14', '02:30', NUEVA_YORK)), '2027-03-14T07:30'); // no existe: 3:30
  assert.equal(utc(instante('2027-11-07', '01:30', NUEVA_YORK)), '2027-11-07T05:30'); // dos veces: la primera
  assert.equal(utc(instante('2027-03-28', '20:00', MADRID)), '2027-03-28T18:00');
});

const siempre = prefs({ entreno: { on: true, dias: [0, 1, 2, 3, 4, 5, 6], hora: '18:30' } });
const horas = (fecha, d) => turnos(fecha, d).map((x) => `${x.id} ${new Date(x.t - 5 * 36e5).toISOString().slice(11, 16)}`);
const ids = (d, ahora) => vencidos(d, ahora).map((x) => x.id);

test('próxima alarma: el día y la hora elegidos, saltando lo ya enviado', () => {
  const martes = bogota('2026-12-22', '13:00');
  assert.equal(proximaAlarma(datos(), martes), bogota('2026-12-23', '18:30'));
  assert.equal(proximaAlarma(datos(), bogota('2026-12-23', '18:30')), bogota('2026-12-23', '20:30')); // 2 horas después
  assert.equal(proximaAlarma(datos({ enviados: { hora: '2026-12-23', despues: '2026-12-23' } }), martes), bogota('2026-12-25', '18:30'));
  assert.equal(proximaAlarma(datos({ preferencias: prefs({ comida: { on: true, hora: '20:30' } }) }), martes), bogota('2026-12-22', '20:30'));
  assert.equal(proximaAlarma(datos({ estado: CON_RACHA }), martes), bogota('2026-12-22', '20:00'));
  assert.equal(proximaAlarma(datos({ preferencias: prefs({ entreno: { on: false, dias: [1], hora: '18:30' } }) }), martes), null);
});

test('próxima alarma: sigue a la misma hora de pared después del cambio de hora', () => {
  const d = datos({ zona: NUEVA_YORK, preferencias: prefs({ nivel: 'tranquilo', entreno: { on: true, dias: [0, 1, 2, 3, 4, 5, 6], hora: '07:00' } }) });
  const sabado = instante('2027-03-13', '07:00', NUEVA_YORK);
  assert.equal(proximaAlarma(d, sabado) - sabado, 23 * 36e5);
});

/* ---------- Niveles de insistencia ---------- */
test('niveles: 1, 2 o 4 avisos, y en descanso con la racha a salvo ninguno', () => {
  const de = (nivel, fecha = '2026-12-22', entreno = siempre.entreno) => horas(fecha, datos({ estado: CON_RACHA, preferencias: prefs({ nivel, entreno }) }));
  assert.deepEqual(de('sin'), ['hora 18:30', 'riesgo 20:00', 'despues 20:30', 'ultima 21:30']);
  assert.deepEqual(de('firme'), ['hora 18:30', 'riesgo 20:00']);
  assert.deepEqual(de('tranquilo'), ['riesgo 20:00']);
  assert.deepEqual(de('sin', '2026-12-21'), ['hora 18:30', 'despues 20:30']); // la racha aún no se pierde
  assert.deepEqual(de('tranquilo', '2026-12-21'), ['hora 18:30']);
  const descanso = { on: true, dias: [4], hora: '18:30' };
  assert.deepEqual(de('sin', '2026-12-21', descanso), []);
  assert.deepEqual(de('sin', '2026-12-22', descanso), ['riesgo 20:00', 'ultima 21:30']);
  assert.deepEqual(de('firme', '2026-12-22', descanso), ['riesgo 20:00', 'ultima 21:30']);
  // Dos casi a la misma hora: queda el de la racha
  assert.deepEqual(de('sin', '2026-12-22', { ...siempre.entreno, hora: '19:45' }), ['riesgo 20:00', 'ultima 21:30']);
});

test('niveles: no se pasa del máximo del día aunque cambies las horas', () => {
  const ahora = bogota('2026-12-23', '18:30');
  for (const [nivel, maximo] of [['tranquilo', 1], ['firme', 2], ['sin', 4]]) {
    const d = (n) => datos({ preferencias: prefs({ nivel }), desde: ahora - 60e3, enviados: { cuenta: ['2026-12-23', n] } });
    assert.equal(ids(d(maximo - 1), ahora).length, 1, nivel);
    assert.equal(ids(d(maximo), ahora).length, 0, nivel);
  }
  // Si se juntaron varios por un atraso, solo sale el último
  assert.deepEqual(ids(datos({ desde: ahora - 60e3 }), bogota('2026-12-23', '21:00')), ['despues']);
});

test('silencio de 22:00 a 7:00', () => {
  const tarde = datos({ preferencias: prefs({ entreno: { on: true, dias: [2], hora: '21:00' }, comida: { on: true, hora: '23:30' } }) });
  assert.deepEqual(horas('2026-12-23', tarde), ['hora 21:00', 'comida 21:59']); // «2 horas después» caería a las 23:00
  assert.deepEqual(horas('2026-12-23', datos({ preferencias: prefs({ entreno: { on: true, dias: [2], hora: '05:00' } }) })), ['hora 07:00', 'despues 09:00']);
  assert.ok(callado(bogota('2026-12-23', '22:00'), BOGOTA));
  assert.ok(callado(bogota('2026-12-23', '06:59'), BOGOTA));
  assert.ok(!callado(bogota('2026-12-23', '07:00'), BOGOTA));
  assert.deepEqual(ids({ ...tarde, desde: bogota('2026-12-23', '21:00') - 60e3 }, bogota('2026-12-23', '22:05')), []); // atrasado y de noche: no sale
});

test('racha rota: un aviso a la mañana siguiente, otro a los 3 días y silencio', () => {
  const d = datos({ estado: CON_RACHA, preferencias: siempre });
  assert.deepEqual(['23', '24', '25', '26', '30'].map((x) => horas(`2026-12-${x}`, d)), [['perdida 09:00'], [], ['perdida 09:00'], [], []]);
  assert.equal(proximaAlarma(d, bogota('2026-12-22', '22:00')), bogota('2026-12-23', '09:00'));
  assert.equal(proximaAlarma(d, bogota('2026-12-23', '09:00')), bogota('2026-12-25', '09:00'));
  assert.equal(proximaAlarma(d, bogota('2026-12-25', '09:00')), null);
});

/* ---------- Se calla ---------- */
test('se calla al entrenar y en pausa; la comida, si ya la anotaste', () => {
  const ahora = bogota('2026-12-23', '18:30'), d = datos({ desde: ahora - 36e5 });
  assert.deepEqual(ids(d, ahora), ['hora']);
  assert.deepEqual(ids({ ...d, estado: { ...sinNada, activa: '2026-12-23' } }, ahora), []);
  assert.deepEqual(ids({ ...d, estado: { ...sinNada, pausa: '2026-12-30' } }, ahora), []);
  assert.equal(ids({ ...d, estado: { ...sinNada, pausa: '2026-12-22' } }, ahora).length, 1); // la pausa ya terminó
  assert.deepEqual(ids({ ...d, enviados: { hora: '2026-12-23' } }, ahora), []); // sin duplicados
  assert.deepEqual(ids({ ...d, desde: ahora }, ahora), []);
  assert.equal(debeAvisar('comida', '2026-12-22', { ...sinNada, comida: '2026-12-22' }), false);
  assert.equal(debeAvisar('comida', '2026-12-22', { ...sinNada, activa: '2026-12-22' }), true);
  assert.deepEqual([preferenciasIniciales(3).nivel, preferenciasIniciales(3).comida.on], ['sin', false]);
});

test('después de entrenar: el hito cruzado, o un cierre solo si ya se había insistido', () => {
  const ahora = bogota('2026-12-23', '19:00');
  const antes = datos({ estado: { ...sinNada, activa: '2026-12-21', racha: 6 } });
  const despues = (racha, enviados = {}) => datos({ estado: { ...sinNada, activa: '2026-12-23', racha }, enviados });
  assert.deepEqual(celebracion(antes, despues(8), ahora), { tipo: 'hito', grupo: 7 });
  const sinHito = datos({ estado: { ...sinNada, activa: '2026-12-21', racha: 8 } });
  assert.equal(celebracion(sinHito, despues(10), ahora), null);
  assert.deepEqual(celebracion(sinHito, despues(10, { cuenta: ['2026-12-23', 1] }), ahora), { tipo: 'tras' });
  assert.equal(celebracion(antes, despues(8, { tras: '2026-12-23' }), ahora), null);
  assert.equal(celebracion(despues(8), despues(8), ahora), null);
  assert.equal(celebracion(undefined, despues(8), ahora), null);
  assert.equal(celebracion(antes, despues(8), bogota('2026-12-23', '22:30')), null);
});

/* ---------- Frases ---------- */
test('frases: al menos 60, con el número real, dentro del largo y sin huecos ni temas vetados', () => {
  let total = 0;
  for (const [tipo, grupos] of Object.entries(FRASES)) for (const [grupo, lista] of Object.entries(grupos)) for (const par of lista) {
    total++;
    assert.match(par.join(' '), /\{(n|dias)\}/, `${tipo} ${grupo}: ${par[0]} no dice los días`);
    for (const n of [Number(grupo), Number(grupo) + 1, 4000]) {
      const [titulo, cuerpo] = par.map((x) => rellenar(x, n, 2)), texto = `${titulo} ${cuerpo}`;
      assert.ok(titulo.length <= 40, `título largo (${titulo.length}): ${titulo}`);
      assert.ok(cuerpo.length <= 110, `cuerpo largo (${cuerpo.length}): ${cuerpo}`);
      assert.doesNotMatch(texto, /[{}]|undefined|NaN/, texto);
      assert.doesNotMatch(texto, /\b(tus|son|van|los|las) 1\b|\b1 días/i, texto);
      assert.doesNotMatch(texto, /—|\p{Extended_Pictographic}|peso|kilo|cuerpo|gord|flac|múscul|barriga|dolor|duela|lesion|enferm|fiebre|idiota|inútil|cobarde/iu, texto);
    }
  }
  assert.ok(total >= 60, `solo hay ${total}`);
  assert.deepEqual(Object.keys(FRASES.hito).map(Number), HITOS);
  for (const tipo of ['entreno', 'insistencia']) assert.deepEqual(Object.keys(FRASES[tipo]), ['0', '1', '7', '30', '100']);
  assert.deepEqual([0, 1, 6, 7, 29, 30, 99, 100, 500].map((n) => grupoDe('entreno', n)), [0, 1, 1, 7, 7, 30, 30, 100, 100]);
  assert.equal(rellenar('{dias} · {n} · {horas}', 1, 4), '1 día · 1 · 4 horas');
});

test('frases: no se repite ninguna hasta usar las demás del grupo', () => {
  const usadas = {}, total = FRASES.entreno[7].length, salieron = [];
  for (let i = 0; i < total * 3; i++) salieron.push(elegir('entreno', 7, usadas)[0]);
  for (let i = 0; i < 3; i++) assert.equal(new Set(salieron.slice(i * total, (i + 1) * total)).size, total);
  for (let i = 1; i < salieron.length; i++) assert.notEqual(salieron[i], salieron[i - 1]);
});

test('el número de días es el que se ve en la app, y la última llamada dice las horas que quedan', () => {
  assert.deepEqual(['19', '20', '21', '22', '23'].map((x) => diasEn(CON_RACHA, `2026-12-${x}`)), [6, 6, 7, 8, 0]);
  const aviso = mensaje('ultima', 8, {}, { horas: 2, azar: () => 0 });
  assert.match(`${aviso.titulo} ${aviso.cuerpo}`, /2 horas/);
  assert.equal(aviso.tag, 'palanca');
  assert.equal(mensaje('comida', 3, {}).tag, 'palanca-comida');
});

test('resumen del teléfono: solo fechas y racha, y el último día coincide con rachaDias()', () => {
  const t = (dia) => new Date(2026, 11, dia, 12).getTime();
  const e = { ...estadoInicial(), sesiones: [{ fecha: t(16), items: [] }, { fecha: t(19), items: [] }], comidas: [{ dia: '2026-12-20' }, { dia: '2026-12-28' }] };
  const r = estadoAvisos(e, t(21));
  assert.deepEqual(r, { activa: '2026-12-19', racha: 4, tope: 6, limite: '2026-12-22', pausa: null, comida: '2026-12-20' });
  for (const dia of [20, 21, 22, 23]) assert.equal(diasEn(r, `2026-12-${dia}`), rachaDias(e, t(dia)));
  const entrena = (dia) => rachaDias({ ...e, sesiones: [...e.sesiones, { fecha: t(dia), items: [] }] }, t(dia));
  assert.ok(entrena(22) > r.tope); // a tiempo: la racha sigue
  assert.equal(entrena(23), 1); // un día después ya se perdió
  const pausa = estadoAvisos({ ...e, pausas: [{ desde: t(20), hasta: t(23) }] }, t(21));
  assert.equal(pausa.limite, '2026-12-26');
  assert.equal(pausa.pausa, '2026-12-23');
  const abierta = estadoAvisos({ ...e, pausas: [{ desde: t(20), hasta: null }] }, t(21));
  assert.deepEqual([abierta.limite, abierta.pausa], [null, '9999-12-31']);
  assert.deepEqual(estadoAvisos(estadoInicial(), t(21)), sinNada);
});

/* ---------- Cifrado y firma ---------- */
// RFC 8291, apéndice A
const RFC = {
  texto: 'V2hlbiBJIGdyb3cgdXAsIEkgd2FudCB0byBiZSBhIHdhdGVybWVsb24',
  asPublica: 'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8',
  asPrivada: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw',
  uaPublica: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4',
  uaPrivada: 'q1dXpw3UpT5VOmu_cf_v6ih07Aems3njxI-JWgLcM94',
  salt: 'DGv6ra1nlYgDCS1FRnbzlw',
  auth: 'BTBZMqHH6r4Tts7J_aSIgg',
  salida: 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN',
};
const ECDH = { name: 'ECDH', namedCurve: 'P-256' };
const jwk = (publica, d) => ({ kty: 'EC', crv: 'P-256', x: aB64(deB64(publica).slice(1, 33)), y: aB64(deB64(publica).slice(33)), ...(d && { d }) });
const par = async (publica, privada) => ({
  publicKey: await crypto.subtle.importKey('jwk', jwk(publica), ECDH, true, []),
  privateKey: await crypto.subtle.importKey('jwk', jwk(publica, privada), ECDH, false, ['deriveBits']),
});
const hkdf = async (salt, ikm, info, n) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info: Buffer.from(info, 'latin1') }, await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']), n * 8));

// Lo que hace el teléfono al recibir
async function descifrar(cuerpo, privada, publica, auth) {
  const salt = cuerpo.slice(0, 16), largo = cuerpo[20], suya = cuerpo.slice(21, 21 + largo);
  const secreto = await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', suya, ECDH, false, []) }, (await par(publica, privada)).privateKey, 256);
  const info = Buffer.concat([Buffer.from('WebPush: info\0'), deB64(publica), suya]).toString('latin1');
  const ikm = await hkdf(deB64(auth), secreto, info, 32);
  const llave = await crypto.subtle.importKey('raw', await hkdf(salt, ikm, 'Content-Encoding: aes128gcm\0', 16), 'AES-GCM', false, ['decrypt']);
  const claro = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: await hkdf(salt, ikm, 'Content-Encoding: nonce\0', 12) }, llave, cuerpo.slice(21 + largo)));
  assert.equal(claro.at(-1), 2);
  return claro.slice(0, -1);
}

test('cifrado aes128gcm: sale igual que el ejemplo del RFC 8291 y se puede descifrar', async () => {
  const cuerpo = await cifrar({ p256dh: RFC.uaPublica, auth: RFC.auth }, deB64(RFC.texto), { salt: deB64(RFC.salt), par: await par(RFC.asPublica, RFC.asPrivada) });
  assert.equal(aB64(cuerpo), RFC.salida);
  assert.equal(Buffer.from(await descifrar(deB64(RFC.salida), RFC.uaPrivada, RFC.uaPublica, RFC.auth)).toString(), 'When I grow up, I want to be a watermelon');
  const nuevo = await cifrar({ p256dh: RFC.uaPublica, auth: RFC.auth }, new TextEncoder().encode('¿Qué comiste hoy?'));
  assert.equal(Buffer.from(await descifrar(nuevo, RFC.uaPrivada, RFC.uaPublica, RFC.auth)).toString(), '¿Qué comiste hoy?');
});

async function firmaValida(cabecera, publica) {
  const [, jwt, k] = cabecera.match(/^vapid t=([\w.-]+), k=([\w-]+)$/);
  const [h, c, f] = jwt.split('.');
  assert.equal(k, publica);
  const llave = await crypto.subtle.importKey('raw', deB64(publica), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  assert.ok(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, llave, deB64(f), new TextEncoder().encode(`${h}.${c}`)));
  return [h, c].map((x) => JSON.parse(Buffer.from(x, 'base64url')));
}

test('VAPID: firma ES256 que se verifica, con destino, vencimiento y contacto', async () => {
  const claves = await crearClaves(), ahora = Date.parse('2026-12-22T12:00:00Z');
  const [h, c] = await firmaValida(await firmarVapid('https://web.push.apple.com/abc', claves, ahora), claves.publica);
  assert.deepEqual(h, { typ: 'JWT', alg: 'ES256' });
  assert.equal(c.aud, 'https://web.push.apple.com');
  assert.equal(c.exp, ahora / 1000 + 43200);
  assert.match(c.sub, /^https:/);
});

/* ---------- Validación ---------- */
test('endpoints: solo https de servicios push conocidos', () => {
  for (const si of ['https://web.push.apple.com/QOa', 'https://api.push.apple.com/x', 'https://fcm.googleapis.com/fcm/send/x', 'https://updates.push.services.mozilla.com/wpush/v2/x', 'https://wns2-par02p.notify.windows.com/w/?token=x']) assert.ok(endpointValido(si), si);
  for (const no of ['http://web.push.apple.com/x', 'https://ejemplo.com/x', 'https://web.push.apple.com.ejemplo.com/x', 'https://ejemplo.com/.push.apple.com', 'https://malpush.apple.com/x', 'https://fcm.googleapis.com.evil.io/x', 'https://googleapis.com/x', 'https://u:c@fcm.googleapis.com/x', 'https://fcm.googleapis.com:8443/x', 'https://127.0.0.1/x', 'no es una url', '', null, `https://fcm.googleapis.com/${'a'.repeat(1000)}`]) assert.ok(!endpointValido(no), String(no));
});

const SUSCRIPCION = { endpoint: 'https://web.push.apple.com/abc', keys: { p256dh: RFC.uaPublica, auth: RFC.auth } };
const PEDIDO = { suscripcion: SUSCRIPCION, preferencias: prefs(), zona: BOGOTA, estado: sinNada };

test('revisar: rechaza lo raro y no guarda campos de más', () => {
  const r = revisar({ ...PEDIDO, nombre: 'Diego', estado: { ...sinNada, peso: 80 } });
  assert.deepEqual(Object.keys(r.estado), ['activa', 'racha', 'tope', 'limite', 'pausa', 'comida']);
  assert.equal(r.nombre, undefined);
  for (const malo of [
    { suscripcion: { ...SUSCRIPCION, endpoint: 'https://ejemplo.com/x' } },
    { suscripcion: { ...SUSCRIPCION, keys: { p256dh: 'abc', auth: RFC.auth } } },
    { preferencias: prefs({ entreno: { on: true, dias: [7], hora: '18:30' } }) },
    { preferencias: prefs({ comida: { on: true, hora: '25:00' } }) },
    { preferencias: prefs({ nivel: 'brutal' }) },
    { zona: 'Marte/Olimpo' },
    { estado: { ...sinNada, activa: 'ayer' } },
    { estado: { ...sinNada, racha: -1 } },
  ]) assert.throws(() => revisar({ ...PEDIDO, ...malo }), (e) => e.mostrar === 400, JSON.stringify(malo));
});

/* ---------- Durable Object y rutas ---------- */
function entorno() {
  const mapa = new Map();
  const almacen = {
    alarma: null,
    async get(k) { return structuredClone(mapa.get(k)); },
    async put(k, v) { mapa.set(k, structuredClone(v)); },
    async setAlarm(t) { almacen.alarma = t; },
    async deleteAlarm() { almacen.alarma = null; },
  };
  const objeto = new Avisos({ storage: almacen });
  const env = { CODIGO: 'prueba', AVISOS: { idFromName: (n) => n, get: () => objeto } };
  const pedir = async (ruta, cuerpo, codigo = 'prueba') => {
    const r = await worker.fetch(new Request(`https://x.test/api/${ruta}`, { method: cuerpo ? 'POST' : 'GET', headers: { 'x-codigo': codigo }, body: cuerpo && JSON.stringify(cuerpo) }), env);
    return { status: r.status, ...(await r.json()) };
  };
  return { almacen, mapa, objeto, pedir };
}

test('rutas: piden el código, guardan, envían la prueba y borran la suscripción vencida', async (t) => {
  let estado = 201;
  const enviados = [];
  t.mock.method(globalThis, 'fetch', async (url, o) => { enviados.push({ url, o }); return new Response(null, { status: estado }); });
  const { almacen, mapa, pedir } = entorno();
  assert.equal((await pedir('avisos', null, 'otro')).status, 401);
  const { clave } = await pedir('avisos');
  assert.equal(deB64(clave).length, 65);
  assert.equal((await pedir('avisos')).clave, clave); // no se regenera
  assert.equal((await pedir('avisos', { ...PEDIDO, zona: 'x' })).status, 400);
  assert.equal((await pedir('avisos', PEDIDO)).status, 200);
  assert.equal((await pedir('avisos', PEDIDO)).status, 200);
  assert.equal(mapa.get('suscripciones').length, 1);
  assert.ok(almacen.alarma > Date.now());

  assert.equal((await pedir('avisos-prueba', { endpoint: SUSCRIPCION.endpoint })).status, 200);
  const { url, o } = enviados.at(-1);
  assert.equal(url, SUSCRIPCION.endpoint);
  assert.equal(o.headers['content-encoding'], 'aes128gcm');
  assert.equal(o.redirect, 'manual');
  await firmaValida(o.headers.authorization, clave);
  const llegado = JSON.parse(Buffer.from(await descifrar(o.body, RFC.uaPrivada, RFC.uaPublica, RFC.auth)));
  assert.equal(llegado.tag, 'palanca');
  assert.ok(FRASES.entreno[0].some(([titulo]) => rellenar(titulo, 0) === llegado.titulo)); // frase de verdad, con la racha de hoy
  assert.equal(o.headers.topic, 'palanca');
  assert.ok((await pedir('avisos-vista', { zona: BOGOTA, estado: sinNada })).titulo);

  estado = 500;
  assert.equal((await pedir('avisos-prueba', { endpoint: SUSCRIPCION.endpoint })).status, 502);
  assert.equal(mapa.get('suscripciones').length, 1);
  estado = 410;
  assert.equal((await pedir('avisos-prueba', { endpoint: SUSCRIPCION.endpoint })).status, 410);
  assert.equal(mapa.get('suscripciones').length, 0);
  assert.equal((await pedir('avisos-prueba', { endpoint: SUSCRIPCION.endpoint })).status, 404);

  await pedir('avisos', PEDIDO);
  assert.equal((await pedir('avisos-quitar', { endpoint: SUSCRIPCION.endpoint })).status, 200);
  assert.equal(almacen.alarma, null);
  assert.equal((await pedir('avisos-quitar', { endpoint: 'https://ejemplo.com' })).status, 400);
  assert.equal((await pedir('avisos-otra', {})).status, 404);
});

test('alarma: envía una sola vez, reprograma aunque falle y sigue con las demás suscripciones', async (t) => {
  const lunes = bogota('2026-12-21', '12:00');
  t.mock.timers.enable({ apis: ['Date'], now: lunes });
  const urls = [];
  t.mock.method(globalThis, 'fetch', async (url) => {
    urls.push(url);
    if (url.includes('caido')) throw new Error('sin red');
    return new Response(null, { status: url.includes('viejo') ? 404 : 201 });
  });
  const { almacen, mapa, objeto, pedir } = entorno();
  for (const n of ['caido', 'viejo', 'bueno']) await pedir('avisos', { ...PEDIDO, suscripcion: { ...SUSCRIPCION, endpoint: `https://web.push.apple.com/${n}` } });
  assert.equal(almacen.alarma, bogota('2026-12-21', '18:30'));
  t.mock.timers.setTime(bogota('2026-12-21', '18:30'));
  await objeto.alarm();
  assert.equal(urls.length, 3);
  assert.equal(almacen.alarma, bogota('2026-12-21', '20:30')); // vuelve a insistir 2 horas después
  assert.deepEqual(mapa.get('suscripciones').map((s) => s.endpoint.split('/').at(-1)), ['caido', 'bueno']);
  await objeto.alarm(); // un reintento no duplica
  assert.equal(urls.length, 3);
  // Entrena: llega el cierre que reemplaza el aviso y ya no se insiste
  t.mock.timers.setTime(bogota('2026-12-21', '19:00'));
  await pedir('avisos', { ...PEDIDO, suscripcion: { ...SUSCRIPCION, endpoint: 'https://web.push.apple.com/bueno' }, estado: { ...sinNada, activa: '2026-12-21', racha: 1, tope: 3, limite: '2026-12-24' } });
  assert.equal(urls.length, 5); // caido y bueno reciben el cierre
  t.mock.timers.setTime(bogota('2026-12-21', '20:30'));
  await objeto.alarm();
  assert.equal(urls.length, 5);
});

/* ---------- Datos viejos, dos teléfonos y pausas ---------- */
const otroTelefono = { ...SUSCRIPCION, endpoint: 'https://web.push.apple.com/otro' };
const enviosA = (t) => { const urls = []; t.mock.method(globalThis, 'fetch', async (url) => { urls.push(url); return new Response(null, { status: 201 }); }); return urls; };

test('suscribir: lo pendiente se revisa con lo nuevo; ni aviso falso ni celebración detrás', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: bogota('2026-12-21', '12:00') });
  const urls = enviosA(t), { mapa, pedir } = entorno();
  await pedir('avisos', PEDIDO);
  t.mock.timers.setTime(bogota('2026-12-21', '18:45')); // la alarma de las 18:30 aún no corrió y ya entrenó
  await pedir('avisos', { ...PEDIDO, estado: { ...sinNada, activa: '2026-12-21', racha: 1, tope: 3, limite: '2026-12-24' } });
  assert.equal(urls.length, 0);
  assert.equal(mapa.get('datos').enviados.hora, undefined);
});

test('suscribir: sin entrenar, lo pendiente sale una vez', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: bogota('2026-12-21', '12:00') });
  const urls = enviosA(t), { pedir } = entorno();
  await pedir('avisos', PEDIDO);
  t.mock.timers.setTime(bogota('2026-12-21', '18:45'));
  await pedir('avisos', PEDIDO);
  await pedir('avisos', PEDIDO);
  assert.equal(urls.length, 1);
});

test('suscribir: con horas o zona nuevas no sale de golpe lo que ya pasó', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  const urls = enviosA(t), lunes = (hora) => prefs({ entreno: { on: true, dias: [0], hora } });
  for (const [antes, despues] of [
    [{ preferencias: lunes('18:30') }, { preferencias: lunes('12:30') }],
    [{ preferencias: lunes('10:30') }, { preferencias: lunes('10:30'), zona: 'America/Los_Angeles' }], // allá las 10:30 son las 13:30 de acá
  ]) {
    const { almacen, pedir } = entorno();
    t.mock.timers.setTime(bogota('2026-12-21', '12:00'));
    await pedir('avisos', { ...PEDIDO, ...antes });
    t.mock.timers.setTime(bogota('2026-12-21', '14:00'));
    await pedir('avisos', { ...PEDIDO, ...despues });
    assert.equal(urls.length, 0, JSON.stringify(despues));
    assert.ok(almacen.alarma > Date.now());
  }
});

const AL_DIA = { activa: '2026-12-21', racha: 5, tope: 7, limite: '2026-12-24', pausa: null, comida: '2026-12-21' };
const VIEJO = { activa: '2026-12-18', racha: 2, tope: 4, limite: '2026-12-21', pausa: null, comida: null };

test('un segundo teléfono con datos viejos no hace retroceder el estado; el mismo sí puede', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: bogota('2026-12-21', '12:00') });
  enviosA(t);
  const { mapa, pedir } = entorno(), estado = () => mapa.get('datos').estado;
  await pedir('avisos', { ...PEDIDO, estado: AL_DIA });
  await pedir('avisos', { ...PEDIDO, suscripcion: otroTelefono, estado: VIEJO });
  assert.deepEqual(estado(), AL_DIA);
  await pedir('avisos', { ...PEDIDO, suscripcion: otroTelefono, estado: VIEJO }); // insistir tampoco
  assert.deepEqual(estado(), AL_DIA);
  await pedir('avisos', { ...PEDIDO, estado: VIEJO }); // borró un entreno en el suyo
  assert.deepEqual(estado(), VIEJO);
  await pedir('avisos', { ...PEDIDO, suscripcion: otroTelefono, estado: AL_DIA }); // el otro con datos más nuevos
  assert.deepEqual(estado(), AL_DIA);
});

test('las pausas futuras silencian sin abrir la app; lo guardado antes sigue sirviendo', async (t) => {
  const t_ = (dia) => new Date(2026, 11, dia, 12).getTime();
  const e = { ...estadoInicial(), sesiones: [{ fecha: t_(19), items: [] }], pausas: [{ desde: t_(1), hasta: t_(2) }, { desde: t_(28), hasta: t_(30) }, { desde: t_(23), hasta: t_(24) }, { desde: t_(31), hasta: null }] };
  const r = estadoAvisos(e, t_(21));
  assert.deepEqual(r.pausas, [['2026-12-23', '2026-12-24'], ['2026-12-28', '2026-12-30'], ['2026-12-31', '9999-12-31']]);
  assert.equal(estadoAvisos({ ...e, pausas: Array.from({ length: 14 }, (_, i) => ({ desde: t_(22 + i), hasta: t_(22 + i) })) }, t_(21)).pausas.length, 10);
  for (const [fecha, avisa] of [['2026-12-22', true], ['2026-12-23', false], ['2026-12-24', false], ['2026-12-25', true], ['2027-03-01', false]]) {
    assert.equal(debeAvisar('entreno', fecha, r), avisa, fecha);
  }
  assert.equal(debeAvisar('comida', '2026-12-23', r), true);
  assert.equal(debeAvisar('entreno', '2026-12-23', sinNada), true); // formato anterior, sin «pausas»

  assert.deepEqual(revisar({ ...PEDIDO, estado: r }).estado.pausas, r.pausas);
  for (const pausas of ['no', [['2026-12-23']], [['2026-12-23', 'mañana']], [['2026-12-24', '2026-12-23']], Array(11).fill(['2026-12-23', '2026-12-23'])]) {
    assert.throws(() => revisar({ ...PEDIDO, estado: { ...sinNada, pausas } }), (x) => x.mostrar === 400, JSON.stringify(pausas));
  }
  // Un Durable Object con datos guardados antes del cambio sigue andando
  t.mock.timers.enable({ apis: ['Date'], now: bogota('2026-12-23', '18:30') });
  const urls = enviosA(t), { mapa, objeto, pedir } = entorno();
  await pedir('avisos', PEDIDO);
  mapa.set('datos', { preferencias: prefs(), zona: BOGOTA, estado: sinNada, enviados: {}, desde: bogota('2026-12-23', '18:00') });
  await objeto.alarm();
  assert.equal(urls.length, 1);
  await pedir('avisos', { ...PEDIDO, suscripcion: otroTelefono });
  assert.deepEqual(mapa.get('datos').estado, sinNada);
});
