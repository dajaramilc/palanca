import test from 'node:test';
import assert from 'node:assert/strict';
import { EJ, EQUIPO_DE, sumarPropios } from '../public/datos/datos.js';
import { RETOS } from '../public/datos/programas.js';
import * as R from '../public/logica/rutinas.js';

const todos = () => Object.values(EJ);
const perfil = { equipo: [], molestias: [] };

test('buscar: sin tildes, por sinónimo en inglés y por músculo', () => {
  assert.equal(R.buscar(todos(), 'FLEXION')[0].nombre.startsWith('Flexión'), true);
  assert.ok(R.buscar(todos(), 'australian').some((e) => e.id === 'remo-aus'));
  assert.ok(R.buscar(todos(), 'gluteos puente').some((e) => e.id === 'puente'));
  assert.equal(R.buscar(todos(), 'zzzz').length, 0);
  assert.equal(R.buscar(todos()).length, todos().length);
});
test('buscar: filtros combinados', () => {
  for (const e of R.buscar(todos(), '', { equipo: 'nada', tipo: 'empuje' })) assert.ok(e.tipo === 'empuje' && !e.equipo);
  for (const e of R.buscar(todos(), '', { aqui: true }, { perfil })) assert.ok(!['dom', 'banca'].includes(e.id));
  assert.deepEqual(R.buscar(todos(), '', { favoritos: true }, { favoritos: ['dom'] }).map((e) => e.id), ['dom']);
});
test('queQuitar: dice qué filtro suelta resultados', () => {
  const c = { favoritos: ['dom'], perfil };
  const q = R.queQuitar(todos(), 'dominada', { aqui: true }, c);
  assert.ok(q.some((x) => x.clave === 'aqui' && x.n > 0));
  assert.equal(R.queQuitar(todos(), 'zzzz', {}, c)[0].clave, 'q');
});
test('armarPropio: valida y entrega la forma de sumarPropios', () => {
  const datos = { nombre: '  Remo  con mochila ', tipo: 'tiron', principal: 'dorsal', secundarios: ['biceps', 'dorsal'], unidad: 'r', min: '8', max: '12', equipo: '', peso: false };
  const { ejercicio } = R.armarPropio(datos, 'propio-1', todos());
  assert.deepEqual(ejercicio.musculos, { dorsal: 1, biceps: 0.5 });
  assert.equal(ejercicio.nombre, 'Remo con mochila');
  assert.equal(ejercicio.equipo, null);
  assert.ok(R.armarPropio({ ...datos, nombre: 'flexion' }, 'x', todos()).error);
  assert.ok(R.armarPropio({ ...datos, min: '13' }, 'x', todos()).error);
  assert.ok(R.armarPropio({ ...datos, max: '2,5' }, 'x', todos()).error);
  assert.ok(R.armarPropio({ ...datos, principal: '' }, 'x', todos()).error);
  sumarPropios([ejercicio]);
  assert.equal(EJ['propio-1'].pose, 'remo');
  assert.ok(R.buscar(todos(), 'mochila').length);
  sumarPropios([{ ...ejercicio, borrado: true }]);
  assert.equal(R.buscar(todos(), 'mochila').length, 0);
  sumarPropios([]);
});
test('rutinas: crear, mover, ajustar, duplicar y validar', () => {
  const r = R.crear('a', 'Empuje');
  assert.ok(R.validar(r));
  r.items.push(R.itemDe(EJ.flex), R.itemDe(EJ.fondo));
  assert.equal(R.validar(r), '');
  assert.deepEqual(R.mover(r.items, 1, 0).map((i) => i.ej), ['fondo', 'flex']);
  assert.deepEqual(R.mover(r.items, 0, 9).map((i) => i.ej), ['fondo', 'flex']);
  assert.deepEqual(R.mover(r.items, 5, 0), r.items);
  assert.equal(R.ajustar(r.items[0], 'series', -9).series, 1);
  assert.equal(R.ajustar(r.items[0], 'descanso', 15).descanso, 105);
  const l = R.duplicar(R.duplicar([r], 'a', 'b'), 'a', 'c');
  assert.equal(new Set(l.map((x) => x.nombre)).size, 3);
  l[1].items[0].series = 9;
  assert.equal(r.items[0].series, 3);
  assert.equal(R.nombreLibre([{ nombre: 'Rutina 2' }]), 'Rutina 3');
  assert.equal(R.rutinasCon(l, 'flex').length, 3);
  assert.equal(R.rutinasCon(R.quitarDeRutinas(l, 'flex'), 'flex').length, 0);
});
test('discos: hechos, el que toca y los que faltan', () => {
  const d = R.discos(RETOS[0], ['2026-12-20', '2026-12-21']);
  assert.equal(d.length, 21);
  assert.deepEqual(d.slice(0, 4).map((x) => x.estado), ['hecho', 'hecho', 'toca', '']);
  assert.equal(R.queQuitar([], '', {}, {}).length, 0);
  assert.equal(EQUIPO_DE.casa.length, 0);
});
