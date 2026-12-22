// Cuentas de la pantalla Niveles: grupos, pasos, calculadora y comparación contigo. Sin pantalla, para poder probarlas.
import { EJ, FAMILIAS, TIPOS } from '../datos/datos.js';
import { fuerza, rangoDe, puntosDe, pesoEn, siguiente } from './rangos.js';
import { pasoActual, DIA } from './logica.js';
import { BASE, puede } from './plan.js';

export const MAX_METAS = 3, MAX_PRIORIDAD = 3, SEMANAS = [4, 12, 26];

// Lee un número escrito con coma o punto; null si no es un número
export function leerNumero(texto) {
  const limpio = String(texto ?? '').trim().replace(',', '.');
  const valor = limpio === '' ? NaN : Number(limpio);
  return Number.isFinite(valor) ? valor : null;
}

// Qué grupo va más adelante y cuál más atrás. Un grupo sin marcas cuenta como el más atrás.
// Con menos de dos grupos medidos, o todos iguales, no se marca ninguno.
export function extremos(grupos) {
  const valores = Object.entries(grupos).map(([g, puntos]) => [g, Math.round((puntos ?? -1) * 10)]);
  const medidos = valores.filter(([, v]) => v >= 0).length;
  const mayor = Math.max(...valores.map(([, v]) => v)), menor = Math.min(...valores.map(([, v]) => v));
  if (medidos < 2 || mayor === menor) return { adelante: [], atras: [] };
  return { adelante: valores.filter(([, v]) => v === mayor).map(([g]) => g), atras: valores.filter(([, v]) => v === menor).map(([g]) => g) };
}

// Lo que pide el plan antes de trabajar una habilidad: { fam, paso, actual } o null si ya se puede
export function queFalta(estado, familia) {
  const base = BASE[familia];
  if (!base || pasoActual(estado, familia) >= 1) return null;
  const actual = pasoActual(estado, base[0]);
  return actual >= base[1] ? null : { fam: base[0], paso: base[1], actual };
}

// dominado, aqui, sigue o despues, según el paso en el que estás (-1: no has empezado)
export const estadoDePaso = (actual, indice) => (indice < actual ? 'dominado' : indice === actual ? 'aqui' : indice === actual + 1 ? 'sigue' : 'despues');

// Corrige el paso a mano y devuelve el valor de antes para poder deshacer
export function ponerPaso(estado, familia, indice) {
  const total = FAMILIAS[familia]?.pasos.length || 0;
  if (!Number.isInteger(indice) || indice < 0 || indice >= total) throw new RangeError(`El paso ${indice} no existe en ${familia}`);
  const antes = estado.niveles[familia];
  estado.niveles[familia] = indice;
  return antes;
}
export function restaurarPaso(estado, familia, antes) {
  if (antes === undefined) delete estado.niveles[familia]; else estado.niveles[familia] = antes;
}

// Pone o quita una clave de una lista con tope. hecho: 'puso' | 'quito' | 'lleno'
export function alternarEnLista(lista, clave, maximo) {
  if (lista.includes(clave)) return { lista: lista.filter((x) => x !== clave), hecho: 'quito' };
  if (lista.length >= maximo) return { lista, hecho: 'lleno' };
  return { lista: [...lista, clave], hecho: 'puso' };
}

/* ---------- Calculadora ---------- */
// Con peso o con lastre, el ejercicio necesita kilos para dar rango
export const usaKilos = (e) => Boolean(e.peso || e.lastre);
export const pesoActual = (estado) => pesoEn(estado);

// Ejercicios que miden fuerza, agrupados por tipo: [[tipo, [ejercicio...]], ...]
export function ejerciciosConRango(estado) {
  const peso = pesoEn(estado), sexo = estado.perfil?.sexo, porTipo = {};
  for (const e of Object.values(EJ)) {
    if (Number.isFinite(puntosDe(e, { r: e.min, kg: usaKilos(e) ? 20 : null }, peso, sexo))) (porTipo[e.tipo] ??= []).push(e);
  }
  return Object.keys(TIPOS).filter((tipo) => porTipo[tipo]).map((tipo) => [tipo, porTipo[tipo].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))]);
}

// Valores con los que arranca la calculadora al elegir un ejercicio
export function inicialesCalculadora(estado, id) {
  const e = EJ[id], peso = pesoEn(estado);
  // Con pesas empieza cerca del 60 % de un 1RM de persona intermedia de ese peso corporal
  const kilos = e.peso ? Math.max(2.5, Math.round(((e.ref || 0.4) * 75 * (peso / 75) ** 0.67 * 0.6) / 2.5) * 2.5) : null;
  return { ej: id, r: String(Math.round((e.min + e.max) / 2)), kg: kilos === null ? '' : String(kilos).replace('.', ',') };
}

// Rango que daría una serie, o null si con esos datos no sale un rango
export function rangoCalculadora(estado, id, repeticiones, kilos) {
  const e = EJ[id], r = leerNumero(repeticiones), kg = leerNumero(kilos) || 0;
  if (!e || !(r > 0) || r > 999 || kg < 0 || kg > 999) return null;
  const puntos = puntosDe(e, { r, kg: kg || null }, pesoEn(estado), estado.perfil?.sexo);
  return Number.isFinite(puntos) ? { puntos, rango: rangoDe(puntos) } : null;
}

/* ---------- Tú contra ti ---------- */
// Cómo cambió un grupo: sube o baja de rango, mejora o afloja dentro del mismo, igual, nuevo o sin marcas
export function cambioDe(antes, ahora) {
  if (antes === null && ahora === null) return { tipo: 'sin' };
  if (antes === null) return { tipo: 'nuevo', a: rangoDe(ahora) };
  if (ahora === null) return { tipo: 'perdido', de: rangoDe(antes) };
  const de = rangoDe(antes), a = rangoDe(ahora), delta = ahora - antes;
  const tipo = a.orden > de.orden ? 'sube' : a.orden < de.orden ? 'baja' : delta >= 0.5 ? 'mejora' : delta <= -0.5 ? 'afloja' : 'igual';
  return { tipo, de, a, delta };
}

// Rango por grupo hoy contra hace N semanas. Solo cuentan las marcas registradas, no los pasos corregidos a mano
export function comparar(estado, semanas, ahora = Date.now()) {
  const soloMarcas = { ...estado, niveles: {} }, hasta = ahora - semanas * 7 * DIA;
  const hoy = fuerza(soloMarcas, ahora), antes = fuerza(soloMarcas, hasta);
  const grupos = Object.keys(hoy.grupos).map((grupo) => ({ grupo, antes: antes.grupos[grupo], ahora: hoy.grupos[grupo], cambio: cambioDe(antes.grupos[grupo], hoy.grupos[grupo]) }));
  return {
    semanas, hasta, primera: estado.sesiones.length ? Math.min(...estado.sesiones.map((s) => s.fecha)) : null,
    hayAntes: Object.values(antes.grupos).some((p) => p !== null), grupos,
    total: { antes: antes.total, ahora: hoy.total, cambio: cambioDe(antes.total, hoy.total) },
  };
}

/* ---------- Músculo ---------- */
// De los ejercicios que dan rango a un músculo, el que está más cerca de su siguiente muesca
export function muescaCercana(estado, deMusculo, f = fuerza(estado)) {
  let mejor = null;
  for (const fuente of deMusculo?.fuentes || []) {
    const marca = f.ej[fuente.ej];
    if (!marca) continue; // un paso corregido a mano no tiene marcas con qué contar
    const rango = rangoDe(marca.puntos);
    if (!rango || rango.meta >= 100) continue;
    const falta = rango.meta - marca.puntos;
    if (mejor && falta >= mejor.falta) continue;
    const paso = siguiente(estado, fuente.ej, f);
    if (paso) mejor = { ej: fuente.ej, falta, ...paso };
  }
  return mejor;
}

// Ejercicios sin peso que trabajan un músculo, de más fáciles a más difíciles, para quien aún no tiene marcas de él
export function paraEmpezar(estado, musculo, cuantos = 4) {
  const peso = pesoEn(estado), sexo = estado.perfil?.sexo;
  return Object.values(EJ)
    .filter((e) => !usaKilos(e) && (e.musculos[musculo] || 0) >= 0.7 && !['movilidad', 'cardio'].includes(e.tipo) && (!estado.perfil || puede(estado.perfil, e)))
    .map((e) => ({ e, facil: puntosDe(e, { r: e.min }, peso, sexo) }))
    .filter((x) => Number.isFinite(x.facil))
    .sort((a, b) => a.facil - b.facil || a.e.nombre.localeCompare(b.e.nombre, 'es'))
    .slice(0, cuantos).map((x) => x.e);
}
