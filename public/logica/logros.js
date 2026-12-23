// Progreso sin pantalla: calendario, semana contra semana, volumen por músculo, un ejercicio en el tiempo, récords, historial y logros.
import { EJ, FAMILIAS, MUSCULOS } from '../datos/datos.js';
import { DIA, clave, inicioSemana, semanaAntes, vale, totales, comparar, racha, enPausa, historial, marcasNuevas, seriesPorMusculo } from './logica.js';
import { RANGOS, VIGENTE, fuerza, rangoDe, puntosDe, pesoEn, unaRep } from './rangos.js';
import { META_SERIES } from './plan.js';

const suma = (l) => l.reduce((a, b) => a + b, 0);
const mayor = (l) => l.reduce((a, b) => Math.max(a, b), 0);
const menor = (l) => l.reduce((a, b) => Math.min(a, b), Infinity);
const entre = (v, a, b) => Math.min(b, Math.max(a, v));
const n1 = (v) => Number(v).toLocaleString('es-CO', { maximumFractionDigits: 1 });
// Siempre se ordena una copia: el estado guardado no se toca
const cron = (estado) => [...estado.sesiones].sort((a, b) => a.fecha - b.fecha);
const mediodia = (t) => { const d = new Date(t); d.setHours(12, 0, 0, 0); return d; };
const sumaDias = (t, n) => { const d = new Date(t); d.setDate(d.getDate() + n); return d.getTime(); };
// Del texto 2026-12-22 al mediodía de ese día; el mediodía evita errores con el cambio de hora
export const deClave = (k) => { const [a, m, d] = k.split('-').map(Number); return new Date(a, m - 1, d, 12).getTime(); };

/* ---------- Calendario ---------- */
// El mes en semanas que empiezan en lunes. Los huecos de otros meses son null. tam (0,66 a 1) es el tamaño del disco
export function calendario(estado, anio, mes, ahora = Date.now()) {
  const hoy = clave(ahora), por = new Map();
  const dia = (k) => { if (!por.has(k)) por.set(k, { ss: [], os: [] }); return por.get(k); };
  for (const s of estado.sesiones) dia(clave(s.fecha)).ss.push(s);
  for (const o of estado.otras || []) dia(clave(o.fecha)).os.push(o);
  const primero = new Date(anio, mes, 1, 12), dias = new Date(anio, mes + 1, 0).getDate();
  const celdas = Array((primero.getDay() + 6) % 7).fill(null), resumen = { entrenos: 0, dias: 0, otras: 0, pausas: 0 };
  for (let n = 1; n <= dias; n++) {
    const f = new Date(anio, mes, n, 12), k = clave(f), ss = por.get(k)?.ss || [], os = por.get(k)?.os || [], p = enPausa(estado.pausas, f);
    const series = suma(ss.map((s) => totales([s]).series)), min = suma(os.map((o) => o.min || 0));
    celdas.push({ clave: k, dia: n, hoy: k === hoy, futuro: k > hoy, entrenos: ss.length, otras: os.length, series, min, pausa: p ? p.motivo || 'Pausa' : null, tam: ss.length ? entre(0.66 + series / 60, 0.66, 1) : os.length ? entre(0.66 + min / 300, 0.66, 1) : 0 });
    resumen.entrenos += ss.length; resumen.dias += ss.length ? 1 : 0; resumen.otras += os.length; resumen.pausas += p && !ss.length && !os.length ? 1 : 0;
  }
  while (celdas.length % 7) celdas.push(null);
  return { anio, mes, t: primero.getTime(), semanas: Array.from({ length: celdas.length / 7 }, (_, i) => celdas.slice(i * 7, i * 7 + 7)), resumen };
}

// Del primer mes con algo registrado al mes en curso: no tiene sentido pasear por meses vacíos
export function limitesCalendario(estado, ahora = Date.now()) {
  const fechas = [...estado.sesiones.map((s) => s.fecha), ...(estado.otras || []).map((o) => o.fecha), ...(estado.pausas || []).map((p) => p.desde)].filter(Number.isFinite);
  const a = new Date(Math.min(ahora, menor(fechas))), h = new Date(ahora);
  return { desde: { anio: a.getFullYear(), mes: a.getMonth() }, hasta: { anio: h.getFullYear(), mes: h.getMonth() } };
}
export function mesVecino(m, paso, limites) {
  const v = new Date(m.anio, m.mes + paso, 1), c = entre(v.getFullYear() * 12 + v.getMonth(), limites.desde.anio * 12 + limites.desde.mes, limites.hasta.anio * 12 + limites.hasta.mes);
  return { anio: Math.floor(c / 12), mes: c % 12 };
}

// Lo que hubo un día: sus entrenos y sus otras actividades (con su lugar en la lista, para poder borrarlas)
export function delDia(estado, k) {
  return { sesiones: estado.sesiones.filter((s) => clave(s.fecha) === k).sort((a, b) => a.fecha - b.fecha), otras: (estado.otras || []).map((o, i) => ({ ...o, i })).filter((o) => clave(o.fecha) === k) };
}

/* ---------- Semana contra semana ---------- */
// Esta semana y la pasada hasta el mismo momento. v va de 0 a 1 contra la mayor de las dos
export function semanaVs(estado, ahora = Date.now()) {
  const { esta, misma, pasada } = comparar(estado, ahora);
  return { vacia: !estado.sesiones.length, filas: [['entrenos', 'entrenos'], ['series', 'series'], ['kg', 'kilos'], ['min', 'minutos']].map(([campo, id]) => {
    const a = Math.round(esta[campo]), b = Math.round(misma[campo]), tope = Math.max(a, b);
    return { id, esta: a, misma: b, pasada: Math.round(pasada[campo]), dif: a - b, vEsta: tope ? a / tope : 0, vMisma: tope ? b / tope : 0 };
  }) };
}

/* ---------- Volumen por músculo ---------- */
// Series por músculo en 7 o 28 días contra las series por semana que busca el objetivo. En 28 días se compara el promedio semanal
export function volumenPorMusculo(estado, dias = 7, ahora = Date.now()) {
  const objetivo = META_SERIES[estado.perfil?.objetivo] ? estado.perfil.objetivo : 'fuerza', [bajo, alto] = META_SERIES[objetivo], tope = alto * 1.5;
  const crudo = seriesPorMusculo(estado.sesiones, ahora, dias);
  const musculos = Object.keys(MUSCULOS).map((m) => {
    const semana = dias === 7 ? Math.round(crudo[m]) : Math.round((crudo[m] * 70) / dias) / 10;
    return { m, series: Math.round(crudo[m]), semana, v: Math.min(1, semana / tope), tono: Math.min(1, semana / alto), estado: semana < bajo ? 'falta' : semana <= alto ? 'bien' : 'paso' };
  }).sort((a, b) => b.semana - a.semana || b.series - a.series || MUSCULOS[a.m].localeCompare(MUSCULOS[b.m], 'es'));
  // Series de verdad: una serie de dominadas es una sola aunque trabaje varios músculos
  let series = 0;
  for (const s of estado.sesiones) if (s.fecha <= ahora && ahora - s.fecha <= dias * DIA) for (const it of s.items) if (EJ[it.ej] && !['movilidad', 'cardio'].includes(EJ[it.ej].tipo)) series += it.series.filter(vale).length;
  return { dias, objetivo, bajo, alto, franja: [bajo / tope, alto / tope], series, musculos };
}

/* ---------- Un ejercicio en el tiempo ---------- */
export const MEDIDAS = { serie: 'Mejor serie', volumen: 'Volumen', rm: 'Máximo estimado' };
export const PERIODOS = { '3m': 92, '1a': 365, todo: Infinity };

// Ejercicios con series válidas, de los más repetidos a los menos
export function ejerciciosHechos(estado) {
  const por = new Map();
  for (const s of estado.sesiones) for (const it of s.items) if (EJ[it.ej] && it.series.some(vale)) {
    const x = por.get(it.ej) || { id: it.ej, veces: 0, ultima: 0 };
    x.veces++; x.ultima = Math.max(x.ultima, s.fecha); por.set(it.ej, x);
  }
  return [...por.values()].sort((a, b) => b.veces - a.veces || b.ultima - a.ultima);
}

// Un punto por sesión. El máximo estimado solo existe en ejercicios con peso: en los demás se cae a la mejor serie
export function evolucion(estado, id, medida = 'serie', periodo = '3m', ahora = Date.now()) {
  const e = EJ[id];
  if (!e) return null;
  const hayRm = !!e.peso && e.unidad === 'r', m = medida === 'rm' && !hayRm ? 'serie' : medida in MEDIDAS ? medida : 'serie';
  const valor = {
    serie: (ss) => mayor(ss.map((x) => (e.peso ? x.kg || 0 : x.r))),
    volumen: (ss) => suma(ss.map((x) => x.r * (e.peso ? x.kg || 0 : 1))),
    rm: (ss) => mayor(ss.map((x) => unaRep(x.kg || 0, x.r))),
  }[m];
  const todas = historial(estado.sesiones, id).reverse(), dias = PERIODOS[periodo] ?? Infinity;
  const puntos = todas.filter((h) => ahora - h.fecha <= dias * DIA).map((h) => ({ t: h.fecha, v: Math.round(valor(h.series) * 10) / 10 })).filter((p) => p.v > 0);
  return { id, medida: m, periodo, hayRm, unidad: e.peso || m === 'rm' ? ' kg' : e.unidad === 's' ? ' s' : '', puntos, sesiones: todas.length };
}

/* ---------- Récords e historial ---------- */
// Las marcas que cada sesión rompió frente a todo lo anterior, de la más nueva a la más vieja. Solo mira las últimas sesiones
export function recordsRecientes(estado, n = 8, vista = 150) {
  const ord = cron(estado), res = [];
  for (let i = ord.length - 1; i > 0 && res.length < n && ord.length - i <= vista; i--) {
    for (const r of marcasNuevas({ ...estado, sesiones: ord.slice(0, i) }, ord[i].items)) res.push({ ...r, fecha: ord[i].fecha });
  }
  return res.slice(0, n);
}
export const marcasDelDia = (estado, s) => marcasNuevas({ ...estado, sesiones: estado.sesiones.filter((x) => x.fecha < s.fecha) }, s.items);

// Sesiones de la más nueva a la más vieja, agrupadas por mes. total del mes cuenta también las que aún no se muestran
export function historialPorMes(estado, limite = 20) {
  const orden = [...estado.sesiones].sort((a, b) => b.fecha - a.fecha), mes = (t) => clave(t).slice(0, 7), cuenta = new Map(), meses = [];
  for (const s of orden) cuenta.set(mes(s.fecha), (cuenta.get(mes(s.fecha)) || 0) + 1);
  for (const s of orden.slice(0, limite)) {
    const k = mes(s.fecha);
    if (meses.at(-1)?.clave !== k) meses.push({ clave: k, t: s.fecha, total: cuenta.get(k), sesiones: [] });
    meses.at(-1).sesiones.push(s);
  }
  return { meses, total: orden.length, quedan: Math.max(0, orden.length - limite) };
}
export function resumenSesion(s) {
  const t = totales([s]);
  return { ejercicios: s.items.filter((i) => i.series.some(vale)).length, series: t.series, kg: Math.round(t.kg), min: s.min || 0 };
}

// El año del resumen: el actual si ya tiene entrenos y, si no, el último año con entrenos
export function anioDeResumen(estado, ahora = Date.now()) {
  const anios = [...new Set(estado.sesiones.map((s) => new Date(s.fecha).getFullYear()))].sort((a, b) => b - a), actual = new Date(ahora).getFullYear();
  const anio = anios.includes(actual) ? actual : anios[0];
  if (anio === undefined) return null;
  const ss = estado.sesiones.filter((s) => new Date(s.fecha).getFullYear() === anio);
  return { anio, entrenos: ss.length, dias: new Set(ss.map((s) => clave(s.fecha))).size };
}

/* ---------- Rachas y semanas cumplidas ---------- */
// La racha de rachaDias() calculada día por día desde el primer registro. Así se sabe cuál fue la mejor y cuándo llegó a cada meta.
// Las mismas reglas: aguanta 2 descansos seguidos y los días de pausa ni suman ni rompen
export function rachaHistorica(estado, ahora = Date.now(), metas = []) {
  const registros = [...estado.sesiones, ...(estado.otras || [])], activos = new Set(registros.map((s) => clave(s.fecha)));
  const res = { mejor: 0, actual: 0, cuando: Object.fromEntries(metas.map((m) => [m, null])) };
  if (!registros.length) return res;
  const d = mediodia(menor(registros.map((s) => s.fecha))), fin = clave(ahora);
  let cuenta = 0, huecos = 0, viva = false;
  for (; clave(d) <= fin; d.setDate(d.getDate() + 1)) {
    const previa = viva ? cuenta : 0; // un día sin entrenar no suma ni rompe hasta que termina
    if (activos.has(clave(d))) { if (!viva) cuenta = 0; viva = true; cuenta++; huecos = 0; }
    else if (viva && !enPausa(estado.pausas, d)) { huecos++; if (huecos > 2) { viva = false; cuenta = 0; } else cuenta++; }
    const v = activos.has(clave(d)) ? cuenta : previa;
    res.actual = v; res.mejor = Math.max(res.mejor, v);
    for (const m of metas) if (v >= m && res.cuando[m] === null) res.cuando[m] = d.getTime();
  }
  return res;
}

// Semanas con los días que la persona eligió. llego[n]: cuándo se completó la semana número n de una tanda seguida
function semanasCumplidas(ord, dias) {
  const por = new Map(), llego = {};
  for (const s of ord) {
    const w = inicioSemana(s.fecha);
    if (!por.has(w)) por.set(w, { dias: new Set(), fecha: null });
    const x = por.get(w); x.dias.add(clave(s.fecha));
    if (x.fecha === null && x.dias.size >= dias) x.fecha = s.fecha;
  }
  let seguidas = 0, antes = null;
  for (const [w, x] of [...por].filter(([, y]) => y.fecha !== null).sort((a, b) => a[0] - b[0])) {
    seguidas = antes !== null && semanaAntes(w) === antes ? seguidas + 1 : 1; antes = w;
    llego[seguidas] ??= x.fecha;
  }
  return llego;
}

/* ---------- Logros ---------- */
const ids = (...l) => new Set(l);
export const CONJUNTOS = {
  dominadas: ids('dom', 'dom-pausa', 'dom-arquera', 'dom-una-asistida', 'dom-una', 'dom-supina', 'dom-neutra', 'dom-ancha', 'dom-comando', 'dom-lastre'),
  fondos: ids('fondo', 'fondo-recta', 'fondo-anillas', 'fondo-coreano', 'fondo-lastre'),
  pinos: ids('pino-pared', 'pino-libre'), front: ids('front-tuck'), muscleups: ids('mu', 'mu-anillas'), lsit: ids('lsit'), pistol: ids('pistol', 'camaron'), colgado: ids('colgado'),
  ultimos: new Set(Object.values(FAMILIAS).filter((f) => f.habilidad).map((f) => f.pasos.at(-1)[0])),
};
const esFlexion = (id) => (id === 'flex' || id.startsWith('flex-')) && id !== 'flex-escapular';

const logro = (id, nombre, detalle, fecha, avance, resta) => ({ id, nombre, detalle, hecho: fecha != null, fecha: fecha ?? null, avance: fecha != null ? 1 : entre(avance, 0, 0.99), falta: fecha != null ? '' : resta });
const falta = (n, uno, varios) => `${n === 1 ? 'Te falta' : 'Te faltan'} ${n1(n)} ${n === 1 ? uno : varios}`;

// Primera sesión en la que lo acumulado llega a la meta
function acumula(ord, valor, meta) {
  let total = 0;
  for (const s of ord) { total += valor(s); if (total >= meta) return { fecha: s.fecha, total }; }
  return { fecha: null, total };
}
// La mejor serie válida de estos ejercicios y cuándo llegó al mínimo
function mejorSerie(ord, conjunto, minimo) {
  let mejor = 0, fecha = null;
  for (const s of ord) for (const it of s.items) if (conjunto.has(it.ej)) for (const x of it.series) if (vale(x)) { mejor = Math.max(mejor, x.r); if (fecha === null && x.r >= minimo) fecha = s.fecha; }
  return { fecha, mejor };
}
// Repeticiones de cierto tipo de ejercicio dentro de una misma semana de lunes a domingo
function mejorSemana(ord, cuales, meta) {
  const semanas = new Map(); let mejor = 0, fecha = null;
  for (const s of ord) {
    const n = suma(s.items.filter((it) => cuales(it.ej)).flatMap((it) => it.series.filter(vale)).map((x) => x.r));
    if (!n) continue;
    const w = inicioSemana(s.fecha), t = (semanas.get(w) || 0) + n;
    semanas.set(w, t); mejor = Math.max(mejor, t);
    if (fecha === null && t >= meta) fecha = s.fecha;
  }
  return { fecha, mejor };
}
// Músculos con al menos una serie en una misma semana
function semanaCompleta(ord) {
  const por = new Map(), total = Object.keys(MUSCULOS).length;
  for (const s of ord) { const w = inicioSemana(s.fecha); if (!por.has(w)) por.set(w, []); por.get(w).push(s); }
  let mejor = 0, fecha = null;
  for (const ss of por.values()) for (let j = 1; j <= ss.length; j++) {
    const n = Object.values(seriesPorMusculo(ss.slice(0, j), ss[j - 1].fecha, 7)).filter((v) => v >= 1).length;
    mejor = Math.max(mejor, n);
    if (n === total && fecha === null) fecha = ss[j - 1].fecha;
  }
  return { mejor, fecha, total };
}
// Primer día en que la fuerza total llegó a cada rango, con las series registradas (sin contar los niveles que se eligieron al empezar).
// fuerza() solo usa de cada ejercicio su mejor serie y la mejor de los últimos 42 días: con eso basta y no se recorre todo el historial cada vez
function rangosAlcanzados(estado) {
  const ord = cron(estado), medido = { ...estado, niveles: {} }, sets = [], primera = Array(RANGOS.length).fill(null);
  for (const s of ord) {
    const pc = pesoEn(estado, s.fecha);
    for (const it of s.items) {
      const e = EJ[it.ej];
      if (e) for (const x of it.series) if (x.ok && x.t !== 'c') { const p = puntosDe(e, x, pc, estado.perfil?.sexo); if (p !== null) sets.push({ ej: it.ej, t: s.fecha, p, x }); }
    }
  }
  const mejor = new Map(); let lo = 0, hi = 0, tope = 0;
  for (const s of ord) {
    for (; hi < sets.length && sets[hi].t <= s.fecha; hi++) { const m = mejor.get(sets[hi].ej); if (!m || sets[hi].p > m.p) mejor.set(sets[hi].ej, sets[hi]); }
    while (lo < hi && s.fecha - sets[lo].t > VIGENTE * DIA) lo++;
    const reciente = new Map();
    for (let i = lo; i < hi; i++) { const r = reciente.get(sets[i].ej); if (!r || sets[i].p > r.p) reciente.set(sets[i].ej, sets[i]); }
    const mejores = [...mejor.values(), ...reciente.values()].map((m) => ({ fecha: m.t, items: [{ ej: m.ej, series: [m.x] }] }));
    const r = rangoDe(fuerza({ ...medido, sesiones: mejores }, s.fecha).total);
    while (r && tope < r.i) primera[++tope] = s.fecha;
  }
  return primera;
}
// La primera vez que se volvió a registrar algo después de una pausa terminada
function volvio(estado, ahora) {
  const regs = [...estado.sesiones, ...(estado.otras || [])].map((s) => s.fecha).filter((t) => t <= ahora).sort((a, b) => a - b);
  let fecha = null;
  for (const p of estado.pausas || []) if (p.hasta) { const t = regs.find((r) => clave(r) > clave(p.hasta)); if (t !== undefined && (fecha === null || t < fecha)) fecha = t; }
  return { fecha, hay: (estado.pausas || []).length > 0 };
}

const HITOS = [
  ['dominada-1', 'Primera dominada', 'Sube la barbilla sobre la barra desde los brazos estirados.', 'dominadas', 1, 'r', 'Todavía no registras una dominada'],
  ['dominadas-10', 'Diez dominadas', 'Haz 10 dominadas seguidas en una sola serie.', 'dominadas', 10, 'r', 'Todavía no registras una dominada'],
  ['fondos-10', 'Diez fondos', 'Haz 10 fondos seguidos en paralelas o en barra.', 'fondos', 10, 'r', 'Todavía no registras un fondo'],
  ['pino-30', 'Pino de 30 segundos', 'Sostén un pino 30 segundos, en pared o libre.', 'pinos', 30, 's', 'Todavía no registras un pino'],
  ['front-1', 'Front lever, primer paso', 'Sostén un front lever agrupado.', 'front', 1, 's', 'Todavía no lo registras'],
  ['muscleup-1', 'Primer muscle-up', 'Haz un muscle-up completo, en barra o en anillas.', 'muscleups', 1, 'r', 'Todavía no registras un muscle-up'],
  ['lsit-1', 'Primer L-sit', 'Sostén un L-sit con las piernas rectas.', 'lsit', 1, 's', 'Todavía no registras un L-sit'],
  ['pistol-1', 'Primera pistol', 'Haz una sentadilla a una pierna, completa y sin ayuda.', 'pistol', 1, 'r', 'Todavía no registras una pistol'],
  ['colgado-60', 'Un minuto colgado', 'Cuélgate de la barra 60 segundos seguidos.', 'colgado', 60, 's', 'Todavía no registras un colgado'],
  ['habilidad-completa', 'Habilidad completa', 'Llega al último escalón de una habilidad: pino, front lever, planche, muscle-up, back lever o bandera.', 'ultimos', 1, 'r', 'Todavía no llegas al último escalón de ninguna'],
];

// ~33 logros con lo que hay en el estado. falta dice cuánto queda (vacío si ya está hecho); avance va de 0 a 1
export function logros(estado, ahora = Date.now()) {
  const ord = cron(estado), dias = Math.max(1, estado.perfil?.dias || 3), otras = estado.otras || [], lista = [];
  const dar = (...a) => lista.push(logro(...a));
  const registros = [...ord, ...otras].map((s) => s.fecha), primero = registros.length ? menor(registros) : null;

  const entrenos = (id, nombre, n, detalle) => { const c = acumula(ord, () => 1, n); dar(id, nombre, detalle, c.fecha, c.total / n, falta(n - c.total, 'entreno', 'entrenos')); };
  entrenos('primer-entreno', 'Primer entreno', 1, 'Registra tu primer entreno.');
  entrenos('entrenos-10', 'Diez entrenos', 10, 'Registra 10 entrenos.');
  entrenos('entrenos-100', 'Cien entrenos', 100, 'Registra 100 entrenos.');

  const llego = semanasCumplidas(ord, dias), seguidas = racha(estado.sesiones, dias, ahora);
  const semanas = (id, nombre, n, detalle) => dar(id, nombre, detalle, llego[n] ?? null, seguidas / n, falta(n - seguidas, 'semana cumplida', 'semanas cumplidas'));
  semanas('semana-1', 'Semana cumplida', 1, `Entrena ${dias} ${dias === 1 ? 'día' : 'días'} en una misma semana, como elegiste.`);
  semanas('semanas-4', 'Un mes sin fallar', 4, 'Cumple tu semana 4 veces seguidas.');
  semanas('semanas-12', 'Tres meses seguidos', 12, 'Cumple tu semana 12 veces seguidas.');

  const rh = rachaHistorica(estado, ahora, [7, 30]);
  dar('racha-7', 'Racha de siete días', 'Llega a 7 días de racha. Aguanta 2 descansos seguidos.', rh.cuando[7], rh.actual / 7, falta(7 - rh.actual, 'día de racha', 'días de racha'));
  dar('racha-30', 'Racha de treinta días', 'Llega a 30 días de racha. Aguanta 2 descansos seguidos.', rh.cuando[30], rh.actual / 30, falta(30 - rh.actual, 'día de racha', 'días de racha'));
  const aniversario = primero === null ? null : sumaDias(primero, 365);
  dar('un-anio', 'Un año entrenando', 'Cumple un año desde tu primer registro.', aniversario !== null && aniversario <= ahora ? aniversario : null, primero === null ? 0 : (ahora - primero) / (365 * DIA), primero === null ? 'Empieza con tu primer registro' : falta(Math.ceil((aniversario - ahora) / DIA), 'día', 'días'));

  for (const [id, nombre, detalle, cual, minimo, u, aun] of HITOS) {
    const x = mejorSerie(ord, CONJUNTOS[cual], minimo);
    dar(id, nombre, detalle, x.fecha, x.mejor / minimo, x.mejor ? `${falta(minimo - x.mejor, u === 's' ? 'segundo' : 'repetición', u === 's' ? 'segundos' : 'repeticiones')} en una serie` : aun);
  }
  const fx = mejorSemana(ord, esFlexion, 100);
  dar('flexiones-100', 'Cien flexiones', 'Suma 100 flexiones en una misma semana, de cualquier tipo.', fx.fecha, fx.mejor / 100, fx.mejor ? `${falta(100 - fx.mejor, 'flexión', 'flexiones')} en tu mejor semana` : 'Todavía no registras flexiones');
  const kg = acumula(ord, (s) => totales([s]).kg, 10000);
  dar('toneladas-10', 'Diez toneladas', 'Mueve 10 toneladas con peso extra. Tu propio cuerpo no cuenta.', kg.fecha, kg.total / 10000, falta(Math.ceil((10000 - kg.total) / 100) / 10, 'tonelada', 'toneladas'));
  const se = acumula(ord, (s) => totales([s]).series, 1000);
  dar('series-1000', 'Mil series', 'Registra 1.000 series.', se.fecha, se.total / 1000, falta(1000 - se.total, 'serie', 'series'));
  const cu = semanaCompleta(ord);
  dar('todos-musculos', 'Cuerpo entero', `Trabaja los ${cu.total} músculos en una misma semana, con al menos una serie de cada uno.`, cu.fecha, cu.mejor / cu.total, cu.mejor ? `${falta(cu.total - cu.mejor, 'músculo', 'músculos')} en tu mejor semana` : 'Todavía no registras entrenos');

  const alcanzados = rangosAlcanzados(estado), f = fuerza({ ...estado, niveles: {} }, ahora), conPuntos = estado.ajustes?.puntajes !== false;
  RANGOS.slice(1).forEach(([nombre, desde], k) => {
    const resta = f.total === null ? 'Registra ejercicios de 4 grupos de músculos para tener rango' : conPuntos ? falta(Math.ceil(desde - f.total), 'punto de fuerza', 'puntos de fuerza') : 'Sube tu fuerza para llegar a este rango';
    dar(`rango-${nombre.toLowerCase()}`, `Rango ${nombre}`, `Con tus series registradas, llega al rango ${nombre}.`, alcanzados[k + 1], f.total === null ? 0 : f.total / desde, resta);
  });

  dar('actividad-1', 'Otra actividad', 'Registra una actividad fuera de tus entrenos: correr, nadar, caminar o lo que hagas.', otras.length ? menor(otras.map((o) => o.fecha)) : null, 0, 'Todavía no registras ninguna');
  const v = volvio(estado, ahora);
  dar('volver-pausa', 'Volver tras una pausa', 'Pausa tu racha por viaje, enfermedad o descanso, y vuelve a entrenar.', v.fecha, v.hay ? 0.5 : 0, v.hay ? 'Falta que vuelvas a entrenar' : 'Usa Pausar racha cuando lo necesites');
  return lista;
}

/* ---------- Memoria ---------- */
// Huella de los datos que cambian las cuentas pesadas. Si no cambió, se reusa lo calculado
export function huella(e) {
  let h = 17;
  const mezcla = (v) => { h = (Math.imul(h, 31) + (Number.isFinite(v) ? Math.round(v * 8) : 0)) | 0; };
  mezcla(e.perfil?.dias); mezcla(e.perfil?.sexo === 'm' ? 1 : 0); mezcla(e.ajustes?.puntajes === false ? 1 : 0);
  for (const s of e.sesiones) {
    mezcla(s.fecha % 1e9); mezcla(s.min);
    for (const it of s.items) { mezcla(it.ej.length * 131 + it.ej.charCodeAt(0)); for (const x of it.series) { mezcla(x.r); mezcla(x.kg); mezcla(x.ok ? 1 : 0); mezcla(x.t ? x.t.charCodeAt(0) : 0); } }
  }
  for (const o of e.otras || []) { mezcla(o.fecha % 1e9); mezcla(o.min); }
  for (const p of e.pausas || []) { mezcla(p.desde % 1e9); mezcla(p.hasta % 1e9); }
  for (const p of e.peso || []) { mezcla(p.t % 1e9); mezcla(p.kg); }
  return `${e.sesiones.length}.${h}`;
}
let guardados = {};
const recordar = (nombre, llave, calcular) => { if (guardados[nombre]?.llave !== llave) guardados[nombre] = { llave, valor: calcular() }; return guardados[nombre].valor; };
export const logrosDe = (estado, ahora = Date.now()) => recordar('logros', `${huella(estado)}|${clave(ahora)}`, () => logros(estado, ahora));
export const recordsDe = (estado) => recordar('records', huella(estado), () => recordsRecientes(estado));
