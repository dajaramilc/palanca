import test from 'node:test';
import assert from 'node:assert/strict';
import { EJ, FAMILIAS, GIMNASIO, MUSCULOS, ZONAS, necesita } from '../public/datos/datos.js';
import { CATALOGO } from '../public/datos/catalogo.js';
import { PROGRAMAS, RETOS } from '../public/datos/programas.js';

const TIPOS = ['empuje', 'tiron', 'pierna', 'core', 'movilidad', 'cardio'];
const POSES = ['flexion', 'pica', 'dominada', 'remo', 'fondo', 'pino', 'front', 'planche', 'muscleup', 'pistol', 'puente', 'lsit', 'nordico', 'sentadilla', 'zancada', 'bisagra', 'banca', 'militar', 'curl', 'lateral', 'remo-inclinado', 'jalon', 'sentado', 'plancha', 'lado', 'abdomen', 'colgado', 'gemelo', 'cuadrupedia', 'estirar', 'salto', 'correr', 'back', 'bandera', 'dragon'];
const EQUIPOS = [null, 'barra', 'paralelas', 'anillas', 'bandas', 'mancuernas', 'banco', 'gimnasio'];
const PROPIOS = new Set([...Object.values(FAMILIAS).flatMap((f) => f.pasos.map((x) => x[0])), ...GIMNASIO.map((g) => g[0])]);
const porId = Object.fromEntries(CATALOGO.map((e) => [e.id, e]));
const texto = (t, max, donde) => assert.ok(typeof t === 'string' && t.length > 0 && t.length <= max, `${donde}: texto vacío o de más de ${max}`);

test('catálogo: ids únicos, con formato y sin chocar con datos.js', () => {
  assert.equal(Object.keys(porId).length, CATALOGO.length);
  assert.ok(CATALOGO.length >= 160);
  for (const e of CATALOGO) {
    assert.match(e.id, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    assert.ok(!PROPIOS.has(e.id), `${e.id} ya está en datos.js`);
  }
});

test('catálogo: claves, textos, rangos, ref y nivel', () => {
  for (const e of CATALOGO) {
    texto(e.nombre, 60, e.id);
    texto(e.en, 90, e.id);
    texto(e.tecnica, 120, `${e.id} técnica`);
    texto(e.error, 60, `${e.id} error`);
    assert.ok(TIPOS.includes(e.tipo), `${e.id} tipo`);
    assert.ok(POSES.includes(e.pose), `${e.id} pose`);
    assert.ok(EQUIPOS.includes(e.equipo), `${e.id} equipo`);
    assert.ok(['r', 's'].includes(e.unidad), `${e.id} unidad`);
    assert.ok(e.min > 0 && e.min < e.max, `${e.id} min/max`);
    const m = Object.entries(e.musculos);
    assert.ok(m.every(([k, v]) => k in MUSCULOS && v >= 0.2 && v <= 1), `${e.id} músculos`);
    assert.ok(m.some(([, v]) => v === 1), `${e.id} sin músculo principal`);
    assert.ok(e.carga.every((z) => z in ZONAS), `${e.id} carga`);
    assert.equal(typeof e.kg, 'boolean', `${e.id} kg`);
    if (e.kg) assert.ok(e.ref > 0 && e.ref < 4, `${e.id} ref`);
    else assert.equal(e.ref, undefined, `${e.id} ref sin kg`);
    if (!e.kg && ['empuje', 'tiron', 'pierna', 'core'].includes(e.tipo)) {
      const [a, b] = e.nivel;
      assert.ok(a >= 0 && a < b && b <= 100, `${e.id} nivel`);
    } else assert.equal(e.nivel, undefined, `${e.id} nivel de más`);
  }
});

test('programas: ejercicios, equipo y minutos', () => {
  assert.equal(PROGRAMAS.length, 18);
  assert.equal(new Set(PROGRAMAS.map((p) => p.id)).size, PROGRAMAS.length);
  for (const p of PROGRAMAS) {
    for (const k of ['id', 'nombre', 'para', 'como']) texto(p[k], 160, `${p.id} ${k}`);
    assert.ok(['Principiante', 'Intermedio', 'Avanzado'].includes(p.nivel), p.id);
    assert.ok(['fuerza', 'musculo', 'habilidades', 'salud'].includes(p.meta), p.id);
    assert.ok(p.equipo.every((q) => EQUIPOS.includes(q) && q), `${p.id} equipo`);
    assert.ok(p.semanas > 0 && p.dias > 0 && p.sesiones.length > 0 && p.sesiones.length <= p.dias, p.id);
    for (const s of p.sesiones) {
      const donde = `${p.id} / ${s.nombre}`;
      let segundos = 0;
      for (const [ej, series, min, max, descanso] of s.items) {
        let pide;
        if (ej.startsWith('@')) {
          const fam = ej.slice(1);
          assert.ok(FAMILIAS[fam], `${donde}: ${ej}`);
          assert.ok(min === null && max === null, `${donde}: ${ej} lleva null`);
          pide = necesita(EJ[FAMILIAS[fam].pasos[0][0]]);
        } else {
          assert.ok(EJ[ej] || porId[ej], `${donde}: no existe ${ej}`);
          assert.ok(min > 0 && min < max, `${donde}: ${ej} min/max`);
          pide = necesita(EJ[ej]);
        }
        if (pide) assert.ok(pide.some((q) => p.equipo.includes(q)), `${donde}: ${ej} pide ${pide}`);
        assert.ok(series > 0 && descanso >= 0, donde);
        segundos += series * (40 + descanso);
      }
      const min = segundos / 60;
      assert.ok(Math.abs(min - p.minutos) <= p.minutos * 0.2, `${donde}: ${min.toFixed(1)} min frente a ${p.minutos}`);
    }
  }
});

test('retos: 6, de 21 días y con ejercicios que existen', () => {
  assert.equal(RETOS.length, 6);
  assert.equal(new Set(RETOS.map((r) => r.id)).size, 6);
  for (const r of RETOS) {
    texto(r.nombre, 60, r.id);
    texto(r.para, 160, r.id);
    const e = EJ[r.ej] || porId[r.ej];
    assert.ok(e, `${r.id}: no existe ${r.ej}`);
    assert.equal(r.unidad, e.unidad, r.id);
    assert.equal(r.metas.length, 21, r.id);
    assert.ok(r.metas.every((m) => Number.isInteger(m) && m > 0), r.id);
    assert.ok(r.metas[20] > r.metas[0], r.id);
  }
});
