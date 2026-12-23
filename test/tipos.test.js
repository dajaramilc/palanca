import test from 'node:test';
import assert from 'node:assert/strict';
import { EJ, EQUIPO_DE } from '../public/datos/datos.js';
import * as P from '../public/logica/plan.js';
import * as E from '../public/logica/entreno.js';
import { estadoInicial, clave, sugerir } from '../public/logica/logica.js';

const T0 = new Date(2026, 8, 15, 18).getTime();
const base = (perfil = {}) => ({ ...estadoInicial(), niveles: { dominada: 3, fondo: 3, flexion: 3, remo: 3, pierna: 3, posterior: 2, core: 2 }, perfil: { modo: 'gym', sexo: 'h', dias: 4, experiencia: 2, objetivo: 'fuerza', lugar: 'gimnasio', lugares: structuredClone(EQUIPO_DE), equipo: EQUIPO_DE.gimnasio, molestias: [], metas: [], prioridad: [], duracion: 0, ...perfil } });
const con = (e, tipo, mas = {}) => { e.hoy = { dia: clave(T0), tipo, ...mas }; return P.hoyDe(e, T0); };
const pesos = (id, kg) => E.aproximacion(EJ[id], kg).map((s) => [s.kg, s.r]);

test('series para llegar al peso: suben, no pasan del de trabajo y la barra sola es el mínimo', () => {
  assert.deepEqual(pesos('banca', 80), [[20, 10], [40, 5], [60, 3]]);
  assert.deepEqual(pesos('banca', 50), [[25, 8], [40, 4]]);
  assert.deepEqual(pesos('banca', 20), []); assert.deepEqual(pesos('banca', null), []);
  assert.deepEqual(pesos('plancha', 20), []);
  for (let kg = 2.5; kg <= 250; kg += 2.5) for (const id of ['banca', 'prensa', 'curl-mancuerna']) {
    const l = pesos(id, kg).map((x) => x[0]); assert.ok(l.every((x, i) => x < kg && x > (l[i - 1] || 0)), `${id} ${kg}: ${l}`);
  }
});

test('calienta solo el primero de cada tipo, con descanso corto, y no cuenta para la siguiente vez', () => {
  const e = base(), hecho = (ej, kg) => ({ ej, series: [6, 6, 6].map((r) => ({ r, kg, ok: true })) });
  e.sesiones = [{ fecha: T0 - 3 * 864e5, nombre: 'x', min: 40, items: [hecho('banca', 80), hecho('press-inclinado-mancuerna', 40), hecho('remo-polea', 60)] }];
  const items = ['banca', 'press-inclinado-mancuerna', 'remo-polea'].map((ej) => ({ ej, series: 3, descanso: 150 }));
  const a = e.activa = E.empezar(e, { nombre: 'Torso', items }, T0), c = (i) => a.items[i].series.filter((s) => s.t === 'c').length;
  assert.deepEqual([c(0), c(1), c(2)], [3, 0, 2]);
  assert.deepEqual(E.lugarDe(a.items[0], 3), { c: false, n: 1, de: 3 });
  E.marcar(a, 0, 0, T0); assert.equal(a.pausa.fin, T0 + 60000); assert.equal(a.items[0].series[3].kg, 80, 'el calentamiento no baja el peso de trabajo');
  E.reemplazar(e, a, 'banca', 'press-pecho-maquina'); assert.equal(a.items[1].series.filter((s) => s.t !== 'c').length, 3);
  E.saltarAproximacion(a.items[3]); assert.equal(a.items[3].series.length, 3);
});

test('circuito, cardio y movilidad se arman en cualquier lugar, equipo y molestia', () => {
  for (const modo of ['gym', 'calistenia']) for (const lugar of modo === 'gym' ? ['gimnasio'] : ['casa', 'parque', 'gimnasio']) for (const molestias of [[], ['rodilla'], ['muneca', 'hombro'], ['rodilla', 'muneca', 'codo', 'hombro', 'lumbar']]) for (let n = 0; n < 8; n++) for (const minutos of [0, 20, 45]) {
    const e = base({ modo, lugar, equipo: EQUIPO_DE[lugar], molestias }); e.sesiones = Array.from({ length: n }, (_, i) => ({ fecha: T0 - (i + 2) * 864e5, nombre: 'x', min: 1, items: [] }));
    for (const tipo of ['circuito', 'cardio', 'movilidad']) {
      e.sesiones.forEach((s) => { s.clase = tipo; });
      const h = con(e, tipo, { minutos }), ids = h.items.map((i) => i.ej), donde = `${modo} ${lugar} ${molestias} ${n} ${minutos} ${tipo}`;
      assert.ok(ids.length, donde); assert.equal(new Set(ids).size, ids.length, donde); assert.equal(h.tipo, tipo);
      assert.ok(ids.every((id) => P.puede(e.perfil, EJ[id])), donde);
      if (minutos) assert.ok(P.minutos(h.items) <= minutos, `${donde}: ${P.minutos(h.items)} min`);
      if (tipo !== 'circuito') assert.ok(ids.every((id) => EJ[id].tipo === tipo), donde);
      if (modo === 'calistenia') assert.ok(ids.every((id) => EJ[id].equipo !== 'gimnasio' || ['rueda-abdominal', 'hiperextension', 'rodillas-silla'].includes(id)), `${donde}: ${ids}`);
      assert.ok(P.porQue(e, h, T0).length >= 2);
    }
  }
});

test('un día de cardio no gasta el turno de fuerza ni el programa, y al otro día vuelve la fuerza', () => {
  for (const programa of [null, { id: 'torso-pierna', inicio: T0, hechas: 0 }]) {
    const e = base(); e.programa = programa; if (programa) assert.ok(P.programaDe(e));
    const antes = P.hoyDe(e, T0).nombre, h = con(e, 'cardio');
    e.activa = E.empezar(e, h, T0); assert.equal(e.activa.tipo, 'cardio');
    E.marcar(e.activa, 0, 0, T0 + 1.2e6); assert.ok(E.guardarSesion(e, T0 + 1.2e6));
    assert.equal(e.turno, 0); if (e.programa) assert.equal(e.programa.hechas, 0);
    assert.equal(P.hoyDe(e, T0).nombre, antes);
  }
  const e = base(); con(e, 'movilidad'); assert.equal(P.hoyDe(e, T0 + 864e5).tipo, 'fuerza');
  e.activa = E.empezar(e, P.hoyDe(e, T0 + 864e5), T0); E.marcar(e.activa, 0, 0, T0); E.guardarSesion(e, T0); assert.equal(e.turno, 1);
});

test('el circuito va de corrido: descansa al cerrar la vuelta; el cardio largo se dice en minutos', () => {
  const e = base(), a = E.empezar(e, con(e, 'circuito'), T0), n = a.items.length;
  assert.ok(n >= 5);
  for (let k = 0; k < n; k++) { const s = E.marcar(a, a.i, E.pendiente(a.items[a.i]), T0); assert.equal(s.descansa, k === n - 1, `ejercicio ${k}`); }
  assert.match(sugerir(e, 'correr', { min: 1200, max: 1200 }).motivo, /20 min/);
});

const hacer = (e, t) => { e.activa = E.empezar(e, P.hoyDe(e, t), t); E.marcar(e.activa, 0, 0, t); assert.ok(E.guardarSesion(e, t)); return e.sesiones.at(-1).clase || 'fuerza'; };
test('plan de la semana: cada día trae el tipo que toca, y la fuerza sigue su propia rotación', () => {
  for (const modo of ['gym', 'calistenia']) for (const enfoque of Object.keys(P.PLANES)) for (let dias = 2; dias <= 6; dias++) {
    const e = base({ modo, enfoque, dias }), plan = P.tiposDe(e.perfil); assert.equal(plan.length, dias);
    assert.ok(plan.includes('fuerza')); if (enfoque !== 'fuerza' && enfoque !== 'mixto') assert.ok(plan.filter((t) => t === enfoque).length >= plan.filter((t) => t === 'fuerza').length);
    const hechos = [...plan, ...plan].map((_, i) => { const h = P.hoyDe(e, T0 + i * 864e5); assert.ok(h.items.length && h.posicion && h.de, `${enfoque} ${dias}`); return hacer(e, T0 + i * 864e5); });
    assert.deepEqual(hechos, [...plan, ...plan]); assert.equal(e.turno, hechos.filter((t) => t === 'fuerza').length);
  }
});
test('cambiar un día no salta el plan; un programa manda sobre él; la movilidad alterna', () => {
  const e = base({ enfoque: 'mixto' }); e.hoy = { dia: clave(T0), tipo: 'movilidad' };
  const a = P.hoyDe(e, T0); assert.ok(P.porQue(e, a, T0).some((x) => /solo por hoy/.test(x)));
  assert.equal(hacer(e, T0), 'movilidad'); assert.equal(P.hoyDe(e, T0 + 864e5).tipo, 'fuerza');
  const b = con(e, 'movilidad'); assert.notEqual(a.nombre, b.nombre);
  e.hoy = null; e.ciclo = 1; assert.equal(P.hoyDe(e, T0).tipo, 'cardio');
  e.programa = { id: 'torso-pierna', inicio: T0, hechas: 0 }; assert.ok(P.hoyDe(e, T0).programa);
  P.ponerPlan(e, 'cardio'); assert.equal(e.ciclo, 0);
});
