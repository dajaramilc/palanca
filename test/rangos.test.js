import test from 'node:test';
import assert from 'node:assert/strict';
import { EJ, FAMILIAS } from '../public/datos/datos.js';
import { estadoInicial } from '../public/logica/logica.js';
import * as R from '../public/logica/rangos.js';

const DIA = 864e5, HOY = Date.now();
const p = (id, r, kg, pc = 75) => R.puntosDe(EJ[id], { r, kg, ok: true }, pc, 'h');
const estado = (sesiones = [], niveles = {}) => ({ ...estadoInicial(), perfil: { sexo: 'h' }, niveles, sesiones });
const ses = (ej, r, dias = 0, kg = null) => ({ fecha: HOY - dias * DIA, items: [{ ej, series: [{ r, kg, ok: true }] }] });

test('puntos: más repeticiones o más peso nunca puntúan menos', () => {
  for (const e of Object.values(EJ)) {
    let antes = -1;
    for (let r = 1; r <= 80; r++) { const v = R.puntosDe(e, { r, kg: e.peso ? 20 : null }, 75, 'h'); if (v === null) break; assert.ok(v >= antes - 1e-9, `${e.id} con ${r}: ${antes} -> ${v}`); assert.ok(v >= 0 && v < 100, `${e.id}: ${v}`); antes = v; }
    if (e.peso) { antes = -1; for (let kg = 5; kg <= 300; kg += 5) { const v = R.puntosDe(e, { r: 5, kg }, 75, 'h'); assert.ok(v >= antes, e.id); antes = v; } }
  }
});
test('puntos: cada escalón de una palanca vale más que el anterior', () => {
  for (const f of Object.values(FAMILIAS)) for (let i = 1; i < f.pasos.length; i++) {
    const [a, b] = [f.pasos[i - 1], f.pasos[i]];
    assert.ok(p(b[0], b[4]) >= p(a[0], a[4]), `${a[0]} -> ${b[0]}`);
  }
});
test('lastre: 10 kg extra puntúan más que las mismas repeticiones sin peso, y la ayuda menos', () => {
  assert.ok(p('dom', 5, 10) > p('dom', 5));
  assert.equal(Math.round(p('dom', 5, 20)), Math.round(p('dom-lastre', 5, 20)));
  assert.ok(p('dom-asistida-maquina', 8, 30) < p('dom', 8));
  assert.ok(p('banca', 5, 100, 70) > p('banca', 5, 100, 90));
});
test('rangos: 25 pasos en orden, sin huecos', () => {
  let antes = 0; const vistos = new Set();
  for (let x = 0; x <= 100; x += 0.1) { const r = R.rangoDe(x); assert.ok(r.orden >= antes); assert.ok(r.avance >= -1e-9 && r.avance <= 1 + 1e-9, `${x}: ${r.avance}`); antes = r.orden; vistos.add(r.texto); }
  assert.equal(vistos.size, 25);
  assert.equal(R.rangoDe(null), null);
});
test('fuerza: sumar un ejercicio nunca baja un músculo, un grupo ni el total', () => {
  const s = [ses('dom', 12), ses('flex', 30), ses('pistol', 6), ses('lsit', 15), ses('pino-pared', 40)];
  let antes = R.fuerza(estado(s));
  for (const extra of ['curl-banda', 'crunch', 'talones-suelo', 'remo-alto', 'puente', 'colgado', 'banca']) {
    s.push(ses(extra, 10, 0, EJ[extra].peso ? 20 : null)); const f = R.fuerza(estado(s));
    for (const [g, v] of Object.entries(antes.grupos)) if (v !== null) assert.ok(f.grupos[g] >= v - 1e-9, `${extra} bajó ${g}`);
    assert.ok(f.total >= (antes.total ?? 0) - 1e-9); antes = f;
  }
});
test('fuerza: a las 6 semanas la marca vieja vale 85 % y no baja más', () => {
  const f = (d) => R.fuerza(estado([ses('dom', 13, d)])).ej.dom.puntos;
  assert.equal(f(10), 50); assert.equal(f(60), 42.5); assert.equal(f(900), 42.5);
});
test('fuerza: sin entrenos usa el nivel del perfil y lo marca como estimado; a una fecha pasada no ve el futuro', () => {
  const f = R.fuerza(estado([], { dominada: 3 }));
  assert.ok(f.fam.dominada.estimado && f.musculos.dorsal.estimado && f.total === null);
  assert.deepEqual(R.fuerza(estado([ses('dom', 13, 1)]), HOY - 5 * DIA).ej, {});
});
test('siguiente: lo que pide alcanza de verdad para subir', () => {
  for (const [id, r, kg] of [['dom', 7], ['flex', 22], ['front-tuck', 14], ['banca', 8, 60], ['dom', 5, 15], ['hollow', 30]]) {
    const e = estado([ses(id, r, 0, kg ?? null)]), s = R.siguiente(e, id);
    assert.ok(s, id);
    const antes = R.rangoDe(R.fuerza(e).ej[id].puntos).orden;
    e.sesiones.push({ fecha: HOY, items: [{ ej: id, series: [{ ...s.serie, ok: true }] }] });
    assert.ok(R.rangoDe(R.fuerza(e).ej[id].puntos).orden > antes, `${id}: ${s.texto}`);
  }
});
