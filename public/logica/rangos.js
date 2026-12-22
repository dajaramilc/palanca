// Fuerza en puntos (0 a 100) y rangos. Escala propia y aproximada: usa repeticiones y pesos de tablas públicas de fuerza.
import { EJ, FAMILIAS, MUSCULOS } from '../datos/datos.js';

const DIA = 864e5;
const entre = (v, a, b) => Math.min(b, Math.max(a, v));

// Nombre, puntaje desde el que empieza y color del material
export const RANGOS = [
  ['Arena', 0, '#d8c8bb'], ['Tiza', 12, '#fbfbfe'], ['Madera', 25, '#a8785f'], ['Cobre', 40, '#cb6d4c'], ['Hierro', 54, '#595a6b'],
  ['Acero', 67, '#a9b4c6'], ['Titanio', 78, '#5f8ea3'], ['Diamante', 88, '#86e0ea'], ['Palanca', 96, '#6b2fd9'],
];
export const GRUPOS = {
  pecho: ['Pecho', { pecho: 1 }], espalda: ['Espalda', { dorsal: 0.5, trapecio: 0.3, lumbar: 0.2 }], hombros: ['Hombros', { hombro: 1 }],
  brazos: ['Brazos', { biceps: 0.4, triceps: 0.45, antebrazo: 0.15 }], core: ['Abdomen', { abdomen: 1 }],
  piernas: ['Piernas', { cuadriceps: 0.35, isquio: 0.25, gluteo: 0.25, pantorrilla: 0.15 }],
};
export const grupoDe = (m) => Object.keys(GRUPOS).find((g) => GRUPOS[g][1][m]);

// Cada rango tiene 3 muescas, menos el último. orden sirve para saber si se subió
export function rangoDe(p) {
  if (p === null || p === undefined) return null;
  let i = RANGOS.length - 1;
  while (i > 0 && p < RANGOS[i][1]) i--;
  const [nombre, desde, color] = RANGOS[i], ultimo = i === RANGOS.length - 1;
  const paso = ultimo ? 0 : (RANGOS[i + 1][1] - desde) / 3;
  const muesca = ultimo ? 0 : entre(Math.floor((p - desde) / paso) + 1, 1, 3);
  const meta = ultimo ? 100 : desde + paso * muesca;
  return { i, nombre, color, muesca, texto: ultimo ? nombre : `${nombre} ${muesca}`, orden: i * 3 + muesca, meta, avance: ultimo ? 1 : (p - (meta - paso)) / paso };
}

// Puntos de cada escalón: [al llegar al mínimo del rango, al llegar al máximo]
const PUNTOS = {
  'flex-inclinada': [4, 10], 'flex-diamante': [20, 35], 'flex-arquera': [38, 52], 'flex-pseudo': [45, 60], 'flex-una-asistida': [55, 68], 'flex-una': [72, 86],
  colgado: [2, 6], 'dom-negativa': [5, 10], 'dom-banda': [8, 15], 'dom-pausa': [45, 58], 'dom-arquera': [60, 75], 'dom-una-asistida': [78, 88], 'dom-una': [94, 99],
  'remo-alto': [6, 14], 'remo-aus': [16, 30], 'remo-pies': [30, 44], 'remo-arquero': [46, 60], 'remo-tuck': [60, 76],
  'fondo-soporte': [4, 10], 'fondo-negativo': [8, 14], 'fondo-recta': [24, 40], 'fondo-anillas': [38, 56], 'fondo-coreano': [58, 74],
  pica: [14, 26], 'pica-elevada': [28, 42], 'pino-pared': [30, 44], 'pino-negativo': [42, 52], 'pino-flex': [54, 74], 'pino-libre': [58, 74], 'pino-flex-libre': [82, 97],
  'front-tuck': [28, 42], 'front-tuck-adv': [44, 58], 'front-una': [58, 70], 'front-straddle': [74, 88], 'front-full': [88, 98],
  'planche-lean': [14, 26], 'planche-rana': [20, 32], 'planche-tuck': [42, 58], 'planche-tuck-adv': [60, 76], 'planche-straddle': [84, 94], 'planche-full': [95, 99.5],
  'mu-explosiva': [36, 48], 'mu-transicion': [38, 48], 'mu-negativo': [46, 56], 'mu-banda': [50, 60], mu: [62, 84], 'mu-anillas': [72, 92],
  sent: [6, 14], zancada: [12, 24], bulgara: [24, 36], 'pistol-caja': [36, 48], pistol: [50, 66], camaron: [60, 74],
  puente: [4, 10], 'puente-una': [12, 24], 'curl-toalla': [26, 40], 'nordico-neg': [42, 56], nordico: [66, 86],
  hollow: [8, 22], 'rodillas-colgado': [16, 28], 'lsit-tuck': [28, 40], 'piernas-colgado': [38, 52], lsit: [50, 66], 'pies-barra': [56, 70], dragon: [74, 88],
  'back-aleman': [20, 32], 'back-tuck': [34, 48], 'back-tuck-adv': [48, 60], 'back-straddle': [64, 78], 'back-full': [80, 92],
  'bandera-soporte': [22, 34], 'bandera-tuck': [42, 56], 'bandera-tuck-adv': [56, 68], 'bandera-straddle': [70, 84], 'bandera-full': [86, 97],
};
// Repeticiones que suelen hacer personas de cada nivel
const CURVAS = {
  flex: [[0, 0], [5, 5], [20, 20], [40, 50], [64, 80], [90, 95], [120, 99.5]],
  dom: [[0, 0], [1, 5], [6, 20], [13, 50], [23, 80], [32, 95], [45, 99.5]],
  fondo: [[0, 0], [1, 5], [10, 20], [20, 50], [31, 80], [44, 95], [60, 99.5]],
};
// Fuerza con pesas respecto a una persona intermedia del mismo peso corporal
const RELATIVA = [[0, 0], [0.45, 5], [0.7, 20], [1, 50], [1.35, 80], [1.7, 95], [2.1, 99.5]];
const MUJER = { peso: { empuje: 0.58, tiron: 0.6, pierna: 0.76, core: 0.7 }, reps: 1.9 };

function interpolar(x, puntos) {
  for (let i = 1; i < puntos.length; i++) {
    const [x0, y0] = puntos[i - 1], [x1, y1] = puntos[i];
    if (x <= x1) return Math.max(0, y0 + ((y1 - y0) * (x - x0)) / (x1 - x0));
  }
  return puntos.at(-1)[1];
}
// Por debajo del mínimo vale menos; pasado el máximo suma cada vez menos
function porRango([a, b], min, max, r) {
  if (r < min) return a * (0.5 + (0.5 * r) / min);
  if (r <= max) return a + ((b - a) * (r - min)) / (max - min || 1);
  return Math.min(99.5, b + 12 * (1 - Math.exp(-(r - max) / max)));
}

export const unaRep = (kg, r) => kg * (1 + Math.min(r, 15) / 30);

// Puntos de una serie, o null si ese ejercicio no mide fuerza
export function puntosDe(e, serie, pesoCorporal, sexo) {
  let r = serie.r;
  if (!(r > 0)) return null;
  const mujer = sexo === 'm', kg = serie.kg || 0;
  if (e.lastre && kg) {
    // Lo que levantas en total, convertido a las repeticiones que harías sin peso
    const cuerpo = pesoCorporal * e.lastre.parte, total = cuerpo + (e.lastre.ayuda ? -kg : kg);
    r = Math.max(0.2, 30 * ((total * (1 + r / 30)) / cuerpo - 1));
  }
  const curva = CURVAS[e.lastre?.como || e.id];
  if (curva && !(e.lastre?.ayuda && !kg)) return interpolar(mujer ? r * MUJER.reps : r, curva);
  if (e.peso) {
    if (!kg) return null;
    const maximo = e.unidad === 's' ? kg * (1 + Math.min(r, 60) / 120) : unaRep(kg, r);
    return interpolar(maximo / (e.ref * (mujer ? MUJER.peso[e.tipo] : 1) * 75 * (pesoCorporal / 75) ** 0.67), RELATIVA);
  }
  const puntos = PUNTOS[e.id] || e.nivel;
  return puntos ? porRango(puntos, e.min, e.max, mujer && e.unidad === 'r' ? r * 1.4 : r) : null;
}

// Peso corporal en una fecha: el último anotado hasta entonces o, si no hay, el primero
export function pesoEn(estado, fecha = Date.now()) {
  const p = [...(estado.peso || [])].sort((a, b) => a.t - b.t);
  return (p.filter((x) => x.t <= fecha + DIA).at(-1) || p[0])?.kg || (estado.perfil?.sexo === 'm' ? 62 : 75);
}

export const VIGENTE = 42; // días en los que una marca cuenta completa
const PISO = 0.85; // de ahí no baja aunque pares

// Todo lo que se sabe de la fuerza a una fecha: ejercicios, palancas, músculos, grupos y total
export function fuerza(estado, hasta = Date.now()) {
  const sexo = estado.perfil?.sexo, ej = {}, fam = {}, musculos = {}, grupos = {};
  for (const s of estado.sesiones) {
    if (s.fecha > hasta) continue;
    const pc = pesoEn(estado, s.fecha), viva = hasta - s.fecha <= VIGENTE * DIA;
    for (const it of s.items) {
      const e = EJ[it.ej];
      if (!e) continue;
      for (const x of it.series) {
        if (!x.ok || x.t === 'c') continue;
        const p = puntosDe(e, x, pc, sexo);
        if (p === null) continue;
        const a = (ej[e.id] ??= { mejor: 0, reciente: 0 });
        if (p > a.mejor) Object.assign(a, { mejor: p, serieMejor: x, fecha: s.fecha });
        if (viva && p > a.reciente) Object.assign(a, { reciente: p, serie: x });
      }
    }
  }
  for (const a of Object.values(ej)) a.puntos = Math.max(a.reciente, a.mejor * PISO);
  for (const [k, f] of Object.entries(FAMILIAS)) {
    const conDatos = f.pasos.map((p) => p[0]).filter((id) => ej[id]).sort((a, b) => ej[b].puntos - ej[a].puntos)[0];
    const n = estado.niveles[k] ?? -1;
    if (conDatos) fam[k] = { puntos: ej[conDatos].puntos, ej: conDatos };
    else if (n >= 0) { const e = EJ[f.pasos[n][0]]; fam[k] = { puntos: puntosDe(e, { r: e.min }, pesoEn(estado, hasta), sexo) || 0, ej: e.id, estimado: true }; }
  }
  // De cada palanca cuenta solo su mejor escalón
  const fuentes = [...Object.values(fam), ...Object.entries(ej).filter(([id]) => !EJ[id].fam).map(([id, a]) => ({ puntos: a.puntos, ej: id }))];
  for (const m of Object.keys(MUSCULOS)) {
    const lista = fuentes.filter((x) => EJ[x.ej].musculos[m] >= 0.4).map((x) => ({ ...x, puntos: x.puntos * (0.85 + 0.15 * EJ[x.ej].musculos[m]) })).sort((a, b) => b.puntos - a.puntos);
    // Sumar un ejercicio nunca baja el puntaje: el mejor pesa 85 % y los dos siguientes lo respaldan
    musculos[m] = lista.length ? { puntos: 0.85 * lista[0].puntos + 0.1 * (lista[1]?.puntos || 0) + 0.05 * (lista[2]?.puntos || 0), fuentes: lista.slice(0, 5), estimado: lista.every((x) => x.estimado) } : null;
  }
  for (const [g, [, pesos]] of Object.entries(GRUPOS)) {
    const con = Object.entries(pesos).filter(([m]) => musculos[m]);
    grupos[g] = con.length ? con.reduce((s, [m, w]) => s + musculos[m].puntos * w, 0) : null;
  }
  const llenos = Object.values(grupos).filter((v) => v !== null);
  return { ej, fam, musculos, grupos, total: llenos.length >= 4 ? llenos.reduce((a, b) => a + b, 0) / 6 : null, faltan: Object.keys(grupos).filter((g) => grupos[g] === null) };
}

// Lo mínimo que hay que hacer para la próxima muesca de un ejercicio
export function siguiente(estado, id, f = fuerza(estado)) {
  const e = EJ[id], a = f.ej[id], sexo = estado.perfil?.sexo, pc = pesoEn(estado);
  const base = a ? a.serie || a.serieMejor : null, ahora = a ? a.puntos : 0;
  const meta = rangoDe(ahora);
  if (!meta || meta.meta >= 100) return null;
  const da = (s) => (puntosDe(e, s, pc, sexo) ?? -1) >= meta.meta;
  const rango = rangoDe(meta.meta).texto, u = e.unidad === 's' ? ' segundos' : ' repeticiones';
  if (e.peso) {
    const r = entre(base?.r || e.min, e.min, e.max);
    for (let kg = 2.5; kg <= 400; kg += 2.5) if (da({ r, kg })) return { rango, texto: `${r}${e.unidad === 's' ? ' segundos' : ' repeticiones'} con ${String(kg).replace('.', ',')} kg`, serie: { r, kg } };
    return null;
  }
  const kg = e.lastre && !e.lastre.ayuda ? base?.kg || null : null;
  for (let r = 1; r <= Math.max(60, e.max * 2); r++) if (da({ r, kg })) return { rango, texto: `${r}${r === 1 ? u.slice(0, -1).replace('repeticione', 'repetición') : u}${kg ? ` con ${kg} kg` : ''}`, serie: { r, kg } };
  return null;
}
