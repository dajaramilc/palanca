// Núcleo: estado y guardado, pantallas, hojas, avisos y eventos. Las vistas se registran aquí y no se importan entre sí.
import { EQUIPO_DE, sumarPropios } from '../datos/datos.js';
import { estadoInicial } from '../logica/logica.js';
import { hoyDe } from '../logica/plan.js';
import { fuerza as medirFuerza } from '../logica/rangos.js';
import { cambiarPagina, morfar, arrastrable, quieto, LLEGA, SALE } from './movimiento.js';
import { icono } from './dibujos.js';

const CLAVE = 'palanca.v1';
export const $ = (s, e = document) => e.querySelector(s);
export const $$ = (s, e = document) => [...e.querySelectorAll(s)];
export const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const num = (n, dec = 1) => Number(n).toLocaleString('es-CO', { maximumFractionDigits: dec });
export const fecha = (t, op = { day: 'numeric', month: 'long' }) => new Date(t).toLocaleDateString('es', op);
export const uni = (e) => (e.unidad === 's' ? ' s' : '');
export const plural = (n, uno, varios) => `${num(n)} ${n === 1 ? uno : varios}`;

/* ---------- Estado ---------- */
// Completa lo que falte en datos viejos o en una copia restaurada
export function completar(d) {
  const b = estadoInicial(), s = { ...b, ...d, ajustes: { ...b.ajustes, ...d?.ajustes }, plan: { ...b.plan, ...d?.plan } };
  if (s.perfil) {
    const p = (s.perfil = { nombre: '', sexo: 'h', duracion: 0, experiencia: 1, metas: [], prioridad: [], molestias: [], ...s.perfil });
    p.equipo ??= []; p.modo ??= 'calistenia';
    p.lugar ??= p.equipo.includes('gimnasio') ? 'gimnasio' : p.equipo.length ? 'parque' : 'casa';
    p.lugares ??= { ...structuredClone(EQUIPO_DE), [p.lugar]: [...p.equipo] };
    if (p.modo === 'gym' && p.lugar !== 'gimnasio') { p.antes = p.lugar; p.lugar = 'gimnasio'; p.equipo = [...p.lugares.gimnasio]; }
  }
  return s;
}
const leer = () => { try { return JSON.parse(localStorage.getItem(CLAVE)); } catch { return null; } };
export let S = completar(leer());
sumarPropios(S.propios);
let memoria = {};
export function guardar() {
  memoria = {};
  try { localStorage.setItem(CLAVE, JSON.stringify(S)); } catch { avisar('No queda espacio para guardar. Descarga una copia en Perfil y ajustes.'); }
  globalThis.document?.dispatchEvent(new Event('palanca:guardado')); // las notificaciones se ponen al día
}
export function poner(nuevo) { S = completar(nuevo); sumarPropios(S.propios); guardar(); }
// Cuentas pesadas que solo se repiten cuando cambian los datos
export const fuerza = () => (memoria.fuerza ??= medirFuerza(S));
export const hoy = () => (memoria.hoy ??= hoyDe(S));
export const ui = {}; // elecciones de pantalla que no se guardan

/* ---------- Cuenta ---------- */
// Lo que este teléfono sabe de la cuenta de Google. Va aparte del estado: no viaja en las copias
const CUENTA = 'palanca.cuenta';
export const leerCuenta = () => { try { return JSON.parse(localStorage.getItem(CUENTA)) || {}; } catch { return {}; } };
export const anotarCuenta = (cambio) => { try { localStorage.setItem(CUENTA, JSON.stringify({ ...leerCuenta(), ...cambio })); } catch { /* sin espacio: se vuelve a preguntar */ } };
// Hay con qué pedirle cosas al servidor: el código de acceso o la sesión de Google
export const hayAcceso = () => Boolean(S.codigo || leerCuenta().sesion);
// La IA pide además el código, salvo en la cuenta principal
export const hayIA = () => { const c = leerCuenta(); return Boolean(S.codigo || (c.sesion && c.ia)); };
export const GUIA_IA = 'https://github.com/dajaramilc/palanca/blob/main/docs/instalacion.md#activar-la-ia-con-tu-propia-llave';
export const avisoIA = () => `<p>Para usar la IA necesitas la API de un modelo de lenguaje (LLM). Sirve la de <b>Gemini</b> o la de <b>NVIDIA</b>, que tienen nivel gratuito, o la de <b>Claude</b>, que se paga por uso. Se pone en tu propia copia de Palanca.</p><a class="boton" href="${GUIA_IA}" target="_blank" rel="noopener">Ver detalles en GitHub</a>`;

/* ---------- Registro ---------- */
// vistas: { nombre: { html(datos), pie?(datos), al?(datos), menu?: false, lugar?: 'escena', material?(datos): color del disco } } · acciones: data-a · formularios: data-f · cambios: data-c · entradas: data-e
const R = { vistas: {}, acciones: {}, formularios: {}, cambios: {}, entradas: {} };
export function registrar(partes) { for (const k in partes) Object.assign(R[k], partes[k]); }
export const accion = (n, x) => R.acciones[n](x);

/* ---------- Pantallas ---------- */
export const MENU = [['hoy', 'Hoy'], ['comida', 'Nutrición'], ['cuerpo', 'Cuerpo'], ['niveles', 'Niveles'], ['progreso', 'Progreso']];
const orden = (v) => MENU.findIndex((m) => m[0] === v);
export let vista = null;
export let datos = null;
export const mirar = (lugar) => { $('#escena').dataset.lugar = lugar; };

function alrededor() {
  const v = R.vistas[vista], i = orden(vista), m = $('#menu');
  mirar(v.lugar || vista);
  $('#escena').style.setProperty('--m', v.material?.(datos) || '#6b2fd9');
  morfar($('#pie'), v.pie ? v.pie(datos) : '');
  if (i >= 0) m.style.setProperty('--i', i);
  if (v.menu === false) m.dataset.fuera = ''; else delete m.dataset.fuera;
  morfar(m, `<span class="rodillo" aria-hidden="true"></span>${MENU.map(([k, t]) => `<button data-a="ir" data-x="${k}" ${k === vista ? 'aria-current="page"' : ''}>${icono(k)}<span>${t}</span></button>`).join('')}`);
  v.al?.(datos);
}
// modo: derecha, izquierda, dentro, fuera o cuelga. Si no se dice, sale del orden del menú
export function ir(v, d = null, modo) {
  const a = orden(vista), b = orden(v);
  if (vista) modo ??= a >= 0 && b >= 0 ? (b > a ? 'derecha' : b < a ? 'izquierda' : 'dentro') : b >= 0 ? 'fuera' : 'dentro';
  if (dialogo.open) cerrar(true);
  vista = v; datos = d;
  const p = cambiarPagina($('#vista'), R.vistas[v].html(d), modo), h = $('h1', p);
  alrededor();
  if (h && document.activeElement !== document.body) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
}
// Vuelve a dibujar lo que se ve; solo cambia lo que es distinto
export function pintar() {
  if (vista) { morfar($('#vista > .pagina'), R.vistas[vista].html(datos)); alrededor(); }
  if (hojaAbierta() && typeof pila.at(-1).contenido === 'function') morfar($('.contenido', dialogo), pila.at(-1).contenido());
}
// Encabezado de cada pantalla, directo sobre la escena. Las que no están en el menú llevan botón de volver: atras es la pantalla a la que regresa
export const cabecera = (titulo, sub = '', atras = '') => `<header class="cabecera ${atras ? 'dentro' : ''}"><div>${atras ? `<button class="redondo vidrio" data-a="ir" data-x="${atras}" aria-label="Volver a ${MENU.find((m) => m[0] === atras)[1]}">${icono('volver')}</button>` : ''}<h1>${titulo}</h1>${sub ? `<p>${sub}</p>` : ''}</div><div class="botones">${vista === 'coach' ? '' : `<button class="redondo vidrio" data-a="ir" data-x="coach" aria-label="Hablar con el coach">${icono('coach')}</button>`}${vista === 'ajustes' ? '' : `<button class="redondo vidrio" data-a="ir" data-x="ajustes" aria-label="Perfil y ajustes">${icono('perfil')}</button>`}</div></header>`;

/* ---------- Hojas ---------- */
const dialogo = $('#hoja'), pila = [];
const marco = (h) => `<div class="hoja ${h.clase || ''}"><header><div class="fila">${pila.length > 1 ? `<button class="redondo" data-a="volver" aria-label="Volver">${icono('volver')}</button>` : ''}<h2>${esc(h.titulo)}</h2><button class="redondo" data-a="cerrar" aria-label="Cerrar">${icono('cerrar')}</button></div></header><div class="contenido">${typeof h.contenido === 'function' ? h.contenido() : h.contenido}</div></div>`;
const P = 'perspective(1200px)';
// contenido: HTML o una función que lo devuelve (así se actualiza con pintar()). op: { clase, alCerrar, en: true reemplaza la hoja actual }
export function abrir(titulo, contenido, op = {}) {
  const h = { titulo, contenido, y: 0, ...op }, abierta = dialogo.open && !dialogo.dataset.sale;
  if (abierta) { pila.at(-1).y = $('.contenido', dialogo).scrollTop; if (op.en) pila.pop().alCerrar?.(); } else pila.splice(0).forEach((x) => x.alCerrar?.());
  pila.push(h);
  if (abierta) return pasar(1);
  dialogo.getAnimations({ subtree: true }).forEach((a) => a.cancel());
  delete dialogo.dataset.sale; dialogo.innerHTML = marco(h);
  if (!dialogo.open) dialogo.showModal();
  document.body.classList.add('con-hoja');
  if (!quieto()) dialogo.firstElementChild.animate([{ transform: `${P} translateY(100%) rotateX(-42deg)`, transformOrigin: '50% 100%' }, { transform: `${P} translateY(0) rotateX(0deg)`, transformOrigin: '50% 100%' }], { duration: 560, easing: LLEGA });
}
// Pasa a otra hoja de la pila girando el contenido hacia el lado que toca
async function pasar(sentido) {
  const h = pila.at(-1), sale = dialogo.firstElementChild;
  if (!quieto()) await sale.animate([{ transform: `${P} rotateY(0deg)`, opacity: 1 }, { transform: `${P} translateX(${-14 * sentido}%) rotateY(${38 * sentido}deg)`, opacity: 0 }], { duration: 130, easing: SALE }).finished.catch(() => {});
  if (h !== pila.at(-1)) return;
  dialogo.innerHTML = marco(h); $('.contenido', dialogo).scrollTop = h.y;
  if (!quieto()) dialogo.firstElementChild.animate([{ transform: `${P} translateX(${16 * sentido}%) rotateY(${-42 * sentido}deg)`, opacity: 0 }, { transform: `${P} rotateY(0deg)`, opacity: 1 }], { duration: 380, easing: LLEGA });
}
export function volver() { if (pila.length < 2) return cerrar(); pila.pop().alCerrar?.(); pasar(-1); }
export async function cerrar(ya = false, desde = 0) {
  if (!dialogo.open || dialogo.dataset.sale) return;
  dialogo.dataset.sale = ''; document.body.classList.remove('con-hoja'); pila.splice(0).reverse().forEach((h) => h.alCerrar?.());
  if (ya !== true && !quieto()) await dialogo.firstElementChild.animate([{ transform: `${P} translateY(${desde}px) rotateX(0deg)`, transformOrigin: '50% 100%' }, { transform: `${P} translateY(104%) rotateX(-34deg)`, transformOrigin: '50% 100%' }], { duration: 260, easing: SALE, fill: 'forwards' }).finished.catch(() => {});
  if (dialogo.dataset.sale === undefined) return; // se abrió otra mientras salía
  dialogo.close(); dialogo.innerHTML = ''; delete dialogo.dataset.sale;
}
export const hojaAbierta = () => dialogo.open && dialogo.dataset.sale === undefined;
dialogo.addEventListener('click', (e) => { if (e.target === dialogo) cerrar(); });
dialogo.addEventListener('cancel', (e) => { e.preventDefault(); volver(); });
arrastrable(dialogo, (dy) => cerrar(false, dy));

/* ---------- Avisos ---------- */
let relojAviso, alTocar;
// op: { boton: 'Deshacer', al: función }
export function avisar(texto, op = {}) {
  const a = $('#aviso'); alTocar = op.al;
  a.onpointerdown = (e) => { if (!e.target.closest('button')) a.classList.remove('ver'); }; // un toque lo quita
  a.innerHTML = `<span>${esc(texto)}</span>${op.boton ? `<button data-a="_aviso">${op.boton}</button>` : ''}`;
  if (dialogo.open) dialogo.append(a); else document.body.append(a); // encima de la hoja abierta
  requestAnimationFrame(() => a.classList.add('ver'));
  clearTimeout(relojAviso); relojAviso = setTimeout(() => a.classList.remove('ver'), op.boton ? 6500 : 4200);
}

/* ---------- Servidor ---------- */
export async function api(ruta, cuerpo, ms = 75000, metodo = cuerpo ? 'POST' : 'GET') {
  let r;
  try { r = await fetch(new URL(`api/${ruta}`, document.baseURI), { method: metodo, headers: { 'content-type': 'application/json', 'x-codigo': S.codigo }, body: cuerpo && JSON.stringify(cuerpo), signal: AbortSignal.timeout(ms) }); } catch (e) {
    throw new Error(e.name === 'TimeoutError' ? 'La IA tardó demasiado. Intenta otra vez.' : 'No hay conexión. Lo demás sigue funcionando sin internet.');
  }
  const j = await r.json().catch(() => null);
  if (!j) throw new Error('Esta copia de la app no tiene servidor de IA. Mira la guía de instalación para activarlo.');
  // Un 401 de la copia solo dice que venció la sesión: el código guardado sigue sirviendo
  if (r.status === 401) { anotarCuenta({ sesion: false }); if (!ruta.startsWith('copia')) { S.codigo = ''; guardar(); } }
  if (!r.ok) throw Object.assign(new Error(j.error || 'La IA no pudo responder. Intenta otra vez.'), { estado: r.status });
  return j;
}

/* ---------- Eventos ---------- */
// data-seguro="texto": el botón pide un segundo toque antes de actuar
function seguro(b) {
  if (b.dataset.armado) return true;
  const antes = b.innerHTML; b.dataset.armado = 1; b.textContent = b.dataset.seguro;
  setTimeout(() => { if (b.isConnected && b.dataset.armado) { delete b.dataset.armado; b.innerHTML = antes; } }, 4000);
  return false;
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]');
  if (!b || b.disabled || (b.dataset.seguro && !seguro(b))) return;
  R.acciones[b.dataset.a](b.dataset.x, b, e);
});
document.addEventListener('keydown', (e) => { const b = e.target.closest?.('[role="button"][data-a]'); if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); R.acciones[b.dataset.a](b.dataset.x, b, e); } });
document.addEventListener('submit', (e) => { const f = e.target.dataset.f; if (f) { e.preventDefault(); R.formularios[f](new FormData(e.target), e.target); } });
document.addEventListener('change', (e) => { const c = e.target.dataset.c; if (c) R.cambios[c](e.target.type === 'checkbox' ? e.target.checked : e.target.value, e.target); });
document.addEventListener('input', (e) => { const c = e.target.dataset.e; if (c) R.entradas[c](e.target.value, e.target); });
document.addEventListener('focusin', (e) => { if (e.target.matches('input[inputmode]')) e.target.select(); });
registrar({ acciones: { ir: (x) => ir(x), cerrar: () => cerrar(), volver, _aviso: () => { $('#aviso').classList.remove('ver'); alTocar?.(); } } });

// Comparte un archivo con el menú del teléfono; en un computador lo descarga
export async function entregar(archivo, titulo) {
  if (navigator.canShare?.({ files: [archivo] })) { try { await navigator.share({ files: [archivo], title: titulo }); return true; } catch (e) { if (e.name === 'AbortError') return false; } }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(archivo), download: archivo.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  return true;
}
