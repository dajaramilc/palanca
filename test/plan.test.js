import test from 'node:test';
import assert from 'node:assert/strict';
import { EJ, FAMILIAS, EQUIPO_DE, MUSCULOS } from '../public/datos/datos.js';
import { PROGRAMAS } from '../public/datos/programas.js';
import * as L from '../public/logica/logica.js';
import * as P from '../public/logica/plan.js';

const DIA = 864e5, MIE = new Date(2026, 11, 23, 18).getTime();
const NIVELES = { flexion: 1, dominada: 3, fondo: 2, pino: 1, pierna: 1, core: 1, remo: 1, posterior: 1 };
const base = (perfil = {}, extra = {}) => ({ ...L.estadoInicial(), perfil: { sexo: 'h', dias: 4, objetivo: 'fuerza', equipo: EQUIPO_DE.parque, molestias: [], metas: [], prioridad: [], ...perfil }, niveles: { ...NIVELES }, ...extra });
const ses = (fecha, items) => ({ fecha, nombre: 'x', min: 40, items: Object.entries(items).map(([ej, [n, r, rpe]]) => ({ ej, series: Array.from({ length: n }, () => ({ r, ok: true, rpe })) })) });

test('metas: la habilidad elegida entra de primera cuando el día la admite', () => {
  const e = base({ metas: ['front'] });
  assert.equal(EJ[P.entrenoDe(e, 'torsoA').items[0].ej].fam, 'front');
  const sinBase = base({ metas: ['front'] }); sinBase.niveles.dominada = 1;
  assert.ok(!P.entrenoDe(sinBase, 'torsoA').items.some((i) => EJ[i.ej].fam === 'front'));
});
test('prioridad: suma series y un accesorio del músculo, sin repetir ejercicios', () => {
  for (const m of Object.keys(MUSCULOS)) for (const equipo of Object.values(EQUIPO_DE)) {
    const e = base({ prioridad: [m], equipo }), antes = P.entrenoDe(base({ equipo }), 'torsoA').items, t = P.entrenoDe(e, 'torsoA').items;
    assert.equal(new Set(t.map((i) => i.ej)).size, t.length);
    assert.ok(P.minutos(t) >= P.minutos(antes), m);
    for (const i of t) assert.ok(P.puede(e.perfil, EJ[i.ej]), i.ej);
  }
});
test('hoy: cambios, energía y tiempo solo valen el mismo día', () => {
  const e = base(), plan = P.hoyDe(e, MIE).items, id = plan[0].ej, otro = P.alternativas(e, id)[0];
  e.hoy = { dia: L.clave(MIE), cambios: { [id]: otro }, energia: 'baja', minutos: 25 };
  const h = P.hoyDe(e, MIE);
  assert.equal(h.items[0].ej, otro); assert.equal(h.items[0].antes, id); assert.ok(P.minutos(h.items) <= 25);
  assert.deepEqual(P.hoyDe(e, MIE + DIA).items, plan);
});
test('alternativas: posibles con el equipo y las molestias, y parecidas de verdad', () => {
  for (const equipo of Object.values(EQUIPO_DE)) for (const molestias of [[], ['hombro'], ['muneca', 'codo']]) {
    const e = base({ equipo, molestias });
    for (const x of Object.values(EJ)) for (const a of P.alternativas(e, x.id)) {
      assert.ok(P.puede(e.perfil, EJ[a]), `${x.id} -> ${a}`); assert.notEqual(a, x.id);
      assert.ok(Object.keys(EJ[a].musculos).some((m) => x.musculos[m]), `${x.id} -> ${a}`);
    }
  }
});
test('programas: cada sesión tiene al menos 3 ejercicios con su equipo, y al menos 1 con cualquier equipo', () => {
  for (const p of PROGRAMAS) for (let hechas = 0; hechas < p.sesiones.length; hechas++) {
    const con = base({ equipo: p.equipo }, { programa: { id: p.id, hechas } });
    assert.ok(P.proximo(con).items.length >= 3, `${p.id} ${hechas}`);
    for (const equipo of Object.values(EQUIPO_DE)) {
      const t = P.proximo(base({ equipo }, { programa: { id: p.id, hechas } }));
      assert.ok(t.items.length >= 1, `${p.id} ${hechas} con ${equipo}`);
      assert.equal(new Set(t.items.map((i) => i.ej)).size, t.items.length);
    }
  }
  const fin = base({}, { programa: { id: 'desde-cero', hechas: 24 } });
  assert.ok(P.programaDe(fin).fin); assert.ok(!P.proximo(fin).programa);
});
test('calentamiento y explicación: siempre hay algo útil y nada que duela', () => {
  for (const d of ['torsoA', 'piernaA', 'completoB', 'tiron']) for (const molestias of [[], ['muneca'], ['hombro']]) {
    const e = base({ molestias }), t = P.entrenoDe(e, d), c = P.calentamiento(e, t.items);
    assert.ok(c.length >= 1); for (const x of c) assert.ok(!EJ[x.ej].carga.some((z) => molestias.includes(z)));
    assert.ok(P.porQue(e, P.hoyDe(e, MIE), MIE).length >= 2);
  }
  const r = P.reparto(P.entrenoDe(base(), 'torsoA').items); assert.ok(Math.abs(r.reduce((s, x) => s + x[1], 0) - 100) <= 5);
});
test('revisión semanal: no castiga, suma donde falta, afloja cuando toca y se explica', () => {
  const lunes = L.inicioSemana(MIE), dia = (sem, d) => lunes - sem * 7 * DIA + d * DIA + 18 * 36e5;
  const semana = (sem, items) => [0, 2, 4, 5].map((d) => ses(dia(sem, d), items));
  assert.deepEqual(P.revisar(base(), MIE).motivos, []);
  const pocas = base({}, { sesiones: [ses(dia(1, 0), { dom: [4, 8] })] });
  assert.deepEqual(P.revisar(pocas, MIE).extra, {}); assert.match(P.revisar(pocas, MIE).motivos[0], /1 de 4/);
  const sinPierna = base({}, { sesiones: semana(1, { dom: [3, 8, 8], flex: [3, 12, 8], hollow: [2, 30, 8] }).concat([ses(dia(1, 6), { sent: [2, 15, 7] })]) });
  assert.equal(P.revisar(sinPierna, MIE).extra.piernas, 1);
  const dura = base({}, { sesiones: [1, 2, 3, 4, 5].flatMap((s) => semana(s, { dom: [4, 8, 9.5], flex: [4, 12, 9.5], sent: [4, 15, 9] })) });
  const r = P.revisar(dura, MIE); assert.ok(r.descarga); assert.match(r.motivos[0], /5 semanas/);
  dura.plan = r; assert.ok(P.minutos(P.entrenoDe(dura, 'torsoA').items) < P.minutos(P.entrenoDe(base(), 'torsoA').items));
  assert.equal(P.revisar(dura, MIE + 7 * DIA).descarga, false);
});
test('rachas: aguanta dos descansos, no tres, y la pausa no la rompe', () => {
  const con = (dias, pausas = []) => ({ ...base(), sesiones: dias.map((d) => ses(MIE - d * DIA, { dom: [3, 5] })), pausas });
  assert.equal(L.rachaDias(con([0, 3, 6]), MIE), 7);
  assert.equal(L.rachaDias(con([0, 4]), MIE), 1);
  assert.equal(L.rachaDias(con([3]), MIE), 3); // último día para salvarla: hoy no cuenta como descanso
  assert.equal(L.rachaDias(con([4]), MIE), 0);
  assert.equal(L.rachaDias(con([0, 6], [{ desde: MIE - 5 * DIA, hasta: MIE - 2 * DIA }]), MIE), 3);
});
test('marcas y recuperación', () => {
  const e = base({}, { sesiones: [ses(MIE - 3 * DIA, { dom: [3, 8] })] });
  assert.equal(L.marcasNuevas(e, ses(MIE, { dom: [3, 9] }).items)[0].tipo, 'Mejor serie');
  assert.equal(L.marcasNuevas(e, ses(MIE, { dom: [4, 8] }).items)[0].tipo, 'Más trabajo en un día');
  assert.equal(L.marcasNuevas(e, ses(MIE, { dom: [3, 7] }).items).length, 0);
  assert.equal(L.marcas(e, 'dom').serie.texto, '8 repeticiones');
  const recien = L.recuperacion({ ...e, sesiones: [ses(MIE - 36e5, { dom: [6, 8] })] }, MIE), luego = L.recuperacion(e, MIE);
  assert.ok(recien.dorsal < 0.4 && luego.dorsal > 0.85 && recien.cuadriceps === 1);
});
