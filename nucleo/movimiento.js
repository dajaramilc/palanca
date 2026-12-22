// Movimiento: pantallas que giran en 3D, placas que cuelgan, cifras que cuentan y hojas que se arrastran.
// Solo mueve transform y opacity. Si la persona pide menos movimiento, los cambios son un fundido corto.
const raiz = document.documentElement, menos = matchMedia('(prefers-reduced-motion: reduce)');
export const quieto = () => menos.matches || raiz.dataset.movimiento === 'suave';
export const LLEGA = 'cubic-bezier(.16, 1, .3, 1)', SALE = 'cubic-bezier(.6, 0, .9, .35)';

const giro = (x = 0, y = 0, z = 0, rx = 0, ry = 0) => `perspective(1100px) translate3d(${x}vw, ${y}vh, ${z}px) rotateX(${rx}deg) rotateY(${ry}deg)`;
export const PLANO = giro();
// De dónde llega y hacia dónde se va una pantalla según el camino que se tomó
const LLEGAN = { derecha: giro(60, 0, -240, 0, -58), izquierda: giro(-60, 0, -240, 0, 58), dentro: giro(0, 16, -560, -30), fuera: giro(0, -8, 200, 16), cuelga: giro(0, 0, 0, -88) };
const SALEN = { derecha: giro(-56, 0, -260, 0, 58), izquierda: giro(56, 0, -260, 0, -58), dentro: giro(0, -5, 260, 12), fuera: giro(0, 16, -520, -28), cuelga: giro(0, -30, -200, 40) };

// Reflejo de luz que cruza el vidrio mientras gira
function brillar(el, delay, duration = 700) {
  try { el.animate([{ transform: 'translateX(-85%)', opacity: 0 }, { opacity: 0.9, offset: 0.4 }, { transform: 'translateX(85%)', opacity: 0 }], { duration, delay, easing: 'ease-out', pseudoElement: '::before' }); } catch { /* sin reflejo la placa llega igual */ }
}

export function entrar(pagina, modo) {
  const placas = [...pagina.querySelectorAll('.placa, [data-entra]')].filter((p) => { const r = p.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0 && !p.parentElement.closest('.placa'); }).slice(0, 8);
  placas.forEach((p, i) => {
    const delay = i * 48, origen = modo === 'cuelga' ? '50% 0' : '50% 50%';
    const pasos = modo === 'cuelga'
      ? [{ transform: LLEGAN.cuelga, opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: giro(0, 0, 0, 13), offset: 0.52 }, { transform: giro(0, 0, 0, -5), offset: 0.76 }, { transform: PLANO, opacity: 1 }]
      : [{ transform: LLEGAN[modo], opacity: 0 }, { opacity: 1, offset: 0.4 }, { transform: PLANO, opacity: 1 }];
    p.animate(pasos.map((k) => ({ ...k, transformOrigin: origen })), { duration: modo === 'cuelga' ? 980 : 620, delay, easing: modo === 'cuelga' ? 'ease-in-out' : LLEGA, fill: 'backwards' });
    if (p.classList.contains('placa') && i < 4) brillar(p, delay + 60);
  });
}

// Cambia de pantalla: la vieja se va girando y las placas de la nueva llegan una tras otra
export function cambiarPagina(main, html, modo) {
  const vieja = main.querySelector('.pagina'), nueva = document.createElement('div'), y = scrollY;
  nueva.className = 'pagina'; nueva.innerHTML = html;
  main.replaceChildren(nueva);
  scrollTo(0, 0);
  if (quieto()) { nueva.animate([{ opacity: 0 }, { opacity: 1 }], 160); return nueva; }
  document.querySelector('.fantasma')?.remove();
  if (vieja && modo) {
    const f = Object.assign(document.createElement('div'), { className: 'fantasma', inert: true });
    f.setAttribute('aria-hidden', 'true'); vieja.style.marginTop = `${-y}px`; f.append(vieja); document.body.append(f);
    f.animate([{ transform: PLANO, opacity: 1 }, { transform: SALEN[modo], opacity: 0 }], { duration: 300, easing: SALE, fill: 'forwards' }).finished.catch(() => {}).then(() => f.remove());
  }
  entrar(nueva, modo || 'cuelga'); medir();
  return nueva;
}

// Da la vuelta a una pieza y le cambia el contenido cuando está de canto. eje: 'X' o 'Y'
export async function voltear(donde, cambio, eje = 'Y', sentido = 1) {
  const busca = () => (typeof donde === 'string' ? document.querySelector(donde) : donde), el = busca();
  if (!el || quieto()) { cambio(); return; }
  const g = (n) => (eje === 'X' ? giro(0, 0, 0, n * sentido) : giro(0, 0, 0, 0, n * sentido));
  const ida = el.animate([{ transform: g(0) }, { transform: g(-90) }], { duration: 170, easing: 'cubic-bezier(.5, 0, .9, .6)', fill: 'forwards' });
  await ida.finished.catch(() => {});
  cambio(); ida.cancel();
  const otra = busca(); if (!otra) return;
  otra.animate([{ transform: g(90) }, { transform: g(0) }], { duration: 420, easing: LLEGA });
  if (otra.classList.contains('placa')) brillar(otra, 40, 520);
}

// Una pieza nueva se despliega desde su borde de arriba
export function nacer(el, i = 0) {
  if (quieto() || !el.animate) return;
  el.animate([{ transform: 'perspective(700px) rotateX(-58deg)', transformOrigin: '50% 0', opacity: 0 }, { transform: 'perspective(700px) rotateX(0deg)', transformOrigin: '50% 0', opacity: 1 }], { duration: 380, delay: i * 30, easing: LLEGA, fill: 'backwards' });
}

const comoNumero = (t) => Number(t.replace(/\./g, '').replace(',', '.'));
export function contar(el, de, a, ms = 650) {
  const texto = String(a), dec = (texto.split(',')[1] || '').length, x = comoNumero(String(de)), y = comoNumero(texto);
  if (quieto() || !Number.isFinite(x) || !Number.isFinite(y) || x === y) { el.textContent = texto; return; }
  const t0 = performance.now(), marca = (el._cuenta = (el._cuenta || 0) + 1);
  const paso = (t) => {
    if (el._cuenta !== marca) return;
    const k = Math.min(1, (t - t0) / ms), v = x + (y - x) * (1 - (1 - k) ** 4);
    el.textContent = k < 1 ? v.toLocaleString('es-CO', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : texto;
    if (k < 1) requestAnimationFrame(paso);
  };
  requestAnimationFrame(paso);
}

/* ---------- Actualizar sin recrear ---------- */
// Deja el DOM igual al HTML nuevo conservando lo que no cambió: así los estados se animan con CSS y no se pierde el foco.
// data-k identifica una pieza aunque cambie de lugar; data-fijo no se toca por dentro; data-cuenta anima la cifra.
const llave = (n) => (n.nodeType === 1 ? n.dataset.k || n.id : '');
const iguales = (a, b) => a.nodeType === b.nodeType && a.nodeName === b.nodeName && llave(a) === llave(b);
let nacidos = 0;
export function morfar(viejo, html) {
  const t = document.createElement('template'); t.innerHTML = html; nacidos = 0;
  hijos(viejo, t.content);
}
function hijos(viejo, nuevo) {
  let a = viejo.firstChild;
  for (const b of [...nuevo.childNodes]) {
    let c = a;
    while (c && !iguales(c, b)) c = c.nextSibling;
    if (!c) { viejo.insertBefore(b, a); if (b.nodeType === 1 && b.namespaceURI !== 'http://www.w3.org/2000/svg' && nacidos < 8) nacer(b, nacidos++); continue; }
    if (c !== a) { if (llave(b)) viejo.insertBefore(c, a); else while (a !== c) { const s = a.nextSibling; a.remove(); a = s; } }
    nodo(c, b);
    a = c === a ? c.nextSibling : a;
  }
  while (a) { const s = a.nextSibling; a.remove(); a = s; }
}
function nodo(a, b) {
  if (a.nodeType !== 1) { if (a.data !== b.data) a.data = b.data; return; }
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name) && name !== 'open') a.removeAttribute(name);
  for (const { name, value } of [...b.attributes]) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  if (a.dataset.fijo !== undefined) return;
  if (a.dataset.cuenta !== undefined && !b.children.length) { if (a.textContent !== b.textContent) contar(a, a.textContent, b.textContent); return; }
  const activo = a === document.activeElement;
  if (a.nodeName === 'INPUT') {
    if (a.type === 'checkbox' || a.type === 'radio') a.checked = b.hasAttribute('checked');
    else if (!activo && b.hasAttribute('value') && a.value !== b.getAttribute('value')) a.value = b.getAttribute('value');
    return;
  }
  if (a.nodeName === 'TEXTAREA') { if (!activo && b.textContent && a.value !== b.textContent) a.value = b.textContent; return; }
  hijos(a, b);
  if (a.nodeName === 'SELECT') { const o = b.querySelector('option[selected]'); if (o && a.value !== o.value) a.value = o.value; }
}

/* ---------- Dedo ---------- */
// Inclina hacia el dedo lo que tiene la clase .toca
addEventListener('pointerdown', (e) => {
  const el = e.target.closest?.('.toca');
  if (!el || quieto()) return;
  const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
  el.style.setProperty('--iy', `${(x * 9).toFixed(1)}deg`); el.style.setProperty('--ix', `${(-y * 9).toFixed(1)}deg`);
}, { passive: true });

// La hoja se cierra arrastrando su encabezado hacia abajo
export function arrastrable(dialogo, cerrar) {
  let y0 = null, t0 = 0, dy = 0;
  dialogo.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('.hoja > header') || e.target.closest('button')) return;
    y0 = e.clientY; t0 = e.timeStamp; dy = 0; e.target.setPointerCapture(e.pointerId);
  });
  dialogo.addEventListener('pointermove', (e) => {
    if (y0 === null) return;
    dy = Math.max(0, e.clientY - y0); dialogo.firstElementChild.style.transform = `perspective(1200px) translateY(${dy}px) rotateX(${-Math.min(16, dy / 22)}deg)`;
  });
  const soltar = (e) => {
    if (y0 === null) return;
    const rapido = dy / Math.max(1, e.timeStamp - t0) > 0.6, hoja = dialogo.firstElementChild; y0 = null;
    if (e.type === 'pointerup' && (dy > 130 || (rapido && dy > 30))) return cerrar(dy);
    hoja.style.transform = ''; if (dy) hoja.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 320, easing: LLEGA });
  };
  dialogo.addEventListener('pointerup', soltar); dialogo.addEventListener('pointercancel', soltar);
}

/* ---------- Teléfonos justos ---------- */
// Si dos cambios de pantalla seguidos van a tirones, las placas dejan de desenfocar en esta sesión
let lentos = 0;
function medir() {
  if (raiz.dataset.ligero !== undefined) return;
  const t0 = performance.now(); let n = 0;
  const paso = (t) => { n++; if (t - t0 < 600) return requestAnimationFrame(paso); lentos = (t - t0) / n > 28 ? lentos + 1 : 0; if (lentos > 1 && document.visibilityState === 'visible') raiz.dataset.ligero = ''; };
  requestAnimationFrame(paso);
}
