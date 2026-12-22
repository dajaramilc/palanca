// Escaneo: cuándo una pose sirve, qué se mide y qué cambió entre dos escaneos. Sin pantalla, para poder probarlo.
// p: los 33 puntos de MediaPipe como [x, y, visibilidad] entre 0 y 1. w y h: tamaño de la imagen en píxeles.
// «izquierda» y «derecha» son las de la persona: de frente, su izquierda queda a la derecha de la foto.

export const VISTAS = ['frente', 'perfil', 'espalda'];
export const EDAD_ESCANEO = 18;
export const edadDe = (nacimiento, ahora = Date.now()) => (Number.isInteger(+nacimiento) && +nacimiento > 1900 ? new Date(ahora).getFullYear() - nacimiento : null);

const entre = (v, a, b) => Math.min(b, Math.max(a, v));
const media = (l) => (l.length ? l.reduce((s, v) => s + v, 0) / l.length : null);
const redondo = (v, d = 2) => (Number.isFinite(v) ? +v.toFixed(d) : null);
const medio = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const angulo = (dx, dy) => (Math.atan2(dx, dy) * 180) / Math.PI;
const enPixeles = (p, w, h) => p.map(([x, y, v]) => [x * w, y * h, v]);
const ve = (q, ...i) => i.every((k) => q[k][2] >= 0.5);
const algo = (q, a, b) => Math.max(q[a][2], q[b][2]) >= 0.5;

/* ---------- La pose ---------- */
const PIDE = {
  nadie: 'No te veo. Ponte frente a la cámara', cerca: 'Aléjate un poco', lejos: 'Acércate un poco', subir: 'Sube un poco el teléfono', bajar: 'Baja un poco el teléfono',
  centro: 'Ponte en el centro', frente: 'Ponte de frente', espaldas: 'Ponte de espaldas', lado: 'Ponte de lado', brazos: 'Separa un poco los brazos', brazosBajos: 'Baja un poco los brazos', quieto: 'Quieto así',
};
const dice = (pide) => ({ ok: pide === 'quieto', pide, texto: PIDE[pide] });

export function revisar(p, vista = 'frente', w = 1, h = 1) {
  if (!p || p.length < 33) return dice('nadie');
  const q = enPixeles(p, w, h);
  if (!algo(q, 11, 12)) return dice('nadie');
  if (!algo(q, 23, 24)) return dice('cerca');
  const hombros = medio(q[11], q[12]), cadera = medio(q[23], q[24]), torso = dist(hombros, cadera);
  if (!torso) return dice('nadie');
  // La coronilla no es un punto de MediaPipe: queda sobre la nariz algo más de la mitad del trecho hasta los hombros
  const arriba = (q[0][1] - (hombros[1] - q[0][1]) * 0.6) / h;
  const pies = [27, 28, 29, 30, 31, 32].filter((i) => q[i][2] >= 0.3).map((i) => q[i][1] / h), abajo = Math.max(...pies);
  if (!algo(q, 27, 28) || abajo > 0.985) return dice(arriba > 0.12 ? 'bajar' : 'cerca');
  if (arriba < 0.01) return dice(abajo < 0.86 ? 'subir' : 'cerca');
  if (abajo - arriba > 0.93) return dice('cerca');
  if (abajo - arriba < 0.55) return dice('lejos');
  if (cadera[0] / w < 0.28 || cadera[0] / w > 0.72) return dice('centro');
  // De lado los hombros casi se tapan; de frente o de espaldas se abren
  const abierto = Math.abs(q[11][0] - q[12][0]) / torso;
  if (vista === 'perfil') return dice(abierto > 0.35 ? 'lado' : 'quieto');
  if (abierto < 0.45) return dice(vista === 'espalda' ? 'espaldas' : 'frente');
  for (const [s, m] of [[11, 15], [12, 16]]) {
    if (!ve(q, m)) continue;
    const fuera = Math.sign(q[s][0] - hombros[0]) || 1, a = angulo((q[m][0] - q[s][0]) * fuera, q[m][1] - q[s][1]);
    if (a < 8) return dice('brazos');
    if (a > 55) return dice('brazosBajos');
  }
  return dice('quieto');
}

// Si el cuerpo cambió de sitio entre dos cuadros, todavía no está quieto
export const movido = (a, b) => !a || !b || [11, 12, 23, 24].some((i) => Math.hypot(a[i][0] - b[i][0], a[i][1] - b[i][1]) > 0.025);

/* ---------- Anchos en la silueta ---------- */
// Por dónde pasa un brazo a una altura dada, o null si no llega hasta ahí
function brazoEn(q, puntos, y) {
  for (let i = 1; i < puntos.length; i++) {
    const a = q[puntos[i - 1]], b = q[puntos[i]];
    if (a[2] < 0.3 || b[2] < 0.3 || y < Math.min(a[1], b[1]) || y > Math.max(a[1], b[1])) continue;
    return a[1] === b[1] ? b[0] : a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]);
  }
  return null;
}

// El tramo de silueta que contiene el centro del cuerpo en esa fila, entre dos topes. Todo en píxeles
function tramo({ d, w: mw, h: mh }, w, h, y, centro, min, max) {
  const fila = entre(Math.round((y / h) * mh), 0, mh - 1) * mw, col = (x) => entre(Math.round((x / w) * mw), 0, mw - 1);
  const c = col(centro), a = col(min), b = col(max);
  if (d[fila + c] <= 127) return null;
  let i = c, j = c;
  while (i > a && d[fila + i - 1] > 127) i--;
  while (j < b && d[fila + j + 1] > 127) j++;
  return { x0: (i * w) / mw, x1: ((j + 1) * w) / mw, y, cortado: (i === a && d[fila + i - 1] > 127) || (j === b && d[fila + j + 1] > 127) };
}

function anchos(q, mascara, w, h) {
  const sh = medio(q[11], q[12]), ca = medio(q[23], q[24]), T = ca[1] - sh[1];
  if (!mascara || T <= 0) return null;
  const centro = (y) => sh[0] + (ca[0] - sh[0]) * entre((y - sh[1]) / T, 0, 1);
  // Sin contar los brazos: la fila se corta un poco antes de donde pasa cada uno
  const sinBrazos = (y) => {
    const c = centro(y);
    let min = 0, max = w;
    for (const brazo of [[11, 13, 15, 19], [12, 14, 16, 20]]) {
      const x = brazoEn(q, brazo, y);
      if (x === null) continue;
      if (x > c) max = Math.min(max, x - 0.1 * T); else min = Math.max(min, x + 0.1 * T);
    }
    return tramo(mascara, w, h, y, c, min, max);
  };
  const filas = (desde, hasta, leer) => { const l = []; for (let k = desde; k <= hasta + 1e-9; k += 0.02) { const r = leer(sh[1] + k * T); if (r) l.push(r); } return l; };
  const elegir = (l, mejor) => (l.length ? l.reduce((a, b) => (mejor(b.x1 - b.x0, a.x1 - a.x0) ? b : a)) : null);
  // En los hombros el deltoide sí cuenta; el tope queda poco más afuera de la articulación
  const izq = Math.min(q[11][0], q[12][0]) - 0.22 * T, der = Math.max(q[11][0], q[12][0]) + 0.22 * T;
  const r = {
    hombros: elegir(filas(0.02, 0.14, (y) => tramo(mascara, w, h, y, centro(y), izq, der)), (a, b) => a > b),
    cintura: elegir(filas(0.48, 0.86, sinBrazos), (a, b) => a < b),
    cadera: elegir(filas(0.9, 1.18, sinBrazos), (a, b) => a > b),
  };
  return r.hombros && r.cintura && r.cadera ? { ...r, centro } : null;
}

/* ---------- Medir ---------- */
// Cada vista: { p, mascara: { d: 0 a 255, w, h } o null, w, h }. Sin una foto de frente con persona no hay medida
export function medir({ frente, perfil } = {}) {
  if (!frente?.p) return null;
  const { w, h, mascara } = frente, q = enPixeles(frente.p, w, h);
  if (!algo(q, 11, 12) || !algo(q, 23, 24)) return null;
  const sh = medio(q[11], q[12]), ca = medio(q[23], q[24]), torso = dist(sh, ca);
  // Positivo: el lado izquierdo queda más alto
  const inclina = (i, d) => (Math.atan2(q[d][1] - q[i][1], Math.abs(q[i][0] - q[d][0])) * 180) / Math.PI;
  const a = anchos(q, mascara, w, h), largo = a && Object.fromEntries(['hombros', 'cintura', 'cadera'].map((k) => [k, a[k].x1 - a[k].x0]));
  const pierna = media([[23, 25, 27], [24, 26, 28]].filter((l) => ve(q, ...l)).map(([c, r, t]) => dist(q[c], q[r]) + dist(q[r], q[t])));

  // Simetría: cuánto se diferencian los dos lados, en porcentaje. Positivo: el izquierdo es mayor o está más alto
  const lados = [];
  const comparo = (nombre, i, d) => lados.push({ nombre, d: redondo(((i - d) / ((i + d) / 2)) * 100, 1) });
  for (const [nombre, i, d] of [['Largo del brazo', [11, 13], [12, 14]], ['Largo del antebrazo', [13, 15], [14, 16]], ['Largo del muslo', [23, 25], [24, 26]], ['Largo de la pierna', [25, 27], [26, 28]]]) {
    if (!ve(q, ...i, ...d)) continue;
    const izq = dist(q[i[0]], q[i[1]]), der = dist(q[d[0]], q[d[1]]);
    // Una diferencia enorme no es del cuerpo: ese miembro quedó doblado hacia la cámara y se ve corto
    if (Math.abs(izq - der) < 0.15 * Math.max(izq, der)) comparo(nombre, izq, der);
  }
  for (const [nombre, i, d] of [['Altura de los hombros', 11, 12], ['Altura de la cadera', 23, 24]]) {
    if (Math.abs(q[i][0] - q[d][0]) < 1) continue; // de lado no se puede medir
    lados.push({ nombre, d: redondo(((q[d][1] - q[i][1]) / Math.abs(q[i][0] - q[d][0])) * 100, 1) });
  }
  if (a) {
    for (const [nombre, k] of [['Ancho de los hombros', 'hombros'], ['Ancho de la cintura', 'cintura'], ['Ancho de la cadera', 'cadera']]) {
      const f = a[k], c = a.centro(f.y);
      if (!f.cortado) comparo(nombre, f.x1 - c, c - f.x0);
    }
  }
  const linea = (f) => [redondo(f.x0 / w, 4), redondo(f.y / h, 4), redondo(f.x1 / w, 4), redondo(f.y / h, 4)];
  const vistos = media([0, 11, 12, 13, 14, 23, 24, 25, 26, 27, 28].map((i) => q[i][2]));
  return {
    simetria: lados.length ? Math.round(entre(100 - media(lados.map((l) => Math.abs(l.d))), 0, 100)) : null,
    hombroCintura: a ? redondo(largo.hombros / largo.cintura) : null,
    hombroCadera: a ? redondo(largo.hombros / largo.cadera) : null,
    cinturaCadera: a ? redondo(largo.cintura / largo.cadera) : null,
    piernaTorso: pierna ? redondo(pierna / torso) : null,
    hombros: redondo(inclina(11, 12), 1), cadera: redondo(inclina(23, 24), 1),
    ...postura(perfil),
    lados,
    lineas: { aspecto: redondo(w / h, 4), ...(a && { hombros: linea(a.hombros), cintura: linea(a.cintura), cadera: linea(a.cadera) }) },
    calidad: redondo(entre(vistos, 0, 1) * (a ? (a.cintura.cortado || a.cadera.cortado ? 0.85 : 1) : 0.5)),
  };
}

// De perfil: cuánto va la cabeza y el tronco hacia adelante, en grados desde la vertical
function postura(perfil) {
  const nada = { cabeza: null, tronco: null };
  if (!perfil?.p) return nada;
  const q = enPixeles(perfil.p, perfil.w, perfil.h);
  const [oreja, hombro, cadera] = q[7][2] + q[11][2] + q[23][2] >= q[8][2] + q[12][2] + q[24][2] ? [7, 11, 23] : [8, 12, 24];
  if (!ve(q, hombro, cadera) || Math.abs(q[11][0] - q[12][0]) > 0.45 * dist(q[hombro], q[cadera])) return nada;
  const mira = Math.sign(q[0][0] - q[oreja][0]);
  if (!mira) return nada;
  const grados = (abajo, arriba) => redondo(angulo((q[arriba][0] - q[abajo][0]) * mira, q[abajo][1] - q[arriba][1]), 1);
  return { cabeza: ve(q, oreja) ? grados(hombro, oreja) : null, tronco: grados(cadera, hombro) };
}

/* ---------- Márgenes y cambios ---------- */
// Lo que puede moverse cada cifra solo por cómo quedó la foto. Con poca calidad, la mitad más
export const CIFRAS = {
  simetria: ['Simetría', 3, 0, ' de 100'], hombroCintura: ['Hombros sobre cintura', 0.06, 2, ''], hombroCadera: ['Hombros sobre cadera', 0.05, 2, ''],
  cinturaCadera: ['Cintura sobre cadera', 0.04, 2, ''], piernaTorso: ['Pierna sobre tronco', 0.06, 2, ''], hombros: ['Inclinación de hombros', 1.5, 1, '°'],
  cadera: ['Inclinación de cadera', 1.5, 1, '°'], cabeza: ['Cabeza hacia adelante', 5, 1, '°'], tronco: ['Tronco hacia adelante', 3, 1, '°'],
};
export const margen = (clave, medida) => +(CIFRAS[clave][1] * (medida?.calidad < 0.7 ? 1.5 : 1)).toFixed(CIFRAS[clave][2]);
export const cifra = (v, dec = 1) => Number(v).toLocaleString('es-CO', { maximumFractionDigits: dec });

export const GRUPOS_IA = { hombros: 'Hombros', pecho: 'Pecho', brazos: 'Brazos', espalda: 'Espalda', abdomen: 'Abdomen', piernas: 'Piernas' };

// Del escaneo a al b. Solo es cambio lo que supera el margen del que peor salió
export function comparar(a, b, puntajes = true) {
  const filas = [], anotar = (clave, etiqueta, antes, ahora, m, dec, uni) => {
    if (!Number.isFinite(antes) || !Number.isFinite(ahora)) return;
    const dif = +(ahora - antes).toFixed(dec);
    filas.push({ clave, etiqueta, antes, ahora, dif, margen: m, dec, uni, cambio: Math.abs(dif) > m });
  };
  if (puntajes) {
    anotar('total', 'Puntaje de la IA', a.ia?.total, b.ia?.total, 5, 0, ' de 100');
    for (const [k, t] of Object.entries(GRUPOS_IA)) anotar(`ia-${k}`, t, a.ia?.grupos?.[k], b.ia?.grupos?.[k], 6, 0, ' de 100');
  }
  for (const [k, [etiqueta, , dec, uni]] of Object.entries(CIFRAS)) anotar(k, etiqueta, a.medida?.[k], b.medida?.[k], Math.max(margen(k, a.medida), margen(k, b.medida)), dec, uni);
  anotar('peso', 'Peso', a.peso, b.peso, 0.5, 1, ' kg');
  return filas;
}

// Dos frases con cifras. El coach las lee como «último escaneo»
export function resumen(medida, peso, ia, puntajes = true) {
  const m = medida || {}, partes = [`simetría ${m.simetria} de 100`];
  if (m.hombroCintura) partes.push(`hombros ${cifra(m.hombroCintura, 2)} veces la cintura`, `cintura ${cifra(m.cinturaCadera, 2)} veces la cadera`);
  const una = `En las fotos: ${partes.join(', ')}.`;
  const mejorar = ia?.mejorar?.length ? ` Por mejorar: ${ia.mejorar.map((x) => GRUPOS_IA[x.grupo].toLowerCase()).join(', ')}.` : '';
  if (ia?.total >= 0 && puntajes) return `${una}${mejorar ? mejorar.replace(/\.$/, '') + ', con' : ' Con'} ${ia.total} de 100 en la valoración de la IA.`;
  if (mejorar) return `${una}${mejorar}`;
  return `${una} Hombros inclinados ${cifra(Math.abs(m.hombros))} grados${peso ? ` y peso de ${cifra(peso)} kg` : ''}.`;
}
