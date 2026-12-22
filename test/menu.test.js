import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { abrirTabla, calcularMeta, planInicial, sumar, valores, raices } from '../public/logica/nutricion.js';
import { planificar, cambiarItem, cuadrar, compras } from '../public/logica/menu.js';

const T = abrirTabla(JSON.parse(readFileSync(new URL('../public/datos/alimentos.json', import.meta.url))));
const AHORA = new Date(2026, 11, 22, 12).getTime();
const DIETAS = ['normal', 'proteina', 'baja-carbo', 'vegetariana', 'vegana'];
const PERSONAS = [
  [{ sexo: 'm', altura: 160, nacimiento: 1996 }, 58, { objetivo: 'bajar', actividad: 1 }],
  [{ sexo: 'h', altura: 175, nacimiento: 1998 }, 72, { objetivo: 'mantener', actividad: 2 }],
  [{ sexo: 'h', altura: 185, nacimiento: 2000 }, 85, { objetivo: 'subir', actividad: 3 }],
];
const planDe = (perfil, p, dieta) => ({ ...planInicial(perfil), proteina: null, ...p, dieta });
const total = (menu) => sumar(menu.flatMap((c) => c.items.map((i) => ({ v: valores(T.por.get(i.id), i.g), g: i.g })))).v;
const de = (menu) => menu.flatMap((c) => c.items.map((i) => T.por.get(i.id)));

function revisar(menu, dieta) {
  for (const a of de(menu)) {
    if (dieta === 'vegetariana' || dieta === 'vegana') assert.ok(a.grupo !== 'carnes' && a.grupo !== 'pescado' && !/pollo|carne desmechada|atún/i.test(a.nombre), `${dieta}: ${a.id}`);
    if (dieta === 'vegana') assert.ok(a.grupo !== 'huevos' && a.grupo !== 'lacteos' && !/whey|queso|huevo|café con leche/i.test(a.nombre), `${dieta}: ${a.id}`);
  }
  for (const c of menu) for (const i of c.items) {
    assert.ok(i.g > 0 && i.g <= 600, `${i.id} ${i.g}`);
    if (/^huevo-(cocido|revuelto)$|^arepa-(blanca|amarilla)$|^pan-integral|^tortilla-de/.test(i.id)) {
      const u = T.por.get(i.id).porciones[0][1];
      assert.equal(i.g % u, 0, `${i.id} ${i.g}`);
    } else assert.equal(i.g % 5, 0, `${i.id} ${i.g}`);
  }
}

test('30 semillas, 3 metas y 5 dietas: el menú llega a la meta', () => {
  const informe = [];
  let dentro = 0, dias = 0;
  for (const dieta of DIETAS) for (const [perfil, kg, p] of PERSONAS) {
    const plan = planDe(perfil, p, dieta), meta = calcularMeta({ perfil, kg, plan, ahora: AHORA });
    let bien = 0;
    for (let semilla = 0; semilla < 30; semilla++) {
      const menu = planificar(T, { meta, plan, dia: '2026-12-23', semilla });
      revisar(menu, dieta);
      assert.equal(menu.length, 4); assert.ok(menu.every((c) => c.items.length), `${dieta} ${meta.kcal} ${semilla}`);
      const v = total(menu);
      if (Math.abs(v[0] / meta.kcal - 1) <= 0.05 && ['p', 'c', 'g'].every((k, i) => Math.abs(v[i + 1] / meta[k] - 1) <= 0.1)) bien++;
    }
    dentro += bien; dias += 30;
    informe.push(`${dieta} ${meta.kcal} kcal ${meta.p}/${meta.c}/${meta.g}: ${bien}/30`);
  }
  console.log(`${informe.join('\n')}\nTotal dentro: ${dentro}/${dias} (${((100 * dentro) / dias).toFixed(1)} %)`);
  assert.ok(dentro / dias >= 0.9, informe.join('\n'));
});

const [perfil, kg, p] = PERSONAS[1];
const plan = planDe(perfil, p, 'normal'), meta = calcularMeta({ perfil, kg, plan, ahora: AHORA });

test('determinista, varía con la semilla y respeta lo que se evita', () => {
  const o = { meta, plan, dia: '2026-12-23', semilla: 4 };
  assert.deepEqual(planificar(T, o), planificar(T, o));
  assert.notDeepEqual(planificar(T, o), planificar(T, { ...o, semilla: 5 }));
  assert.notDeepEqual(planificar(T, o), planificar(T, { ...o, dia: '2026-12-24' }));
  const evita = ['mariscos', 'lácteos', 'huevo', 'arroz blanco'];
  for (let semilla = 0; semilla < 20; semilla++)
    for (const a of de(planificar(T, { ...o, semilla, plan: { ...plan, evita } }))) {
      assert.ok(!['pescado', 'lacteos', 'huevos'].includes(a.grupo), a.id);
      const r = raices(`${a.nombre} ${a.otros}`);
      assert.ok(!r.includes('huevo') && !(r.includes('arroz'.replace('z', 'c')) && r.includes('blanco')), a.id);
    }
});

test('comidas fijas, sin meta y tabla vacía', () => {
  const fijas = [{ comida: 'almuerzo', items: [{ id: 'bandeja-paisa', g: 500 }] }];
  const menu = planificar(T, { meta, plan, dia: 'x', fijas });
  assert.deepEqual(menu[1], { comida: 'almuerzo', items: fijas[0].items, fija: true });
  assert.ok(menu.filter((c) => !c.fija).length === 3);
  assert.ok(total(menu)[0] < meta.kcal * 1.15);
  assert.deepEqual(planificar(T, { plan }), []);
  assert.deepEqual(planificar(abrirTabla(null), { meta, plan }), []);
  assert.doesNotThrow(() => planificar(T, { meta: { kcal: 300 }, plan }));
  assert.doesNotThrow(() => planificar(T, { meta: { kcal: 9000, p: 400, c: 900, g: 300 }, plan }));
});

test('cambiar un alimento vuelve a cuadrar solo esa comida', () => {
  const menu = planificar(T, { meta, plan, dia: '2026-12-23', semilla: 1 });
  const nuevo = cambiarItem(T, menu, 'almuerzo', 0, 0, plan);
  assert.notEqual(nuevo[1].items[0].id, menu[1].items[0].id);
  for (const i of [0, 2, 3]) assert.equal(nuevo[i], menu[i]);
  assert.ok(Math.abs(total([nuevo[1]])[0] / total([menu[1]])[0] - 1) < 0.15);
  assert.notEqual(cambiarItem(T, menu, 'almuerzo', 0, 1, plan)[1].items[0].id, nuevo[1].items[0].id);
  const vegano = planificar(T, { meta, plan: { ...plan, dieta: 'vegana' }, semilla: 2 });
  for (let s = 0; s < 8; s++) revisar(cambiarItem(T, vegano, 'cena', 0, s), 'vegana');
  assert.equal(cambiarItem(T, menu, 'no', 0), menu); assert.equal(cambiarItem(T, menu, 'cena', 99), menu);
});

test('cuadrar las ideas y lista de compras', () => {
  const r = cuadrar(T, [{ id: 'huevo-revuelto', g: 50 }, { id: 'arroz-blanco-cocido', g: 50 }, { id: 'aguacate', g: 50 }, { id: 'no-existe', g: 7 }], { kcal: 600, p: 30, c: 60, g: 27 });
  assert.equal(r[3].g, 7); assert.equal(r[0].g % 61, 0);
  assert.ok(Math.abs(total([{ items: r.slice(0, 3) }])[0] - 600) < 60, `${total([{ items: r.slice(0, 3) }])[0]}`);
  assert.deepEqual(cuadrar(T, [], {}), []);
  const menus = { a: [{ comida: 'x', items: [{ id: 'huevo-cocido', g: 150 }, { id: 'arroz-blanco-cocido', g: 600 }, { id: 'agua', g: 250 }, { id: 'leche-entera', g: 700 }] }], b: [{ comida: 'x', items: [{ id: 'huevo-cocido', g: 150 }, { id: 'leche-entera', g: 500 }, { id: 'arepa-blanca', g: 160 }] }] };
  const c = compras(T, menus), m = Object.fromEntries(c.flatMap((g) => g.items).map((i) => [i.id, i.medida]));
  assert.deepEqual(m, { 'huevo-cocido': '6 huevos', 'arroz-blanco-cocido': '210 g en seco', 'leche-entera': '1,2 L', 'arepa-blanca': '2 arepas' });
  assert.ok(c.every((g) => g.nombre && g.items.length));
  assert.deepEqual(compras(T, {}), []); assert.deepEqual(compras(T, undefined), []);
});
