import test from 'node:test';
import assert from 'node:assert/strict';
import { EJ, EQUIPO_DE } from '../public/datos/datos.js';
import { PROGRAMAS } from '../public/datos/programas.js';
import * as P from '../public/logica/plan.js';
import * as E from '../public/logica/entreno.js';
import { ACCIONES, aplicar, deshacer, leerAcciones } from '../public/logica/acciones.js';
import { contextoCoach, estadoInicial } from '../public/logica/logica.js';
import { coach } from '../src/coach.js';

const T0 = new Date(2026, 8, 15, 18).getTime();
const base = (perfil = {}) => ({ ...estadoInicial(), niveles: { dominada: 3, fondo: 3, flexion: 3, remo: 3, pierna: 3, posterior: 2, core: 2 }, perfil: { modo: 'gym', sexo: 'h', dias: 4, experiencia: 2, objetivo: 'fuerza', lugar: 'gimnasio', lugares: structuredClone(EQUIPO_DE), equipo: [...EQUIPO_DE.gimnasio], molestias: [], metas: [], prioridad: [], duracion: 0, ...perfil } });
const pedir = (e, ...l) => aplicar(e, l.map(([accion, valor, ej]) => ({ accion, valor, ej })), null, T0);
const hoy = (e) => P.hoyDe(e, T0), ids = (e) => hoy(e).items.map((i) => i.ej);

test('cambia plan, modo, días, molestias, prioridad y programa, y deshace todo de una vez', () => {
  const e = base(), antes = structuredClone(e);
  const r = pedir(e, ['dias', '5'], ['modo', 'calistenia'], ['plan_semana', 'mixto'], ['molestia_poner', 'rodilla'], ['prioridad_poner', 'pecho'], ['meta_poner', 'front'], ['objetivo', 'musculo'], ['duracion', '45'], ['lugar', 'parque'], ['equipo_poner', 'anillas']);
  assert.deepEqual(r.fallidas, []); assert.equal(r.hechas.length, 10);
  assert.deepEqual([e.perfil.dias, e.perfil.modo, e.perfil.enfoque, e.perfil.lugar, e.perfil.duracion], [5, 'calistenia', 'mixto', 'parque', 45]); assert.ok(e.perfil.equipo.includes('anillas'));
  assert.ok(hoy(e).items.every((i) => P.puede(e.perfil, EJ[i.ej])));
  assert.ok(deshacer(e, r.deshacer)); assert.deepEqual(e.perfil, antes.perfil); assert.equal(e.ciclo, 0);
  assert.match(pedir(e, ['programa', PROGRAMAS[0].id]).hechas[0], /Empezaste/); assert.ok(hoy(e).programa); pedir(e, ['programa', 'ninguno']); assert.equal(e.programa, null);
});

test('el entreno de hoy: tipo, tiempo, cambiar, quitar, sumar y series', () => {
  const e = base(); assert.deepEqual(pedir(e, ['tipo_hoy', 'movilidad']).hechas, ['Hoy toca movilidad.']); assert.equal(hoy(e).tipo, 'movilidad');
  pedir(e, ['volver_plan', 'si']); assert.equal(hoy(e).tipo, 'fuerza');
  const [a, b, c] = ids(e), otro = P.alternativas(e, a).find((x) => !ids(e).includes(x));
  const r = pedir(e, ['cambiar_ejercicio', otro, a], ['quitar_ejercicio', b], ['series', '5', c], ['agregar_ejercicio', 'cuerda']);
  assert.deepEqual(r.fallidas, []); const l = ids(e); assert.ok(l.includes(otro) && l.includes('cuerda') && !l.includes(a) && !l.includes(b)); assert.equal(hoy(e).items.find((i) => i.ej === c).series, 5);
  pedir(e, ['minutos_hoy', '20']); assert.ok(P.minutos(hoy(e).items) <= 20);
  assert.equal(P.hoyDe(e, T0 + 864e5).items.some((i) => i.ej === 'cuerda'), false, 'mañana vuelve el plan');
});

test('con un entreno en curso cambia lo que falta y respeta lo hecho', () => {
  const e = base(); e.activa = E.empezar(e, { nombre: 'x', items: ['banca', 'remo-polea', 'curl'].map((ej) => ({ ej, series: 3, descanso: 90 })) }, T0); E.marcar(e.activa, 0, 0, T0);
  const r = pedir(e, ['series', '5', 'banca'], ['cambiar_ejercicio', 'curl-mancuerna', 'curl'], ['quitar_ejercicio', 'banca'], ['tipo_hoy', 'cardio']);
  assert.equal(r.hechas.length, 2); assert.equal(r.fallidas.length, 2);
  assert.equal(e.activa.items[0].series.length, 5); assert.equal(e.activa.items[0].series[0].ok, true); assert.ok(e.activa.items.some((i) => i.ej === 'curl-mancuerna'));
  E.marcar(e.activa, 0, 1, T0); assert.equal(deshacer(e, r.deshacer), false, 'no borra la serie nueva');
});

test('lo inventado, repetido o imposible no toca nada', () => {
  const e = base(), antes = JSON.stringify(e);
  const r = pedir(e, ['modo', 'gym'], ['modo', '__proto__'], ['dias', '9'], ['dias', ''], ['duracion', '37'], ['lugar', 'casa'], ['meta_poner', 'flexion'], ['programa', 'nada']);
  assert.equal(r.hechas.length, 0); assert.equal(r.fallidas.length, 8); assert.equal(r.deshacer, null); assert.equal(JSON.stringify(e), antes);
  const m = pedir(e, ['cambiar_ejercicio', 'no-existe', ids(e)[0]], ['quitar_ejercicio', 'dom'], ['series', '99', ids(e)[0]], ['usar_entreno', 'si'], ['agregar_ejercicio', 'constructor']); assert.equal(m.hechas.length, 0); assert.equal(m.deshacer, null);
  assert.deepEqual(leerAcciones([{ accion: 'borrar_todo', valor: '' }, null, 'x', { accion: 'constructor' }]), []); assert.equal(leerAcciones(Array(40).fill({ accion: 'dias', valor: 3 })).length, 10);
});

test('cada acción que conoce la IA la sabe hacer la app', () => {
  for (const accion of Object.keys(ACCIONES)) { const r = aplicar(base(), [{ accion, valor: 'zzz', ej: 'zzz' }], null, T0); assert.ok(r.hechas.every(Boolean) && r.fallidas.every((t) => t !== 'No pude hacer uno de los cambios.'), `${accion}: ${JSON.stringify(r)}`); }
});

test('la IA ve los tipos, el cardio y la movilidad en gym, y el servidor filtra las acciones', async (t) => {
  const e = base({ enfoque: 'cardio' }), d = P.disponibles(e, hoy(e).items); assert.ok(d.includes('bicicleta-estatica') && d.includes('estirar-isquios') && d.includes('banca')); assert.match(contextoCoach(e, hoy(e)), /Hoy toca: cardio/);
  let sistema;
  t.mock.method(globalThis, 'fetch', async (url, op) => {
    if (url.endsWith(':embedContent')) return Response.json({ embedding: { values: Array(256).fill(0.1) } });
    const c = JSON.parse(op.body); sistema = c.systemInstruction.parts[0].text; assert.ok(c.generationConfig.responseSchema.properties.acciones);
    return Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify({ respuesta: 'Listo, hoy movilidad.', entreno: null, acciones: [{ accion: 'tipo_hoy', valor: 'movilidad' }, { accion: 'hackear', valor: 'x' }] }) }] } }] });
  });
  const r = await (await coach({ GEMINI_API_KEY: 'x' }, { mensajes: [{ rol: 'yo', texto: 'Hoy movilidad' }], contexto: contextoCoach(e, hoy(e)), items: hoy(e).items, disponibles: d })).json();
  assert.deepEqual(r.acciones, [{ accion: 'tipo_hoy', valor: 'movilidad' }]); assert.match(sistema, /plan_semana/); assert.match(sistema, /circuito/);
});
