// Lee códigos de barras EAN-13, EAN-8 y UPC-A de los pixeles de la cámara, sin librerías ni red.

// Anchos (barra o hueco) de cada dígito en 7 módulos. La mitad derecha usa los mismos; la paridad G es el espejo.
const L = [[3, 2, 1, 1], [2, 2, 2, 1], [2, 1, 2, 2], [1, 4, 1, 1], [1, 1, 3, 2], [1, 2, 3, 1], [1, 1, 1, 4], [1, 3, 1, 2], [1, 2, 1, 3], [3, 1, 1, 2]];
const G = L.map((p) => [...p].reverse());
// Qué paridades usa la mitad izquierda según el primer dígito del EAN-13
const PRIMERO = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];

// EAN-13, EAN-8 o UPC-A (12) con su dígito de control
export function validarCodigo(texto) {
  if (typeof texto !== 'string' || !/^(\d{8}|\d{12}|\d{13})$/.test(texto)) return false;
  return [...texto].reverse().reduce((s, d, i) => s + d * (i % 2 ? 3 : 1), 0) % 10 === 0;
}

// Anchos de barras y huecos de una línea de grises. Umbral local y bordes entre pixeles (aguanta sombra y desenfoque)
function tramos(linea) {
  const n = linea.length, medio = Math.max(12, Math.round(n / 16)), salto = Math.max(1, Math.round(medio / 8));
  const bloques = [];
  for (let i = 0; i < n; i += salto) {
    let a = 255, b = 0;
    for (let j = i; j < Math.min(n, i + salto); j++) { if (linea[j] < a) a = linea[j]; if (linea[j] > b) b = linea[j]; }
    bloques.push([a, b]);
  }
  const radio = Math.round(medio / salto), umbral = bloques.map((_, k) => {
    let a = 255, b = 0;
    for (let j = Math.max(0, k - radio); j <= Math.min(bloques.length - 1, k + radio); j++) { if (bloques[j][0] < a) a = bloques[j][0]; if (bloques[j][1] > b) b = bloques[j][1]; }
    return b - a < 40 ? -1 : (a + b) / 2; // sin contraste no hay barras
  });
  const anchos = [];
  let oscuro = false, antes = 0;
  for (let i = 0; i < n; i++) {
    const t = umbral[Math.floor(i / salto)], ahora = linea[i] < t;
    if (ahora === oscuro) continue;
    const borde = i && t >= 0 && linea[i] !== linea[i - 1] ? i - 1 + Math.min(1, Math.max(0, (t - linea[i - 1]) / (linea[i] - linea[i - 1]))) : i;
    anchos.push(borde - antes); antes = borde; oscuro = ahora;
  }
  anchos.push(n - antes);
  return anchos; // los pares son huecos y los impares, barras
}

function digito(w, desde, tintaDe, tablas) {
  const total = w[desde] + w[desde + 1] + w[desde + 2] + w[desde + 3];
  const x = [0, 1, 2, 3].map((k) => ((w[desde + k] + ((desde + k) % 2 ? -tintaDe : tintaDe)) * 7) / total);
  let mejor = null;
  for (const [letra, tabla] of tablas) tabla.forEach((p, d) => {
    const error = Math.abs(x[0] - p[0]) + Math.abs(x[1] - p[1]) + Math.abs(x[2] - p[2]) + Math.abs(x[3] - p[3]);
    if (!mejor || error < mejor.error) mejor = { d, letra, error };
  });
  return mejor.error < 1.5 ? mejor : null;
}

// Intenta un código que empiece en la barra i. porLado: 6 en EAN-13 y 4 en EAN-8
function probar(w, i, porLado) {
  const largo = 3 + porLado * 8 + 5 + 3, modulos = porLado * 14 + 11;
  if (i + largo >= w.length) return null; // falta el margen blanco de la derecha
  let total = 0;
  for (let k = i; k < i + largo; k++) total += w[k];
  const m = total / modulos, medioEn = i + 3 + porLado * 4;
  // Margen blanco a ambos lados y guardas de un módulo
  if (w[i - 1] < m * 4 || w[i + largo] < m * 4) return null;
  const guardas = [i, i + 1, i + 2, medioEn, medioEn + 1, medioEn + 2, medioEn + 3, medioEn + 4, i + largo - 3, i + largo - 2, i + largo - 1];
  if (guardas.some((k) => w[k] < m * 0.35 || w[k] > m * 1.9)) return null;
  // El desenfoque engorda las barras o los huecos; las guardas dicen cuánto
  const promedio = (barra) => { const l = guardas.filter((k) => (k % 2 === 1) === barra); return l.reduce((s, k) => s + w[k], 0) / l.length; };
  const tinta = (promedio(true) - promedio(false)) / 2;
  let paridad = '', codigo = '';
  for (let d = 0; d < porLado * 2; d++) {
    const desde = d < porLado ? i + 3 + d * 4 : medioEn + 5 + (d - porLado) * 4;
    const ancho = w[desde] + w[desde + 1] + w[desde + 2] + w[desde + 3];
    if (Math.abs(ancho - 7 * m) > 1.8 * m) return null;
    const x = digito(w, desde, tinta, d < porLado && porLado === 6 ? [['L', L], ['G', G]] : [['L', L]]);
    if (!x) return null;
    codigo += x.d; if (d < porLado) paridad += x.letra;
  }
  if (porLado === 6) {
    const primero = PRIMERO.indexOf(paridad);
    if (primero < 0) return null;
    codigo = primero + codigo; // un UPC-A sale como EAN-13 que empieza en 0
  }
  return validarCodigo(codigo) ? codigo : null;
}

function leerLinea(linea) {
  const w = tramos(linea);
  // Al derecho y, si no, al revés (código de cabeza)
  for (const t of [w, [...w].reverse()]) {
    // al invertir, las barras deben seguir en los impares
    const u = t.length % 2 ? t : [0, ...t];
    for (let i = 1; i < u.length; i += 2) {
      const r = probar(u, i, 6) || probar(u, i, 4);
      if (r) return r;
    }
  }
  return null;
}

export function leerCodigo(pixeles, ancho, alto) {
  if (!(ancho >= 60 && alto >= 8) || !(pixeles?.length >= ancho * alto * 4)) return null;
  const gris = (x, y) => { const i = (y * ancho + x) * 4; return (pixeles[i] * 77 + pixeles[i + 1] * 150 + pixeles[i + 2] * 29) >> 8; };
  // Primero líneas horizontales; si nada, las mismas en vertical (código girado 90°)
  for (const girado of [false, true]) {
    const largo = girado ? alto : ancho, cruce = girado ? ancho : alto, votos = new Map(), vistas = new Set();
    if (largo < 60) continue;
    for (let k = 1; k <= 24; k++) {
      // Desde el centro hacia afuera, que es donde suele estar el código
      const c = Math.round(cruce * (0.5 + (k % 2 ? 1 : -1) * Math.floor(k / 2) * 0.035));
      if (c < 1 || c > cruce - 2 || vistas.has(c)) continue; // dos líneas distintas de verdad
      vistas.add(c);
      const linea = new Float32Array(largo);
      for (let p = 0; p < largo; p++) for (let d = -1; d <= 1; d++) linea[p] += (girado ? gris(c + d, p) : gris(p, c + d)) / 3;
      const r = leerLinea(linea);
      if (!r) continue;
      votos.set(r, (votos.get(r) || 0) + 1);
      if (votos.get(r) >= 3) return r;
    }
    // Se acepta solo si dos líneas coinciden y ninguna otra lectura empata
    const [a, b] = [...votos].sort((x, y) => y[1] - x[1]);
    if (a?.[1] >= 2 && a[1] > (b?.[1] || 0)) return a[0];
  }
  return null;
}
