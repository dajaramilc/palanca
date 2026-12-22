import test from 'node:test';
import assert from 'node:assert/strict';
import { EJ, FAMILIAS } from '../public/datos/datos.js';
import { estadoInicial } from '../public/logica/logica.js';
import { rangoDe, fuerza, puntosDe } from '../public/logica/rangos.js';
import * as N from '../public/logica/niveles.js';

const DIA = 864e5, AHORA = Date.now();
const estado = (sesiones = [], niveles = {}) => ({ ...estadoInicial(), perfil: { sexo: 'h', equipo: ['barra', 'paralelas', 'gimnasio', 'mancuernas', 'banco'], molestias: [], objetivo: 'fuerza' }, niveles, sesiones });
const sesion = (ej, r, dias, kg = null) => ({ fecha: AHORA - dias * DIA, items: [{ ej, series: [{ r, kg, ok: true }] }] });
// Marcas en seis grupos, hechas hace 40 días y repetidas hoy con más repeticiones
const variasSesiones = (dias, r) => ['flex', 'dom', 'sent', 'hollow', 'militar'].map((id) => sesion(id, r, dias, id === 'militar' ? 30 : null));

test('extremos: marca el grupo más adelante y el más atrás', () => {
  const e = N.extremos({ pecho: 60, espalda: 30, hombros: 45, brazos: null, core: 45, piernas: 30 });
  assert.deepEqual(e.adelante, ['pecho']);
  assert.deepEqual(e.atras, ['brazos']);
});
test('extremos: con un solo grupo medido o todos iguales no marca nada', () => {
  assert.deepEqual(N.extremos({ pecho: 60, espalda: null, hombros: null }), { adelante: [], atras: [] });
  assert.deepEqual(N.extremos({ pecho: 40, espalda: 40 }), { adelante: [], atras: [] });
  assert.deepEqual(N.extremos({ pecho: null, espalda: null }), { adelante: [], atras: [] });
});

test('queFalta: una habilidad sin empezar pide la base del plan', () => {
  assert.deepEqual(N.queFalta(estado([], { dominada: 1 }), 'front'), { fam: 'dominada', paso: 3, actual: 1 });
  assert.equal(N.queFalta(estado([], { dominada: 3 }), 'front'), null);
  assert.equal(N.queFalta(estado([], { front: 2 }), 'front'), null);
  assert.equal(N.queFalta(estado(), 'flexion'), null);
});

test('estadoDePaso: dominado, aquí, sigue y después', () => {
  assert.deepEqual([0, 1, 2, 3, 4].map((i) => N.estadoDePaso(2, i)), ['dominado', 'dominado', 'aqui', 'sigue', 'despues']);
  assert.deepEqual([0, 1].map((i) => N.estadoDePaso(-1, i)), ['sigue', 'despues']);
});

test('ponerPaso: corrige el nivel y se puede deshacer, también si no había nivel', () => {
  const e = estado([], { flexion: 1 });
  assert.equal(N.ponerPaso(e, 'flexion', 4), 1);
  assert.equal(e.niveles.flexion, 4);
  N.restaurarPaso(e, 'flexion', 1);
  assert.equal(e.niveles.flexion, 1);
  assert.equal(N.ponerPaso(e, 'front', 0), undefined);
  N.restaurarPaso(e, 'front', undefined);
  assert.ok(!('front' in e.niveles));
  assert.throws(() => N.ponerPaso(e, 'flexion', FAMILIAS.flexion.pasos.length), RangeError);
  assert.throws(() => N.ponerPaso(e, 'inventada', 0), RangeError);
});

test('alternarEnLista: pone, quita y respeta el máximo', () => {
  let r = N.alternarEnLista(['a', 'b'], 'c', 3);
  assert.deepEqual(r, { lista: ['a', 'b', 'c'], hecho: 'puso' });
  r = N.alternarEnLista(r.lista, 'd', 3);
  assert.deepEqual(r, { lista: ['a', 'b', 'c'], hecho: 'lleno' });
  assert.deepEqual(N.alternarEnLista(r.lista, 'b', 3), { lista: ['a', 'c'], hecho: 'quito' });
});

test('leerNumero: acepta coma y punto, rechaza lo que no es número', () => {
  assert.equal(N.leerNumero('22,5'), 22.5);
  assert.equal(N.leerNumero(' 8 '), 8);
  assert.equal(N.leerNumero(''), null);
  assert.equal(N.leerNumero('abc'), null);
  assert.equal(N.leerNumero(undefined), null);
});

test('calculadora: la lista solo trae ejercicios que miden y cada uno da rango', () => {
  const e = estado();
  const lista = N.ejerciciosConRango(e);
  assert.ok(lista.length >= 3);
  const ids = lista.flatMap(([, l]) => l.map((x) => x.id));
  assert.ok(ids.includes('dom') && ids.includes('banca') && ids.includes('flex'));
  for (const id of ids) assert.ok(EJ[id], id);
  for (const id of ids.slice(0, 60)) { const ini = N.inicialesCalculadora(e, id); assert.ok(N.rangoCalculadora(e, id, ini.r, ini.kg), id); }
});
test('calculadora: agrupa por tipo en el orden de los tipos, sin movilidad ni cardio', () => {
  assert.deepEqual(N.ejerciciosConRango(estado()).map(([t]) => t), ['empuje', 'tiron', 'pierna', 'core']);
});
test('calculadora: más repeticiones o más peso nunca bajan el rango, y los datos malos dan null', () => {
  const e = estado();
  const puntos = (id, r, kg = '') => N.rangoCalculadora(e, id, r, kg).puntos;
  assert.ok(puntos('dom', 12) > puntos('dom', 4));
  assert.ok(puntos('banca', 5, '80') > puntos('banca', 5, '40'));
  assert.equal(N.rangoCalculadora(e, 'banca', 5, ''), null, 'con pesas hacen falta los kilos');
  assert.equal(N.rangoCalculadora(e, 'dom', 'x', ''), null);
  assert.equal(N.rangoCalculadora(e, 'dom', '0', ''), null);
  assert.equal(N.rangoCalculadora(e, 'no-existe', '5', ''), null);
  assert.equal(N.rangoCalculadora(e, 'dom', '5', '-3'), null);
  assert.equal(N.rangoCalculadora(e, 'dom', '5,5', '').rango.nombre, rangoDe(puntos('dom', 5.5)).nombre);
});
test('calculadora: el peso corporal y el sexo cambian el resultado', () => {
  const pesado = { ...estado(), peso: [{ t: AHORA, kg: 100 }] }, ligero = { ...estado(), peso: [{ t: AHORA, kg: 60 }] };
  assert.ok(N.rangoCalculadora(ligero, 'banca', 5, '60').puntos > N.rangoCalculadora(pesado, 'banca', 5, '60').puntos);
});
test('calculadora: pide kilos a las pesas y al lastre, y no al peso corporal', () => {
  assert.equal(N.usaKilos(EJ.banca), true);
  assert.equal(N.usaKilos(EJ.dom), true);
  assert.equal(N.usaKilos(EJ.flex), false);
});
test('calculadora: arranca con la mitad del rango y, con pesas, con kilos en múltiplos de 2,5', () => {
  const e = estado(), ini = N.inicialesCalculadora(e, 'dom');
  assert.equal(ini.ej, 'dom');
  assert.equal(ini.r, String(Math.round((EJ.dom.min + EJ.dom.max) / 2)));
  assert.equal(ini.kg, '');
  const kg = Number(N.inicialesCalculadora(e, 'banca').kg.replace(',', '.'));
  assert.ok(kg >= 2.5 && kg % 2.5 === 0, String(kg));
});
test('pesoActual: usa el último peso anotado o el de referencia del sexo', () => {
  assert.equal(N.pesoActual(estado()), 75);
  assert.equal(N.pesoActual({ ...estado(), peso: [{ t: AHORA, kg: 80 }] }), 80);
  assert.equal(N.pesoActual({ ...estado(), perfil: { sexo: 'm' } }), 62);
});

test('comparar: sin entrenos de entonces no hay con qué comparar', () => {
  const e = estado(variasSesiones(3, 12));
  const c = N.comparar(e, 4, AHORA);
  assert.equal(c.hayAntes, false);
  assert.ok(c.grupos.every((g) => g.antes === null));
  assert.equal(c.primera, AHORA - 3 * DIA);
});
test('comparar: dice a qué fecha mira y cuál fue el primer registro', () => {
  const c = N.comparar(estado(variasSesiones(3, 12)), 4, AHORA);
  assert.equal(c.hasta, AHORA - 28 * DIA);
  assert.equal(N.comparar(estado(), 4, AHORA).primera, null);
});
test('comparar: con marcas de hace 40 días y mejores hoy, sube', () => {
  const e = estado([...variasSesiones(40, 6), ...variasSesiones(2, 16)]);
  const c = N.comparar(e, 4, AHORA);
  assert.equal(c.hayAntes, true);
  const pecho = c.grupos.find((g) => g.grupo === 'pecho');
  assert.ok(pecho.ahora > pecho.antes);
  assert.ok(['sube', 'mejora'].includes(pecho.cambio.tipo), pecho.cambio.tipo);
  assert.equal(c.grupos.length, 6);
});
test('comparar: los pasos corregidos a mano no inventan avance', () => {
  const e = estado([], { flexion: 4, dominada: 5 });
  const c = N.comparar(e, 12, AHORA);
  assert.equal(c.hayAntes, false);
  assert.ok(c.grupos.every((g) => g.ahora === null));
});
test('cambioDe cubre todos los casos', () => {
  assert.equal(N.cambioDe(null, null).tipo, 'sin');
  assert.equal(N.cambioDe(null, 30).tipo, 'nuevo');
  assert.equal(N.cambioDe(30, null).tipo, 'perdido');
  assert.equal(N.cambioDe(30, 60).tipo, 'sube');
  assert.equal(N.cambioDe(60, 30).tipo, 'baja');
  assert.equal(N.cambioDe(41, 43).tipo, 'mejora');
  assert.equal(N.cambioDe(43, 41).tipo, 'afloja');
  assert.equal(N.cambioDe(41, 41.2).tipo, 'igual');
});

test('muescaCercana: elige el ejercicio al que menos le falta y da la meta', () => {
  const e = estado(variasSesiones(2, 10)), f = fuerza(e);
  const cercana = N.muescaCercana(e, f.musculos.pecho, f);
  assert.ok(cercana, 'debe haber una muesca cercana');
  assert.ok(cercana.falta > 0 && cercana.texto && cercana.rango);
  assert.equal(N.muescaCercana(e, null, f), null);
  assert.equal(N.muescaCercana(e, { fuentes: [{ ej: 'flex-pseudo', puntos: 40, estimado: true }] }, { ej: {} }), null);
});

test('paraEmpezar: propone ejercicios que trabajan el músculo y se pueden hacer', () => {
  const e = estado();
  const lista = N.paraEmpezar(e, 'pecho');
  assert.ok(lista.length > 0 && lista.length <= 4);
  for (const x of lista) assert.ok(x.musculos.pecho >= 0.7);
  const sinEquipo = { ...e, perfil: { ...e.perfil, equipo: [] } };
  for (const x of N.paraEmpezar(sinEquipo, 'dorsal')) assert.ok(!x.equipo, x.id);
});
test('paraEmpezar: sin peso ni lastre, y de los más fáciles a los más difíciles', () => {
  const e = estado(), lista = N.paraEmpezar(e, 'pecho', 6);
  assert.ok(lista.length >= 3);
  for (const x of lista) assert.ok(!x.peso && !x.lastre, x.id);
  const puntos = lista.map((x) => puntosDe(x, { r: x.min }, 75, 'h'));
  assert.deepEqual([...puntos].sort((a, b) => a - b), puntos);
});
