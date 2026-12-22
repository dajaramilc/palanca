// Emblemas de rango: escudo facetado que gana púas, corona y alas a medida que subes.
// Cada emblema es una lista de capas { d, c, g } (trazo SVG, color, grupo): sirve igual para SVG y para lienzo.
const TINTA = '#17112e', LUZ = [-0.5, -0.86];
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mezcla = (a, b, v) => { const x = rgb(a), y = rgb(b); return `#${x.map((n, i) => Math.round(n + (y[i] - n) * v).toString(16).padStart(2, '0')).join('')}`; };
// v de -1 (sombra) a 1 (luz plena)
const luz = (c, v) => (v >= 0 ? mezcla(c, '#ffffff', v * 0.72) : mezcla(c, TINTA, -v * 0.72));
const trazo = (ps) => `M${ps.map(([x, y]) => `${+x.toFixed(1)} ${+y.toFixed(1)}`).join('L')}Z`;
const espejo = (ps) => ps.map(([x, y]) => [200 - x, y]);
const escala = (ps, k, [cx, cy]) => ps.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k]);

// Material, núcleo y piezas de cada rango, en el orden de RANGOS
const HECHOS = [
  { m: '#b39c8d', n: '#e9dace', forma: 0 },
  { m: '#c9cade', n: '#a58bf0', forma: 0, marco: '#8f8bb0' },
  { m: '#8d5a40', n: '#e0a07c', forma: 1, puas: 1 },
  { m: '#c65f3d', n: '#ffb59c', forma: 1, puas: 2 },
  { m: '#50526b', n: '#f2647a', forma: 2, puas: 2, corona: 1 },
  { m: '#8b9cba', n: '#8fc4ff', forma: 2, alas: 2, corona: 1 },
  { m: '#357a96', n: '#3fe0bd', forma: 3, alas: 3, corona: 3 },
  { m: '#4cc3e0', n: '#ffffff', forma: 3, alas: 4, corona: 3, marco: '#2b5fae' },
  { m: '#6b2fd9', n: '#36e6c0', forma: 4, alas: 5, corona: 5, marco: '#2c0f78' },
];
// Mitad izquierda de cada escudo, de arriba al centro hasta la punta de abajo
const FORMAS = [
  [[100, 34], [58, 44], [42, 76], [48, 122], [72, 152], [100, 168]],
  [[100, 30], [82, 40], [50, 36], [40, 76], [50, 124], [100, 172]],
  [[100, 36], [80, 46], [50, 34], [44, 64], [34, 86], [52, 130], [100, 178]],
  [[100, 40], [82, 50], [56, 38], [50, 66], [36, 88], [58, 134], [84, 154], [100, 184]],
  [[100, 40], [84, 52], [56, 36], [54, 64], [34, 84], [48, 112], [62, 142], [86, 158], [100, 190]],
];
const entero = (mitad) => [...mitad, ...espejo(mitad.slice(1, -1)).reverse()];

// Banda biselada: un cuadrilátero por lado, aclarado según hacia dónde mira
function bisel(ps, k, centro, color, g) {
  const dentro = escala(ps, k, centro);
  return ps.map((a, i) => {
    const j = (i + 1) % ps.length, b = ps[j], nx = a[1] - b[1], ny = b[0] - a[0], l = Math.hypot(nx, ny) || 1;
    const cara = ((nx * LUZ[0] + ny * LUZ[1]) / l) * (area(ps) > 0 ? -1 : 1);
    return { d: trazo([a, b, dentro[j], dentro[i]]), c: luz(color, cara * 0.85), g };
  });
}
const area = (ps) => ps.reduce((s, [x, y], i) => { const [u, v] = ps[(i + 1) % ps.length]; return s + x * v - u * y; }, 0);

// Hoja de dos caras, con filo claro: sirve de pluma, púa y punta de corona
function hoja([x, y], ang, largo, ancho, color, g) {
  const a = (ang * Math.PI) / 180, ux = Math.cos(a), uy = Math.sin(a), en = (l, w) => [x + ux * l - uy * w, y + uy * l + ux * w];
  const punta = en(largo, 0), base = en(0, 0), uno = en(largo * 0.42, ancho / 2), dos = en(largo * 0.42, -ancho / 2);
  const [arriba, abajo] = uno[1] < dos[1] || (uno[1] === dos[1] && uno[0] < dos[0]) ? [uno, dos] : [dos, uno];
  return [{ d: trazo([base, uno, punta, dos]), c: TINTA, g, borde: 7 }, { d: trazo([base, arriba, punta]), c: luz(color, 0.5), g }, { d: trazo([base, abajo, punta]), c: luz(color, -0.38), g },
    { d: trazo([en(largo * 0.3, 0), [(arriba[0] + punta[0]) / 2, (arriba[1] + punta[1]) / 2], punta]), c: luz(color, 0.95), g }];
}
const par = (origen, ang, largo, ancho, color, lado) => [...hoja(origen, ang, largo, ancho, color, `${lado} izq`), ...hoja([200 - origen[0], origen[1]], 180 - ang, largo, ancho, color, `${lado} der`)];

const hechas = new Map();
// i: posición en RANGOS (null: sin rango). muesca: 0 a 3
export function capas(i, muesca = 0) {
  const clave = `${i}.${muesca}`;
  if (hechas.has(clave)) return hechas.get(clave);
  const r = [], h = HECHOS[i] || { m: '#c3c1d3', n: '#e6e4f0', forma: 0 }, centro = [100, 100], escudo = entero(FORMAS[h.forma]), marco = h.marco || luz(h.m, -0.5);
  // De la pluma de abajo a la de arriba: la más larga queda delante
  for (let k = 0; k < (h.alas || 0); k++) { const v = k / (h.alas - 1); r.push(...par([66, 118 - v * 40], 168 + v * 50, 46 + v * (26 + h.alas * 4), 22, i === 8 && k === 4 ? h.n : k % 2 ? h.m : luz(h.m, -0.18), 'ala')); }
  for (let k = 0; k < (h.puas || 0); k++) r.push(...par([58, 78 + k * 34], 188 - k * 22, 46 - k * 6, 22, h.m, 'ala'));
  if (h.corona >= 5) r.push(...par([72, 48], -118, 40, 16, h.m, 'punta'));
  if (h.corona >= 3) r.push(...par([84, 50], -103, 44, 17, h.m, 'punta'));
  if (h.corona) r.push(...hoja([100, 58], -90, h.corona > 1 ? 56 : 48, 20, h.corona > 1 ? h.n : h.m, 'punta'));
  r.push({ d: trazo(escudo), c: TINTA, borde: 9 }, ...bisel(escudo, 0.84, centro, h.m));
  const placa = escala(escudo, 0.84, centro), medio = [100, 100];
  r.push({ d: trazo(placa), c: marco }, ...bisel(placa, 0.9, centro, marco));
  // Fondo del escudo partido en dos, como una hoja de metal doblada
  const fondo = escala(escudo, 0.756, centro), n = fondo.length / 2;
  r.push({ d: trazo(fondo.slice(0, n + 1)), c: luz(h.m, 0.12) }, { d: trazo([fondo[0], ...fondo.slice(n)]), c: luz(h.m, -0.34) });
  // Núcleo: disco de pesas de doce caras con una gema tallada
  const disco = (R, giro = 15) => Array.from({ length: 12 }, (_, k) => { const a = ((k * 30 + giro) * Math.PI) / 180; return [medio[0] + R * Math.cos(a), medio[1] - 4 + R * Math.sin(a)]; }), c2 = [100, 96];
  r.push({ d: trazo(disco(35)), c: TINTA }, ...bisel(disco(32), 0.66, c2, i === null ? h.m : luz(h.m, 0.1)));
  const gema = [0, 60, 120, 180, 240, 300].map((a) => [100 + 20 * Math.sin((a * Math.PI) / 180), 96 - 20 * Math.cos((a * Math.PI) / 180)]);
  r.push({ d: trazo(gema), c: TINTA, borde: 3 });
  if (i !== null) { r.push(...bisel(gema, 0.5, c2, h.n), { d: trazo(escala(gema, 0.5, c2)), c: luz(h.n, 0.45) }, { d: trazo([gema[5], gema[0], [100, 86], [91.500, 91]]), c: '#ffffff', o: 0.6 }); }
  // División: de una a tres gemas encendidas en la base
  if (muesca) for (let k = 0; k < 3; k++) {
    const x = 100 + (k - 1) * 25, y = 150 + (k === 1 ? 7 : 0), p = [[x, y - 14], [x - 10.500, y], [x, y + 14], [x + 10.500, y]], viva = k < muesca;
    r.push({ d: trazo(p), c: TINTA, borde: 8, g: 'gema' }, ...(viva ? [...bisel(p, 0.45, [x, y], h.n, 'gema'), { d: trazo(escala(p, 0.45, [x, y])), c: '#ffffff', g: 'gema' }] : [{ d: trazo(p), c: luz(h.m, -0.72), g: 'gema' }]));
  }
  hechas.set(clave, r);
  return r;
}
// Encuadre de cada emblema: [centro y, medio lado], para que llene su hueco sin cortar las alas
const CUADRO = [[104, 78], [104, 78], [104, 94], [104, 94], [101, 96], [101, 104], [97, 112], [97, 114], [99, 118]];
export const encuadre = (i) => CUADRO[i] || CUADRO[0];

const marcas = new Map();
export function emblema(i, muesca = 0) {
  const clave = `${i}.${muesca}`;
  if (!marcas.has(clave)) {
    let g = null, s = '';
    for (const c of capas(i, muesca)) {
      if (c.g !== g) { s += `${g ? '</g>' : ''}${c.g ? `<g class="${c.g}">` : ''}`; g = c.g; }
      s += `<path d="${c.d}" fill="${c.c}"${c.borde ? ` stroke="${c.c}" stroke-width="${c.borde}"` : ''}${c.o ? ` opacity="${c.o}"` : ''}/>`;
    }
    const [y, m] = encuadre(i);
    marcas.set(clave, `<svg viewBox="${100 - m} ${y - m} ${2 * m} ${2 * m}" aria-hidden="true" stroke-linejoin="round">${s}${g ? '</g>' : ''}</svg>`);
  }
  return marcas.get(clave);
}

// El mismo emblema en un lienzo, centrado en (cx, cy)
export function emblemaEnLienzo(ctx, i, muesca, cx, cy, radio) {
  const [y, m] = encuadre(i);
  ctx.save(); ctx.translate(cx, cy); ctx.scale(radio / m, radio / m); ctx.translate(-100, -y); ctx.lineJoin = 'round';
  for (const c of capas(i, muesca)) {
    const p = new Path2D(c.d); ctx.globalAlpha = c.o || 1; ctx.fillStyle = c.c; ctx.fill(p);
    if (c.borde) { ctx.strokeStyle = c.c; ctx.lineWidth = c.borde; ctx.stroke(p); }
  }
  ctx.restore();
}
