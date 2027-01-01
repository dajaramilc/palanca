import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as N from '../public/logica/nutricion.js';

const json = JSON.parse(readFileSync(new URL('../public/datos/alimentos.json', import.meta.url)));
const T = N.abrirTabla(json);
const AHORA = new Date(2026, 11, 22, 12).getTime(); // martes
const perfil = { sexo: 'h', altura: 175, nacimiento: 1998, dias: 4 }; // 28 años
const kc = (id) => T.por.get(id);
const item = (id, g, origen = 'peso', extra) => N.nuevoItem(kc(id), g, origen, extra);
const reg = (dia, comida, items, h = 12) => { const [a, m, d] = dia.split('-').map(Number); return { id: dia + comida + h, t: new Date(a, m - 1, d, h).getTime(), dia, comida, items, foto: null, nota: '' }; };
const estado = (extra = {}) => ({ perfil, peso: [{ t: AHORA, kg: 72 }], sesiones: [], ...N.estadoNutricion(), ...extra });
const diaDe = (n) => { const d = new Date(AHORA); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const sinNaN = (x, ruta = 'raíz') => {
  if (typeof x === 'number') assert.ok(Number.isFinite(x), ruta);
  else if (x && typeof x === 'object') for (const k in x) sinNaN(x[k], `${ruta}.${k}`);
};

test('tabla: vacía, propios y recetas', () => {
  for (const nada of [undefined, null, {}, { alimentos: [] }]) assert.equal(N.abrirTabla(nada).lista.length, 0);
  const t = N.abrirTabla(json, [{ id: 'mio-1', nombre: 'Mi barra', v: [400, 20, null, -3, NaN] }], [
    { id: 'receta-1', nombre: 'Arroz con huevo', porciones: 2, items: [{ id: 'arroz-blanco-cocido', g: 300 }, { id: 'huevo-cocido', g: 100 }, { id: 'no-existe', g: 50 }] },
    { id: 'receta-2', nombre: 'Vacía', porciones: 0, items: [] },
  ]);
  assert.deepEqual(t.por.get('mio-1').v, [400, 20, null, null, null, null, null, null]);
  const r = t.por.get('receta-1');
  assert.equal(r.v[0], (130 * 300 + 155 * 100) / 400);
  assert.deepEqual(r.porciones, [['1 porción', 200]]);
  assert.ok(!t.por.has('receta-2'));
});

test('valores e items: redondeo, null y entradas raras', () => {
  // huevo cocido por 100 g: 155 kcal, 12,6 p, 1,1 c, 10,6 g. Con 50 g: la mitad
  assert.deepEqual(N.valores(kc('huevo-cocido'), 50).slice(0, 4), [78, 6.3, 0.6, 5.3]);
  assert.equal(N.valores(kc('queso-seco'), 100)[4], null);
  for (const g of [NaN, -5, Infinity, undefined, '50']) assert.equal(N.valores(kc('huevo-cocido'), g)[0], 0);
  assert.deepEqual(N.valores(undefined, 100), Array(8).fill(null));
  const rapido = N.nuevoItem(null, 0, 'rapido', { nombre: 'Algo', v: [300.6, 10, -1] });
  assert.deepEqual(rapido.v, [301, 10, null, null, null, null, null, null]);
});

test('sumar, rango y margen', () => {
  // 100 g pesados (155 kcal, 5 %) y 100 g de arroz por foto (130 kcal, 30 %): (155·0,05 + 130·0,3) / 285 = 0,164
  const s = N.sumar([item('huevo-cocido', 100), item('arroz-blanco-cocido', 100, 'foto')]);
  assert.equal(s.v[0], 285); assert.equal(s.g, 200); assert.equal(s.margen, 0.164); assert.deepEqual(s.incompletos, []);
  const q = N.sumar([item('queso-seco', 100), item('huevo-cocido', 100)]);
  assert.deepEqual(q.incompletos, ['fibra']); assert.equal(q.v[4], 0);
  assert.equal(N.sumar([item('queso-seco', 100)]).v[4], null);
  assert.deepEqual(N.sumar([]).v, Array(8).fill(0)); assert.equal(N.sumar(null).margen, 0);
  assert.deepEqual(N.rango(item('arroz-blanco-cocido', 100)), { min: 124, max: 137 });
  // La IA dice 60 a 200 g sobre 100: más ancho que el 30 %
  assert.deepEqual(N.rango(item('arroz-blanco-cocido', 100, 'foto', { min: 60, max: 200 })), { min: 78, max: 260 });
  // Ya pesado, el rango viejo de la IA no cuenta
  assert.deepEqual(N.rango(item('arroz-blanco-cocido', 100, 'peso', { min: 60, max: 200 })), { min: 124, max: 137 });
  assert.deepEqual(N.rango(null), { min: 0, max: 0 });
  assert.deepEqual(N.revisarEtiqueta([250, 10, 30, 10]), { cuadra: true, diferencia: 0 });
  assert.deepEqual(N.revisarEtiqueta([500, 10, 30, 10]), { cuadra: false, diferencia: 250 });
  assert.deepEqual(N.revisarEtiqueta([500, null, 30, 10]), { cuadra: null, diferencia: null });
});

test('meta: fórmula a mano', () => {
  // Basal = 10·72 + 6,25·175 − 5·28 + 5 = 1678,75; × 1,4 = 2350; 4 entrenos de una hora: 4·72·4 / 7 = 165 → 2515 → 2510
  const m = N.calcularMeta({ perfil, kg: 72, plan: N.planInicial(perfil), ahora: AHORA });
  assert.equal(m.kcal, 2510); assert.equal(m.p, 130); assert.equal(m.g, 84); // 1,8·72 y 30 % de 2510 / 9
  assert.equal(m.c, Math.round((2510 - 4 * 130 - 9 * 84) / 4));
  assert.equal(m.fibra, 35); assert.equal(m.agua, 2500); assert.deepEqual(m.avisos, []);
  assert.equal(m.pasos.basal, 1679); assert.equal(m.pasos.factor, 1.4); assert.equal(m.pasos.entreno, 165); assert.equal(m.pasos.gasto, 2515); assert.equal(m.pasos.ajuste, -5);
  // Bajar 0,5 %: 0,36 kg/semana · 7700 / 7 = 396 → 2515 − 396 = 2119 → 2120, con 25 % de grasa
  const b = N.calcularMeta({ perfil, kg: 72, plan: { objetivo: 'bajar', ritmo: 0.5, vida: 0 }, ahora: AHORA });
  assert.equal(b.kcal, 2120); assert.equal(b.p, 144); assert.equal(b.g, 59);
  const carbo = N.calcularMeta({ perfil, kg: 72, plan: { dieta: 'baja-carbo' }, ahora: AHORA });
  assert.ok(Math.abs(carbo.c * 4 - 0.2 * carbo.kcal) < 8);
  assert.equal(N.calcularMeta({ perfil, kg: 72, gasto: { kcal: 3000 }, ahora: AHORA }).kcal, 3000);
});

test('meta: faltantes, menores, pisos, obesidad y datos absurdos', () => {
  assert.deepEqual(N.calcularMeta({ perfil, ahora: AHORA }), { falta: ['peso'] });
  assert.deepEqual(N.calcularMeta({}), { falta: ['peso', 'altura', 'nacimiento'] });
  assert.deepEqual(N.calcularMeta({ perfil: { ...perfil, altura: 1.75 }, kg: 70, ahora: AHORA }), { falta: ['altura'] });
  const menor = N.calcularMeta({ perfil: { ...perfil, nacimiento: 2011 }, kg: 60, plan: { objetivo: 'bajar', actividad: 2 }, ahora: AHORA });
  assert.equal(menor.pasos.ajuste, Math.round(menor.kcal - menor.pasos.gasto)); assert.ok(Math.abs(menor.pasos.ajuste) <= 5); assert.match(menor.avisos[0], /menor de 18/);
  const mujer = N.calcularMeta({ perfil: { sexo: 'm', altura: 150, nacimiento: 1960 }, kg: 45, plan: { objetivo: 'bajar', ritmo: 1, actividad: 0 }, ahora: AHORA });
  assert.equal(mujer.kcal, 1200); assert.ok(mujer.avisos.length);
  // 130 kg y 1,70 m: 27·1,7² = 78,03 y una cuarta parte de los 51,97 kg que pasan = 91,02
  const grande = N.calcularMeta({ perfil: { ...perfil, altura: 170 }, kg: 130, plan: { proteina: 2 }, ahora: AHORA });
  assert.equal(grande.p, 182);
  for (const plan of [{ objetivo: 'x', ritmo: NaN, actividad: 9, proteina: -1 }, { objetivo: 'subir', ritmo: 50, proteina: 50 }]) {
    const m = N.calcularMeta({ perfil, kg: 72, plan, ahora: AHORA });
    sinNaN(m); assert.ok(m.c >= 0 && m.p <= 2.2 * 72 + 1);
  }
});

test('meta: el reparto queda en rangos sanos y no da saltos', () => {
  for (const sexo of ['h', 'm']) for (const altura of [155, 170, 185]) for (const dias of [0, 3, 6]) for (const objetivo of ['bajar', 'mantener', 'subir']) {
    let antes = null;
    const m2 = (altura / 100) ** 2; // de bajo peso a obesidad severa
    for (let kg = Math.ceil(18 * m2); kg <= 40 * m2; kg++) {
      const m = N.calcularMeta({ perfil: { ...perfil, sexo, altura, dias }, kg, plan: { objetivo }, ahora: AHORA }), de = `${sexo} ${altura} cm ${kg} kg ${dias} días ${objetivo}`;
      assert.ok(Math.abs(4 * m.p + 4 * m.c + 9 * m.g - m.kcal) <= 6, de);
      assert.ok(m.p * 4 / m.kcal >= 0.14 && m.p * 4 / m.kcal <= 0.4 && m.g * 9 / m.kcal >= 0.2 && m.g * 9 / m.kcal <= 0.35 && m.c >= 100, `${de}: ${m.p}/${m.c}/${m.g}`);
      if (antes) assert.ok(Math.abs(m.p - antes.p) <= 3 && Math.abs(m.g - antes.g) <= 3, `${de}: un kilo más cambia ${antes.p}/${antes.g} a ${m.p}/${m.g}`);
      antes = m;
    }
  }
});

test('meta: los entrenos cuentan por su tiempo, el plan viejo se traduce y cada comida lleva su parte', () => {
  const gasto = (p, plan) => N.calcularMeta({ perfil: { ...perfil, ...p }, kg: 72, plan, ahora: AHORA }).pasos.gasto;
  assert.equal(gasto({ dias: 6, duracion: 30 }), gasto({ dias: 3, duracion: 60 }));
  assert.ok(gasto({ dias: 6 }) - gasto({ dias: 3 }) < 150);
  assert.equal(N.vidaDe({ actividad: 2 }, { dias: 4 }), 0); assert.equal(N.vidaDe({ actividad: 4 }, { dias: 4 }), 2);
  assert.equal(N.vidaDe({ actividad: 0 }, { dias: 4 }), 0); assert.equal(N.vidaDe({ vida: 3, actividad: 2 }, { dias: 4 }), 3); assert.equal(N.vidaDe(null, null), 0);
  assert.deepEqual(N.metaComida({ kcal: 2000, p: 140, c: 220, g: 60 }, 0.25), { kcal: 500, p: 35, c: 55, g: 15 });
  assert.deepEqual(N.metaComida(null, 0.25), { kcal: 0, p: 0, c: 0, g: 0 });
});

test('meta del día: el entreno sube y la semana suma igual', () => {
  const meta = { kcal: 2500, p: 140, c: 300, g: 80 };
  for (const dias of [1, 2, 3, 4, 5, 6]) for (const hechas of [[], [-1], [2], [-1, 0, 1, 2, 3, 4, 5].slice(0, dias), [4, 5]]) {
    const e = estado({ perfil: { ...perfil, dias }, sesiones: hechas.map((n) => ({ fecha: AHORA + n * 864e5 })) });
    e.nutricion.meta = meta;
    const semana = [-1, 0, 1, 2, 3, 4, 5].map((n) => N.metaDe(e, diaDe(n)));
    assert.equal(semana.filter((m) => m.entreno).length, dias, `${dias} días, sesiones ${hechas}`);
    assert.ok(Math.abs(semana.reduce((s, m) => s + m.kcal, 0) - 7 * 2500) <= 7);
    assert.ok(semana.every((m) => m.kcal >= 2100 && m.kcal <= 2760 && m.c >= 0));
  }
  const e = estado({ sesiones: [{ fecha: AHORA }] }); // hoy, martes, sí entrenó
  e.nutricion.meta = meta;
  // 4 días: el descanso baja 0,1·4/3 = 13,3 % y el entreno sube 10 %
  assert.equal(N.metaDe(e, diaDe(0)).kcal, 2750); assert.equal(N.metaDe(e, diaDe(-1)).kcal, 2167);
  e.nutricion.plan.entreno = false;
  assert.equal(N.metaDe(e, diaDe(0)).kcal, 2500);
  e.nutricion.meta = null; e.peso = [];
  assert.equal(N.metaDe(e, diaDe(0)), null);
});

test('el día: vacío, parcial, en rango y pasado', () => {
  const e = estado(); e.nutricion.meta = { kcal: 2000, p: 100, c: 250, g: 65, fibra: 28, agua: 2500, manual: true }; e.nutricion.plan.entreno = false;
  const v = N.delDia(e, diaDe(0));
  assert.equal(v.estado, 'vacio'); assert.equal(v.completo, false); assert.deepEqual(v.energia, { p: 0, c: 0, g: 0 }); assert.equal(v.comidas.length, 4); sinNaN(v.avance);
  e.comidas = [reg(diaDe(0), 'desayuno', [item('arroz-blanco-cocido', 500)])]; // 650 kcal
  assert.equal(N.delDia(e, diaDe(0)).estado, 'falta');
  e.comidas.push(reg(diaDe(0), 'algo-borrado', [item('arroz-blanco-cocido', 1000)])); // +1300 = 1950
  e.agua[diaDe(0)] = 1000;
  const d = N.delDia(e, diaDe(0));
  assert.equal(d.estado, 'en rango'); assert.equal(d.completo, true); assert.equal(d.avance.kcal, 0.975); assert.equal(d.avance.agua, 0.4); assert.equal(d.queda.kcal, 50);
  assert.equal(d.energia.p + d.energia.c + d.energia.g, 100); assert.equal(d.comidas.length, 5);
  e.diasComida[diaDe(0)] = 'incompleto'; assert.equal(N.delDia(e, diaDe(0)).completo, false);
  e.comidas.push(reg(diaDe(0), 'cena', [item('arroz-blanco-cocido', 400)]));
  const p = N.delDia(e, diaDe(0));
  assert.equal(p.estado, 'pasado'); assert.equal(p.queda.kcal, 0);
});

// 28 días de 2000 kcal y peso que baja 50 g diarios: gasto = 2000 + 0,05·7700 = 2385
function mes(dias = 28, pendiente = -0.05) {
  const e = estado({ peso: [], comidas: [] });
  for (let i = -dias; i <= 0; i++) {
    e.peso.push({ t: AHORA + i * 864e5, kg: 72 + pendiente * (i + dias) });
    if (i < 0) e.comidas.push(reg(diaDe(i), 'almuerzo', [N.nuevoItem(null, 0, 'rapido', { v: [1000, 60, 100, 40] })]), reg(diaDe(i), 'cena', [N.nuevoItem(null, 0, 'rapido', { v: [1000, 60, 100, 40] })], 19));
  }
  e.nutricion.meta = { kcal: 2100, p: 140, c: 250, g: 70 }; e.nutricion.plan.entreno = false;
  return e;
}

test('ajuste semanal', () => {
  const r = N.ajusteSemanal(mes(), AHORA);
  assert.equal(r.listo, true); assert.ok(Math.abs(r.gasto - 2385) <= 5, `${r.gasto}`);
  assert.equal(r.cambio, 150); assert.equal(r.kcal, 2250); assert.match(r.motivo, /0,4 kg por semana/);
  assert.equal(N.ajusteSemanal(mes(28, 0.05), AHORA).cambio, -150);
  assert.match(N.ajusteSemanal(estado(), AHORA).falta, /5 días completos de comida y 2 pesajes/);
  assert.match(N.ajusteSemanal(mes(10), AHORA).falta, /10 días/);
  const manual = mes(); manual.nutricion.meta.manual = true;
  assert.equal(N.ajusteSemanal(manual, AHORA).listo, false);
  const off = mes(); off.nutricion.plan.ajuste = false;
  assert.equal(N.ajusteSemanal(off, AHORA).listo, false);
  const sinPerfil = mes(); sinPerfil.perfil = {};
  assert.match(N.ajusteSemanal(sinPerfil, AHORA).falta, /perfil/);
});

test('aprender y aplicar', () => {
  let f = N.aprender({}, 'a', 100, 103); assert.deepEqual(f, {});
  f = N.aprender(f, 'a', 100, 130); assert.deepEqual(f.a, { k: 1.3, n: 1 });
  const it = item('arroz-blanco-cocido', 100, 'foto', { min: 80, max: 120 });
  assert.equal(N.aplicar({ 'arroz-blanco-cocido': { k: 1.3, n: 1 } }, it), it);
  const c = N.aplicar({ 'arroz-blanco-cocido': { k: 1.3, n: 2 } }, it);
  assert.equal(c.g, 130); assert.equal(c.min, 104); assert.equal(c.max, 156); assert.equal(c.v[0], 169); assert.equal(c.ia, 100);
  assert.equal(N.aplicar({ 'arroz-blanco-cocido': { k: 1.3, n: 2 } }, c), c);
  f = N.aprender(f, 'a', 100, 900); assert.deepEqual(f.a, { k: 1.65, n: 2 }); // tope 2
  for (const [x, y] of [[0, 10], [10, 0], [NaN, 1], [10, -1]]) assert.equal(N.aprender(f, 'a', x, y), f);
});

test('buscar: tildes, prefijo, errores, plurales, sinónimos y orden', () => {
  const primero = (q, o) => N.buscar(T, q, o)[0]?.id;
  assert.equal(primero('arroz blanco cocido'), 'arroz-blanco-cocido');
  assert.equal(primero('platano maduro asado'), 'platano-maduro-asado');
  assert.ok(N.buscar(T, 'arr').every((a) => /arr/.test(N.normal(a.nombre + ' ' + a.otros))));
  assert.match(primero('pechga de pollo'), /pollo|pechuga/);
  assert.match(primero('banan'), /banano/);
  assert.match(primero('patilla'), /sandia/);
  assert.match(primero('huevos'), /^huevo/);
  assert.match(primero('frijoles'), /frijol/);
  assert.match(primero('lentjas'), /lentejas/);
  assert.equal(N.buscar(T, 'zzzzzz').length, 0);
  assert.equal(N.buscar(T, '', { n: 3, favoritos: ['banano'] })[0].id, 'banano');
  assert.ok(N.buscar(T, '', { grupo: 'frutas' }).every((a) => a.grupo === 'frutas'));
  assert.equal(N.buscar(T, 'arepa', { recientes: ['arepa-de-queso'] })[0].id, 'arepa-de-queso');
  assert.deepEqual(N.buscar(N.abrirTabla(null), 'pan'), []);
  const textos = ['pollo', 'arroz con pollo', 'jugo de mora sin azucar', 'quesoo', 'a', 'pechuga de pollo a la plancha'];
  N.buscar(T, 'pan'); // calentamiento
  const t0 = performance.now();
  for (let i = 0; i < 5; i++) for (const q of textos) N.buscar(T, q);
  const ms = (performance.now() - t0) / (5 * textos.length);
  assert.ok(T.lista.length >= 1400 && ms < 8, `${ms.toFixed(2)} ms con ${T.lista.length}`);
});

test('crudo y cocido, equivalentes y comparar', () => {
  const c = N.crudoCocido(T, 'arroz-blanco-cocido');
  assert.equal(c.otro, 'arroz-blanco-crudo'); assert.equal(Math.round(150 * c.k), 53); // 150·130/365
  assert.equal(N.crudoCocido(T, 'arroz-blanco-crudo').otro, 'arroz-blanco-cocido');
  assert.equal(N.crudoCocido(T, 'lentejas-cocidas').otro, 'lentejas-crudas');
  assert.match(N.crudoCocido(T, 'pechuga-de-pollo-cruda').otro, /pechuga-de-pollo-(hervida|asada|a-la-plancha)/);
  assert.equal(N.crudoCocido(T, 'banano'), null); assert.equal(N.crudoCocido(T, 'no-existe'), null);
  const eq = N.equivalentes(T, kc('arroz-blanco-cocido'), 200);
  assert.equal(eq.length, 12);
  for (const x of eq) { assert.ok(x.g >= 5 && x.g % 5 === 0); assert.ok(Math.abs(x.v[0] - 260) <= 260 * 0.15 + 10, x.alimento.id); assert.equal(N.papel(x.alimento), 'base'); }
  for (const x of N.equivalentes(T, kc('pechuga-de-pollo-asada'), 100, 'p')) assert.ok(Math.abs(x.v[1] - 31) < 3, x.alimento.id);
  assert.deepEqual(N.equivalentes(T, kc('agua'), 200), []); assert.deepEqual(N.equivalentes(T, undefined, 1), []);
  assert.equal(N.comparar(kc('huevo-cocido'), kc('arroz-blanco-cocido')).dif[0], -25);
  assert.equal(N.comparar(kc('queso-seco'), null).dif[0], null);
});

test('recientes, copiar, racha, informe y CSV', () => {
  const e = mes(14);
  e.comidas.push(reg(diaDe(-1), 'desayuno', [item('huevo-cocido', 100), item('banano', 118)]), reg(diaDe(-2), 'desayuno', [item('huevo-cocido', 150)]), reg(diaDe(-3), 'desayuno', [item('huevo-cocido', 100)]), reg(diaDe(-200), 'desayuno', [item('arepa-blanca', 80)]));
  assert.deepEqual(N.recientes(e, 'desayuno', 2), [{ id: 'huevo-cocido', g: 100 }, { id: 'banano', g: 118 }]);
  assert.deepEqual(N.recientes(estado(), 'cena'), []);
  const copia = N.copiarDia(e, diaDe(-1), diaDe(0), 'desayuno');
  assert.equal(copia.length, 1); assert.equal(copia[0].dia, diaDe(0)); assert.equal(new Date(copia[0].t).getDate(), 22);
  copia[0].items[0].v[0] = 1; assert.notEqual(e.comidas.find((r) => r.dia === diaDe(-1) && r.comida === 'desayuno').items[0].v[0], 1);
  assert.equal(N.rachaComida(e, AHORA), 14); // hoy sin anotar no la rompe
  assert.equal(N.rachaComida(estado(), AHORA), 0);
  const i = N.informe(e, diaDe(-8)); // lunes anterior
  sinNaN(i); assert.equal(i.dias.length, 7); assert.equal(i.completos, 7); assert.ok(i.frases.length >= 2 && i.frases.length <= 4); assert.equal(i.pesoCambio, -0.3);
  assert.equal(i.energia.p + i.energia.c + i.energia.g, 100); assert.ok(i.mejor);
  const nada = N.informe(estado({ peso: [] }), diaDe(-8));
  sinNaN(nada); assert.equal(nada.media, null); assert.equal(nada.completos, 0); assert.equal(nada.frases.length, 2);
  e.comidas = [{ ...reg('2026-12-22', 'cena', [{ nombre: 'Sopa; con "todo"', g: 12.5, v: [10, 1.5, null], origen: 'peso' }]), nota: '=1+1' }];
  const csv = N.csvComidas(e);
  assert.ok(csv.startsWith('﻿Fecha;')); assert.ok(csv.includes('2026-12-22;Cena;"Sopa; con ""todo""";12,5;10;1,5;;;;;;;peso;\'=1+1\r\n'), csv);
});

test('un año de registros se calcula rápido', () => {
  const e = mes(365);
  for (let i = -365; i < 0; i++) e.comidas.push(reg(diaDe(i), 'desayuno', [item('huevo-cocido', 100)], 8), reg(diaDe(i), 'merienda', [item('banano', 118)], 16));
  e.sesiones = Array.from({ length: 200 }, (_, i) => ({ fecha: AHORA - i * 1.8 * 864e5 }));
  e.nutricion.plan.entreno = true;
  for (const [nombre, f] of Object.entries({
    delDia: () => N.delDia(e, diaDe(-1)), ajuste: () => N.ajusteSemanal(e, AHORA), informe: () => N.informe(e, diaDe(-8)),
    recientes: () => N.recientes(e, 'desayuno'), racha: () => N.rachaComida(e, AHORA), csv: () => N.csvComidas(e),
  })) {
    const t0 = performance.now(); const r = f(); const ms = performance.now() - t0;
    assert.ok(ms < 50, `${nombre}: ${ms.toFixed(1)} ms`); sinNaN(r);
  }
});
