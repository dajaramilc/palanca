import test from 'node:test';
import assert from 'node:assert/strict';
import { deflateRawSync } from 'node:zlib';
import { leerMFP, nuevoDeMFP, textosDe } from '../public/logica/mfp.js';
import { delDia } from '../public/logica/nutricion.js';
import { estadoInicial } from '../public/logica/logica.js';

const ahora = new Date(2026, 11, 23, 15).getTime();
const COMIDAS = `Date,Meal,Calories,Fat (g),Saturated Fat,Polyunsaturated Fat,Monounsaturated Fat,Trans Fat,Cholesterol,Sodium (mg),Potassium,Carbohydrates (g),Fiber,Sugar,Protein (g),Vitamin A,Vitamin C,Calcium,Iron,Note
2026-12-20,Breakfast,420.4,12.55,3,0,0,0,10,"1,250.0",0,55,6,9,24.1,0,0,0,0,"café, sin azúcar"
2026-12-20,Lunch,"1,100",40,10,0,0,0,0,900,0,120,,15,60,0,0,0,0,
2026-12-20,Pre-entreno,150,1,0,0,0,0,0,10,0,30,1,20,3,0,0,0,0,
2026-12-20,Dinner,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,
2026-13-45,Lunch,500,1,0,0,0,0,0,0,0,1,0,0,1,0,0,0,0,
2020-01-01,Lunch,500,1,0,0,0,0,0,0,0,1,0,0,1,0,0,0,0,
`;
const PESO = 'Date,Weight\r\n2026-12-01,165.3\r\n2026-12-08,164\r\n2026-12-09,\r\n';

function zip(archivos) {
  const partes = [], central = []; let lugar = 0;
  for (const [nombre, texto, metodo] of archivos) {
    const n = Buffer.from(nombre), crudo = Buffer.from(texto), d = metodo ? deflateRawSync(crudo) : crudo, a = Buffer.alloc(30), c = Buffer.alloc(46);
    a.writeUInt32LE(0x04034b50); a.writeUInt16LE(metodo, 8); a.writeUInt16LE(n.length, 26);
    c.writeUInt32LE(0x02014b50); c.writeUInt16LE(metodo, 10); c.writeUInt32LE(d.length, 20); c.writeUInt32LE(crudo.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(lugar, 42);
    partes.push(a, n, d); central.push(c, n); lugar += 30 + n.length + d.length;
  }
  const c = Buffer.concat(central), f = Buffer.alloc(22);
  f.writeUInt32LE(0x06054b50); f.writeUInt16LE(archivos.length, 8); f.writeUInt16LE(archivos.length, 10); f.writeUInt32LE(c.length, 12); f.writeUInt32LE(lugar, 16);
  return new Blob([...partes, c, f]);
}

test('comidas: totales por comida, miles con coma, vacíos sin inventar y filas malas fuera', () => {
  const { comidas, viejas } = leerMFP([COMIDAS], { ahora });
  assert.deepEqual(comidas.map((r) => r.comida), ['desayuno', 'almuerzo', 'merienda']);
  assert.deepEqual(comidas[0].items[0].v, [420, 24.1, 55, 12.6, 6, 9, 3, 1250]);
  assert.equal(comidas[0].nota, 'café, sin azúcar');
  assert.equal(comidas[1].items[0].v[0], 1100); assert.equal(comidas[1].items[0].v[4], null);
  assert.match(comidas[2].items[0].nombre, /^Pre-entreno/); assert.equal(viejas, 1);
  assert.equal(delDia({ ...estadoInicial(), comidas }, '2026-12-20').v[0], 1670);
});
test('peso: en kilos o en libras', () => {
  assert.deepEqual(leerMFP([PESO], { ahora }).pesos.map((p) => p.kg), [165.3, 164]);
  assert.deepEqual(leerMFP([PESO], { ahora, libras: true }).pesos.map((p) => p.kg), [74.98, 74.39]);
});
test('importar dos veces no repite, y un día ya anotado en Palanca no se suma dos veces', () => {
  const res = leerMFP([COMIDAS, PESO], { ahora, libras: true }), s = { ...estadoInicial(), comidas: [], peso: [] };
  const uno = nuevoDeMFP(s, res); assert.equal(uno.comidas.length, 3); assert.equal(uno.pesos.length, 2);
  const dos = nuevoDeMFP({ ...s, comidas: uno.comidas, peso: uno.pesos }, res); assert.deepEqual([dos.comidas.length, dos.pesos.length, dos.diasAnotados], [0, 0, 0]);
  assert.equal(nuevoDeMFP({ peso: [] }, res).comidas.length, 3); // quien nunca abrió Nutrición
  const mio = { id: 'x', t: ahora, dia: '2026-12-20', comida: 'cena', items: [{ v: [300] }] };
  const tres = nuevoDeMFP({ ...s, comidas: [mio] }, res); assert.deepEqual([tres.comidas.length, tres.diasAnotados], [0, 1]);
});
test('versión con alimentos: quedan juntos en su comida', () => {
  const { comidas } = leerMFP(['Date,Meal,Food,Calories,Protein (g)\n2026-12-20,Lunch,Arroz,200,4\n2026-12-20,Lunch,Pollo,300,50\n'], { ahora });
  assert.equal(comidas.length, 1); assert.deepEqual(comidas[0].items.map((i) => i.nombre), ['Arroz', 'Pollo']);
});
test('ZIP: saca los CSV, comprimidos o no, y deja lo demás', async () => {
  const t = await textosDe(zip([['a/Nutrition-Summary.csv', COMIDAS, 8], ['Measurement-Summary.csv', PESO, 0], ['leeme.txt', 'hola', 0]]));
  assert.deepEqual(t, [COMIDAS, PESO]); assert.deepEqual(await textosDe(new Blob([PESO])), [PESO]);
  await assert.rejects(textosDe(new Blob([Buffer.from([0x50, 0x4b, 3, 4, 0, 0])])));
});
test('otro archivo: lo dice', () => { for (const t of ['', 'hola', 'Date,Workout Name\n2026-01-01,x']) assert.throws(() => leerMFP([t], { ahora }), /no es de MyFitnessPal/); });
