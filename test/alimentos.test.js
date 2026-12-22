import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const texto = readFileSync(new URL('../public/datos/alimentos.json', import.meta.url), 'utf8');
const { campos, grupos, alimentos } = JSON.parse(texto);
const todos = alimentos.map((f) => Object.fromEntries(campos.map((c, i) => [c, f[i]])));
const porId = new Map(todos.map((a) => [a.id, a]));

const GRUPOS = ['carnes', 'pescado', 'huevos', 'lacteos', 'granos', 'panes', 'tuberculos', 'legumbres', 'verduras', 'frutas', 'frutos-secos', 'grasas', 'dulces', 'bebidas', 'salsas', 'platos', 'rapida', 'suplementos'];
const OBLIGATORIOS = ['kcal', 'proteina', 'carbohidrato', 'grasa'];
const OPCIONALES = ['fibra', 'azucar', 'saturada', 'sodio_mg'];

// Alimentos cuya energía no sale de 4·P + 4·C + 9·G, y por qué.
const SIN_ATWATER = {
  // El alcohol aporta 7 kcal por gramo y no es ninguno de los tres macros.
  'cerveza-light': 'alcohol', cerveza: 'alcohol', 'cerveza-fuerte': 'alcohol', michelada: 'alcohol',
  'vino-tinto': 'alcohol', 'vino-blanco': 'alcohol', 'vino-rosado': 'alcohol', sake: 'alcohol',
  'licor-destilado-40-ron-vodka-whisky': 'alcohol', 'licor-de-cafe': 'alcohol', 'crema-de-cafe-con-licor': 'alcohol',
  'pina-colada-preparada': 'alcohol', 'daiquiri-preparado': 'alcohol',
  'vinagre-blanco': 'ácido acético', 'vinagre-de-manzana': 'ácido acético', 'vinagre-balsamico': 'ácido acético',
  'chicle-sin-azucar': 'polioles',
  // USDA usa factores propios, más bajos, para cacao, salvados y algas, que se digieren poco.
  'cocoa-en-polvo-sin-azucar': 'factor propio', 'salvado-de-trigo': 'factor propio',
  'salvado-de-avena-crudo': 'factor propio', 'salvado-de-avena-cocido': 'factor propio', 'espirulina-seca': 'factor propio',
};

test('alimentos: estructura, peso y cantidad', () => {
  assert.deepEqual(campos, ['id', 'nombre', 'grupo', 'kcal', 'proteina', 'carbohidrato', 'grasa', 'fibra', 'azucar', 'saturada', 'sodio_mg', 'porciones', 'otros', 'fuente']);
  assert.deepEqual(Object.keys(grupos).sort(), [...GRUPOS].sort());
  assert.ok(todos.length >= 1100 && todos.length <= 1500, `${todos.length} alimentos`);
  assert.ok(Buffer.byteLength(texto) < 330 * 1024);
  assert.equal(texto, JSON.stringify(JSON.parse(texto)), 'el archivo no está compacto');
  for (const f of alimentos) assert.equal(f.length, campos.length, f[0]);
});

test('alimentos: ids únicos y campos con su tipo', () => {
  assert.equal(porId.size, todos.length);
  assert.equal(new Set(todos.map((a) => a.nombre.toLowerCase())).size, todos.length, 'hay nombres repetidos');
  for (const a of todos) {
    assert.match(a.id, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    assert.ok(typeof a.nombre === 'string' && a.nombre.trim() === a.nombre && a.nombre.length > 1, a.id);
    assert.ok(!a.nombre.includes('\u2014'), a.id);
    assert.ok(GRUPOS.includes(a.grupo), `${a.id}: grupo ${a.grupo}`);
    assert.equal(typeof a.otros, 'string', a.id);
    assert.match(a.fuente, /^(usda:\d+|icbf:[\w.-]+|receta)$/, a.id);
    for (const c of OBLIGATORIOS) assert.ok(Number.isFinite(a[c]), `${a.id}: ${c}`);
    for (const c of OPCIONALES) assert.ok(a[c] === null || Number.isFinite(a[c]), `${a.id}: ${c}`);
  }
});

test('alimentos: porciones entre 1 y 4, con gramos entre 1 y 1000', () => {
  for (const a of todos) {
    assert.ok(Array.isArray(a.porciones) && a.porciones.length >= 1 && a.porciones.length <= 4, a.id);
    for (const [medida, gramos] of a.porciones) {
      assert.ok(typeof medida === 'string' && medida.length > 0, a.id);
      assert.ok(Number.isFinite(gramos) && gramos >= 1 && gramos <= 1000, `${a.id}: ${medida} = ${gramos}`);
    }
    assert.equal(new Set(a.porciones.map((p) => p[0])).size, a.porciones.length, `${a.id}: medida repetida`);
  }
});

test('alimentos: macros sin negativos y que caben en 100 g', () => {
  for (const a of todos) {
    for (const c of [...OBLIGATORIOS, ...OPCIONALES]) assert.ok(a[c] === null || a[c] >= 0, `${a.id}: ${c} negativo`);
    assert.ok(a.proteina + a.carbohidrato + a.grasa <= 101, `${a.id}: los macros pasan de 100 g`);
    assert.ok(a.kcal <= 905, `${a.id}: ${a.kcal} kcal`);
  }
});

test('alimentos: las kcal cuadran con los macros', () => {
  for (const id of Object.keys(SIN_ATWATER)) assert.ok(porId.has(id), `excepción sin alimento: ${id}`);
  for (const a of todos) {
    if (SIN_ATWATER[a.id]) continue;
    const fibra = a.fibra ?? 0;
    const calculado = 4 * a.proteina + 4 * (a.carbohidrato - fibra) + 2 * fibra + 9 * a.grasa;
    assert.ok(Math.abs(a.kcal - calculado) <= Math.max(15, 0.15 * a.kcal), `${a.id}: ${a.kcal} kcal frente a ${Math.round(calculado)}`);
  }
});

test('alimentos: ningún grupo vacío', () => {
  for (const g of GRUPOS) assert.ok(todos.some((a) => a.grupo === g), g);
});

test('alimentos: los básicos están crudos y cocidos', () => {
  const parejas = [
    ['pechuga-de-pollo-cruda', 'pechuga-de-pollo-a-la-plancha'], ['contramuslo-de-pollo-sin-piel-crudo', 'contramuslo-de-pollo-sin-piel-asado'],
    ['carne-molida-de-res-85-magra-cruda', 'carne-molida-de-res-85-magra-cocida'], ['lomo-de-cerdo-crudo', 'lomo-de-cerdo-asado'],
    ['tilapia-cruda', 'tilapia-cocida'], ['huevo-crudo', 'huevo-cocido'],
    ['arroz-blanco-crudo', 'arroz-blanco-cocido'], ['arroz-integral-crudo', 'arroz-integral-cocido'], ['pasta-cruda', 'pasta-cocida'],
    ['quinua-cruda', 'quinua-cocida'], ['frijol-rojo-crudo', 'frijol-rojo-cocido'], ['lentejas-crudas', 'lentejas-cocidas'],
    ['garbanzos-crudos', 'garbanzos-cocidos'], ['papa-cruda', 'papa-cocida-sin-cascara'], ['yuca-cruda', 'yuca-cocida'],
    ['name-crudo', 'name-cocido'], ['platano-verde-crudo', 'platano-verde-cocido'], ['platano-maduro-crudo', 'platano-maduro-cocido'],
    ['zanahoria-cruda', 'zanahoria-cocida'], ['brocoli-crudo', 'brocoli-cocido'], ['espinaca-cruda', 'espinaca-cocida'],
    ['habichuela-cruda', 'habichuela-cocida'], ['ahuyama-cruda', 'ahuyama-cocida'],
  ];
  for (const id of parejas.flat()) assert.ok(porId.has(id), `falta ${id}`);
});
