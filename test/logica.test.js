import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FAMILIAS, EJ, GIMNASIO, MUSCULOS } from '../public/datos/datos.js';
import { CATALOGO } from '../public/datos/catalogo.js';
import * as Logica from '../public/logica/logica.js';
import * as Plan from '../public/logica/plan.js';
import { buscar, porPalabras } from '../src/buscar.js';

const L = { ...Logica, ...Plan };

const DIA = 864e5;
const base = (perfil = {}, niveles = {}) => ({ ...L.estadoInicial(), perfil: { dias: 4, objetivo: 'fuerza', equipo: ['barra', 'paralelas', 'gimnasio'], molestias: [], ...perfil }, niveles: { flexion: 1, dominada: 3, fondo: 2, pino: 0, pierna: 1, core: 0, remo: 1, posterior: 0, ...niveles } });
const ses = (ej, rs, fecha = Date.now(), kg = null) => ({ fecha, nombre: 'x', min: 30, items: [{ ej, series: rs.map((r) => ({ r, kg, ok: true })) }] });

test('catálogo: ids únicos, rangos y músculos válidos', () => {
  const total = Object.values(FAMILIAS).reduce((n, f) => n + f.pasos.length, 0) + GIMNASIO.length + CATALOGO.length;
  assert.equal(Object.keys(EJ).length, total);
  for (const e of Object.values(EJ)) { assert.ok(e.min < e.max, e.id); for (const m of Object.keys(e.musculos)) assert.ok(MUSCULOS[m], `${e.id}: ${m}`); }
});
test('progresión: suma una repetición, sube al completar el rango y baja tras dos fallos', () => {
  const e = base();
  assert.equal(L.sugerir(e, 'dom').r, 5);
  e.sesiones = [ses('dom', [7, 7, 6])]; assert.equal(L.sugerir(e, 'dom').r, 7);
  e.sesiones = [ses('dom', [12, 12, 12])]; assert.equal(L.sugerir(e, 'dom').subir, true);
  assert.deepEqual(L.ascensos(e, e.sesiones[0].items), [{ fam: 'dominada', de: 3, a: 4 }]);
  assert.deepEqual(L.ascensos(e, ses('dom', [12, 12]).items), []);
  e.sesiones = [ses('dom', [3, 3, 2], 1), ses('dom', [3, 2, 2], 2)]; assert.equal(L.sugerir(e, 'dom').bajar, true);
});
test('pesas: sube 2,5 kg al completar el rango', () => {
  const e = base(); e.sesiones = [ses('banca', [10, 10, 10], 1, 60)];
  assert.deepEqual([L.sugerir(e, 'banca').kg, L.sugerir(e, 'banca').r], [62.5, 6]);
  e.sesiones = [ses('curl', [5, 5, 5], 1, 10), ses('curl', [5, 5, 5], 2, 10)];
  assert.equal(L.sugerir(e, 'curl').kg, 7.5);
});
test('plan: ningún día queda vacío ni repite ejercicios, con cualquier perfil', () => {
  for (const dias of [2, 3, 4, 5, 6]) for (const objetivo of ['fuerza', 'musculo', 'habilidades']) for (const n of [0, 2, 4]) for (const molestias of [[], ['muneca'], ['codo'], ['hombro'], ['lumbar'], ['rodilla']]) for (const equipo of [['barra', 'paralelas'], ['barra', 'paralelas', 'gimnasio']]) {
    const e = base({ dias, objetivo, molestias, equipo }, { flexion: n, dominada: n, fondo: n, pino: n, pierna: n, core: n, remo: n, posterior: n });
    for (const d of L.semana(e.perfil)) {
      const ids = L.entrenoDe(e, d).items.map((i) => i.ej);
      assert.ok(ids.length >= 2, `${d} ${dias} ${objetivo} ${molestias} ${equipo} -> ${ids}`);
      assert.equal(new Set(ids).size, ids.length);
      for (const id of ids) assert.ok(!EJ[id].carga.some((z) => molestias.includes(z)), `${id} con ${molestias}`);
    }
  }
});
test('recortar: siempre cabe en el tiempo pedido y sin límite no toca nada', () => {
  const items = L.proximo(base()).items;
  for (const m of [45, 25, 15]) assert.ok(L.minutos(L.recortar(items, m)) <= m);
  assert.deepEqual(L.recortar(items, 0), items);
});
test('racha: semanas cumplidas; la semana en curso no la rompe', () => {
  const mie = new Date(2026, 11, 23, 12).getTime();
  const s = [7, 9, 14, 16].map((d) => ses('dom', [5], mie - d * DIA));
  assert.equal(L.racha(s, 2, mie), 2);
  assert.equal(L.racha([...s, ses('dom', [5], mie), ses('dom', [5], mie - DIA)], 2, mie), 3);
  assert.equal(L.racha([], 2, mie), 0);
});
test('RAG: encuentra el apunte correcto solo con palabras', () => {
  const { trozos } = JSON.parse(readFileSync(new URL('../src/indice.json', import.meta.url)));
  assert.ok(trozos.length >= 45);
  assert.match(buscar(trozos, '¿Cuánta proteína necesito al día?')[0].titulo, /prote/i);
  assert.match(buscar(trozos, 'me duele el codo con las dominadas').slice(0, 3).map((t) => t.titulo).join(), /codo/i);
  assert.equal(porPalabras(trozos, 'zzzz').length, 0);
});
