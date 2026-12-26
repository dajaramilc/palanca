import test from 'node:test';
import assert from 'node:assert/strict';
import { EJ, EQUIPO_DE, FAMILIAS, LUGARES } from '../public/datos/datos.js';
import { CUADROS } from '../public/datos/maniqui.js';
import * as L from '../public/logica/logica.js';
import * as P from '../public/logica/plan.js';

const base = (perfil = {}) => ({ ...L.estadoInicial(), perfil: { modo: 'gym', sexo: 'h', dias: 4, experiencia: 1, objetivo: 'fuerza', lugar: 'gimnasio', lugares: structuredClone(EQUIPO_DE), equipo: EQUIPO_DE.gimnasio, molestias: [], metas: [], prioridad: [], ...perfil } });

test('gym: con 2 a 6 días, todo el plan es de pesas y cada ejercicio existe y tiene imagen', () => {
  for (let dias = 2; dias <= 6; dias++) for (const experiencia of [0, 2]) {
    const e = base({ dias, experiencia });
    for (const d of P.semana(e.perfil)) {
      const t = P.entrenoDe(e, d);
      assert.match(t.nombre, /^Gym: /); assert.ok(t.items.length >= 5, d);
      assert.equal(new Set(t.items.map((i) => i.ej)).size, t.items.length);
      for (const i of t.items) { assert.ok(!EJ[i.ej].fam, `${d}: ${i.ej} es de calistenia`); assert.ok(CUADROS[i.ej], i.ej); }
    }
  }
});
test('gym: los básicos llevan las series del objetivo y los complementos 3', () => {
  const t = P.entrenoDe(base({ dias: 3 }), 'gymTorsoA').items;
  assert.deepEqual([t[0].ej, t[0].series, t[0].descanso], ['banca', 4, 150]); assert.equal(t.at(-1).series, 3);
  assert.equal(P.entrenoDe(base({ experiencia: 0 }), 'gymTorsoA').items[0].ej, 'press-pecho-maquina');
});
test('gym: respeta equipo y molestias, y nunca queda vacío', () => {
  for (const equipo of [...Object.values(EQUIPO_DE), ['mancuernas'], ['gimnasio']]) for (const molestias of [[], ['hombro'], ['rodilla', 'lumbar'], ['codo']]) for (const dias of [3, 6]) {
    const e = base({ equipo, molestias, dias });
    for (const d of P.semana(e.perfil)) { const t = P.entrenoDe(e, d).items; assert.ok(t.length >= 2, `${d} ${equipo} ${molestias}`); for (const i of t) assert.ok(P.puede(e.perfil, EJ[i.ej]), i.ej); }
  }
});
test('gym: prioridad, semana suave y sesión cruzan igual que en calistenia', () => {
  const e = base({ prioridad: ['biceps'] }); assert.ok(P.entrenoDe(e, 'gymTorsoA').items.some((i) => i.prioridad === 'biceps'));
  e.plan.descarga = true; assert.ok(P.entrenoDe(e, 'gymTorsoA').items.every((i) => i.series <= 3));
  assert.ok(P.hoyDe(base({ duracion: 45 })).items.length >= 3);
});
test('modo: pasa al gimnasio si no hay pesas y vuelve al lugar de antes', () => {
  const { perfil } = base({ modo: 'calistenia', lugar: 'parque', equipo: ['barra'] });
  P.ponerModo(perfil, 'gym'); assert.equal(perfil.lugar, 'gimnasio'); assert.ok(perfil.equipo.includes('gimnasio'));
  P.ponerModo(perfil, 'calistenia'); assert.equal(perfil.lugar, 'parque'); assert.deepEqual(perfil.equipo, EQUIPO_DE.parque);
  assert.ok(perfil.lugar in LUGARES); assert.match(P.proximo({ ...base(), perfil }).nombre, /^(?!Gym)/);
});
test('calistenia en el gimnasio: usa lo que hay allá, pero nunca máquinas, poleas ni barra con discos', () => {
  const libres = ['rueda-abdominal', 'hiperextension', 'rodillas-silla'], maquina = (id) => EJ[id].equipo === 'gimnasio' && !libres.includes(id), vistos = new Set();
  for (const objetivo of ['fuerza', 'musculo', 'habilidades']) for (let dias = 2; dias <= 6; dias++) for (const nivel of [0, 2, 5]) for (const prioridad of [[], ['hombro', 'biceps'], ['gemelo', 'pecho']]) {
    const e = { ...base({ modo: 'calistenia', objetivo, dias, prioridad }), niveles: Object.fromEntries(['dominada', 'fondo', 'flexion', 'remo', 'pierna'].map((f) => [f, Math.min(nivel, FAMILIAS[f].pasos.length - 1)])) };
    for (const d of P.semana(e.perfil)) {
      const ids = P.entrenoDe(e, d).items.map((i) => i.ej); assert.equal(new Set(ids).size, ids.length);
      for (const id of ids) { vistos.add(id); assert.ok(!maquina(id), `${d}: ${id}`); }
      assert.ok(ids.filter((id) => !EJ[id].fam).length >= 1, `${d} sin complementos`);
      if (!nivel) assert.ok(!ids.some((id) => EJ[id].lastre && !EJ[id].fam), `${d}: lastre sin dominar la base`);
      if (nivel < 3) assert.ok(!ids.some((id) => ['dom-supina', 'dom-neutra', 'dom-ancha'].includes(id)), `${d}: dominadas antes de tiempo`);
    }
    assert.ok(P.disponibles(e, []).every((id) => !maquina(id)));
  }
  assert.ok(['dom-lastre', 'fondo-lastre', 'subida-cajon', 'rodillas-silla'].every((id) => vistos.has(id)), [...vistos].join(' '));
  assert.ok(P.alternativas(base({ modo: 'calistenia' }), 'dom').every((id) => !maquina(id)));
});
test('modo gym: desde casa con mancuernas también pasa al gimnasio', () => {
  const { perfil } = base({ modo: 'calistenia', lugar: 'casa', equipo: ['mancuernas'] });
  P.ponerModo(perfil, 'gym'); assert.equal(perfil.lugar, 'gimnasio'); P.ponerModo(perfil, 'calistenia'); assert.equal(perfil.lugar, 'casa');
});
