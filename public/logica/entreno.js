// Entreno en curso: qué serie sigue, descansos, superseries, intervalos y cierre. Sin pantalla, para poder probarlo.
import { EJ } from '../datos/datos.js';
import { seriesParaSubir, sugerir, vale, ascensos, marcasNuevas, media, clave, totales, historial } from './logica.js';
import { calentamiento, disponibles, tipoQueToca } from './plan.js';
import { fuerza, rangoDe } from './rangos.js';

const suma = (l) => l.reduce((a, b) => a + b, 0);
const FUERZA = ['empuje', 'tiron', 'pierna', 'core'];
export const RITMOS = [30, 45, 60, 75, 90, 120, 150, 180, 240];

/* ---------- Armar ---------- */
const serieNueva = (estado, it) => { const s = sugerir(estado, it.ej, it); return { r: s.r, kg: s.kg, ok: false }; };
const armar = (estado, it) => ({
  ej: it.ej, descanso: it.descanso || 90, ...(it.min && { min: it.min, max: it.max }), ...(it.g && { g: it.g }),
  series: Array.from({ length: it.series }, () => serieNueva(estado, it)),
});
// Series para llegar al peso de hoy: suben de a poco y no cuentan para las marcas
export const conBarra = (e) => !!e.peso && (['banca', 'militar', 'sentadilla-barra', 'rumano'].includes(e.id) || /con barra/i.test(e.nombre));
export function aproximacion(e, kg) {
  if (e.unidad !== 'r' || !FUERZA.includes(e.tipo) || !kg) return [];
  if (!e.peso) return e.lastre && !e.lastre.ayuda && kg >= 10 ? [{ r: 5, kg: null, t: 'c', ok: false }] : [];
  const barra = conBarra(e), paso = barra ? 5 : 2.5, l = [];
  for (const [parte, r] of kg >= 70 ? [[0.25, 10], [0.5, 5], [0.75, 3]] : kg >= 40 ? [[0.5, 8], [0.75, 4]] : kg >= 20 ? [[0.6, 8]] : []) {
    const x = Math.max(barra ? 20 : 2.5, Math.round((kg * parte) / paso) * paso);
    if (x < kg && x > (l.at(-1)?.kg || 0)) l.push({ r, kg: x, t: 'c', ok: false });
  }
  return l;
}
// Solo el primer ejercicio con peso de cada tipo (empuje, tirón, pierna): los demás llegan ya calientes
function conAproximacion(items) {
  const listos = new Set();
  for (const it of items) {
    const e = EJ[it.ej], previas = it.g || listos.has(e.tipo) ? [] : aproximacion(e, it.series[0]?.kg);
    if (previas.length) { it.series.unshift(...previas); listos.add(e.tipo); }
  }
  return items;
}
export const saltarAproximacion = (it) => { it.series = it.series.filter((s) => s.ok || s.t !== 'c'); };
// Cómo se llama una serie: las de calentamiento se cuentan aparte
export function lugarDe(it, j) {
  const c = it.series[j]?.t === 'c', suyas = it.series.filter((s) => (s.t === 'c') === c);
  return { c, n: suyas.indexOf(it.series[j]) + 1, de: suyas.length };
}
export function empezar(estado, { nombre, items, programa, rutina, tipo }, ahora = Date.now()) {
  const c = tipo === 'movilidad' ? [] : calentamiento(estado, items);
  return { nombre, inicio: ahora, ultima: ahora, programa: programa?.id || null, rutina: rutina || null, ...(tipo && tipo !== 'fuerza' && { tipo }), i: 0, pausa: null, calienta: c.length ? c : null, nota: '', items: conAproximacion(items.map((i) => armar(estado, i))) };
}
// Repite una sesión pasada con las mismas series; los pesos y repeticiones salen de lo que toca hoy
export const desdeSesion = (s) => ({ nombre: s.nombre, items: s.items.filter((i) => EJ[i.ej]).map((i) => ({ ej: i.ej, series: Math.max(1, i.series.filter((x) => x.t !== 'c').length), descanso: EJ[i.ej].habilidad ? 120 : 90, ...(i.g && { g: i.g }) })) });

/* ---------- Qué sigue ---------- */
export const hechas = (it) => it.series.filter((s) => s.ok).length;
export const pendiente = (it) => it.series.findIndex((s) => !s.ok);
export const completo = (a) => a.items.every((i) => pendiente(i) < 0);

// Próxima serie desde el ejercicio i. En una superserie se turnan los del grupo; si no, se termina el ejercicio antes de pasar al otro
export function siguiente(a, i = a.i) {
  const n = a.items.length, it = a.items[i], lejos = (k) => (k - i - 1 + n) % n;
  if (it?.g) {
    const grupo = a.items.map((x, k) => ({ x, k })).filter(({ x }) => x.g === it.g && pendiente(x) >= 0).sort((p, q) => hechas(p.x) - hechas(q.x) || lejos(p.k) - lejos(q.k));
    if (grupo.length) return { i: grupo[0].k, j: pendiente(grupo[0].x) };
  }
  for (let d = 0; d < n; d++) { const k = (i + d) % n; if (pendiente(a.items[k]) >= 0) return { i: k, j: pendiente(a.items[k]) }; }
  return null;
}

// Marca una serie como hecha y decide el descanso. Cambia a y devuelve lo que sigue, o null si era la última
export function marcar(a, i, j, ahora = Date.now()) {
  const it = a.items[i], s = it.series[j];
  s.ok = true; a.ultima = ahora;
  // Las que faltan toman lo que acabas de hacer: es mejor punto de partida que el plan
  if (!s.t) for (const x of it.series.slice(j + 1)) if (!x.ok && !x.t) { x.kg = s.kg; x.r = Math.min(s.r, Math.max(x.r, it.max || EJ[it.ej].max)); }
  const sig = siguiente(a, i);
  if (!sig) { a.pausa = null; return null; }
  const otro = a.items[sig.i], mismaRonda = it.g && otro.g === it.g && sig.i !== i && hechas(otro) < hechas(it);
  const seguida = sig.i === i && otro.series[sig.j].t === 'd'; // descendente: se baja el peso y se sigue
  a.pausa = mismaRonda || seguida ? null : { de: [i, j], ini: ahora, fin: ahora + (s.t === 'c' ? Math.min(60, it.descanso) : it.descanso) * 1000 };
  a.i = sig.i;
  return { ...sig, descansa: !!a.pausa };
}
export function desmarcar(a, i, j) { a.items[i].series[j].ok = false; delete a.items[i].series[j].rpe; a.pausa = null; a.i = i; }
// Suma o quita segundos al descanso en curso, sin bajar de ahora mismo
export function estirar(a, seg, ahora = Date.now()) { if (a.pausa) { a.pausa.fin = Math.max(ahora, Math.max(a.pausa.fin, ahora) + seg * 1000); a.pausa.sono = false; } }

/* ---------- Cambios sobre la marcha ---------- */
const seguir = (a, ej) => { a.i = Math.max(0, a.items.findIndex((i) => i.ej === ej)); };
export function mover(a, i, paso) {
  const k = i + paso, actual = a.items[a.i]?.ej, origen = a.pausa && a.items[a.pausa.de[0]];
  if (k < 0 || k >= a.items.length) return;
  [a.items[i], a.items[k]] = [a.items[k], a.items[i]]; juntar(a); seguir(a, actual);
  if (origen) a.pausa.de[0] = a.items.indexOf(origen);
}
export function agregar(estado, a, ej) { a.items.push(armar(estado, { ej, series: seriesParaSubir(estado.perfil), descanso: 90 })); }
export function quitar(a, i) {
  const actual = a.items[a.i]?.ej, [fuera] = a.items.splice(i, 1);
  if (a.pausa) a.pausa = null;
  juntar(a); seguir(a, actual === fuera.ej ? a.items[Math.min(i, a.items.length - 1)]?.ej : actual);
  return fuera;
}
// Al deshacer se respetan los cambios de orden o de superserie que vinieron después.
export function quitarConDeshacer(a, i) {
  const grupos = a.items.map((it) => it.g), seleccionado = a.items[a.i], pausa = a.pausa;
  const fuera = quitar(a, i), orden = a.items.map((it) => [it, it.g]);
  return () => {
    const intacto = orden.every(([it, g], j) => a.items[j] === it && it.g === g);
    a.items.splice(i, 0, fuera);
    if (intacto) {
      a.items.forEach((it, j) => { if (grupos[j]) it.g = grupos[j]; else delete it.g; });
      a.pausa = pausa;
    } else { delete fuera.g; juntar(a); }
    a.i = a.items.indexOf(seleccionado);
  };
}
// Cambia un ejercicio por otro. Si ya tenía series hechas, se quedan guardadas y el nuevo entra después con las que faltan
export function reemplazar(estado, a, ej, por) {
  const i = a.items.findIndex((x) => x.ej === ej), it = a.items[i], listas = it.series.filter((s) => s.ok);
  const faltan = it.series.filter((s) => !s.ok), nuevo = armar(estado, { ej: por, series: Math.max(1, faltan.filter((s) => s.t !== 'c').length), descanso: it.descanso, g: it.g });
  if (faltan.some((s) => s.t === 'c')) nuevo.series.unshift(...aproximacion(EJ[por], nuevo.series[0].kg));
  if (listas.length) { it.series = listas; delete it.g; a.items.splice(i + 1, 0, nuevo); a.i = i + 1; } else { a.items[i] = nuevo; a.i = i; }
  a.pausa = null; juntar(a);
}
export const agregarSerie = (it, estado) => { const u = it.series.at(-1); it.series.push(u ? { r: u.r, kg: u.kg, ok: false } : serieNueva(estado, it)); };

export function borrarSerie(a, j) {
  const it = a.items[a.i];
  if (a.pausa?.de[0] === a.i) {
    if (a.pausa.de[1] === j) a.pausa = null;
    else if (a.pausa.de[1] > j) a.pausa.de[1]--;
  }
  it.series.splice(j, 1);
  if (pendiente(it) < 0) a.pausa = null;
}

// Un valor inválido no sustituye lo que ya estaba anotado.
export function cantidad(campo, texto, paso = 0) {
  const kg = campo === 'kg', v = String(texto ?? '').trim().replace(',', '.');
  if (v && !(kg ? /^\d+(?:\.\d{0,2})?$/ : /^\d+$/).test(v)) return null;
  const n = Number(v) + paso * (kg ? 2.5 : 1);
  return n > 9999 || (!kg && n < 1 && !paso) ? null : Math.max(kg ? 0 : 1, n);
}

export function cronometro(inicio, meta, ahora = Date.now()) {
  const s = Math.floor((ahora - inicio) / 1000);
  return { segundos: Math.max(0, s), prepara: Math.max(0, -s), meta: s >= meta };
}

// Superserie: une un ejercicio con el siguiente, o lo separa si ya iban juntos
export const juntos = (a, i) => !!a.items[i]?.g && a.items[i].g === a.items[i + 1]?.g;
export function unir(a, i) {
  const x = a.items[i], y = a.items[i + 1];
  if (!y) return;
  if (juntos(a, i)) { const g = 1 + Math.max(...a.items.map((k) => k.g || 0)); for (const k of a.items.slice(i + 1)) if (k.g === x.g) k.g = g; else break; } else {
    const g = x.g || y.g || 1 + Math.max(0, ...a.items.map((k) => k.g || 0)), viejo = y.g;
    x.g = g; y.g = g; if (viejo) for (const k of a.items) if (k.g === viejo) k.g = g;
  }
  juntar(a);
}
// Un grupo solo vale si sus ejercicios van seguidos y son dos o más
function juntar(a) {
  let g = 0, antes;
  a.items.forEach((it) => { const mio = it.g; if (mio && mio !== antes) g++; antes = mio; if (mio) it.g = g; });
  for (const it of a.items) if (it.g && a.items.filter((x) => x.g === it.g).length < 2) delete it.g;
}

/* ---------- Cerrar ---------- */
export function cuenta(a) {
  const s = a.items.flatMap((i) => i.series);
  return { hechas: s.filter((x) => x.ok).length, faltan: s.filter((x) => !x.ok).length };
}
const limpia = ({ r, kg, t, rpe }) => ({ r, ok: true, ...(kg && { kg }), ...(t && { t }), ...(rpe && { rpe }) });
// Convierte el entreno en una sesión guardada y calcula lo que cambió. No toca el estado: devuelve { sesion, marcas, subidas, rangos, niveles }
export function terminar(estado, ahora = Date.now()) {
  const a = estado.activa, items = a.items.map(({ ej, series, g }) => ({ ej, ...(g && { g }), series: series.filter((s) => s.ok && s.r > 0).map(limpia) })).filter((i) => i.series.length);
  if (!items.some((i) => i.series.some(vale))) return null;
  // Si olvidaste cerrarlo, el entreno acaba con tu última serie
  const fin = ahora - a.ultima > 20 * 6e4 ? a.ultima + 6e4 : ahora;
  const sesion = { fecha: a.inicio, nombre: a.nombre, min: Math.max(1, Math.round((fin - a.inicio) / 6e4)), items, ...(a.tipo && { clase: a.tipo }), ...(a.nota.trim() && { nota: a.nota.trim() }) };
  const marcas = marcasNuevas(estado, items), subidas = ascensos(estado, items), niveles = { ...estado.niveles };
  for (const i of items) { const e = EJ[i.ej]; if (e.fam && (niveles[e.fam] ?? -1) < 0) niveles[e.fam] = e.paso; }
  for (const s of subidas) niveles[s.fam] = s.a;
  const antes = fuerza(estado, ahora), luego = fuerza({ ...estado, niveles, sesiones: [...estado.sesiones, sesion] }, ahora);
  const rangos = Object.entries(luego.musculos).flatMap(([m, v]) => {
    if (!v || v.estimado) return [];
    const de = antes.musculos[m] ? rangoDe(antes.musculos[m].puntos) : null, a2 = rangoDe(v.puntos);
    return a2.orden > (de?.orden ?? -1) ? [{ m, de, a: a2 }] : [];
  }).sort((x, y) => y.a.orden - x.a.orden);
  return { sesion, marcas, subidas, rangos, niveles, total: { antes: antes.total, luego: luego.total } };
}
export const esfuerzoMedio = (s) => media(s.items.flatMap((i) => i.series.map((x) => x.rpe).filter(Boolean)));

export function guardarSesion(estado, ahora = Date.now()) {
  const a = estado.activa, fin = terminar(estado, ahora);
  if (!fin) return null;
  if (!a.rutina) {
    // Cardio, circuito y movilidad no gastan el turno de fuerza ni una sesión del programa
    // El plan de la semana avanza solo si hiciste lo que tocaba
    if (!a.programa && (a.tipo || 'fuerza') === tipoQueToca(estado)) estado.ciclo = (estado.ciclo || 0) + 1;
    if (!a.programa) estado.turno += a.tipo ? 0 : 1;
    else if (estado.programa?.id === a.programa) estado.programa.hechas++;
    if (estado.hoy?.dia === clave(a.inicio)) estado.hoy = null;
  }
  estado.sesiones.push(fin.sesion);
  estado.niveles = fin.niveles;
  estado.activa = null;
  return fin;
}

export function balance(sesiones, sesion) {
  const previa = sesiones.filter((s) => s.nombre === sesion.nombre && s.fecha < sesion.fecha).sort((a, b) => b.fecha - a.fecha)[0];
  const t = totales([sesion]), medida = t.kg ? 'kg' : t.reps ? 'reps' : 'segundos';
  return { t, medida, previa, antes: previa && totales([previa]) };
}

// La marca por trabajo compara el volumen, incluso si bajaron las repeticiones.
export function trabajo(sesiones, sesion, ej) {
  const volumen = (ss) => suma(ss.map((s) => s.r * (s.kg || 1)));
  const antes = historial(sesiones, ej).filter((h) => h.fecha < sesion.fecha);
  const series = sesion.items.find((i) => i.ej === ej).series.filter(vale);
  return { antes: Math.max(0, ...antes.map((h) => volumen(h.series))), ahora: volumen(series), peso: series.some((s) => s.kg) || antes.some((h) => h.series.some((s) => s.kg)) };
}

/* ---------- Discos ---------- */
export const DISCOS = [25, 20, 15, 10, 5, 2.5, 1.25];
// Discos por lado para llegar a un peso. falta: lo que no se puede armar con ellos
export function discos(kg, barra = 20, hay = DISCOS) {
  let lado = Math.max(0, (kg - barra) / 2); const l = [];
  for (const d of hay) while (lado >= d - 1e-6) { l.push(d); lado -= d; }
  return { lado: l, falta: Math.round(lado * 2 * 100) / 100, minimo: kg < barra };
}

/* ---------- Intervalos ---------- */
// Tipos: emom (algo cada minuto), amrap (todo lo que puedas en un tiempo) y tabata (trabajo y descanso)
export const LISTOS = 5;
export const duracion = (c) => (c.tipo === 'emom' ? c.cada * c.rondas : c.tipo === 'amrap' ? c.minutos * 60 : (c.trabajo + c.pausa) * c.rondas - c.pausa);
export const minutosCircuito = (c) => Math.max(1, Math.round(duracion(c) / 60));
// En qué va un intervalo a los t segundos de empezar
export function intervalo(c, t) {
  const total = duracion(c), x = t - LISTOS;
  if (x < 0) return { fase: 'listos', ronda: 1, resta: -x, avance: t / LISTOS, global: 0 };
  if (x >= total) return { fase: 'fin', ronda: c.tipo === 'amrap' ? 1 : c.rondas, resta: 0, avance: 1, global: 1 };
  const global = x / total;
  if (c.tipo === 'amrap') return { fase: 'trabajo', ronda: 1, resta: total - x, avance: global, global };
  if (c.tipo === 'emom') { const y = x % c.cada; return { fase: 'trabajo', ronda: Math.floor(x / c.cada) + 1, resta: c.cada - y, avance: y / c.cada, global }; }
  const ciclo = c.trabajo + c.pausa, y = x % ciclo, ronda = Math.floor(x / ciclo) + 1;
  return y < c.trabajo ? { fase: 'trabajo', ronda, resta: c.trabajo - y, avance: y / c.trabajo, global } : { fase: 'descanso', ronda, resta: ciclo - y, avance: (y - c.trabajo) / c.pausa, global };
}

/* ---------- Buscar ---------- */
const plano = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
// Ejercicios para agregar: primero los que puedes hacer hoy; con texto, todo el catálogo
export function buscarEjercicio(estado, texto, fuera = []) {
  const q = plano(texto || '').split(/\s+/).filter(Boolean), sirven = new Set(disponibles(estado, []));
  const l = Object.values(EJ).filter((e) => !fuera.includes(e.id) && (q.length ? q.every((p) => plano(`${e.nombre} ${e.en || ''}`).includes(p)) : sirven.has(e.id)));
  return l.sort((a, b) => sirven.has(b.id) - sirven.has(a.id) || (q.length ? plano(b.nombre).startsWith(q[0]) - plano(a.nombre).startsWith(q[0]) : 0) || a.nombre.localeCompare(b.nombre, 'es')).slice(0, 40).map((e) => ({ id: e.id, sirve: sirven.has(e.id) || !!e.propio }));
}
