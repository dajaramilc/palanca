// Notificaciones (Web Push): un solo Durable Object guarda las claves VAPID, las suscripciones y las preferencias,
// y se despierta con su alarma a la hora de cada aviso. Cifrado y firma con WebCrypto (RFC 8291, 8188 y 8292), sin librerías.
import { json, alto, leerTexto } from './comun.js';
import { HITOS, elegir, grupoDe, rellenar } from './frases.js';

export const NIVELES = ['tranquilo', 'firme', 'sin'];
const MAXIMO_DIA = { tranquilo: 1, firme: 2, sin: 4 };
const ATRASO_MAXIMO = 3 * 36e5; // un aviso más viejo que esto ya no sirve
const VIDA = 4 * 3600; // segundos que el servicio push lo guarda si el teléfono está apagado
const SUJETO = 'https://github.com/dajaramilc/palanca'; // contacto que pide VAPID
const MAXIMO_SUSCRIPCIONES = 5;

const texto = new TextEncoder();
export const aB64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const deB64 = (t) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const unir = (...partes) => new Uint8Array(partes.flatMap((p) => [...p]));

/* ---------- Fechas en la zona del teléfono ---------- */
const formatos = new Map();
function pared(t, zona) {
  if (!formatos.has(zona)) formatos.set(zona, new Intl.DateTimeFormat('en-US', { timeZone: zona, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }));
  const p = Object.fromEntries(formatos.get(zona).formatToParts(t).map((x) => [x.type, x.value]));
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
}
export const fechaEn = (t, zona) => new Date(pared(t, zona)).toISOString().slice(0, 10);
const sumarDias = (fecha, n) => new Date(Date.parse(`${fecha}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const diaSemana = (fecha) => (new Date(`${fecha}T12:00:00Z`).getUTCDay() + 6) % 7; // lunes es 0

// El momento exacto de una hora de pared. Si la hora no existe (se adelanta el reloj) corre hacia adelante; si se repite, la primera
export function instante(fecha, hora, zona) {
  const meta = Date.parse(`${fecha}T${hora}:00Z`);
  const opciones = [meta - 864e5, meta + 864e5].map((t) => meta - (pared(t, zona) - t));
  const validas = opciones.filter((t) => pared(t, zona) === meta);
  return validas.length ? Math.min(...validas) : Math.max(...opciones);
}

// Entre las 22:00 y las 7:00 no se envía nada. Una hora elegida ahí se corre a la primera o la última permitida
export const callado = (t, zona) => { const h = new Date(pared(t, zona)).getUTCHours(); return h >= 22 || h < 7; };
const permitida = (hora) => (hora < '07:00' ? '07:00' : hora >= '22:00' ? '21:59' : hora);

/* ---------- Qué toca y cuándo ---------- */
// Días de racha de ese día: los que muestra la app. Hoy no cuenta como descanso hasta que termina. Rota, cero
export function diasEn(e, fecha) {
  if (!e.activa || (e.limite && fecha > e.limite)) return 0;
  const pasados = Math.round((Date.parse(fecha) - Date.parse(e.activa)) / 864e5);
  return Math.min(e.tope, e.racha + Math.max(0, pasados - 1));
}

// Lo previsto para un día según la insistencia. Si ya entrenaste o hay pausa se revisa al enviar
export function turnos(fecha, { preferencias: p, estado: e, zona }) {
  const lista = [];
  const conRacha = e.racha > 0 && Boolean(e.limite);
  if (p.comida.on) lista.push({ id: 'comida', tipo: 'comida', t: instante(fecha, permitida(p.comida.hora), zona) });
  if (conRacha && fecha > e.limite) {
    // Racha rota: un aviso a la mañana siguiente y otro a los 3 días; después, silencio hasta que vuelvas
    if (p.racha.on && [1, 3].some((n) => fecha === sumarDias(e.limite, n))) lista.push({ id: 'perdida', tipo: 'perdida', t: instante(fecha, '09:00', zona) });
  } else {
    const entrena = p.entreno.on && p.entreno.dias.includes(diaSemana(fecha)), riesgo = p.racha.on && conRacha && fecha === e.limite;
    const aSuHora = instante(fecha, permitida(p.entreno.hora), zona);
    const hay = {
      hora: entrena && { tipo: 'entreno', t: aSuHora },
      despues: entrena && { tipo: 'insistencia', t: aSuHora + 2 * 36e5 },
      riesgo: riesgo && { tipo: 'riesgo', t: instante(fecha, '20:00', zona) },
      ultima: riesgo && { tipo: 'ultima', t: instante(fecha, '21:30', zona) },
    };
    const quiere = {
      sin: ['hora', 'despues', 'riesgo', 'ultima'],
      firme: !riesgo ? ['hora', 'despues'] : entrena ? ['hora', 'riesgo'] : ['riesgo', 'ultima'],
      tranquilo: [riesgo ? 'riesgo' : 'hora'],
    }[p.nivel];
    const puestos = [];
    // Si dos caen a menos de media hora, queda el de la racha
    for (const id of ['ultima', 'riesgo', 'hora', 'despues']) {
      if (quiere.includes(id) && hay[id] && !callado(hay[id].t, zona) && !puestos.some((x) => Math.abs(x.t - hay[id].t) < 18e5)) puestos.push({ id, ...hay[id] });
    }
    lista.push(...puestos);
  }
  return lista.filter((x) => !callado(x.t, zona)).sort((a, b) => a.t - b.t);
}

// Lo que se revisa a la hora de enviar: si ya lo hizo ese día, o está en pausa, no se molesta
export function debeAvisar(tipo, fecha, estado) {
  if (tipo === 'comida') return !(estado.comida >= fecha);
  return !(estado.activa >= fecha) && !(estado.pausa >= fecha) && !(estado.pausas || []).some(([desde, hasta]) => fecha >= desde && fecha <= hasta);
}

const enviadosHoy = (d, hoy) => (d.enviados.cuenta?.[0] === hoy ? d.enviados.cuenta[1] : 0);

// Los avisos cuya hora cayó después de la última revisión y siguen haciendo falta. Si se juntaron varios del entreno, solo el último
export function vencidos(d, ahora) {
  if (callado(ahora, d.zona)) return [];
  const hoy = fechaEn(ahora, d.zona);
  const tocan = turnos(hoy, d).filter((x) => x.t > d.desde && x.t <= ahora && ahora - x.t < ATRASO_MAXIMO && d.enviados[x.id] !== hoy && debeAvisar(x.tipo, hoy, d.estado));
  const insistencia = enviadosHoy(d, hoy) < MAXIMO_DIA[d.preferencias.nivel] ? tocan.filter((x) => x.id !== 'comida').slice(-1) : [];
  return [...tocan.filter((x) => x.id === 'comida'), ...insistencia];
}

// Cuándo despertar. Mira días y horas; las condiciones se revisan al despertar
export function proximaAlarma(d, ahora) {
  const hoy = fechaEn(ahora, d.zona), fechas = Array.from({ length: 9 }, (_, i) => sumarDias(hoy, i)), { limite } = d.estado;
  if (limite) fechas.push(limite, sumarDias(limite, 1), sumarDias(limite, 3)); // pueden quedar lejos, por una pausa
  let menor = null;
  for (const fecha of fechas) for (const x of turnos(fecha, d)) if (x.t > ahora && d.enviados[x.id] !== fecha && (menor === null || x.t < menor)) menor = x.t;
  return menor;
}

// Al saber que hoy entrenaste: el hito que cruzaste o, si ya se te había insistido, un cierre que reemplaza ese aviso
export function celebracion(antes, d, ahora) {
  const hoy = fechaEn(ahora, d.zona), e = d.estado;
  if (!antes || e.activa !== hoy || antes.estado.activa >= hoy || d.enviados.tras === hoy || callado(ahora, d.zona)) return null;
  const hito = d.preferencias.racha.on && HITOS.findLast((h) => antes.estado.racha < h && h <= e.racha);
  if (hito) return { tipo: 'hito', grupo: hito };
  return enviadosHoy(d, hoy) ? { tipo: 'tras' } : null;
}

// El aviso ya redactado, con el número real de días. usadas lleva la cuenta para no repetir frases
export function mensaje(tipo, dias, usadas, { grupo, horas, azar } = {}) {
  const [titulo, cuerpo] = elegir(tipo, grupo ?? grupoDe(tipo, dias), usadas, azar);
  return { tipo, tag: tipo === 'comida' ? 'palanca-comida' : 'palanca', titulo: rellenar(titulo, dias, horas), cuerpo: rellenar(cuerpo, dias, horas) };
}

/* ---------- Validación ---------- */
export function endpointValido(endpoint) {
  if (typeof endpoint !== 'string' || endpoint.length > 1000) return false;
  let u;
  try { u = new URL(endpoint); } catch { return false; }
  if (u.protocol !== 'https:' || u.username || u.password || u.port) return false;
  return u.hostname === 'fcm.googleapis.com' || ['.push.apple.com', '.push.services.mozilla.com', '.notify.windows.com'].some((s) => u.hostname.endsWith(s));
}

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
const esFecha = (f) => f === null || (typeof f === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(f) && !Number.isNaN(Date.parse(`${f}T12:00:00Z`)));
const esClave = (t, largo) => typeof t === 'string' && /^[A-Za-z0-9_-]+={0,2}$/.test(t) && t.length < 200 && deB64(t.replace(/=/g, '')).length === largo;

function revisarEstado(zona, e) {
  try { if (typeof zona !== 'string' || !zona || zona.length > 60) throw new Error(); fechaEn(0, zona); } catch { throw alto('No reconozco la zona horaria del teléfono.'); }
  const cuenta = (n) => Number.isInteger(n) && n >= 0 && n <= 4000;
  const pausas = e?.pausas ?? [], rango = (r) => Array.isArray(r) && r.length === 2 && r.every((f) => f !== null && esFecha(f)) && r[0] <= r[1];
  if (!e || ![e.activa, e.limite, e.pausa, e.comida].every(esFecha) || !cuenta(e.racha) || !cuenta(e.tope) || !Array.isArray(pausas) || pausas.length > 10 || !pausas.every(rango)) throw alto('No entendí el estado que mandó el teléfono.');
  return { zona, estado: { activa: e.activa, racha: e.racha, tope: e.tope, limite: e.limite, pausa: e.pausa, comida: e.comida, ...(pausas.length && { pausas }) } };
}

// Lo que manda otro teléfono no atrasa lo que ya se sabía: ni la última actividad y su racha ni la última comida
function sinRetroceder(antes, nuevo) {
  const viejo = (nuevo.activa || '') < (antes.activa || '') || (nuevo.activa === antes.activa && nuevo.racha < antes.racha);
  const comida = (nuevo.comida || '') < (antes.comida || '') ? antes.comida : nuevo.comida;
  return { ...(viejo ? antes : nuevo), comida };
}

// Devuelve solo los campos conocidos; cualquier cosa rara se rechaza
export function revisar(cuerpo) {
  const { suscripcion: s, preferencias: p, zona, estado } = cuerpo || {};
  if (!endpointValido(s?.endpoint)) throw alto('Ese teléfono usa un servicio de avisos que no conozco.');
  if (!esClave(s.keys?.p256dh, 65) || !esClave(s.keys?.auth, 16) || deB64(s.keys.p256dh.replace(/=/g, ''))[0] !== 4) throw alto('La suscripción llegó incompleta. Desactiva y vuelve a activar.');
  const dias = p?.entreno?.dias;
  if (!NIVELES.includes(p?.nivel) || !['entreno', 'racha', 'comida'].every((t) => typeof p[t]?.on === 'boolean') || !Array.isArray(dias) || dias.length > 7 || !dias.every((d) => Number.isInteger(d) && d >= 0 && d <= 6) || !HORA.test(p.entreno.hora) || !HORA.test(p.comida.hora)) throw alto('Revisa los días y las horas de los avisos.');
  return {
    suscripcion: { endpoint: s.endpoint, p256dh: s.keys.p256dh, auth: s.keys.auth },
    preferencias: { nivel: p.nivel, entreno: { on: p.entreno.on, dias: [...new Set(dias)], hora: p.entreno.hora }, racha: { on: p.racha.on }, comida: { on: p.comida.on, hora: p.comida.hora } },
    ...revisarEstado(zona, estado),
  };
}

/* ---------- Web Push ---------- */
const CURVA = { name: 'ECDH', namedCurve: 'P-256' };
const hkdf = async (salt, ikm, info, bytes) => {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, bytes * 8));
};

// Cuerpo aes128gcm en un solo bloque (RFC 8291). salt y par solo se pasan en las pruebas, para repetir el ejemplo del RFC
export async function cifrar({ p256dh, auth }, datos, { salt = crypto.getRandomValues(new Uint8Array(16)), par } = {}) {
  par ??= await crypto.subtle.generateKey(CURVA, true, ['deriveBits']);
  const telefono = deB64(p256dh.replace(/=/g, '')), propia = new Uint8Array(await crypto.subtle.exportKey('raw', par.publicKey));
  const ajena = await crypto.subtle.importKey('raw', telefono, CURVA, false, []);
  const secreto = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: ajena }, par.privateKey, 256));
  const ikm = await hkdf(deB64(auth.replace(/=/g, '')), secreto, unir(texto.encode('WebPush: info\0'), telefono, propia), 32);
  const cek = await hkdf(salt, ikm, texto.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, texto.encode('Content-Encoding: nonce\0'), 12);
  const llave = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const cifrado = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, llave, unir(datos, [2]))); // 2: último bloque
  return unir(salt, [0, 0, 16, 0], [propia.length], propia, cifrado); // tamaño de bloque: 4096
}

export async function crearClaves() {
  const par = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  return { publica: aB64(await crypto.subtle.exportKey('raw', par.publicKey)), privada: await crypto.subtle.exportKey('jwk', par.privateKey) };
}

export async function firmarVapid(endpoint, claves, ahora = Date.now()) {
  const parte = (o) => aB64(texto.encode(JSON.stringify(o)));
  const base = `${parte({ typ: 'JWT', alg: 'ES256' })}.${parte({ aud: new URL(endpoint).origin, exp: Math.floor(ahora / 1000) + 12 * 3600, sub: SUJETO })}`;
  const llave = await crypto.subtle.importKey('jwk', claves.privada, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const firma = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, llave, texto.encode(base));
  return `vapid t=${base}.${aB64(firma)}, k=${claves.publica}`;
}

export async function enviarPush(suscripcion, aviso, claves, vida = VIDA) {
  const r = await fetch(suscripcion.endpoint, {
    method: 'POST',
    headers: { authorization: await firmarVapid(suscripcion.endpoint, claves), 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: String(vida), urgency: 'high', topic: aviso.tag }, // topic: si el teléfono está apagado, solo queda el último
    body: await cifrar(suscripcion, texto.encode(JSON.stringify(aviso))),
    redirect: 'manual', // nunca seguir a otra dirección
    signal: AbortSignal.timeout(10000),
  });
  return r.status;
}

/* ---------- Durable Object ---------- */
export class Avisos {
  constructor(state) { this.guarda = state.storage; }

  // Las claves se crean solas la primera vez y no salen de aquí
  claves() {
    this.vapid ??= (async () => {
      let claves = await this.guarda.get('claves');
      if (!claves) await this.guarda.put('claves', (claves = await crearClaves()));
      return claves;
    })().catch((e) => { this.vapid = null; throw e; });
    return this.vapid;
  }

  async suscripciones() { return (await this.guarda.get('suscripciones')) || []; }
  async borrar(endpoint) { await this.guarda.put('suscripciones', (await this.suscripciones()).filter((s) => s.endpoint !== endpoint)); }

  async frase(tipo, dias, opciones) {
    const usadas = (await this.guarda.get('usadas')) || {}, aviso = mensaje(tipo, dias, usadas, opciones);
    await this.guarda.put('usadas', usadas);
    return aviso;
  }

  // Envía a cada teléfono. Un fallo no detiene a los demás; si la suscripción ya no existe (404 o 410), se borra
  async mandar(aviso, lista, vida) {
    const claves = await this.claves();
    const estados = await Promise.all(lista.map((s) => enviarPush(s, aviso, claves, vida).catch((e) => { console.log('push', e.message); return 0; })));
    for (const [i, estado] of estados.entries()) {
      if (estado === 404 || estado === 410) await this.borrar(lista[i].endpoint);
      else if (estado < 200 || estado > 299) console.log('push', estado);
    }
    return estados;
  }

  // Un aviso automático: el servicio push no lo guarda más allá de las 22:00
  async avisar({ tipo, grupo }, datos, lista, ahora = Date.now()) {
    const hoy = fechaEn(ahora, datos.zona), e = datos.estado;
    const horas = Math.floor((instante(sumarDias(hoy, 1), '00:00', datos.zona) - ahora) / 36e5);
    const vida = Math.max(0, Math.min(VIDA, Math.floor((instante(hoy, '22:00', datos.zona) - ahora) / 1000)));
    await this.mandar(await this.frase(tipo, tipo === 'perdida' ? e.tope : diasEn(e, hoy), { grupo, horas }), lista, vida);
  }

  async programar(datos, ahora) {
    const t = datos && (await this.suscripciones()).length ? proximaAlarma(datos, ahora) : null;
    if (t === null) await this.guarda.deleteAlarm(); else await this.guarda.setAlarm(t);
  }

  // Envía lo que ya toca. Se anota y se reprograma ANTES de enviar: así un fallo no repite ni detiene los avisos
  async tic(ahora = Date.now()) {
    const datos = await this.guarda.get('datos'), lista = await this.suscripciones();
    if (!datos) return;
    const salen = lista.length ? vencidos(datos, ahora) : [];
    for (const v of salen) {
      const hoy = fechaEn(ahora, datos.zona);
      datos.enviados[v.id] = hoy;
      if (v.id !== 'comida') datos.enviados.cuenta = [hoy, enviadosHoy(datos, hoy) + 1];
    }
    datos.desde = ahora;
    await this.guarda.put('datos', datos);
    await this.programar(datos, ahora);
    for (const v of salen) await this.avisar(v, datos, lista, ahora);
    if (salen.length) await this.programar(await this.guarda.get('datos'), Date.now()); // por si ya no queda a quién avisar
  }

  async alarm() { await this.tic(); }

  async suscribir(cuerpo) {
    const { suscripcion, preferencias, zona, estado } = revisar(cuerpo);
    const otras = (await this.suscripciones()).filter((s) => s.endpoint !== suscripcion.endpoint);
    await this.guarda.put('suscripciones', [...otras, suscripcion].slice(-MAXIMO_SUSCRIPCIONES));
    const antes = await this.guarda.get('datos'), ahora = Date.now();
    // «de»: el teléfono cuyo estado manda. Él sí puede atrasarlo (borró un entreno); otro, no
    const ajeno = otras.some((s) => s.endpoint === antes?.de);
    const manda = ajeno ? sinRetroceder(antes.estado, estado) : estado;
    const atrasado = ajeno && (manda.activa !== estado.activa || manda.racha !== estado.racha);
    // Con horas o zona nuevas no sale de golpe lo que ya pasó; si no, queda pendiente lo de antes y se revisa con lo nuevo
    const igual = antes && antes.zona === zona && JSON.stringify(antes.preferencias) === JSON.stringify(preferencias);
    const datos = { preferencias, zona, estado: manda, de: atrasado ? antes.de : suscripcion.endpoint, enviados: antes?.enviados || {}, desde: igual ? antes.desde : ahora };
    const fiesta = celebracion(antes, datos, ahora);
    if (fiesta) datos.enviados.tras = fechaEn(ahora, zona);
    await this.guarda.put('datos', datos);
    await this.tic(ahora);
    if (fiesta) await this.avisar(fiesta, datos, await this.suscripciones(), ahora);
    return json({ ok: true });
  }

  // Un ejemplo para Ajustes, sin gastar la frase
  async vista({ zona: z, estado: e } = {}) {
    const { zona, estado } = revisarEstado(z, e), usadas = (await this.guarda.get('usadas')) || {};
    const { titulo, cuerpo } = mensaje('entreno', diasEn(estado, fechaEn(Date.now(), zona)), usadas);
    return json({ titulo, cuerpo });
  }

  // La prueba es una frase de verdad con la racha de hoy. La pides tú, así que sale a cualquier hora
  async probar({ endpoint } = {}) {
    const suscripcion = (await this.suscripciones()).find((s) => s.endpoint === endpoint), datos = await this.guarda.get('datos');
    if (!suscripcion || !datos) throw alto('Este teléfono no está suscrito. Desactiva y vuelve a activar.', 404);
    const [estado] = await this.mandar(await this.frase('entreno', diasEn(datos.estado, fechaEn(Date.now(), datos.zona))), [suscripcion]);
    if (estado === 404 || estado === 410) throw alto('La suscripción venció. Desactiva y vuelve a activar.', 410);
    if (estado < 200 || estado > 299) throw alto(`El servicio de avisos no aceptó el envío${estado ? ` (${estado})` : ''}. Intenta en un minuto.`, 502);
    return json({ ok: true });
  }

  async quitar({ endpoint } = {}) {
    if (!endpointValido(endpoint)) throw alto('No sé qué suscripción quitar.');
    await this.borrar(endpoint);
    await this.programar(await this.guarda.get('datos'), Date.now());
    return json({ ok: true });
  }

  async fetch(req) {
    const ruta = new URL(req.url).pathname;
    try {
      if (ruta === '/_borrar') { // solo la usa el Worker, al eliminar la cuenta. Las claves no son datos de nadie
        for (const k of ['suscripciones', 'datos', 'usadas']) await this.guarda.delete(k);
        await this.guarda.deleteAlarm();
        return json({ ok: true });
      }
      if (ruta === '/api/avisos' && req.method === 'GET') return json({ clave: (await this.claves()).publica });
      const hacer = req.method === 'POST' && { '/api/avisos': 'suscribir', '/api/avisos-prueba': 'probar', '/api/avisos-quitar': 'quitar', '/api/avisos-vista': 'vista' }[ruta];
      if (!hacer) return json({ error: 'Ruta no válida.' }, 404);
      let cuerpo;
      const crudo = await leerTexto(req, 5000);
      try { cuerpo = JSON.parse(crudo); } catch { return json({ error: 'No entendí la petición.' }, 400); }
      return await this[hacer](cuerpo || {});
    } catch (e) {
      if (e.mostrar) return json({ error: e.message }, e.mostrar);
      console.log('error', ruta, e.message);
      return json({ error: 'No pude con las notificaciones. Intenta otra vez.' }, 500);
    }
  }
}
