import test from 'node:test';
import assert from 'node:assert/strict';
import { revisar, medir, comparar, resumen, margen, movido, edadDe, CIFRAS } from '../public/logica/escaneo.js';

const W = 600, H = 1200;
// Persona de frente hecha a mano, en píxeles. Su izquierda (11, 13, 15) queda a la derecha de la foto
const FRENTE = {
  0: [300, 170], 1: [308, 158], 2: [314, 158], 3: [320, 158], 4: [292, 158], 5: [286, 158], 6: [280, 158], 7: [330, 165], 8: [270, 165], 9: [310, 188], 10: [290, 188],
  11: [380, 260], 12: [220, 260], 13: [405, 410], 14: [195, 410], 15: [440, 550], 16: [160, 550], 17: [436, 580], 18: [164, 580], 19: [438, 590], 20: [162, 590], 21: [425, 575], 22: [175, 575],
  23: [340, 580], 24: [260, 580], 25: [338, 820], 26: [262, 820], 27: [336, 1050], 28: [264, 1050], 29: [334, 1075], 30: [266, 1075], 31: [346, 1095], 32: [254, 1095],
};
const puntos = (cambios = {}, base = FRENTE) => Array.from({ length: 33 }, (_, i) => { const [x, y, v = 0.98] = cambios[i] || base[i]; return [x / W, y / H, v]; });
const mover = (f) => puntos(Object.fromEntries(Object.entries(FRENTE).map(([i, q]) => [i, f(q)])));

// Silueta: tronco que se angosta en la cintura y brazos aparte. Medios anchos por altura
function silueta({ hombros = 100, cintura = 60, cadera = 75, derecha = 0 } = {}) {
  const d = new Uint8Array(W * H), tramos = [[240, hombros], [320, hombros], [450, cintura], [560, cadera], [640, cadera]];
  for (let y = 240; y < 640; y++) {
    let i = 1; while (tramos[i][0] < y) i++;
    const [y0, a] = tramos[i - 1], [y1, b] = tramos[i], medio = a + ((b - a) * (y - y0)) / (y1 - y0);
    for (let x = Math.round(300 - medio); x < Math.round(300 + medio + derecha); x++) d[y * W + x] = 255;
  }
  return { d, w: W, h: H };
}
const toma = (cambios, forma) => ({ p: puntos(cambios), mascara: silueta(forma), w: W, h: H });

const PERFIL = { ...FRENTE, 0: [345, 175], 7: [312, 170], 8: [305, 170, 0.2], 11: [300, 262], 12: [306, 262, 0.4], 13: [305, 410], 15: [310, 550], 23: [300, 580], 24: [304, 580, 0.4], 25: [302, 820], 26: [302, 820], 27: [300, 1050], 28: [300, 1050] };

test('persona simétrica de frente: la pose sirve y las medidas salen de la silueta', () => {
  assert.deepEqual(revisar(puntos(), 'frente', W, H), { ok: true, pide: 'quieto', texto: 'Quieto así' });
  const m = medir({ frente: toma() });
  assert.equal(m.simetria, 100);
  assert.ok(Math.abs(m.hombroCintura - 200 / 120) < 0.05, `hombros sobre cintura ${m.hombroCintura}`);
  assert.ok(Math.abs(m.hombroCadera - 200 / 150) < 0.04, `hombros sobre cadera ${m.hombroCadera}`);
  assert.ok(Math.abs(m.cinturaCadera - 0.8) < 0.03);
  assert.equal(m.hombros, 0);
  assert.equal(m.cadera, 0);
  assert.equal(m.cabeza, null);
  assert.ok(m.piernaTorso > 1.3 && m.piernaTorso < 1.6);
  assert.ok(m.calidad > 0.9);
  assert.ok(m.lineas.cintura[0] < 0.5 && m.lineas.cintura[2] > 0.5);
  assert.equal(m.lineas.aspecto, 0.5);
});

test('los brazos pegados al tronco no ensanchan la cintura', () => {
  const forma = silueta(), brazos = { 13: [378, 410], 14: [222, 410], 15: [382, 550], 16: [218, 550] };
  for (let y = 320; y < 600; y++) for (let x = 200; x < 400; x++) forma.d[y * W + x] = 255; // todo fundido
  const m = medir({ frente: { p: puntos(brazos), mascara: forma, w: W, h: H } });
  assert.ok(m.hombroCintura > 1.5, `la cintura se corta antes del brazo: ${m.hombroCintura}`);
  assert.ok(m.calidad <= 0.85);
});

test('hombro caído: dice cuál está más alto y baja la simetría', () => {
  const m = medir({ frente: toma({ 11: [380, 240] }) }); // el izquierdo, más alto
  assert.ok(m.hombros > 5 && m.hombros < 9);
  assert.ok(m.simetria < 100);
  assert.ok(m.lados.find((l) => l.nombre === 'Altura de los hombros').d > 10);
  const otra = medir({ frente: toma({}, { derecha: 14 }) });
  assert.ok(otra.lados.find((l) => l.nombre === 'Ancho de la cintura').d > 5);
});

test('un brazo doblado hacia la cámara no cuenta como asimetría', () => {
  const m = medir({ frente: toma({ 15: [412, 440] }) });
  assert.equal(m.lados.some((l) => l.nombre === 'Largo del antebrazo'), false);
  assert.equal(m.simetria, 100);
});

test('de perfil: pide ponerse de lado y mide cabeza y tronco', () => {
  assert.equal(revisar(puntos(), 'perfil', W, H).pide, 'lado');
  assert.equal(revisar(puntos({}, PERFIL), 'perfil', W, H).ok, true);
  assert.equal(revisar(puntos({}, PERFIL), 'frente', W, H).pide, 'frente');
  assert.equal(revisar(puntos({}, PERFIL), 'espalda', W, H).pide, 'espaldas');
  const m = medir({ frente: toma(), perfil: { p: puntos({}, PERFIL), mascara: null, w: W, h: H } });
  assert.ok(m.cabeza > 5 && m.cabeza < 10, `cabeza ${m.cabeza}`);
  assert.equal(m.tronco, 0);
  // Mirando al otro lado, adelante sigue siendo adelante
  const espejo = puntos(Object.fromEntries(Object.entries(PERFIL).map(([i, [x, y, v]]) => [i, [600 - x, y, v]])));
  assert.equal(medir({ frente: toma(), perfil: { p: espejo, w: W, h: H } }).cabeza, m.cabeza);
});

test('cortada, lejos, cerca, corrida y brazos: dice qué corregir', () => {
  const pide = (p) => revisar(p, 'frente', W, H).pide;
  assert.equal(pide(mover(([x, y]) => [x, y + 200])), 'bajar'); // los pies se salen y arriba sobra
  assert.equal(pide(mover(([x, y]) => [x, y - 120])), 'subir'); // la cabeza se sale y abajo sobra
  assert.equal(pide(mover(([x, y]) => [x, (y - 600) * 1.3 + 600])), 'cerca');
  assert.equal(pide(mover(([x, y]) => [(x - 300) * 0.5 + 300, (y - 600) * 0.5 + 600])), 'lejos');
  assert.equal(pide(mover(([x, y]) => [x + 200, y])), 'centro');
  assert.equal(pide(puntos({ 27: [336, 1050, 0.1], 28: [264, 1050, 0.1] })), 'cerca');
  assert.equal(pide(puntos({ 15: [382, 550], 16: [218, 550] })), 'brazos');
  assert.equal(pide(puntos({ 15: [590, 290], 16: [10, 290] })), 'brazosBajos');
});

test('nadie: ni pose ni medida', () => {
  assert.equal(revisar(null).pide, 'nadie');
  assert.equal(revisar(puntos(Object.fromEntries(Object.entries(FRENTE).map(([i, [x, y]]) => [i, [x, y, 0.05]]))), 'frente', W, H).pide, 'nadie');
  assert.equal(medir({}), null);
  assert.equal(medir({ frente: { p: null, w: W, h: H } }), null);
});

test('sin silueta no inventa anchos', () => {
  const m = medir({ frente: { p: puntos(), mascara: null, w: W, h: H } });
  assert.equal(m.hombroCintura, null);
  assert.equal(m.lineas.cintura, undefined);
  assert.ok(m.calidad <= 0.5);
});

test('quieto quiere decir que el tronco no cambió de sitio', () => {
  assert.equal(movido(puntos(), puntos()), false);
  assert.equal(movido(puntos(), mover(([x, y]) => [x + 40, y])), true);
  assert.equal(movido(null, puntos()), true);
});

test('comparar solo llama cambio a lo que supera el margen', () => {
  const uno = { peso: 72, medida: { simetria: 92, hombroCintura: 1.4, hombros: 1, calidad: 0.9 }, ia: { total: 60, grupos: { pecho: 58, piernas: null } } };
  const dos = { peso: 72.3, medida: { simetria: 94, hombroCintura: 1.5, hombros: 1.2, calidad: 0.9 }, ia: { total: 68, grupos: { pecho: 60, piernas: 70 } } };
  const f = Object.fromEntries(comparar(uno, dos).map((x) => [x.clave, x]));
  assert.equal(f.simetria.cambio, false);
  assert.equal(f.hombroCintura.cambio, true);
  assert.equal(f.hombroCintura.dif, 0.1);
  assert.equal(f.total.cambio, true);
  assert.equal(f['ia-pecho'].cambio, false);
  assert.equal(f['ia-piernas'], undefined);
  assert.equal(f.peso.cambio, false);
  assert.equal(comparar(uno, dos, false).some((x) => x.clave === 'total'), false);
  assert.ok(margen('hombroCintura', { calidad: 0.5 }) > CIFRAS.hombroCintura[1]);
});

test('el resumen son dos frases con cifras', () => {
  const m = { simetria: 94, hombroCintura: 1.45, cinturaCadera: 0.81, hombros: -1.2 };
  for (const [ia, puntajes] of [[null, true], [{ total: 64, mejorar: [{ grupo: 'piernas' }] }, true], [{ total: 64, mejorar: [{ grupo: 'piernas' }] }, false], [{ total: 64, mejorar: [] }, true]]) {
    const r = resumen(m, 72.4, ia, puntajes);
    assert.equal(r.split(/\.(?: |$)/).filter(Boolean).length, 2, r);
    assert.match(r, /94 de 100/);
  }
  assert.doesNotMatch(resumen(m, 72, { total: 64, mejorar: [] }, false), /64/);
});

test('la edad sale del año de nacimiento', () => {
  const hoy = new Date(2026, 5, 1).getTime();
  assert.equal(edadDe(2006, hoy), 20);
  assert.equal(edadDe('2009', hoy), 17);
  assert.equal(edadDe(undefined, hoy), null);
  assert.equal(edadDe('', hoy), null);
});
