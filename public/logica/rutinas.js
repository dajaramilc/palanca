// Biblioteca y rutinas propias: buscar ejercicios, armar rutinas y revisar lo que se crea. Sin pantalla.
import { MUSCULOS, necesita } from '../datos/datos.js';
import { puede } from './plan.js';

/* ---------- Buscar ---------- */
export const llano = (t) => String(t ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
const texto = (e) => llano(`${e.nombre} ${(e.en || '').replace(/\|/g, ' ')} ${Object.keys(e.musculos).map((m) => MUSCULOS[m]).join(' ')}`);

// filtros: { musculo, tipo, equipo ('nada' o una clave de EQUIPO), aqui, favoritos }
const CUMPLE = {
  musculo: (e, m) => e.musculos[m] >= 0.4,
  tipo: (e, t) => e.tipo === t,
  equipo: (e, q) => (q === 'nada' ? !necesita(e) : !!necesita(e)?.includes(q)),
  aqui: (e, _, c) => !c.perfil || puede(c.perfil, e),
  favoritos: (e, _, c) => !!c.favoritos?.includes(e.id),
};

// Todas las palabras tienen que estar. Primero lo que empieza como se escribió, luego por nombre
export function buscar(lista, q = '', filtros = {}, contexto = {}) {
  const frase = llano(q), palabras = frase.split(/\s+/).filter(Boolean), activos = Object.entries(filtros).filter(([, v]) => v);
  const antes = (e) => (frase && llano(e.nombre).startsWith(frase) ? 0 : 1);
  return lista.filter((e) => !e.borrado && activos.every(([k, v]) => CUMPLE[k](e, v, contexto)) && (!palabras.length || palabras.every((p) => texto(e).includes(p))))
    .sort((a, b) => antes(a) - antes(b) || a.nombre.localeCompare(b.nombre, 'es'));
}

// Cuando no sale nada: cuántos saldrían quitando la búsqueda o cada filtro por separado
export function queQuitar(lista, q, filtros, contexto) {
  const claves = [...Object.keys(filtros).filter((k) => filtros[k]), ...(llano(q) ? ['q'] : [])];
  return claves.map((k) => ({ clave: k, n: buscar(lista, k === 'q' ? '' : q, { ...filtros, [k]: null }, contexto).length })).filter((x) => x.n).sort((a, b) => b.n - a.n);
}

/* ---------- Ejercicios propios ---------- */
const entero = (v) => (/^\s*\d+\s*$/.test(v ?? '') ? Number(v) : NaN);
// datos: lo escrito en el formulario. Devuelve { ejercicio } con la forma que pide sumarPropios(), o { error }
export function armarPropio(datos, id, otros = []) {
  const nombre = String(datos.nombre ?? '').trim().replace(/\s+/g, ' ');
  if (!nombre) return { error: 'Escribe el nombre del ejercicio.' };
  if (otros.some((e) => e.id !== id && !e.borrado && llano(e.nombre) === llano(nombre))) return { error: 'Ya hay un ejercicio con ese nombre.' };
  if (!MUSCULOS[datos.principal]) return { error: 'Elige el músculo principal.' };
  const unidad = datos.unidad === 's' ? 's' : 'r', tope = unidad === 's' ? 600 : 100, min = entero(datos.min), max = entero(datos.max);
  if (!(min >= 1 && max <= tope && min <= max)) return { error: `El mínimo y el máximo van de 1 a ${tope}, y el mínimo no puede pasar del máximo.` };
  const musculos = { [datos.principal]: 1 };
  for (const m of datos.secundarios || []) if (MUSCULOS[m] && m !== datos.principal) musculos[m] = 0.5;
  return { ejercicio: { id, nombre, tipo: datos.tipo || 'empuje', musculos, unidad, min, max, equipo: datos.equipo || null, peso: !!datos.peso, tecnica: String(datos.tecnica ?? '').trim() } };
}

/* ---------- Rutinas ---------- */
// Nombre por defecto que no choque con los que ya hay
export function nombreLibre(rutinas, base = 'Rutina') {
  const usados = new Set(rutinas.map((r) => llano(r.nombre)));
  let n = base === 'Rutina' ? rutinas.length + 1 : 1, nombre = base === 'Rutina' ? `${base} ${n}` : base;
  while (usados.has(llano(nombre))) nombre = `${base} ${++n}`;
  return nombre;
}
export const crear = (id, nombre) => ({ id, nombre, items: [] });
export const itemDe = (e) => ({ ej: e.id, series: 3, descanso: e.tipo === 'movilidad' ? 30 : 90, min: e.min, max: e.max });

export function mover(lista, de, a) {
  const l = [...lista];
  if (de < 0 || de >= l.length) return l;
  l.splice(Math.max(0, Math.min(l.length - 1, a)), 0, ...l.splice(de, 1));
  return l;
}

export const ajustar = (item, campo, paso) => {
  const [min, max] = campo === 'series' ? [1, 10] : [0, 600];
  return { ...item, [campo]: Math.max(min, Math.min(max, item[campo] + paso)) };
};

export function duplicar(rutinas, id, nuevo) {
  const i = rutinas.findIndex((r) => r.id === id);
  if (i < 0) return rutinas;
  const r = rutinas[i], copia = { ...r, id: nuevo, nombre: nombreLibre(rutinas, `${r.nombre} (copia)`), items: r.items.map((x) => ({ ...x })) };
  return rutinas.toSpliced(i + 1, 0, copia);
}

// Lo que le falta a una rutina para poder usarse, o ''
export function validar(r) {
  if (!r.nombre.trim()) return 'Ponle un nombre a la rutina.';
  if (!r.items.length) return 'Añade al menos un ejercicio.';
  return new Set(r.items.map((i) => i.ej)).size < r.items.length ? 'Hay un ejercicio repetido.' : '';
}

export const rutinasCon = (rutinas, ej) => rutinas.filter((r) => r.items.some((i) => i.ej === ej));
export const quitarDeRutinas = (rutinas, ej) => rutinas.map((r) => ({ ...r, items: r.items.filter((i) => i.ej !== ej) }));

/* ---------- Retos ---------- */
// Un disco por día del reto: hecho, el que toca o pendiente
export const discos = (reto, dias) => reto.metas.map((meta, i) => ({ dia: i + 1, meta, estado: i < dias.length ? 'hecho' : i === dias.length ? 'toca' : '' }));
