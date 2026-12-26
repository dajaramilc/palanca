// Qué entrenar: semana, programa, reemplazos, calentamiento y revisión semanal. Sin pantalla.
import { FAMILIAS, EJ, MUSCULOS, necesita } from '../datos/datos.js';
import { PROGRAMAS } from '../datos/programas.js';
import { fuerza, puntosDe, pesoEn, GRUPOS, grupoDe } from './rangos.js';
import { seriesPorDias, pasoActual, seriesPorMusculo, recuperacion, historial, inicioSemana, semanaAntes, entreFechas, clave, media, vale, enLista, DIA } from './logica.js';

// Calistenia. Al final van los complementos del gimnasio: barra, paralelas, banco, cajón, rueda y lastre, sin máquinas.
// Cada puesto es una lista: entra el primero que se pueda hacer y no quede grande
const DIAS = {
  completoA: ['Cuerpo completo A', ['front', 'dominada', 'flexion', 'pierna', 'core'], [['dom-lastre', 'dom-supina', 'dom-neutra', 'dom-escapular'], ['subida-cajon', 'sentadilla-cajon'], ['rueda-abdominal', 'rodillas-silla']]],
  completoB: ['Cuerpo completo B', ['pino', 'fondo', 'remo', 'posterior', 'core'], [['fondo-lastre', 'triceps-banco'], ['hiperextension', 'empuje-cadera-banco'], ['rueda-abdominal', 'rodillas-silla']]],
  torsoA: ['Torso A', ['muscleup', 'dominada', 'fondo', 'remo', 'flexion'], [['dom-supina', 'dom-neutra', 'dom-escapular'], ['extension-triceps-peso-corporal', 'triceps-banco'], ['flex-declinada', 'flex-declive-diamante']]],
  torsoB: ['Torso B', ['pino', 'front', 'flexion', 'dominada', 'fondo'], [['fondo-lastre', 'flex-declinada'], ['dom-lastre', 'dom-ancha', 'dom-neutra', 'dom-escapular'], ['extension-triceps-peso-corporal', 'triceps-banco']]],
  piernaA: ['Pierna y abdomen A', ['pierna', 'posterior', 'core'], [['subida-cajon', 'sentadilla-cajon'], ['hiperextension', 'empuje-cadera-banco'], ['rueda-abdominal', 'rodillas-silla']]],
  piernaB: ['Pierna y abdomen B', ['posterior', 'pierna', 'planche', 'core'], [['empuje-cadera-banco', 'hiperextension'], ['bajada-escalon', 'sentadilla-cajon'], ['rodillas-silla', 'rueda-abdominal']]],
  empuje: ['Empuje', ['planche', 'pino', 'fondo', 'flexion'], [['fondo-lastre', 'flex-declinada'], ['extension-triceps-peso-corporal', 'triceps-banco'], ['flex-declive-diamante', 'flex-declinada']]],
  tiron: ['Tirón', ['muscleup', 'front', 'dominada', 'remo'], [['dom-lastre', 'dom-ancha', 'dom-supina', 'dom-escapular'], ['dom-neutra', 'dom-supina'], ['rueda-abdominal', 'rodillas-silla']]],
};
const SEMANAS = {
  2: ['completoA', 'completoB'], 3: ['completoA', 'completoB'], 4: ['torsoA', 'piernaA', 'torsoB', 'piernaB'],
  5: ['empuje', 'tiron', 'piernaA', 'torsoB', 'piernaB'], 6: ['empuje', 'tiron', 'piernaA'],
};
// Modo gym: cada puesto es una lista de ejercicios parecidos, del preferido al de reserva. Entra el primero que se pueda hacer
const GYM = {
  gymCompletoA: ['Gym: cuerpo completo A', [['sentadilla-barra', 'prensa', 'sentadilla-copa'], ['banca', 'press-pecho-maquina', 'press-banca-mancuerna'], ['remo-polea', 'remo-maquina', 'remo-mancuerna']], [['curl-femoral-sentado', 'curl-femoral-acostado', 'peso-muerto-mancuerna'], ['lateral-maquina', 'lateral', 'elevacion-frontal-mancuerna'], ['crunch-polea', 'crunch-maquina', 'plancha']]],
  gymCompletoB: ['Gym: cuerpo completo B', [['rumano', 'empuje-cadera-maquina', 'peso-muerto-mancuerna'], ['jalon', 'jalon-cerrado', 'remo-inclinado-mancuerna'], ['militar', 'press-hombro-maquina', 'press-hombro-mancuerna']], [['extension-cuadriceps', 'zancada-mancuerna'], ['curl-polea', 'curl-mancuerna'], ['triceps-polea', 'triceps-maquina', 'extension-triceps-mancuerna']]],
  gymCompletoC: ['Gym: cuerpo completo C', [['hack', 'sentadilla-multipower', 'bulgara-mancuerna'], ['press-inclinado-mancuerna', 'press-inclinado-maquina', 'inclinado-multipower'], ['remo-t-apoyado', 'remo-maquina', 'remo-apoyado-mancuerna']], [['empuje-cadera-maquina', 'empuje-cadera-barra', 'empuje-cadera-mancuerna'], ['face-pull', 'pajaro-maquina', 'pajaro-mancuerna'], ['talones-sentado', 'talones-prensa', 'talones-mancuerna']]],
  gymTorsoA: ['Gym: torso A', [['banca', 'press-pecho-maquina', 'press-banca-mancuerna'], ['remo-polea', 'remo-maquina', 'remo-mancuerna'], ['press-hombro-mancuerna', 'press-hombro-maquina', 'militar-multipower']], [['jalon', 'jalon-cerrado', 'pullover-mancuerna'], ['triceps-polea', 'triceps-maquina', 'extension-triceps-mancuerna'], ['curl', 'predicador-maquina', 'curl-mancuerna']]],
  gymTorsoB: ['Gym: torso B', [['press-inclinado-mancuerna', 'press-inclinado-maquina', 'inclinado-multipower'], ['jalon-cerrado', 'jalon', 'remo-inclinado-mancuerna'], ['remo-t-apoyado', 'remo-maquina', 'remo-apoyado-mancuerna']], [['lateral-polea', 'lateral-maquina', 'elevacion-frontal-mancuerna'], ['cruce-poleas', 'contractora', 'aperturas-mancuerna'], ['curl-polea-cuerda', 'curl-martillo'], ['face-pull', 'pajaro-maquina', 'pajaro-mancuerna']]],
  gymPiernaA: ['Gym: pierna A', [['sentadilla-barra', 'prensa', 'sentadilla-copa'], ['rumano', 'empuje-cadera-maquina', 'peso-muerto-mancuerna']], [['extension-cuadriceps', 'zancada-mancuerna'], ['curl-femoral-sentado', 'curl-femoral-acostado', 'peso-muerto-una-mancuerna'], ['talones', 'talones-prensa', 'talones-mancuerna'], ['crunch-polea', 'crunch-maquina', 'plancha']]],
  gymPiernaB: ['Gym: pierna B', [['empuje-cadera-barra', 'empuje-cadera-maquina', 'empuje-cadera-mancuerna'], ['prensa', 'hack', 'bulgara-mancuerna']], [['curl-femoral-acostado', 'curl-femoral-pie', 'peso-muerto-una-mancuerna'], ['zancada-mancuerna', 'zancada-multipower'], ['talones-sentado', 'talones-prensa', 'talones-mancuerna'], ['pallof', 'giro-polea', 'plancha-lateral']]],
  gymEmpuje: ['Gym: empuje', [['banca', 'press-pecho-maquina', 'press-banca-mancuerna'], ['press-hombro-mancuerna', 'press-hombro-maquina', 'militar-multipower'], ['press-inclinado-maquina', 'inclinado-multipower', 'press-inclinado-mancuerna']], [['cruce-poleas', 'contractora', 'aperturas-mancuerna'], ['lateral', 'lateral-maquina', 'elevacion-frontal-mancuerna'], ['triceps-cuerda-arriba', 'triceps-maquina', 'extension-triceps-mancuerna']]],
  gymTiron: ['Gym: tirón', [['jalon', 'jalon-cerrado', 'remo-inclinado-mancuerna'], ['remo-barra', 'remo-maquina', 'remo-mancuerna'], ['remo-polea-una', 'remo-alto-maquina', 'pullover-mancuerna']], [['face-pull', 'pajaro-maquina', 'pajaro-mancuerna'], ['curl-barra-z', 'predicador-maquina', 'curl-mancuerna'], ['curl-martillo', 'curl-polea-cuerda']]],
};
const SEMANAS_GYM = {
  2: ['gymCompletoA', 'gymCompletoB'], 3: ['gymCompletoA', 'gymCompletoB', 'gymCompletoC'], 4: ['gymTorsoA', 'gymPiernaA', 'gymTorsoB', 'gymPiernaB'],
  5: ['gymEmpuje', 'gymTiron', 'gymPiernaA', 'gymTorsoB', 'gymPiernaB'], 6: ['gymEmpuje', 'gymTiron', 'gymPiernaA', 'gymTorsoB', 'gymPiernaB', 'gymTorsoA'],
};
export const MODOS = { calistenia: 'Calistenia', gym: 'Gym' };
// Cambia el modo. El de gym siempre es en el gimnasio; al volver a calistenia, vuelve el lugar de antes
export function ponerModo(perfil, modo) {
  perfil.modo = modo;
  if (modo === 'gym' && perfil.lugar !== 'gimnasio') { perfil.antes = perfil.lugar; perfil.lugar = 'gimnasio'; }
  else if (modo === 'calistenia' && perfil.antes) { perfil.lugar = perfil.antes; perfil.antes = null; }
  perfil.equipo = [...perfil.lugares[perfil.lugar]];
}
const REEMPLAZO = { planche: 'flexion', pino: 'flexion', fondo: 'flexion', front: 'remo', muscleup: 'dominada', back: 'dominada', bandera: 'remo', dominada: 'remo', remo: 'dominada', pierna: 'posterior', posterior: 'pierna', flexion: 'fondo' };
// Base mínima antes de entrenar una habilidad: [palanca, escalón]
export const BASE = { front: ['dominada', 3], muscleup: ['dominada', 3], back: ['dominada', 3], bandera: ['dominada', 3], planche: ['flexion', 2] };
const FUERZA = ['empuje', 'tiron', 'pierna', 'core'];

const tiene = (perfil, e) => { const n = necesita(e); return !n || n.some((x) => perfil.equipo.includes(x)); };
// En calistenia no se proponen máquinas, poleas ni barra con discos. Estos tres sí: son peso corporal
const SIN_CARGA = ['rueda-abdominal', 'hiperextension', 'rodillas-silla'];
const deMaquina = (e) => e.equipo === 'gimnasio' && !SIN_CARGA.includes(e.id);
const vaConModo = (perfil, e) => perfil.modo === 'gym' || !deMaquina(e);
const duele = (perfil, e) => (e.carga || []).some((z) => perfil.molestias.includes(z));
export const puede = (perfil, e) => tiene(perfil, e) && !duele(perfil, e);

// Ejercicio que toca en una palanca con el equipo y las molestias actuales, o null
export function ejercicioDe(estado, fam) {
  const { perfil } = estado, f = FAMILIAS[fam], base = BASE[fam];
  if (duele(perfil, f)) return null;
  if (base && pasoActual(estado, fam) < 1 && pasoActual(estado, base[0]) < base[1]) return null;
  for (let i = Math.max(0, pasoActual(estado, fam)); i >= 0; i--) if (tiene(perfil, EJ[f.pasos[i][0]])) return EJ[f.pasos[i][0]];
  return null;
}

const volumen = (perfil, e, base = e.fam) => {
  const [normal, tope] = seriesPorDias(perfil), resto = Math.min(3, normal);
  if (e.habilidad) return perfil.objetivo === 'habilidades' ? [Math.min(5, tope), 120] : [resto, 120];
  if (!base) return [resto, e.unidad === 's' ? 60 : 75];
  const [series, descanso] = { fuerza: [4, 150], musculo: [4, 90], habilidades: [3, 120] }[perfil.objetivo];
  return [Math.min(series, perfil.experiencia === 0 ? resto : normal), descanso];
};
const principal = (e) => Object.entries(e.musculos).sort((a, b) => b[1] - a[1])[0][0];

// Accesorio para un músculo: que lo trabaje de lleno, con poco más, y cerca del nivel de la persona
export function accesorio(estado, m, evitar, f) {
  const nivel = f.musculos[m]?.puntos ?? 10;
  const costo = (e) => Object.keys(e.musculos).length * 4 + (e.nivel ? Math.abs((e.nivel[0] + e.nivel[1]) / 2 - nivel) : 0);
  const c = Object.values(EJ).filter((e) => !e.fam && !e.propio && FUERZA.includes(e.tipo) && e.musculos[m] === 1 && !e.lastre && !evitar.includes(e.id) && puede(estado.perfil, e) && vaConModo(estado.perfil, e))
    .sort((a, b) => costo(a) - costo(b) || a.id.localeCompare(b.id)).slice(0, 3);
  return c[estado.turno % c.length] || null;
}

// Ejercicios de un día de gym: primero los básicos, con las series del objetivo, y luego los complementos.
// Quien empieza arranca por la segunda opción, casi siempre una máquina guiada
function itemsGym(estado, [, basicos, extras]) {
  const { perfil } = estado, ids = [], nuevo = perfil.experiencia === 0;
  let f;
  const elegir = (puesto) => {
    const orden = nuevo ? [...puesto.slice(1), puesto[0]] : puesto, libre = (id) => !ids.includes(id) && puede(perfil, EJ[id]);
    const id = orden.find(libre) || alternativas(estado, puesto[0], f ??= fuerza(estado)).find(libre);
    if (id) ids.push(id);
    return id;
  };
  const armar = (puestos, base) => puestos.map(elegir).filter(Boolean).map((ej) => { const [series, descanso] = volumen(perfil, EJ[ej], base); return { ej, series, descanso }; });
  return [...armar(basicos, true), ...armar(extras, false)];
}

// Complemento de peso corporal al alcance: con lastre, solo si ya domina la versión sin peso; y las otras dominadas, cuando ya hace la normal
const DOMINADAS = ['dom-supina', 'dom-neutra', 'dom-ancha'];
function alAlcance(estado, e, f) {
  if (DOMINADAS.includes(e.id) && pasoActual(estado, 'dominada') < EJ.dom.paso) return false;
  if (e.lastre) { const sin = EJ[e.lastre.como]; return pasoActual(estado, sin.fam) > sin.paso; }
  return !e.nivel || e.nivel[0] <= (f.musculos[principal(e)]?.puntos ?? 15) + 15;
}

function itemsCalistenia(estado, dia) {
  const { perfil } = estado, [, familias, extras] = DIAS[dia], metas = perfil.metas || [], usadas = [];
  // Las habilidades del día se cambian por las que la persona persigue
  const fams = familias.map((fam) => {
    const mias = FAMILIAS[fam].habilidad ? metas.filter((m) => FAMILIAS[m].tipo === FAMILIAS[fam].tipo && !usadas.includes(m) && ejercicioDe(estado, m)) : [];
    const elegida = mias.length ? mias[estado.turno % mias.length] : fam;
    usadas.push(elegida);
    return elegida;
  }).filter((f, i, l) => l.indexOf(f) === i);
  const ids = [];
  for (const fam of fams) {
    let e = ejercicioDe(estado, fam);
    if (!e || ids.includes(e.id)) e = REEMPLAZO[fam] ? ejercicioDe(estado, REEMPLAZO[fam]) : null;
    if (e && !ids.includes(e.id) && !fams.some((f) => f !== fam && f === e.fam)) ids.push(e.id);
  }
  // Si las molestias o el equipo dejan el día corto, se completa con lo que sí se puede
  for (const fam of ['core', 'posterior', 'remo', 'pierna', 'flexion', 'dominada']) {
    if (ids.length >= 3) break;
    const e = ejercicioDe(estado, fam);
    if (e && !ids.includes(e.id)) ids.push(e.id);
  }
  if (perfil.lugar === 'gimnasio' || perfil.equipo.includes('gimnasio')) {
    const f = fuerza(estado);
    for (const puesto of extras.slice(0, perfil.objetivo === 'musculo' ? 3 : 2)) {
      const id = puesto.find((x) => !ids.includes(x) && puede(perfil, EJ[x]) && alAlcance(estado, EJ[x], f));
      if (id) ids.push(id);
    }
  }
  return ids.map((id) => { const [series, descanso] = volumen(perfil, EJ[id]); return { ej: id, series, descanso }; });
}

export function entrenoDe(estado, dia) {
  const { perfil } = estado, [nombre] = GYM[dia] || DIAS[dia], items = GYM[dia] ? itemsGym(estado, GYM[dia]) : itemsCalistenia(estado, dia), ids = items.map((i) => i.ej), [normal, tope] = seriesPorDias(perfil);

  // Músculos prioritarios: una serie más donde ya se trabajan y un accesorio propio
  if (perfil.prioridad?.length) {
    const f = fuerza(estado);
    for (const m of perfil.prioridad) {
      const suyo = items.find((i) => EJ[i.ej].musculos[m] >= 0.6);
      if (!suyo) continue;
      suyo.series = Math.min(tope, suyo.series + 1); suyo.prioridad = m;
      if (items.length < 8 && !items.some((i) => !EJ[i.ej].fam && EJ[i.ej].musculos[m] === 1)) {
        const a = accesorio(estado, m, ids, f);
        if (a) { ids.push(a.id); items.push({ ej: a.id, series: Math.min(3, normal), descanso: 75, prioridad: m }); }
      }
    }
  }
  // Ajustes de la revisión semanal
  for (const [g, n] of Object.entries(estado.plan?.extra || {})) {
    const suyos = items.filter((x) => grupoDe(principal(EJ[x.ej])) === g), piso = Math.min(2, normal - 1);
    for (let k = 0; k < Math.abs(n); k++) { const i = suyos.find((x) => (n > 0 ? x.series < tope : x.series > piso)); if (i) i.series += Math.sign(n); }
  }
  if (estado.plan?.descarga) for (const i of items) i.series = Math.max(1, Math.round(i.series * 0.6));
  return { dia, nombre, items };
}

/* ---------- Otros tipos de entreno ---------- */
export const TIPOS = { fuerza: 'Fuerza', circuito: 'Circuito', cardio: 'Cardio', movilidad: 'Movilidad' };
// Plan de toda la semana: qué tipo toca en cada entreno según los días por semana
export const PLANES = {
  fuerza: ['Fuerza', 'Todos los días de fuerza, con las series de tu objetivo.'],
  mixto: ['Mixto', 'Fuerza de base, con cardio, circuito y movilidad repartidos.'],
  circuito: ['Circuito', 'Sobre todo circuitos de cuerpo completo, con algo de fuerza.'],
  cardio: ['Cardio', 'Sobre todo cardio, con un día de fuerza para no perder músculo.'],
  movilidad: ['Movilidad', 'Sobre todo estiramientos, con fuerza para acompañar.'],
};
const LETRA = { F: 'fuerza', C: 'circuito', K: 'cardio', M: 'movilidad' };
const CICLOS = {
  mixto: { 2: 'FC', 3: 'FKC', 4: 'FKFM', 5: 'FKFCM', 6: 'FKFCFM' }, circuito: { 2: 'CF', 3: 'CFC', 4: 'CFCK', 5: 'CFCKM', 6: 'CFCKCM' },
  cardio: { 2: 'KF', 3: 'KFK', 4: 'KFKM', 5: 'KFKCM', 6: 'KFKCKM' }, movilidad: { 2: 'MF', 3: 'MFM', 4: 'MFMK', 5: 'MFMFM', 6: 'MFMKFM' },
};
export const tiposDe = (perfil) => [...(CICLOS[perfil.enfoque]?.[perfil.dias] || 'F'.repeat(perfil.dias))].map((x) => LETRA[x]);
// Lo que toca según el plan de la semana. Un programa manda sobre el plan
export function tipoQueToca(estado) {
  const p = programaDe(estado), t = tiposDe(estado.perfil);
  return p && !p.fin ? 'fuerza' : t[(estado.ciclo || 0) % t.length];
}
export function ponerPlan(estado, enfoque) { estado.perfil.enfoque = enfoque; estado.ciclo = 0; estado.hoy = null; }
const LARGOS = ['bicicleta-estatica', 'eliptica', 'remo-ergometro', 'escaladora', 'correr'];
const CORTOS = ['cuerda', 'rodillas-altas', 'tijeras', 'patinador', 'burpee', 'trote-sitio', 'cangrejo'];
const MOVILIDAD = [
  ['Movilidad: cadera y piernas', ['gato-camello', 'rotacion-90-90', 'sentadilla-profunda', 'estirar-flexor-cadera', 'paloma', 'estirar-isquios', 'rodilla-pared', 'postura-nino']],
  ['Movilidad: espalda y hombros', ['gato-camello', 'circulos-hombro', 'rotacion-toracica', 'angel-pared', 'estirar-pecho-puerta', 'estirar-hombro-cruzado', 'cobra', 'postura-nino', 'circulos-muneca']],
];
const POR_TIPO = {
  circuito: 'Es un circuito: haces una serie de cada ejercicio sin parar y descansas al terminar la vuelta.',
  cardio: 'Es cardio: ve a un ritmo en el que puedas hablar, y aprieta solo en los ejercicios cortos.',
  movilidad: 'Es movilidad: muévete despacio y sin dolor. También sirve en un día de descanso.',
};
// Entreno que no es de fuerza. Rota con las sesiones de ese tipo para no repetir siempre lo mismo
function otroEntreno(estado, tipo, limite) {
  const { perfil } = estado, n = estado.sesiones.filter((s) => s.clase === tipo).length, sirve = (id) => puede(perfil, EJ[id]) && vaConModo(perfil, EJ[id]);
  const rotar = (l) => { const x = l.filter(sirve), k = n % (x.length || 1); return [...x.slice(k), ...x.slice(0, k)]; };
  if (tipo === 'movilidad') {
    const [nombre, ids] = MOVILIDAD[n % MOVILIDAD.length];
    return { nombre, items: ids.filter(sirve).map((ej) => ({ ej, series: 2, descanso: 15 })) };
  }
  if (tipo === 'cardio') {
    const largo = rotar(LARGOS)[0], min = 60 * Math.min([15, 20, 25, 30][perfil.experiencia] ?? 20, limite ? Math.max(5, Math.round(limite * 0.6)) : 30);
    return { nombre: 'Cardio', items: [...(largo ? [{ ej: largo, series: 1, descanso: 60, min, max: min }] : []), ...rotar(CORTOS).slice(0, largo ? 2 : 4).map((ej) => ({ ej, series: largo ? 3 : 4, descanso: 45 }))] };
  }
  // Un escalón por debajo del suyo: en un circuito se llega cansado
  const facil = (fam) => { const x = EJ[FAMILIAS[fam].pasos[Math.max(0, pasoActual(estado, fam) - 1)][0]]; return puede(perfil, x) ? x.id : ejercicioDe(estado, fam)?.id; };
  const [a, b] = rotar(CORTOS), ids = [facil('pierna'), facil('flexion'), a, facil('remo'), facil('posterior'), facil('core'), b];
  return { nombre: 'Circuito de cuerpo completo', items: [...new Set(ids.filter(Boolean))].map((ej) => ({ ej, series: 3, descanso: 75, g: 1 })) };
}

/* ---------- Programas ---------- */
export function programaDe(estado) {
  const p = estado.programa && PROGRAMAS.find((x) => x.id === estado.programa.id);
  if (!p) return null;
  const hechas = estado.programa.hechas || 0, total = p.semanas * p.dias;
  return { ...p, hechas, total, semana: Math.min(p.semanas, Math.floor(hechas / p.dias) + 1), sesion: p.sesiones[hechas % p.sesiones.length], fin: hechas >= total };
}
// Convierte una sesión de programa en ejercicios que la persona sí puede hacer hoy
export function itemsDePrograma(estado, sesion) {
  const items = [];
  for (const [id, series, min, max, descanso] of sesion.items) {
    let e, antes;
    if (id[0] === '@') e = ejercicioDe(estado, id.slice(1)) || (REEMPLAZO[id.slice(1)] && ejercicioDe(estado, REEMPLAZO[id.slice(1)]));
    else { e = EJ[id]; if (!puede(estado.perfil, e)) { antes = id; e = EJ[alternativas(estado, id).find((x) => !items.some((i) => i.ej === x))]; } }
    if (e && !items.some((i) => i.ej === e.id)) items.push({ ej: e.id, series, descanso, ...(min && !antes && { min, max }), ...(antes && { antes }) });
  }
  return items;
}

// La rotación de fuerza se reparte entre los días de fuerza: si son pocos, van de cuerpo completo
export const semana = (perfil) => (perfil.modo === 'gym' ? SEMANAS_GYM : SEMANAS)[Math.max(2, tiposDe(perfil).filter((t) => t === 'fuerza').length)];
export function proximo(estado) {
  const p = programaDe(estado);
  if (p && !p.fin) return { nombre: p.sesion.nombre, programa: p, items: itemsDePrograma(estado, p.sesion) };
  const s = semana(estado.perfil);
  return { ...entrenoDe(estado, s[estado.turno % s.length]), posicion: (estado.turno % s.length) + 1, de: s.length };
}

/* ---------- Tiempo ---------- */
// En un circuito se descansa una vez por vuelta; el cardio y los estiramientos duran lo que piden
const segundos = (i) => { const e = EJ[i.ej]; return e?.unidad === 's' && !FUERZA.includes(e.tipo) ? i.min || e.min : 40; };
export const minutos = (items) => Math.round(items.reduce((t, i) => t + i.series * (segundos(i) + i.descanso / (i.g ? items.filter((x) => x.g === i.g).length : 1)), 0) / 60);

// Quita series (hasta dejar 2) y luego ejercicios del final hasta caber en el tiempo pedido
export function recortar(items, limite) {
  const r = items.map((i) => ({ ...i }));
  while (limite > 0 && minutos(r) > limite) {
    const mas = r.reduce((a, b) => (b.series >= a.series ? b : a));
    if (mas.series > 2) mas.series--; else if (r.length > 1) r.pop(); else break;
  }
  return r;
}

// El entreno de hoy con los cambios que la persona hizo solo para hoy
export function hoyDe(estado, ahora = Date.now()) {
  const h = estado.hoy?.dia === clave(ahora) ? estado.hoy : {}, toca = tipoQueToca(estado), tipo = TIPOS[h.tipo] ? h.tipo : toca, tiempo = h.minutos ?? (estado.perfil.duracion || 0);
  const base = tipo === 'fuerza' ? proximo(estado) : otroEntreno(estado, tipo, tiempo);
  const ciclo = tiposDe(estado.perfil), propio = ciclo.some((t) => t !== 'fuerza') && !base.programa;
  if (propio) { base.posicion = ((estado.ciclo || 0) % ciclo.length) + 1; base.de = ciclo.length; }
  let items = (h.ajuste?.items || base.items).filter((i) => EJ[i.ej]);
  items = items.map((i) => (EJ[h.cambios?.[i.ej]] ? { series: i.series, descanso: i.descanso, ...(i.g && { g: i.g }), ej: h.cambios[i.ej], antes: i.ej } : i)).filter((i, n, l) => l.findIndex((x) => x.ej === i.ej) === n);
  if (h.energia === 'baja') items = items.map((i) => ({ ...i, series: Math.max(1, i.series - 1) }));
  const limite = h.minutos ?? (base.programa ? 0 : tiempo);
  return { ...base, tipo, toca, items: recortar(items, limite), motivo: h.ajuste?.motivo, energia: h.energia, limite };
}

/* ---------- Reemplazos ---------- */
const parecido = (a, b) => {
  let ab = 0, aa = 0, bb = 0;
  for (const m of Object.keys(MUSCULOS)) { const x = a[m] || 0, y = b[m] || 0; ab += x * y; aa += x * x; bb += y * y; }
  return ab / Math.sqrt(aa * bb || 1);
};
export function alternativas(estado, id, f = fuerza(estado)) {
  const e = EJ[id], suave = !FUERZA.includes(e.tipo), mios = new Set(Object.keys(FAMILIAS).map((k) => ejercicioDe(estado, k)?.id));
  const nota = (x) => {
    const dificil = x.nivel ? x.nivel[0] - (f.musculos[principal(x)]?.puntos ?? 15) - 12 : 0;
    return parecido(e.musculos, x.musculos) + (x.tipo === e.tipo ? 0.1 : 0) + (x.unidad === e.unidad ? 0.03 : 0) - Math.max(0, dificil) / 80;
  };
  return Object.values(EJ).filter((x) => x.id !== id && (suave ? x.tipo === e.tipo : FUERZA.includes(x.tipo)) && puede(estado.perfil, x) && (deMaquina(e) || vaConModo(estado.perfil, x))
    && (!x.fam || mios.has(x.id) || (x.fam === e.fam && x.paso === e.paso - 1)) && parecido(e.musculos, x.musculos) > 0.45)
    .map((x) => [x.id, nota(x)]).sort((a, b) => b[1] - a[1]).slice(0, 12).map((x) => x[0]);
}

// Ejercicios que el coach puede usar hoy: tus escalones, los complementos y lo que ya estaba en el plan
export function disponibles(estado, hoy) {
  const ids = Object.keys(FAMILIAS).map((f) => ejercicioDe(estado, f)?.id).filter(Boolean), f = fuerza(estado);
  const otros = Object.values(EJ).filter((e) => !e.fam && !e.propio && puede(estado.perfil, e) && vaConModo(estado.perfil, e) && (!e.nivel || e.nivel[0] <= (f.musculos[principal(e)]?.puntos ?? 15) + 15)).map((e) => e.id);
  // Cardio y movilidad van antes: al final de la lista el corte los dejaba por fuera
  const suaves = otros.filter((id) => !FUERZA.includes(EJ[id].tipo));
  return [...new Set([...hoy.map((i) => i.ej).filter((id) => !EJ[id].propio), ...ids, ...suaves, ...otros])].slice(0, 180);
}

/* ---------- Calentamiento ---------- */
export function calentamiento(estado, items) {
  const zonas = new Set(items.flatMap((i) => EJ[i.ej].carga || [])), tipos = new Set(items.map((i) => EJ[i.ej].tipo)), c = [['tijeras', 30]];
  if (tipos.has('pierna')) c.push(['gato-camello', 8], ['rotacion-90-90', 8], ['sentadilla-profunda', 30]);
  if (zonas.has('muneca')) c.push(['circulos-muneca', 30], ['balanceo-muneca', 10]);
  if (tipos.has('empuje') || tipos.has('tiron')) c.push(['circulos-hombro', 15], ['flex-escapular', 8]);
  if (tipos.has('tiron')) c.push(['dom-escapular', 6]);
  return c.filter(([id]) => puede(estado.perfil, EJ[id]) && !items.some((i) => i.ej === id)).slice(0, 6).map(([ej, r]) => ({ ej, r, ok: false }));
}

/* ---------- Explicaciones ---------- */
// Reparto del trabajo por músculo, en porcentaje
export function reparto(items) {
  const t = {};
  for (const i of items) if (FUERZA.includes(EJ[i.ej].tipo)) for (const [m, p] of Object.entries(EJ[i.ej].musculos)) t[m] = (t[m] || 0) + i.series * p;
  const total = Object.values(t).reduce((a, b) => a + b, 0) || 1;
  return Object.entries(t).sort((a, b) => b[1] - a[1]).map(([m, v]) => [m, Math.round((100 * v) / total)]);
}

export function porQue(estado, hoy, ahora = Date.now()) {
  const { perfil } = estado, r = [], ms = reparto(hoy.items).slice(0, 3).map((x) => x[0]), desc = recuperacion(estado, ahora), n = (m) => MUSCULOS[m].toLowerCase();
  if (POR_TIPO[hoy.tipo]) r.push(POR_TIPO[hoy.tipo]);
  if (hoy.tipo && hoy.tipo !== hoy.toca) r.push(`Lo cambiaste solo por hoy. Lo que tocaba, ${TIPOS[hoy.toca].toLowerCase()}, queda para la próxima vez.`);
  else if (hoy.programa) r.push(`Es la sesión ${hoy.programa.hechas + 1} de ${hoy.programa.total} de «${hoy.programa.nombre}», semana ${hoy.programa.semana} de ${hoy.programa.semanas}.`);
  else r.push(`Con ${perfil.dias} días por semana, tu rotación tiene ${hoy.de} entrenos. Hoy toca el ${hoy.posicion}.`);
  const libres = ms.filter((m) => desc[m] >= 0.8), cansados = ms.filter((m) => desc[m] < 0.55);
  if (estado.sesiones.length && libres.length) r.push(`Ya descansaste lo que trabaja ${enLista(libres.map(n))} desde la última vez.`);
  if (cansados.length) r.push(`Aún te falta recuperar ${enLista(cansados.map(n))}. Si no rindes, quita una serie.`);
  const hab = hoy.items.find((i) => EJ[i.ej].habilidad);
  if (hab) r.push(`${EJ[hab.ej].nombre} va de primero${(perfil.metas || []).includes(EJ[hab.ej].fam) ? ' porque es tu meta y' : ' porque'} la técnica sale mejor sin cansancio.`);
  for (const m of new Set(hoy.items.map((i) => i.prioridad).filter(Boolean))) r.push(`Más series de ${n(m)}, porque lo pusiste como prioridad.`);
  if (estado.plan?.descarga && !hoy.programa && !POR_TIPO[hoy.tipo]) r.push('Es tu semana suave: menos series para llegar con ganas a la próxima.');
  for (const i of hoy.items) if (i.antes) r.push(`${EJ[i.ej].nombre} entra en lugar de ${EJ[i.antes].nombre.toLowerCase()}.`);
  if (perfil.molestias.length) r.push('Dejé fuera lo que carga las zonas que marcaste con molestia.');
  if (hoy.energia === 'baja') r.push('Quité una serie por ejercicio porque hoy llegas con poca energía.');
  return r;
}

/* ---------- Revisión semanal ---------- */
// Series semanales por grupo que se buscan según el objetivo
export const META_SERIES = { fuerza: [6, 14], musculo: [10, 20], habilidades: [5, 12] };

// Cada lunes mira la semana que pasó y mueve el plan con reglas simples, explicadas en motivos
export function revisar(estado, ahora = Date.now()) {
  const { perfil, plan, sesiones } = estado, ini = inicioSemana(ahora), l1 = semanaAntes(ini), l2 = semanaAntes(l1);
  const r = { semana: ini, extra: { ...plan.extra }, descarga: false, desde: plan.desde || 0, motivos: [] };
  const pasada = entreFechas(sesiones, l1, ini), previa = entreFechas(sesiones, l2, l1), dias = new Set(pasada.map((s) => clave(s.fecha))).size;
  if (!sesiones.length) return r;
  if (plan.descarga) { r.desde = ini; r.motivos.push('Terminó tu semana suave. Vuelves a las series normales.'); return r; }
  if (dias < perfil.dias - 1) { r.motivos.push(`Entrenaste ${dias} de ${perfil.dias} días. El plan sigue igual: primero completa la semana.`); return r; }

  const rpe = media(pasada.flatMap((s) => s.items.flatMap((i) => i.series.filter(vale).map((x) => x.rpe).filter(Boolean))));
  const mejor = (ss, id) => Math.max(...historial(ss, id).flatMap((h) => h.series.map((x) => puntosDe(EJ[id], x, pesoEn(estado, h.fecha), perfil.sexo) ?? 0)));
  const cambio = {};
  for (const id of new Set(pasada.flatMap((s) => s.items.map((i) => i.ej)))) if (EJ[id] && historial(previa, id).length && historial(pasada, id).length) (cambio[grupoDe(principal(EJ[id]))] ??= []).push(mejor(pasada, id) - mejor(previa, id));

  let seguidas = 0;
  for (let l = l1; l >= r.desde && new Set(entreFechas(sesiones, l, l + 7 * DIA).map((s) => clave(s.fecha))).size >= perfil.dias - 1 && seguidas < 20; l = semanaAntes(l)) seguidas++;
  const todos = Object.values(cambio).flat(), caen = todos.filter((c) => c < -1).length;
  if (seguidas >= 8 || (seguidas >= 4 && (rpe >= 8.8 || (todos.length >= 3 && caen >= todos.length / 2)))) {
    r.descarga = true;
    r.motivos.push(`Llevas ${seguidas} semanas seguidas${rpe >= 8.8 ? ' y tus series se sienten muy duras' : caen >= 2 ? ' y rendiste menos en varios ejercicios' : ''}. Esta va suave: menos series, con la misma técnica.`);
    return r;
  }
  // Con menos días de fuerza se buscan menos series
  const tipos = tiposDe(perfil), parte = tipos.filter((t) => t === 'fuerza' || t === 'circuito').length / tipos.length;
  const series = seriesPorMusculo(pasada, ini, 8), [bajo, alto] = META_SERIES[perfil.objetivo].map((x) => Math.round(x * parte));
  let sumas = 0;
  for (const [g, [nombre, ms]] of Object.entries(GRUPOS)) {
    const n = Math.round(Math.max(...Object.keys(ms).map((m) => series[m]))), c = media(cambio[g] || []), quiere = (perfil.prioridad || []).some((m) => ms[m]), va = r.extra[g] || 0;
    if (c !== null && c < -1 && n > bajo && va > -1) { r.extra[g] = va - 1; r.motivos.push(`${nombre}: rendiste menos que la semana anterior con ${n} series. Quito 1 por entreno.`); }
    else if (sumas < 2 && va < 2 && n > 0 && n < bajo) { r.extra[g] = va + 1; sumas++; r.motivos.push(`${nombre}: hiciste ${n} series y conviene pasar de ${bajo}. Sumo 1 por entreno.`); }
    else if (sumas < 2 && va < 2 && quiere && n < alto && !(rpe >= 9) && (c ?? 0) >= 0) { r.extra[g] = va + 1; sumas++; r.motivos.push(`${nombre}: es tu prioridad y toleraste bien ${n} series. Sumo 1 por entreno.`); }
  }
  for (const g of Object.keys(r.extra)) if (!r.extra[g]) delete r.extra[g];
  if (!r.motivos.length) r.motivos.push('Buena semana: el volumen quedó donde debe. Sube repeticiones o escalones, no series.');
  return r;
}
