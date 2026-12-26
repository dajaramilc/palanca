// Lo que el coach puede cambiar en la app. La IA solo propone { accion, valor, ej }: aquí se revisa y se aplica. Sin pantalla.
import { EJ, FAMILIAS, MUSCULOS, ZONAS, EQUIPO, LUGARES } from '../datos/datos.js';
import { PROGRAMAS } from '../datos/programas.js';
import { clave, seriesParaSubir } from './logica.js';
import { MODOS, TIPOS, PLANES, hoyDe, ponerModo, ponerPlan, programaDe, puede, tipoQueToca } from './plan.js';
import * as E from './entreno.js';

const MAXIMO = 3, OBJETIVOS = { fuerza: 'Fuerza', musculo: 'Músculo', habilidades: 'Habilidades' };
const HABILIDADES = Object.keys(FAMILIAS).filter((f) => FAMILIAS[f].habilidad);
const claves = (o) => Object.keys(o).join(', ');
// Nombre y valores de cada acción, como los lee la IA
export const ACCIONES = {
  modo: `cambia el modo de entreno: ${claves(MODOS)}`,
  plan_semana: `cambia el plan de toda la semana: ${claves(PLANES)}`,
  objetivo: `cambia el objetivo: ${claves(OBJETIVOS)}`,
  dias: 'días por semana, de 2 a 6',
  duracion: 'minutos por entreno todos los días: 30, 45, 60, o 0 sin límite',
  lugar: `dónde entrena, solo en calistenia: ${claves(LUGARES)}`,
  equipo_poner: `suma equipo al lugar actual: ${claves(EQUIPO)}`, equipo_quitar: 'quita ese equipo',
  molestia_poner: `marca una molestia y quita lo que carga esa zona: ${claves(ZONAS)}`, molestia_quitar: 'quita esa molestia',
  prioridad_poner: `da prioridad a un músculo, hasta ${MAXIMO}: ${claves(MUSCULOS)}`, prioridad_quitar: 'quita esa prioridad',
  meta_poner: `suma una habilidad meta, hasta ${MAXIMO}: ${HABILIDADES.join(', ')}`, meta_quitar: 'quita esa meta',
  programa: `empieza un programa de semanas, o "ninguno" para dejarlo: ${PROGRAMAS.map((p) => `${p.id} (${p.nombre})`).join(', ')}`,
  tipo_hoy: `cambia el tipo de entreno solo por hoy: ${claves(TIPOS)}`,
  minutos_hoy: 'minutos disponibles solo hoy, de 10 a 120',
  energia_hoy: 'solo hoy: baja o normal',
  cambiar_ejercicio: 'en el entreno de hoy, cambia el ejercicio "ej" por el de "valor"',
  agregar_ejercicio: 'suma al entreno de hoy el ejercicio de "valor"',
  quitar_ejercicio: 'quita del entreno de hoy el ejercicio de "valor"',
  series: 'series de "ej" en el entreno de hoy, de 1 a 8 en "valor"',
  usar_entreno: 'pone como entreno de hoy el que va en "entreno"; valor "si"',
  volver_plan: 'deshace los cambios solo de hoy y vuelve al plan; valor "si"',
};
// Lo del perfil va antes que lo de hoy, y los ejercicios al final: así un cambio no borra al anterior
const ORDEN = Object.keys(ACCIONES).filter((k) => k !== 'usar_entreno' && k !== 'volver_plan').flatMap((k) => (k === 'tipo_hoy' ? ['volver_plan', k] : k === 'cambiar_ejercicio' ? ['usar_entreno', k] : [k]));

// De lo que mandó la IA solo pasan acciones conocidas con textos cortos
export const leerAcciones = (l) => (Array.isArray(l) ? l : []).filter((a) => a && Object.hasOwn(ACCIONES, a.accion)).slice(0, 10)
  .map((a) => ({ accion: a.accion, valor: String(a.valor ?? '').trim().slice(0, 60), ...(a.ej && { ej: String(a.ej).trim().slice(0, 60) }) }));

const falla = (t) => { throw Object.assign(new Error(t), { propia: true }); };
const uno = (o, k, que) => (Object.hasOwn(o, k) ? k : falla(`No reconocí ${que}.`));
const cifra = (v, a, b, que) => { const n = Number(v); return v !== '' && Number.isInteger(n) && n >= a && n <= b ? n : falla(`${que} va de ${a} a ${b}.`); };
const distinto = (igual, t) => { if (igual) falla(`${t} ya estaba así.`); };
const nombre = (id) => EJ[id].nombre;
const minus = (t) => t.toLowerCase();

function hacer(s, { accion, valor, ej }, entreno, ahora) {
  const p = s.perfil, dia = clave(ahora), a = s.activa;
  const soloHoy = (c) => { s.hoy = { ...(s.hoy?.dia === dia ? s.hoy : { dia }), ...c }; };
  // Un cambio del plan deja sin efecto los ejercicios ajustados para hoy, que eran del plan anterior
  const plan = () => { if (s.hoy) Object.assign(s.hoy, { ajuste: null, cambios: {} }); };
  const sinEntreno = () => { if (a) falla('Tienes un entreno en curso. Termínalo o descártalo primero.'); };
  const espera = () => (a ? ' Se nota en el próximo entreno.' : programaDe(s) && !programaDe(s).fin ? ' Se nota al terminar o dejar tu programa.' : '');
  const lista = (campo, k, poner, texto, tope) => {
    const l = (p[campo] ??= []), esta = l.includes(k);
    distinto(esta === poner, texto);
    if (poner && l.length >= (tope || Infinity)) falla(`Ya tienes ${tope} elegidos. Quita uno primero.`);
    if (poner) l.push(k); else l.splice(l.indexOf(k), 1);
    plan();
  };
  const sirve = (id) => { uno(EJ, id, 'ese ejercicio'); if (!puede(p, EJ[id])) falla(`${nombre(id)} no va con tu equipo o tus molestias.`); return id; };
  const ids = () => (a ? a.items : hoyDe(s, ahora).items).map((i) => i.ej);
  const esta = (id) => (Object.hasOwn(EJ, id) && ids().includes(id) ? id : falla(`${Object.hasOwn(EJ, id) ? nombre(id) : 'Ese ejercicio'} no está en el entreno de hoy.`));
  const nuevo = (id) => { sirve(id); if (ids().includes(id)) falla(`${nombre(id)} ya está en el entreno.`); return id; };
  // Cambia los ejercicios de hoy partiendo de lo que la persona ve en pantalla
  const editar = (f) => { const items = hoyDe(s, ahora).items.map((i) => ({ ...i })); soloHoy({ ajuste: { motivo: 'Ajustado con el coach.', items: f(items) }, minutos: 0, cambios: {}, energia: null }); };
  const donde = (id) => a.items.findIndex((i) => i.ej === id);
  if (a?.crono && /ejercicio|series/.test(accion)) falla('Para la cuenta del ejercicio antes de cambiarlo.');

  switch (accion) {
    case 'modo': uno(MODOS, valor, 'ese modo'); distinto(p.modo === valor, 'El modo'); ponerModo(p, valor); s.hoy = null; return `Modo ${MODOS[valor]}.${espera()}`;
    case 'plan_semana': uno(PLANES, valor, 'ese plan'); distinto((p.enfoque || 'fuerza') === valor, 'El plan de la semana'); ponerPlan(s, valor); return `Plan de la semana: ${PLANES[valor][0]}.${espera()}`;
    case 'objetivo':
      uno(OBJETIVOS, valor, 'ese objetivo'); distinto(p.objetivo === valor, 'El objetivo'); if (valor === 'habilidades' && p.modo === 'gym') falla('El objetivo de habilidades es para calistenia.');
      p.objetivo = valor; plan(); return `Objetivo: ${OBJETIVOS[valor]}.${espera()}`;
    case 'dias': { const n = cifra(valor, 2, 6, 'El número de días por semana'); distinto(p.dias === n, 'Los días por semana'); p.dias = n; plan(); return `${n} días por semana.${espera()}`; }
    case 'duracion': {
      const n = Number(valor); if (valor === '' || ![0, 30, 45, 60].includes(n)) falla('La duración puede ser 30, 45 o 60 minutos, o sin límite.');
      distinto((p.duracion || 0) === n, 'La duración'); p.duracion = n; plan(); return `${n ? `Entrenos de ${n} minutos` : 'Entrenos sin límite de tiempo'}.${espera()}`;
    }
    case 'lugar':
      uno(LUGARES, valor, 'ese lugar'); if (p.modo === 'gym') falla('En modo Gym siempre entrenas en el gimnasio.'); distinto(p.lugar === valor, 'El lugar');
      p.lugar = valor; p.antes = null; p.equipo = [...p.lugares[valor]]; plan(); return `Entrenas en: ${minus(LUGARES[valor])}.${espera()}`;
    case 'equipo_poner': case 'equipo_quitar': {
      uno(EQUIPO, valor, 'ese equipo'); const poner = accion === 'equipo_poner', l = p.lugares[p.lugar];
      distinto(l.includes(valor) === poner, EQUIPO[valor]); p.lugares[p.lugar] = poner ? [...l, valor] : l.filter((x) => x !== valor); p.equipo = [...p.lugares[p.lugar]]; plan();
      return `${poner ? 'Sumé' : 'Quité'} ${minus(EQUIPO[valor])} en ${minus(LUGARES[p.lugar])}.`;
    }
    case 'molestia_poner': case 'molestia_quitar': { const poner = accion === 'molestia_poner'; uno(ZONAS, valor, 'esa zona'); lista('molestias', valor, poner, `La molestia de ${minus(ZONAS[valor])}`); return `${poner ? 'Marqué' : 'Quité'} la molestia: ${minus(ZONAS[valor])}.`; }
    case 'prioridad_poner': case 'prioridad_quitar': { const poner = accion === 'prioridad_poner'; uno(MUSCULOS, valor, 'ese músculo'); lista('prioridad', valor, poner, `La prioridad de ${minus(MUSCULOS[valor])}`, MAXIMO); return `${poner ? 'Con prioridad' : 'Sin prioridad'}: ${minus(MUSCULOS[valor])}.${espera()}`; }
    case 'meta_poner': case 'meta_quitar': { const poner = accion === 'meta_poner'; if (!HABILIDADES.includes(valor)) falla('No reconocí esa habilidad.'); lista('metas', valor, poner, `La meta ${FAMILIAS[valor].nombre}`, MAXIMO); return `${poner ? 'Nueva meta' : 'Quité la meta'}: ${FAMILIAS[valor].nombre}.${espera()}`; }
    case 'programa': {
      const actual = programaDe(s);
      if (valor === 'ninguno') { if (!actual) falla('No sigues ningún programa.'); s.programa = null; plan(); return `Dejaste «${actual.nombre}».`; }
      const x = PROGRAMAS.find((y) => y.id === valor) || falla('No reconocí ese programa.'); distinto(actual?.id === x.id && !actual.fin, `«${x.nombre}»`);
      s.programa = { id: x.id, inicio: ahora, hechas: 0 }; plan(); return `Empezaste «${x.nombre}», de ${x.semanas} semanas.`;
    }
    case 'volver_plan': sinEntreno(); if (s.hoy?.dia !== dia) falla('Hoy ya tienes tu plan original.'); s.hoy = null; return 'Hoy vuelve a tu plan original.';
    case 'tipo_hoy': sinEntreno(); uno(TIPOS, valor, 'ese tipo de entreno'); distinto(hoyDe(s, ahora).tipo === valor && !s.hoy?.ajuste, 'El entreno de hoy'); soloHoy({ tipo: valor === tipoQueToca(s) ? null : valor, ajuste: null, cambios: {} }); return `Hoy toca ${minus(TIPOS[valor])}.`;
    case 'minutos_hoy': { sinEntreno(); const n = cifra(valor, 10, 120, 'El tiempo de hoy, en minutos,'); soloHoy({ minutos: n }); return `Entreno de hoy en ${n} minutos.`; }
    case 'energia_hoy': sinEntreno(); if (!['baja', 'normal'].includes(valor)) falla('La energía puede ser baja o normal.'); soloHoy({ energia: valor === 'baja' ? 'baja' : null }); return valor === 'baja' ? 'Entreno más suave por hoy.' : 'Hoy, con las series normales.';
    case 'usar_entreno': {
      sinEntreno(); const items = (entreno?.items || []).filter((i) => EJ[i.ej] && puede(p, EJ[i.ej])); if (!items.length) falla('No llegó un entreno que puedas hacer.');
      soloHoy({ ajuste: { motivo: entreno.motivo || 'Entreno armado por el coach.', items }, minutos: 0, cambios: {}, energia: null }); return 'Puse el entreno nuevo para hoy.';
    }
    case 'cambiar_ejercicio': {
      esta(ej); nuevo(valor);
      if (a) E.reemplazar(s, a, ej, valor); else editar((l) => l.map((i) => (i.ej === ej ? { ej: valor, series: i.series, descanso: i.descanso, ...(i.g && { g: i.g }) } : i)));
      return `${nombre(ej)} por ${minus(nombre(valor))}.`;
    }
    case 'agregar_ejercicio': nuevo(valor); if (a) E.agregar(s, a, valor); else editar((l) => [...l, { ej: valor, series: seriesParaSubir(p), descanso: 90 }]); return `Sumé ${minus(nombre(valor))}.`;
    case 'quitar_ejercicio': {
      esta(valor); if (ids().length < 2) falla('Es el único ejercicio de hoy.');
      if (a) { if (E.hechas(a.items[donde(valor)])) falla(`Ya hiciste series de ${minus(nombre(valor))}.`); E.quitar(a, donde(valor)); } else editar((l) => l.filter((i) => i.ej !== valor));
      return `Quité ${minus(nombre(valor))}.`;
    }
    case 'series': {
      esta(ej); const n = cifra(valor, 1, 8, 'El número de series');
      if (a) {
        const it = a.items[donde(ej)], suyas = () => it.series.filter((x) => x.t !== 'c');
        if (suyas().filter((x) => x.ok).length > n) falla(`Ya hiciste más de ${n} series de ${minus(nombre(ej))}.`);
        while (suyas().length < n) E.agregarSerie(it, s);
        while (suyas().length > n) it.series.splice(it.series.findLastIndex((x) => !x.ok && x.t !== 'c'), 1);
        if (E.pendiente(it) < 0 && a.pausa) a.pausa = null;
      } else editar((l) => l.map((i) => (i.ej === ej ? { ...i, series: n } : i)));
      return `${nombre(ej)}: ${n} ${n === 1 ? 'serie' : 'series'}.`;
    }
  }
}

const CAMPOS = ['perfil', 'hoy', 'programa', 'ciclo', 'activa'];
const foto = (s) => Object.fromEntries(CAMPOS.map((k) => [k, JSON.stringify(s[k] ?? null)]));
// Aplica los cambios que se pueden y dice cuáles no. deshacer: lo que había en cada campo tocado
export function aplicar(estado, acciones, entreno = null, ahora = Date.now()) {
  const inicio = foto(estado), hechas = [], fallidas = [];
  for (const x of leerAcciones(acciones).sort((a, b) => ORDEN.indexOf(a.accion) - ORDEN.indexOf(b.accion))) {
    const antes = foto(estado);
    try { hechas.push(hacer(estado, x, entreno, ahora)); } catch (e) {
      for (const k of CAMPOS) estado[k] = JSON.parse(antes[k]); // un cambio a medias no se queda
      fallidas.push(e.propia ? e.message : 'No pude hacer uno de los cambios.');
    }
  }
  const fin = foto(estado), tocados = CAMPOS.filter((k) => inicio[k] !== fin[k]);
  return { hechas, fallidas, deshacer: tocados.length ? { antes: Object.fromEntries(tocados.map((k) => [k, inicio[k]])), luego: Object.fromEntries(tocados.map((k) => [k, fin[k]])) } : null };
}
// Solo deshace si nada de eso cambió después: así no borra series ni ajustes hechos a mano
export function deshacer(estado, d) {
  if (!d || Object.entries(d.luego).some(([k, v]) => JSON.stringify(estado[k] ?? null) !== v)) return false;
  for (const [k, v] of Object.entries(d.antes)) estado[k] = JSON.parse(v);
  return true;
}
