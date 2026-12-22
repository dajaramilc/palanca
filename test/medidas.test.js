import test from 'node:test';
import assert from 'node:assert/strict';
import { DIA, recuperacion } from '../public/logica/logica.js';
import { lectura, grasaCinta, ffmi, mifflin, composicion, tendencia, ritmo, meta, curvaPeso, cambioMedidas, cambiosEscaneo, horasPara } from '../public/logica/medidas.js';

const cerca = (v, esperado) => assert.ok(Number.isFinite(v) && Math.abs(v - esperado) < 0.00001, String(v));

test('hombre, 30 años, 80 kg y 180 cm. Diferencia de 45 cm, 17,7165 pulgadas', () => {
  const m = { cintura: 85, cuello: 40, hombros: 119 };
  cerca(grasaCinta('h', 180, m), 14.526477);
  cerca(ffmi(68.378818, 180), 21.104574);
  assert.equal(mifflin('h', 80, 180, 30), 1780);
  const c = composicion({ perfil: { sexo: 'h', altura: 180, nacimiento: 1996 }, peso: [{ kg: 78 }, { kg: 80 }], medidas: [m] }, 2026);
  cerca(c.magra[0], 68.378818);
  cerca(c.magra[1][0], 65.178818);
  cerca(c.ffmi[0], 21.104574);
  cerca(c.cintura[0], 0.472222);
  assert.equal(c.hombros[0], 1.4);
  assert.deepEqual(c.basal, [1780, [1760, 1780]]);
  assert.deepEqual(c.proteina, [128, 176]);
});

test('mujer, 40 años, 62 kg y 165 cm. Diferencia de 140 cm, 55,1181 pulgadas', () => {
  cerca(grasaCinta('m', 165, { cintura: 75, cadera: 98, cuello: 33 }), 28.734015);
  cerca(ffmi(44.184911, 165), 17.174536);
  assert.equal(mifflin('m', 62, 165, 40), 1290.25);
});

test('no supone sexo, peso ni medidas que faltan y descarta valores imposibles', () => {
  const m = { cintura: 83, cuello: 34 };
  for (const s of ['m', '?']) assert.equal(grasaCinta(s, 165, m), null);
  for (const x of [0, -5, null, NaN, Infinity, 900]) {
    assert.equal(grasaCinta('h', x, m), null);
    assert.equal(ffmi(x, 178), null);
    assert.equal(mifflin('m', 70, 165, x), null);
    assert.equal(tendencia([{ t: 0, kg: x }]), null);
  }
  assert.equal(grasaCinta('h', 180, { cintura: 38, cuello: 38 }), null);
  assert.equal(grasaCinta('h', 180, { cintura: 40, cuello: 38 }), null);
  assert.equal(mifflin('x', 70, 170, 33), null);
  const c = composicion({ perfil: { sexo: 'h', altura: 180 }, peso: [], medidas: [m] }, 2026);
  assert.ok(c.grasa[0] > 0);
  for (const k of ['magra', 'ffmi', 'basal', 'proteina', 'hombros']) assert.equal(c[k][0], null);
});

test('lecturas decimales con coma o punto', () => {
  assert.equal(lectura(' 37,5 '), 37.5);
  assert.equal(lectura('73.25', true), 73.25);
  for (const v of ['', '1,2,3', '0', '12 kg', '-5', 'NaN', '1e3', '999']) assert.equal(lectura(v), null);
});

test('media exponencial y ritmo con pesajes espaciados. Solo proyecta metas en la dirección del cambio', () => {
  const p = [{ t: 0, kg: 80 }, { t: 7 * DIA, kg: 78 }, { t: 21 * DIA, kg: 75 }];
  assert.deepEqual(tendencia(p).map((x) => x.v), [80, 79, 76]);
  cerca(ritmo(p), -4 / 3);
  assert.equal(meta(p, 71), 42 * DIA);
  assert.equal(meta(p, 75), null);
  assert.equal(meta(p, 79), null);
  assert.equal(meta(p, -1), null);
  assert.equal(meta([{ t: 0, kg: 70 }, { t: 7 * DIA, kg: 72 }], 73), 14 * DIA);
  for (const s of [[], p.slice(0, 1), [p[0], p[0]], p.toReversed()]) assert.equal(ritmo(s), null);
  assert.equal(meta([{ t: 0, kg: 75 }, { t: DIA, kg: 75 }], 72), null);
});

test('el rango del gráfico respeta el fin del mes y conserva el suavizado', () => {
  const p = [27, 28].map((d) => ({ t: +new Date(2026, 1, d), kg: 100 - d }));
  assert.deepEqual(curvaPeso(p, 1, +new Date(2026, 2, 31)), tendencia(p).slice(1));
  assert.deepEqual(curvaPeso(p, 3, +new Date(2026, 2, 31)), tendencia(p));
});

test('compara cada medida solo con las tomas que la incluyen', () => {
  const m = [{ brazo: 31 }, { brazo: 32.3 }, { pecho: 93 }, { brazo: 32.1, muslo: 54 }];
  assert.deepEqual(cambioMedidas(m), { brazo: { anterior: -0.2, primera: 1.1 }, muslo: { anterior: null, primera: null } });
  for (const s of [[], [{}], [{ cuello: -1 }]]) assert.equal(cambioMedidas(s), null);
});

test('los escaneos solo comparan datos comunes y respetan la preferencia de puntaje', () => {
  const a = { peso: 70, medida: { hombroCintura: 1.4 }, ia: { total: 70 } };
  const b = { peso: 70, medida: { hombroCintura: 1.42, simetria: 93 }, ia: { total: 72 } };
  assert.deepEqual(cambiosEscaneo([a], true), {});
  assert.deepEqual(cambiosEscaneo([a, b], false), { peso: 0, hombros: 0.02 });
  assert.deepEqual(cambiosEscaneo([a, b], true), { peso: 0, hombros: 0.02, total: 2 });
  assert.deepEqual(cambiosEscaneo([b, { medida: null, ia: null }], true), {});
});

test('primera hora entera que alcanza el 90 % según la curva real', () => {
  const s = { sesiones: [{ fecha: 0, items: [{ ej: 'flex', series: [{ r: 10, ok: true }, { r: 10, ok: true }] }] }] };
  const r = (h) => recuperacion(s, h * 36e5).pecho, horas = horasPara(r(0), 0.9);
  assert.ok(horas > 0 && r(horas) >= 0.9 && r(horas - 1) < 0.9);
  assert.equal(horasPara(0), 60);
  assert.equal(horasPara(0.9), 0);
  assert.equal(horasPara(1), 0);
  for (const v of [-1, 1.1, null, NaN]) assert.equal(horasPara(v), null);
  assert.equal(horasPara(0.5, 1), null);
});
