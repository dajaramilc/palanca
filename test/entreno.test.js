import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/logica/entreno.js';
import { estadoInicial } from '../public/logica/logica.js';
import { semilla } from '../scripts/semilla.mjs';

const T0 = new Date(2026, 11, 22, 18).getTime();
const estado = () => ({ ...estadoInicial(), ...semilla(T0), sesiones: [] });
const base = (...items) => E.empezar(estado(), { nombre: 'Prueba', items }, T0);
const it = (ej, series, g) => ({ ej, series, descanso: 90, ...(g && { g }) });

test('termina un ejercicio antes de pasar al otro y descansa entre series', () => {
  const a = base(it('dom', 2), it('flex', 1));
  assert.deepEqual(E.marcar(a, 0, 0, T0), { i: 0, j: 1, descansa: true });
  assert.equal(a.pausa.fin, T0 + 90000);
  assert.deepEqual(E.marcar(a, 0, 1, T0), { i: 1, j: 0, descansa: true });
  assert.equal(E.marcar(a, 1, 0, T0), null);
  assert.equal(a.pausa, null);
  assert.ok(E.completo(a));
});

test('una superserie se turna y solo descansa al cerrar la ronda', () => {
  const a = base(it('dom', 2, 1), it('flex', 2, 1), it('sent', 1));
  assert.deepEqual(E.marcar(a, 0, 0, T0), { i: 1, j: 0, descansa: false });
  assert.deepEqual(E.marcar(a, 1, 0, T0), { i: 0, j: 1, descansa: true });
  E.marcar(a, 0, 1, T0);
  assert.deepEqual(E.marcar(a, 1, 1, T0), { i: 2, j: 0, descansa: true });
});

test('una superserie con series disparejas no se traba', () => {
  const a = base(it('dom', 1, 1), it('flex', 3, 1));
  E.marcar(a, 0, 0, T0); E.marcar(a, 1, 0, T0);
  assert.deepEqual(E.marcar(a, 1, 1, T0), { i: 1, j: 2, descansa: true });
  assert.equal(E.marcar(a, 1, 2, T0), null);
});

test('las series que faltan toman lo que acabas de hacer, menos las de otro tipo', () => {
  const a = base(it('banca', 4)), s = a.items[0].series;
  s[3].t = 'd'; s[3].kg = 30; Object.assign(s[0], { r: 7, kg: 62.5 });
  E.marcar(a, 0, 0, T0);
  assert.equal(s[1].kg, 62.5); assert.equal(s[2].r, 7); assert.equal(s[3].kg, 30);
});

test('antes de una serie descendente no hay descanso', () => {
  const a = base(it('banca', 2)); a.items[0].series[1].t = 'd';
  assert.deepEqual(E.marcar(a, 0, 0, T0), { i: 0, j: 1, descansa: false });
});

test('mover, quitar y unir conservan el ejercicio en el que vas y los grupos', () => {
  const a = base(it('dom', 2), it('flex', 2), it('sent', 2)); a.i = 1;
  E.mover(a, 1, -1);
  assert.equal(a.items[a.i].ej, 'flex'); assert.equal(a.i, 0);
  E.unir(a, 0); assert.ok(E.juntos(a, 0));
  E.unir(a, 1); assert.ok(E.juntos(a, 1)); assert.equal(new Set(a.items.map((x) => x.g)).size, 1);
  E.unir(a, 0); assert.ok(!E.juntos(a, 0)); assert.ok(E.juntos(a, 1)); assert.equal(a.items[0].g, undefined);
  E.quitar(a, 2); assert.ok(a.items.every((x) => !x.g)); assert.equal(a.items.length, 2);
});

test('separar un grupo alejando a uno de sus ejercicios no lo deja a medias', () => {
  const a = base(it('dom', 2, 1), it('flex', 2, 1), it('sent', 2));
  E.mover(a, 1, 1);
  assert.ok(a.items.every((x) => !x.g));
});

test('deshacer recupera la superserie y conserva movimientos posteriores', () => {
  const a = base(it('dom', 2, 1), it('flex', 2, 1), it('sent', 1));
  E.quitarConDeshacer(a, 0)();
  assert.ok(E.juntos(a, 0)); assert.equal(a.i, 0);
  const deshacer = E.quitarConDeshacer(a, 0);
  E.mover(a, 1, -1); deshacer();
  assert.deepEqual(a.items.map((i) => i.ej), ['dom', 'sent', 'flex']);
  assert.ok(a.items.every((i) => !i.g));
});

test('reemplazar guarda lo hecho y deja el resto para el nuevo', () => {
  const a = base(it('dom', 3)); E.marcar(a, 0, 0, T0);
  E.reemplazar(estado(), a, 'dom', 'flex');
  assert.deepEqual(a.items.map((x) => [x.ej, x.series.length]), [['dom', 1], ['flex', 2]]);
  assert.equal(a.i, 1); assert.equal(a.pausa, null);
});

test('al terminar guarda solo lo hecho, sube de escalón y mide el tiempo real', () => {
  const s = estado(); s.activa = E.empezar(s, { nombre: 'Torso', items: [it('dom', 3), it('flex', 2)] }, T0);
  for (const j of [0, 1, 2]) { s.activa.items[0].series[j].r = 12; E.marcar(s.activa, 0, j, T0 + (j + 1) * 6e5); }
  const r = E.terminar(s, T0 + 5 * 36e5);
  assert.equal(r.sesion.items.length, 1); assert.equal(r.sesion.min, 31, 'olvidó cerrarlo: vale hasta la última serie');
  assert.deepEqual(r.subidas.map((x) => x.fam), ['dominada']); assert.equal(r.niveles.dominada, s.niveles.dominada + 1);
  assert.equal(s.niveles.dominada, 3, 'no toca el estado');
  assert.ok(r.rangos.some((x) => x.m === 'dorsal'));
  const vacio = estado(); vacio.activa = E.empezar(vacio, { nombre: 'x', items: [it('dom', 1)] }, T0);
  assert.equal(E.terminar(vacio, T0), null);
});

test('el descanso se estira desde ahora si ya se había acabado', () => {
  const a = base(it('dom', 2)); E.marcar(a, 0, 0, T0);
  E.estirar(a, 15, T0 + 200000); assert.equal(a.pausa.fin, T0 + 215000);
  E.estirar(a, -60, T0 + 205000); assert.equal(a.pausa.fin, T0 + 205000);
});

test('discos por lado', () => {
  assert.deepEqual(E.discos(100), { lado: [25, 15], falta: 0, minimo: false });
  assert.deepEqual(E.discos(62.5).lado, [20, 1.25]);
  assert.equal(E.discos(61).falta, 1);
  assert.ok(E.discos(15).minimo);
});

test('intervalos: fases, rondas y final', () => {
  const t = { tipo: 'tabata', trabajo: 20, pausa: 10, rondas: 8 };
  assert.equal(E.duracion(t), 230);
  assert.equal(E.intervalo(t, 0).fase, 'listos');
  assert.deepEqual([E.intervalo(t, 5).fase, E.intervalo(t, 5).ronda, E.intervalo(t, 5).resta], ['trabajo', 1, 20]);
  assert.deepEqual([E.intervalo(t, 26).fase, E.intervalo(t, 26).resta], ['descanso', 9]);
  assert.equal(E.intervalo(t, 5 + 30 * 7).ronda, 8);
  assert.equal(E.intervalo(t, 235).fase, 'fin');
  const e = { tipo: 'emom', cada: 60, rondas: 10 };
  assert.deepEqual([E.intervalo(e, 65 + 5).ronda, E.intervalo(e, 65).resta], [2, 60]);
  assert.equal(E.intervalo({ tipo: 'amrap', minutos: 10 }, 305).resta, 300);
});

test('buscar encuentra sin tildes y pone primero lo que puedes hacer', () => {
  const l = E.buscarEjercicio(estado(), 'flexion');
  assert.ok(l.length > 3 && l[0].sirve);
  assert.ok(!E.buscarEjercicio(estado(), '', ['dom']).some((x) => x.id === 'dom'));
});

test('el esfuerzo sigue apuntando a la serie hecha tras mover y borrar', () => {
  const a = base(it('dom', 3), it('flex', 1));
  E.marcar(a, 0, 0, T0); E.marcar(a, 0, 1, T0);
  E.mover(a, 0, 1); assert.deepEqual(a.pausa.de, [1, 1]);
  E.borrarSerie(a, 0); assert.deepEqual(a.pausa.de, [1, 0]);
  E.borrarSerie(a, 0); assert.equal(a.pausa, null);
});

test('contadores con coma, pasos y entradas inválidas', () => {
  assert.equal(E.cantidad('kg', '62,5', 1), 65);
  assert.equal(E.cantidad('kg', '1.25', -1), 0);
  assert.equal(E.cantidad('r', 1, -1), 1);
  for (const v of ['1,5', '0', '', '-2', '1e6']) assert.equal(E.cantidad('r', v), null);
  assert.equal(E.cantidad('kg', 'Infinity'), null);
});

test('la cuenta previa no suma tiempo y la meta no detiene el reloj', () => {
  assert.deepEqual(E.cronometro(T0, 20, T0 - 2500), { segundos: 0, prepara: 3, meta: false });
  assert.deepEqual(E.cronometro(T0, 20, T0 + 21500), { segundos: 21, prepara: 0, meta: true });
  assert.equal(E.minutosCircuito({ tipo: 'tabata', rondas: 8, trabajo: 20, pausa: 10 }), 4);
});

test('solo se avanza en el plan o programa de origen y solo con trabajo hecho', () => {
  for (const rutina of [null, 'r1', 'sesion:123', 'programa']) {
    const s = estado(), programa = rutina === 'programa', turno = s.turno;
    s.hoy = { dia: '2026-12-22' }; s.programa = { id: 'p1', hechas: 2 };
    s.activa = base(it('dom', 1));
    if (programa) s.activa.programa = 'p1'; else s.activa.rutina = rutina;
    assert.equal(E.guardarSesion(s, T0), null); assert.equal(s.turno, turno);
    E.marcar(s.activa, 0, 0, T0);
    const f = E.guardarSesion(s, T0);
    assert.equal(s.activa, null); assert.equal(s.sesiones[0], f.sesion); assert.equal(s.niveles, f.niveles);
    assert.equal(s.turno, turno + Number(!rutina)); assert.equal(s.programa.hechas, programa ? 3 : 2);
    assert.equal(!!s.hoy, !!rutina && !programa);
  }
});

test('el balance compara la última sesión del mismo nombre y el trabajo con la mejor', () => {
  const sesion = (fecha, kg) => ({ nombre: 'A', fecha, items: [{ ej: 'banca', series: [{ r: 10, kg, ok: true }] }] });
  const nueva = sesion(5, 45), ss = [sesion(3, 35), sesion(1, 40), { ...sesion(4, 25), nombre: 'B' }, nueva];
  assert.equal(E.balance(ss, nueva).antes.kg, 350);
  assert.deepEqual(E.trabajo(ss, nueva, 'banca'), { antes: 400, ahora: 450, peso: true });
});
