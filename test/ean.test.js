import test from 'node:test';
import assert from 'node:assert/strict';
import { leerCodigo, validarCodigo } from '../public/logica/ean.js';

const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
const R = L.map((p) => [...p].map((b) => 1 - b).join(''));
const G = R.map((p) => [...p].reverse().join(''));
const PARIDAD = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];

function modulos(codigo) {
  const c = codigo.length === 12 ? '0' + codigo : codigo, d = [...c].map(Number);
  const trece = c.length === 13, izq = trece ? d.slice(1, 7) : d.slice(0, 4), der = trece ? d.slice(7) : d.slice(4);
  return '101' + izq.map((x, i) => (trece && PARIDAD[d[0]][i] === 'G' ? G : L)[x]).join('') + '01010' + der.map((x) => R[x]).join('') + '101';
}

let semilla = 7;
const azar = () => (semilla = (semilla * 48271) % 2147483647) / 2147483647;

// Dibuja el código centrado, con escala en pixeles por módulo, giro en grados, ruido y desenfoque
function dibujar(codigo, { ancho = 480, alto = 200, escala = 3, giro = 0, ruido = 0, borroso = 0, sombra = 0 } = {}) {
  const m = codigo ? modulos(codigo) : '', w = m.length * escala, a = (giro * Math.PI) / 180, cos = Math.cos(a), sin = Math.sin(a);
  let gris = new Float32Array(ancho * alto);
  for (let y = 0; y < alto; y++) for (let x = 0; x < ancho; x++) {
    let suma = 0;
    for (const dx of [0.125, 0.375, 0.625, 0.875]) {
      const px = x + dx - ancho / 2, py = y + 0.5 - alto / 2, u = px * cos + py * sin + w / 2, v = -px * sin + py * cos;
      suma += Math.abs(v) < alto * 0.35 && m[Math.floor(u / escala)] === '1' ? 30 : 225;
    }
    gris[y * ancho + x] = suma / 4 - (sombra * x) / ancho;
  }
  for (let k = 0; k < borroso; k++) {
    const otro = new Float32Array(gris.length);
    for (let y = 0; y < alto; y++) for (let x = 0; x < ancho; x++) {
      let s = 0;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) s += gris[Math.min(alto - 1, Math.max(0, y + j)) * ancho + Math.min(ancho - 1, Math.max(0, x + i))];
      otro[y * ancho + x] = s / 9;
    }
    gris = otro;
  }
  const p = new Uint8ClampedArray(ancho * alto * 4);
  gris.forEach((g, i) => { const v = g + (azar() - 0.5) * ruido; p.set([v, v, v, 255], i * 4); });
  return [p, ancho, alto];
}

// Gira la imagen 90 grados
function girar([p, ancho, alto]) {
  const q = new Uint8ClampedArray(p.length);
  for (let y = 0; y < alto; y++) for (let x = 0; x < ancho; x++) q.set(p.subarray((y * ancho + x) * 4, (y * ancho + x) * 4 + 4), (x * alto + (alto - 1 - y)) * 4);
  return [q, alto, ancho];
}

const conControl = (base) => base + ((10 - ([...base].reverse().reduce((s, d, i) => s + d * (i % 2 ? 1 : 3), 0) % 10)) % 10);
const CODIGOS = ['7702004003508', '5901234123457', conControl('036000291452'.slice(0, 11)), '96385074', conControl('7702189'), ...Array.from({ length: 20 }, () => conControl(String(Math.floor(azar() * 1e12)).padStart(12, '0')))];
const esperado = (c) => (c.length === 12 ? '0' + c : c);

test('dígito de control', () => {
  for (const c of ['7702004003508', '96385074', '036000291452', '4006381333931']) assert.ok(validarCodigo(c), c);
  for (const c of ['7702004003507', '96385075', '12345', '', null, 7702004003508, '77020040035o8']) assert.ok(!validarCodigo(c), String(c));
});

for (const [nombre, op] of Object.entries({
  limpio: {}, 'pequeño (2 px por módulo)': { escala: 2 }, grande: { ancho: 1280, alto: 400, escala: 9 }, 'escala no entera': { escala: 2.7 },
  'con ruido': { ruido: 70 }, desenfocado: { borroso: 1 }, 'muy desenfocado y grande': { ancho: 800, escala: 6, borroso: 2 }, 'con sombra': { sombra: 120 },
  'inclinado 4 grados': { giro: 4 }, 'inclinado al otro lado': { giro: -5 }, 'al revés': { giro: 180 }, 'ruido, desenfoque y giro': { ruido: 30, borroso: 1, giro: 2 },
})) {
  test(`lee: ${nombre}`, () => {
    for (const c of CODIGOS) assert.equal(leerCodigo(...dibujar(c, op)), esperado(c), c);
  });
}

test('girado 90 grados, en ambos sentidos', () => {
  for (const c of CODIGOS.slice(0, 8)) {
    const i = dibujar(c);
    assert.equal(leerCodigo(...girar(i)), esperado(c));
    assert.equal(leerCodigo(...girar(girar(girar(i)))), esperado(c));
  }
});

test('sin código no inventa nada', () => {
  for (let k = 0; k < 12; k++) {
    const p = new Uint8ClampedArray(320 * 120 * 4);
    for (let i = 0; i < p.length; i += 4) { const v = k % 2 ? (azar() < 0.5 ? 0 : 255) : azar() * 255; p.set([v, v, v, 255], i); }
    assert.equal(leerCodigo(p, 320, 120), null);
  }
  // Rayas de anchos al azar, iguales en toda la altura: la trampa más difícil
  for (let k = 0; k < 40; k++) {
    const p = new Uint8ClampedArray(480 * 40 * 4), linea = [];
    for (let v = 230; linea.length < 480; v = 255 - v) linea.push(...Array(3 * (1 + Math.floor(azar() * 4))).fill(v));
    for (let y = 0; y < 40; y++) for (let x = 0; x < 480; x++) p.set([linea[x], linea[x], linea[x], 255], (y * 480 + x) * 4);
    assert.equal(leerCodigo(p, 480, 40), null);
  }
  assert.equal(leerCodigo(...dibujar('', {})), null);
  // Dígito de control equivocado: no se acepta
  assert.equal(leerCodigo(...dibujar('7702004003507')), null);
  assert.equal(leerCodigo(null, 100, 100), null); assert.equal(leerCodigo(new Uint8ClampedArray(4), 100, 100), null);
});
