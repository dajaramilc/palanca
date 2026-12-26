// Registro y progresión: qué se hizo, qué toca y cómo va. Sin pantalla, para poder probarlo.
import { FAMILIAS, EJ, MUSCULOS } from '../datos/datos.js';
import { puntosDe, pesoEn, unaRep, fuerza, rangoDe } from './rangos.js';

export const DIA = 864e5;
const entre = (v, a, b) => Math.min(b, Math.max(a, v));
const suma = (l) => l.reduce((a, b) => a + b, 0);
// «a, b y c»; la y pasa a e delante de i
export const enLista = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} ${/^h?i[^aeo]/i.test(l.at(-1)) ? 'e' : 'y'} ${l.at(-1)}`);
export const media = (l) => (l.length ? suma(l) / l.length : null);

export const estadoInicial = () => ({
  perfil: null, niveles: {}, sesiones: [], turno: 0, ciclo: 0, activa: null, codigo: '', chat: [],
  hoy: null, // cambios solo para hoy: { dia, minutos, energia, cambios, ajuste }
  programa: null, // { id, inicio, hechas }
  rutinas: [], propios: [], retos: {}, favoritos: [], notas: {},
  peso: [], medidas: [], escaneos: [], otras: [], pausas: [],
  plan: { semana: 0, extra: {}, descarga: false, motivos: [] },
  ajustes: { sonido: true, voz: false, rpe: true, puntajes: true, compartir: false },
});

/* ---------- Series según los días ---------- */
// Quien entrena más días hace menos series por ejercicio, para llegar recuperado: [lo normal, el máximo]
export const seriesPorDias = (perfil) => (perfil?.dias >= 5 ? [2, 3] : perfil?.dias === 4 ? [3, 4] : [4, 6]);
export const textoSeries = (perfil) => (perfil.dias >= 5 ? `Con ${perfil.dias} días por semana haces 2 series por ejercicio, 3 como máximo, para llegar recuperado al siguiente.` : perfil.dias === 4 || perfil.experiencia === 0 ? 'Haces unas 3 series por ejercicio. Con 5 o 6 días por semana serían 2, para recuperarte mejor.' : 'Con pocos días por semana haces 3 o 4 series por ejercicio. Si entrenas más días, bajan.');
// Series que hay que completar para subir de peso o de escalón: 3, o 2 si su plan pide 2
export const seriesParaSubir = (perfil) => Math.min(3, seriesPorDias(perfil)[0]);

/* ---------- Fechas ---------- */
export const clave = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const lunes = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; };
export const inicioSemana = (t) => lunes(t).getTime();
export const semanaAntes = (ini) => inicioSemana(ini - 3 * DIA);

/* ---------- Historial ---------- */
// Las series de calentamiento no cuentan para nada
export const vale = (s) => s.ok && s.r > 0 && s.t !== 'c';

// Series hechas de un ejercicio, de la sesión más reciente a la más antigua
export function historial(sesiones, id) {
  return sesiones
    .flatMap((s) => s.items.filter((i) => i.ej === id).map((i) => ({ fecha: s.fecha, series: i.series.filter(vale) })))
    .filter((h) => h.series.length)
    .sort((a, b) => b.fecha - a.fecha);
}

export const pasoActual = (e, fam) => (e.niveles[fam] ?? -1);

// Avance de una palanca entre 0 y 1: escalón más lo conseguido dentro de él
export function avance(estado, fam) {
  const n = pasoActual(estado, fam);
  if (n < 0) return 0;
  const pasos = FAMILIAS[fam].pasos, ej = EJ[pasos[n][0]];
  const ultima = historial(estado.sesiones, ej.id)[0];
  const mejor = ultima ? Math.max(...ultima.series.map((s) => s.r)) : 0;
  return (n + entre((mejor - ej.min) / (ej.max - ej.min), 0.1, 1)) / pasos.length;
}

// El cardio largo se mide en minutos; lo demás, en segundos
export const enMinutos = (e) => e.unidad === 's' && e.min >= 300;
export const aMinutos = (r) => Math.max(1, Math.round(r / 60));

// Qué hacer hoy en un ejercicio según lo último que se hizo. rango: mínimo y máximo si el programa pide otros
export function sugerir(estado, id, rango) {
  const e = EJ[id], min = rango?.min || e.min, max = rango?.max || e.max, u = e.unidad === 's' ? ' s' : '', dice = (r) => (enMinutos(e) ? `${aMinutos(r)} min` : r + u);
  const [ult, ant] = historial(estado.sesiones, id).map((h) => ({ ...h, series: h.series.filter((s) => s.t !== 'd') })).filter((h) => h.series.length);
  if (!ult) return { r: min, kg: null, motivo: enMinutos(e) ? `Primera vez: ${dice(min)} a ritmo cómodo` : `Primera vez: busca ${min}${u} con buena técnica` };
  const kg = Math.max(0, ...ult.series.map((s) => s.kg || 0)) || null, minimo = Math.min(...ult.series.map((s) => s.r));
  const esfuerzo = media(ult.series.map((s) => s.rpe).filter(Boolean));
  const conPeso = e.peso || (kg && e.lastre && !e.lastre.ayuda);
  if (ult.series.length >= seriesParaSubir(estado.perfil) && minimo >= max) {
    if (conPeso) return { r: min, kg: (kg || 0) + 2.5, motivo: 'Completaste el rango: sube 2,5 kg' };
    return { r: max, kg, motivo: e.fam ? 'Rango completo: ya puedes subir de escalón' : 'Rango completo: baja más lento o busca una variante más difícil', subir: true };
  }
  const fallo = (h) => h && Math.min(...h.series.map((s) => s.r)) < min;
  if (fallo(ult) && fallo(ant)) {
    if (conPeso && kg) return { r: min, kg: Math.max(2.5, Math.floor((kg * 0.9) / 2.5) * 2.5), motivo: 'Dos sesiones cortas: baja el peso y vuelve a subir' };
    return { r: min, kg, motivo: e.paso > 0 ? 'Dos sesiones cortas: prueba el escalón anterior' : 'Dos sesiones cortas: descansa más entre series', bajar: true };
  }
  const hizo = `Última vez ${ult.series.map((s) => dice(s.r)).join(', ')}${kg ? ` con ${String(kg).replace('.', ',')} kg` : ''}`;
  if (esfuerzo >= 9.5) return { r: entre(minimo, min, max), kg, motivo: `${hizo}, al límite. Repite y busca que cueste menos` };
  const paso = (u ? 2 : 1) * (esfuerzo && esfuerzo <= 6.5 ? 2 : 1);
  return { r: entre(minimo + paso, min, max), kg, motivo: hizo };
}

// Sube de escalón a quien completó el rango en todas sus series y reconoce escalones ya superados
export function ascensos(estado, items) {
  const cambios = {};
  for (const it of items) {
    const e = EJ[it.ej];
    if (!e?.fam) continue;
    const hechas = it.series.filter((s) => vale(s) && s.t !== 'd');
    if (hechas.length < seriesParaSubir(estado.perfil)) continue;
    const pasos = FAMILIAS[e.fam].pasos, actual = pasoActual(estado, e.fam);
    let nuevo = actual;
    if (hechas.every((s) => s.r >= e.max) && e.paso >= actual) nuevo = Math.min(e.paso + 1, pasos.length - 1);
    else if (e.paso > actual && hechas.every((s) => s.r >= e.min)) nuevo = e.paso;
    if (nuevo > actual && nuevo > (cambios[e.fam]?.a ?? -1)) cambios[e.fam] = { fam: e.fam, de: actual, a: nuevo };
  }
  return Object.values(cambios);
}

/* ---------- Marcas ---------- */
const mejorSerie = (e, series, pc, sexo) => series.reduce((a, s) => {
  const p = puntosDe(e, s, pc, sexo) ?? s.r + (s.kg || 0) * 100;
  return !a || p > a.p ? { p, s } : a;
}, null);
const textoSerie = (e, s) => `${s.r}${e.unidad === 's' ? ' s' : e.peso || s.kg ? '' : s.r === 1 ? ' repetición' : ' repeticiones'}${s.kg ? ` × ${String(s.kg).replace('.', ',')} kg` : ''}`;
const volumenDe = (series) => suma(series.map((s) => s.r * (s.kg || 1)));

// Mejores marcas de un ejercicio: serie, sesión y 1RM estimado
export function marcas(estado, id) {
  const e = EJ[id], sexo = estado.perfil?.sexo, h = historial(estado.sesiones, id);
  if (!h.length) return null;
  let serie = null, sesion = null, rm = null;
  for (const x of h) {
    const m = mejorSerie(e, x.series, pesoEn(estado, x.fecha), sexo);
    if (!serie || m.p >= serie.p) serie = { ...m, fecha: x.fecha };
    const v = suma(x.series.map((s) => s.r));
    if (!sesion || v >= sesion.v) sesion = { v, fecha: x.fecha };
    if (e.peso && e.unidad === 'r') for (const s of x.series) { const k = unaRep(s.kg || 0, s.r); if (k > (rm?.kg || 0)) rm = { kg: k, fecha: x.fecha }; }
  }
  return { serie: { texto: textoSerie(e, serie.s), fecha: serie.fecha }, sesion: { texto: `${sesion.v}${e.unidad === 's' ? ' s' : ' repeticiones'}`, fecha: sesion.fecha }, rm };
}

// Marcas que rompe una sesión frente a todo lo anterior
export function marcasNuevas(estado, items) {
  const sexo = estado.perfil?.sexo, pc = pesoEn(estado);
  return items.flatMap((it) => {
    const e = EJ[it.ej], antes = historial(estado.sesiones, it.ej), ahora = it.series.filter(vale);
    if (!antes.length || !ahora.length) return [];
    const vieja = mejorSerie(e, antes.flatMap((h) => h.series), pc, sexo), nueva = mejorSerie(e, ahora, pc, sexo);
    if (nueva.p > vieja.p + 0.01) return [{ ej: it.ej, tipo: 'Mejor serie', texto: textoSerie(e, nueva.s), antes: textoSerie(e, vieja.s) }];
    const v = volumenDe(ahora), mas = Math.max(...antes.map((h) => volumenDe(h.series)));
    return v > mas ? [{ ej: it.ej, tipo: 'Más trabajo en un día', texto: `${suma(ahora.map((s) => s.r))}${e.unidad === 's' ? ' s' : ' repeticiones'}`, antes: '' }] : [];
  });
}

/* ---------- Rachas ---------- */
// Semanas seguidas cumpliendo los días elegidos; la semana en curso no rompe la racha
export function racha(sesiones, dias, ahora = Date.now()) {
  const cuenta = {};
  for (const s of sesiones) (cuenta[inicioSemana(s.fecha)] ??= new Set()).add(clave(s.fecha));
  const cumple = (d) => (cuenta[d.getTime()]?.size || 0) >= dias, d = lunes(ahora);
  let n = cumple(d) ? 1 : 0;
  for (d.setDate(d.getDate() - 7); cumple(d); d.setDate(d.getDate() - 7)) n++;
  return n;
}
export const enPausa = (pausas, t) => (pausas || []).find((p) => clave(t) >= clave(p.desde) && (!p.hasta || clave(t) <= clave(p.hasta)));

// Días de racha: aguanta 2 descansos seguidos, y los días de pausa (enfermedad o viaje) ni suman ni rompen
export function rachaDias(estado, ahora = Date.now()) {
  const activos = new Set([...estado.sesiones, ...(estado.otras || [])].map((s) => clave(s.fecha)));
  const d = new Date(ahora); d.setHours(12, 0, 0, 0);
  let huecos = 0, dias = 0, racha = 0;
  for (let i = 0; huecos <= 2 && i < 3660; i++, d.setDate(d.getDate() - 1)) {
    if (activos.has(clave(d))) { dias++; racha = dias; huecos = 0; } else if (i && !enPausa(estado.pausas, d)) { huecos++; dias++; } // hoy (i = 0) todavía se puede entrenar: no es descanso
  }
  return racha;
}

/* ---------- Volumen y recuperación ---------- */
// Series por músculo en los últimos días (las secundarias cuentan en proporción)
export function seriesPorMusculo(sesiones, ahora = Date.now(), dias = 7) {
  const res = Object.fromEntries(Object.keys(MUSCULOS).map((m) => [m, 0]));
  for (const s of sesiones) {
    if (s.fecha > ahora || ahora - s.fecha > dias * DIA) continue;
    for (const it of s.items) {
      const e = EJ[it.ej], n = it.series.filter(vale).length;
      if (!e || e.tipo === 'movilidad' || e.tipo === 'cardio') continue;
      for (const [m, p] of Object.entries(e.musculos)) res[m] += n * p;
    }
  }
  return res;
}

// Cuánto se ha recuperado cada músculo (0 a 1). Estimado con las series y las horas que han pasado
export function recuperacion(estado, ahora = Date.now()) {
  const cansancio = Object.fromEntries(Object.keys(MUSCULOS).map((m) => [m, 0]));
  for (const s of estado.sesiones) {
    const horas = (ahora - s.fecha) / 36e5;
    if (horas < 0 || horas > 144) continue;
    for (const it of s.items) {
      const e = EJ[it.ej];
      if (!e || e.tipo === 'movilidad') continue;
      const duro = suma(it.series.filter(vale).map((x) => (x.rpe ? entre(1 + (x.rpe - 8) * 0.15, 0.6, 1.3) : 1)));
      for (const [m, p] of Object.entries(e.musculos)) cansancio[m] += duro * p * Math.exp(-horas / 26);
    }
  }
  return Object.fromEntries(Object.entries(cansancio).map(([m, c]) => [m, entre(1 - c / 7, 0, 1)]));
}

export function totales(sesiones) {
  const t = { entrenos: sesiones.length, series: 0, reps: 0, segundos: 0, kg: 0, min: suma(sesiones.map((s) => s.min || 0)) };
  for (const s of sesiones) for (const it of s.items) {
    const e = EJ[it.ej], ss = it.series.filter(vale);
    t.series += ss.length;
    if (e?.unidad === 's') t.segundos += suma(ss.map((x) => x.r)); else t.reps += suma(ss.map((x) => x.r));
    if (e?.unidad !== 's' && !e?.lastre?.ayuda) t.kg += suma(ss.map((x) => x.r * (x.kg || 0)));
  }
  return t;
}
export const entreFechas = (sesiones, a, b) => sesiones.filter((s) => s.fecha >= a && s.fecha < b);
// Esta semana frente a la anterior hasta el mismo momento, para que la comparación sea justa
export function comparar(estado, ahora = Date.now()) {
  const ini = inicioSemana(ahora), antes = semanaAntes(ini);
  return { esta: totales(entreFechas(estado.sesiones, ini, ahora + 1)), misma: totales(entreFechas(estado.sesiones, antes, antes + (ahora - ini))), pasada: totales(entreFechas(estado.sesiones, antes, ini)) };
}

export function resumenAnual(estado, anio) {
  const ss = estado.sesiones.filter((s) => new Date(s.fecha).getFullYear() === anio);
  if (!ss.length) return null;
  const mas = (l) => Object.entries(l.reduce((a, k) => ({ ...a, [k]: (a[k] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1])[0] || [null, 0];
  const [ej, veces] = mas(ss.flatMap((s) => s.items.map((i) => i.ej)));
  const fin = Math.min(Date.now(), new Date(anio + 1, 0, 1).getTime() - 1), ini = new Date(anio, 0, 1).getTime();
  const antes = rangoDe(fuerza(estado, ini).total), ahora = rangoDe(fuerza(estado, fin).total);
  return {
    anio, ...totales(ss), dias: new Set(ss.map((s) => clave(s.fecha))).size, favorito: { ej, veces },
    mes: Number(mas(ss.map((s) => new Date(s.fecha).getMonth()))[0]), diaSemana: Number(mas(ss.map((s) => new Date(s.fecha).getDay()))[0]),
    larga: ss.reduce((a, s) => (s.min > a.min ? s : a)), antes, ahora,
  };
}

/* ---------- Coach ---------- */
// Resumen para el coach, sin nombre. Las medidas del cuerpo solo van si la persona lo permitió
export function contextoCoach(estado, plan) {
  const { perfil, ajustes } = estado;
  if (!perfil) return '';
  const nombre = (l, de) => l.map((x) => de[x]?.nombre || de[x] || x).join(', ');
  const niveles = Object.entries(FAMILIAS).filter(([f]) => pasoActual(estado, f) >= 0)
    .map(([f, v]) => `${v.nombre}: ${v.pasos[pasoActual(estado, f)][1]} (${pasoActual(estado, f) + 1}/${v.pasos.length})`);
  const f = fuerza(estado), puntos = Object.entries(f.musculos).filter(([, v]) => v).sort((a, b) => a[1].puntos - b[1].puntos).map(([m, v]) => `${MUSCULOS[m]} ${Math.round(v.puntos)}`);
  const semana = Object.entries(seriesPorMusculo(estado.sesiones)).filter(([, v]) => v >= 1).map(([m, v]) => `${MUSCULOS[m]} ${Math.round(v)}`);
  const ult = [...estado.sesiones].sort((a, b) => b.fecha - a.fecha).slice(0, 4).map((s) =>
    `${clave(s.fecha)} ${s.nombre}: ` + s.items.map((i) => `${EJ[i.ej]?.nombre || 'Otro'} ${i.series.filter(vale).map((x) => x.r + (EJ[i.ej]?.unidad === 's' ? 's' : '') + (x.kg ? `x${x.kg}kg` : '') + (x.rpe ? ` RPE ${x.rpe}` : '')).join('/') || 'sin hacer'}`).join('; '));
  const cuerpo = [];
  if (ajustes?.compartir) {
    const m = estado.medidas.at(-1), e = estado.escaneos.at(-1);
    if (perfil.altura) cuerpo.push(`estatura ${perfil.altura} cm`);
    if (perfil.nacimiento) cuerpo.push(`${new Date().getFullYear() - perfil.nacimiento} años`);
    if (estado.peso.length) cuerpo.push(`peso ${pesoEn(estado)} kg`);
    if (m?.cintura) cuerpo.push(`cintura ${m.cintura} cm`);
    if (e?.resumen) cuerpo.push(`último escaneo (${clave(e.t)}): ${e.resumen}`);
  }
  return [
    `Hoy es ${clave(Date.now())}. Modo: ${perfil.modo === 'gym' ? 'gym, con máquinas y pesas' : 'calistenia'}. Objetivo: ${perfil.objetivo}. Días por semana: ${perfil.dias}. Plan de la semana: ${perfil.enfoque || 'fuerza'}. Equipo: ${perfil.equipo.join(', ') || 'ninguno'}. Molestias: ${perfil.molestias.join(', ') || 'ninguna'}.`,
    perfil.metas?.length ? `Habilidades que persigue: ${nombre(perfil.metas, FAMILIAS)}.` : '', perfil.prioridad?.length ? `Músculos que prioriza: ${nombre(perfil.prioridad, MUSCULOS)}.` : '',
    `Niveles: ${niveles.join('; ')}.`, puntos.length ? `Fuerza por músculo (0 a 100, de menor a mayor): ${puntos.join(', ')}.` : '',
    semana.length ? `Series por músculo en 7 días: ${semana.join(', ')}.` : '', cuerpo.length ? `Cuerpo: ${cuerpo.join(', ')}.` : '',
    plan?.tipo ? `Hoy toca: ${plan.toca}${plan.tipo !== plan.toca ? `, pero lo cambió por ${plan.tipo} solo por hoy` : ''}.${plan.programa ? ` Sigue el programa «${plan.programa.nombre}», semana ${plan.programa.semana} de ${plan.programa.semanas}.` : ''}` : '',
    estado.activa ? `Está entrenando ahora: ${estado.activa.items.map((i) => `${EJ[i.ej]?.nombre} ${i.series.filter(vale).length} de ${i.series.filter((s) => s.t !== 'c').length} series`).join(', ')}.` : '',
    plan ? `Próximo entreno: ${plan.items.map((i) => `${EJ[i.ej].nombre} ${i.series} series`).join(', ')}.` : '',
    ult.length ? `Últimos entrenos:\n${ult.join('\n')}` : 'Aún no registra entrenos.',
  ].filter(Boolean).join('\n');
}
