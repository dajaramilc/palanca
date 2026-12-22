// Monigotes animados: dos cuadros por movimiento (inicio y final del recorrido).
// Las proporciones son las mismas en todos: tronco 24, brazo 13+13, pierna 18+18; suelo en y=96, pies y manos en y=90.
const N = 13; // del hombro al centro de la cabeza

const r = (v) => Math.round(v * 10) / 10;
const mas = (p, ang, largo) => [p[0] + largo * Math.cos((ang * Math.PI) / 180), p[1] + largo * Math.sin((ang * Math.PI) / 180)];
const hacia = (a, b, largo) => mas(a, (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, largo);
// Extremidad de dos tramos iguales entre a y b; lado (1 o -1) decide hacia dónde dobla. Si no alcanza, se estira.
const doblar = (a, b, tramo, lado) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, h = Math.sqrt(Math.max(0, tramo * tramo - (d * d) / 4));
  return [a, [a[0] + dx / 2 - (lado * h * dy) / d, a[1] + dy / 2 + (lado * h * dx) / d], b];
};
const brazo = (a, b, lado = 1) => doblar(a, b, 13, lado);
const pierna = (a, b, lado = 1) => doblar(a, b, 18, lado);
// De frente: lo del lado izquierdo, repetido en espejo
const espejo = (...trazos) => trazos.flatMap((t) => [t, t.map(([x, y]) => [100 - x, y])]);
// Cuerpo en línea recta de los pies al hombro, con la cabeza en la misma dirección
const recta = (pie, hombro) => ({ c: hacia(hombro, pie, -N), t: [pie, hacia(pie, hombro, 36), hombro] });

const suelo = [[4, 96], [96, 96]];
const disco = (x, y, radio = 8) => Array.from({ length: 9 }, (_, i) => mas([x, y], i * 45, radio));
const barraFrente = (y) => [[[9, y], [91, y]], [[9, y - 8], [9, y + 8]], [[91, y - 8], [91, y + 8]]];

// Cuadro: c = cabeza, t = trazos del cuerpo, a = apoyos
const cuadro = (c, t, a = [suelo]) => ({ c, t, a });
// q: cuál de los dos cuadros se ve cuando está quieto
const mov = (hacer, va, vb, q = 0, dur = 2.4) => ({ q, dur, cuadros: [hacer(...va), hacer(...vb)] });

const flexion = (hx, hy) => {
  const b = recta([87, 90], [hx, hy]);
  return cuadro(b.c, [b.t, brazo([hx, hy], [32, 90], -1)]);
};
const pica = (hombro, cabeza) => cuadro(cabeza, [[[74, 90], [62, 56], hombro], brazo(hombro, [26, 90], -1)]);
const dominada = (sy) => cuadro([50, sy - N], [
  [[50, sy], [50, sy + 24]],
  ...espejo(brazo([42, sy], [27, 18], sy > 30 ? 1 : -1), [[50, sy + 24], [43, sy + 38], [48, sy + 50]]),
], [[[8, 18], [92, 18]]]);
const remo = (hx, hy) => {
  const b = recta([88, 90], [hx, hy]);
  return cuadro(b.c, [b.t, brazo([hx, hy], [33, 40], -1)], [suelo, [[33, 96], [33, 40]], [[23, 40], [43, 40]]]);
};
const fondo = (sy) => cuadro([50, sy - N], [
  [[50, sy], [50, sy + 24]],
  ...espejo(brazo([41, sy], [27, 56], 1), [[50, sy + 24], [44, sy + 39], [48, sy + 30]]),
], espejo([[12, 56], [31, 56]], [[18, 56], [18, 96]]));
const pino = (dx) => cuadro([50 + dx / 2, 78], [
  [[50 + dx / 2, 65], [50 + dx, 41]],
  ...[-1, 1].flatMap((s) => [
    brazo([50 + dx / 2 + s * 9, 65], [50 + s * 18, 90], -s),
    [[50 + dx, 41], [50 + s * 4 + dx * 1.5, 23], [50 + s * 6 + dx * 2, 6]],
  ]),
]);
const front = (d) => cuadro([17, 37 + d], [[[92, 43 + d], [54, 43 + d], [30, 43 + d]], brazo([30, 43 + d], [40, 17], 0)], [[[24, 17], [64, 17]]]);
const planche = (d) => cuadro([20, 62 + d], [[[92, 65 - d], [58, 65 + d / 2], [34, 66 + d]], brazo([34, 66 + d], [46, 90], 0)]);
const muscleup = (sy, pie) => cuadro([50, sy - N], [
  [[50, sy], [50, sy + 24]],
  ...espejo(brazo([42, sy], [26, 46], sy < 40 ? 1 : -1), [[50, sy + 24], [42, sy + 24 + pie / 2], [46, sy + 24 + pie]]),
], [[[6, 46], [94, 46]]]);
const pistol = (cadera, hombro, libre, mano) => cuadro(mas(hombro, -100, N), [
  [hombro, cadera], pierna(cadera, [62, 90], 1), [cadera, hacia(cadera, libre, 18), libre], brazo(hombro, mano, 1),
]);
const puente = (hy) => {
  const hombro = [28, 86], cadera = hacia(hombro, [50, hy], 24);
  return cuadro([14, 83], [[hombro, cadera], pierna(cadera, [76, 90], -1), [hombro, [40, 90], [52, 90]]]);
};
const lsit = (d) => cuadro([43, 27 + d], [[[39, 40 + d], [32, 62 + d]], [[32, 62 + d], [50, 61], [73, 60 - d]], brazo([39, 40 + d], [46, 68], 0)],
  [suelo, [[34, 72], [60, 72]], [[39, 72], [39, 96]], [[55, 72], [55, 96]]]);
const nordico = (ang, mano) => {
  const rodilla = [56, 89], cadera = mas(rodilla, ang, 18), hombro = mas(cadera, ang, 24);
  return cuadro(mas(hombro, ang, N), [[rodilla, cadera, hombro], [rodilla, [68, 89], [80, 89]], brazo(hombro, mano, 1)], [suelo, [[74, 80], [86, 80]], [[84, 80], [84, 96]]]);
};
const sentadilla = (cadera, hombro, mano) => cuadro(mas(hombro, -97, N), [[cadera, hombro], pierna(cadera, [56, 90], 1), brazo(hombro, mano, 1)]);
const zancada = (y, rodilla) => cuadro([50, y - 37], [
  [[50, y], [50, y - 24]], pierna([50, y], [27, 90], 1), [[50, y], rodilla, [82, 87]], [[50, y - 24], [62, y - 12], [52, y - 2]],
]);
const bisagra = (cadera, hombro, mano, cabeza) => cuadro(cabeza, [[cadera, hombro], pierna(cadera, [58, 90], 1), brazo(hombro, mano, 0)], [suelo, disco(mano[0], mano[1], 10)]);
const banca = (mano) => cuadro([16, 62], [[[55, 68], [31, 66]], [[55, 68], [72, 58], [78, 90]], brazo([31, 66], mano, -1)],
  [suelo, [[10, 75], [62, 75]], [[20, 75], [20, 96]], [[54, 75], [54, 96]], disco(mano[0], mano[1])]);
const militar = (x, y) => cuadro([50, 19], [
  [[50, 32], [50, 56]], ...espejo(brazo([41, 32], [x, y], y < 20 ? 0 : -1), [[50, 56], [42, 73], [39, 90]]),
], [suelo, ...barraFrente(y)]);
const curl = (ang) => {
  const hombro = [58, 30], codo = [53, 43], mano = mas(codo, ang, 14);
  return cuadro([57, 17], [[hombro, [58, 54]], pierna([58, 54], [58, 90], 0), [hombro, codo, mano]], [suelo, disco(mano[0], mano[1], 6)]);
};
const lateral = (mx, my) => cuadro([50, 19], [
  [[50, 33], [50, 56]], ...espejo([[50, 33], [42, 33], [(42 + mx) / 2, (33 + my) / 2 + 2], [mx, my]], [[50, 56], [43, 73], [41, 90]]),
], [suelo, ...espejo([[mx, my - 7], [mx, my + 7]])]);
const remoInclinado = (mano, lado) => cuadro([29, 43], [[[66, 58], [43, 49]], pierna([66, 58], [62, 90], 1), brazo([43, 49], mano, lado)],
  [suelo, disco(mano[0], mano[1])]);
const jalon = (x, y) => cuadro([68, 35], [[[62, 74], [66, 48]], [[62, 74], [44, 71], [40, 90]], brazo([66, 48], [x, y], -1)],
  [suelo, [[52, 81], [74, 81]], [[64, 81], [64, 96]], [[x + 14, 4], [x, 4], [x, y]], [[x - 10, y], [x + 10, y]]]);
const sentado = (x, y) => cuadro([66, 33], [[[63, 70], [66, 46]], [[63, 70], [45, 68], [44, 90]], brazo([66, 46], [x, y], -1)],
  [suelo, [[78, 40], [74, 77], [52, 77]], [[66, 77], [66, 96]], [[x, y - 6], [x, y + 4], [22, 94]]]);
const plancha = (d) => cuadro([19, 72 + d], [[[88, 89], [56, 82 + d * 1.5], [33, 76 + d]], [[33, 76 + d], [32, 90], [14, 90]]]);
const lado = (d) => {
  const b = recta([88, 90], [31, 69 + d]);
  return cuadro(b.c, [b.t, [[31, 69 + d], [28, 90], [13, 90]], brazo([31, 69 + d], [36, 44 + d], 0)]);
};
const abdomen = (ang) => {
  const cadera = [57, 88], hombro = mas(cadera, ang, 24), cabeza = mas(hombro, ang + 8, N);
  return cuadro([cabeza[0], Math.min(cabeza[1], 84)], [[cadera, hombro], pierna(cadera, [80, 90], -1), brazo(hombro, mas(hombro, ang > 200 ? -5 : -30, 24), 1)]);
};
const colgado = (rodilla, pie) => cuadro([29, 29], [[[40, 33], [42, 57]], [[42, 57], rodilla, pie], brazo([40, 33], [46, 8], 0)], [[[26, 8], [68, 8]]]);
// De puntas en un escalón, con las manos en la pared
const gemelo = (x, y) => cuadro([x - 4, y - 72], [
  [[x - 3, y - 59], [x - 1, y - 36], [x, y - 18], [x, y], [45, 88]], brazo([x - 3, y - 59], [20, 30], -1),
], [[[13, 6], [13, 96]], [[34, 94], [50, 94]]]);
const cuadrupedia = (mano, rodilla, pie) => cuadro([17, 58], [
  [[30, 65], [60, 65]], brazo([30, 65], [30, 90], 0), brazo([30, 65], mano, 0), [[60, 65], [58, 89], [78, 89]], [[60, 65], rodilla, pie],
]);
// Estiramiento lateral de pie: un brazo pasa por encima de la cabeza y la otra mano va a la cadera
const estirar = (d) => cuadro([62 + d * 1.5, 27 + d / 2], [
  [[46, 57], [55 + d, 37]], pierna([46, 57], [28, 90], 0), pierna([46, 57], [62, 90], 0),
  [[55 + d, 37], [47 + d, 34], [48 + d * 2, 9 + d], [73 + d * 2, 8 + d * 2]],
  [[55 + d, 37], [63 + d, 40], [70 + d / 2, 53], [50, 57]],
]);
const salto = (sy, mx, my, kx, ky, px, py) => cuadro([50, sy - N], [
  [[50, sy], [50, sy + 22]], ...espejo(brazo([42, sy], [mx, my], 0), [[50, sy + 22], [kx, ky], [px, py]]),
]);
const correr = (rodilla1, pie1, rodilla2, pie2, codo1, mano1, codo2, mano2) => cuadro([64, 20], [
  [[49, 54], [57, 32]], [[49, 54], rodilla1, pie1], [[49, 54], rodilla2, pie2], [[57, 32], codo1, mano1], [[57, 32], codo2, mano2],
]);
const back = (d) => cuadro([21, 65 + d], [
  [[92, 49 - d], [57, 58 + d / 2], [33, 59 + d]], brazo([33, 59 + d], [50, 36], 0),
], [[[50, 2], [50, 30]], disco(50, 36, 6)]);
const bandera = (d) => cuadro([34, 37 + d], [
  [[93, 43 - d], [61, 47], [38, 50 + d]], brazo([38, 50 + d], [15, 29], 0), brazo([38, 50 + d], [15, 74], 0),
], [[[10, 3], [10, 97]]]);
const dragon = (ang) => {
  const hombro = [31, 73], cadera = mas(hombro, ang, 24);
  return cuadro([17, 70], [[hombro, cadera, mas(cadera, ang, 36)], [hombro, [27, 55], [9, 75]]], [suelo, [[6, 82], [56, 82]], [[14, 82], [14, 96]], [[48, 82], [48, 96]]]);
};

export const POSES = {
  flexion: mov(flexion, [32, 65], [28, 80]),
  pica: mov(pica, [[44, 71], [36, 78]], [[34, 75], [21, 82]]),
  dominada: mov(dominada, [24], [40]),
  remo: mov(remo, [40, 51], [33, 65]),
  fondo: mov(fondo, [44], [31]),
  pino: mov(pino, [-1], [1], 0, 3),
  front: mov(front, [0], [1.5], 0, 3),
  planche: mov(planche, [0], [1.5], 0, 3),
  muscleup: mov(muscleup, [21, 30], [62, 14]),
  pistol: mov(pistol, [[70, 79], [60, 57], [32, 82], [34, 55]], [[62, 54], [60, 30], [42, 84], [35, 33]]),
  puente: mov(puente, [64], [88]),
  lsit: mov(lsit, [0], [1.5], 0, 3),
  nordico: mov(nordico, [228, [24, 68]], [262, [46, 62]]),
  sentadilla: mov(sentadilla, [[68, 72], [56, 51], [31, 52]], [[56, 54], [55, 30], [40, 50]]),
  zancada: mov(zancada, [70, [62, 88]], [58, [60, 76]]),
  bisagra: mov(bisagra, [[70, 62], [48, 53], [44, 79], [36, 47]], [[58, 54], [57, 30], [54, 56], [56, 17]]),
  banca: mov(banca, [[33, 40]], [[36, 60]]),
  militar: mov(militar, [31, 9], [27, 31]),
  curl: mov(curl, [188], [98]),
  lateral: mov(lateral, [16, 34], [33, 58]),
  'remo-inclinado': mov(remoInclinado, [[52, 62], -1], [[42, 75], 0]),
  jalon: mov(jalon, [50, 47], [48, 24]),
  sentado: mov(sentado, [41, 49], [56, 55]),
  plancha: mov(plancha, [0], [1.2], 0, 3),
  lado: mov(lado, [0], [1.5], 0, 3),
  abdomen: mov(abdomen, [220], [184]),
  colgado: mov(colgado, [[60, 57], [78, 55]], [[44, 75], [45, 93]]),
  gemelo: mov(gemelo, [56, 80], [58, 92], 0, 2),
  cuadrupedia: mov(cuadrupedia, [[5, 61], [77, 61], [95, 56]], [[32, 90], [59, 89], [78, 89]]),
  estirar: mov(estirar, [3], [-1], 0, 3),
  salto: mov(salto, [29, 26, 10, 35, 59, 43, 74], [47, 29, 66, 33, 76, 41, 90], 0, 2),
  correr: mov(correr,
    [[66, 62], [70, 88], [33, 63], [18, 54], [44, 37], [44, 49], [69, 43], [79, 33]],
    [[33, 63], [18, 54], [66, 62], [70, 88], [69, 43], [79, 33], [44, 37], [44, 49]], 0, 2),
  back: mov(back, [0], [1.5], 0, 3),
  bandera: mov(bandera, [0], [1.5], 0, 3),
  dragon: mov(dragon, [328], [298]),
};

const linea = (p) => p.map(([x, y], i) => `${i ? 'L' : 'M'}${r(x)} ${r(y)}`).join('');

export function monigote(pose, animado = false) {
  const { q, dur, cuadros } = Object.hasOwn(POSES, pose) ? POSES[pose] : POSES.sentadilla;
  const a = cuadros[q], b = cuadros[1 - q];
  const anima = (attr, va, vb) => (!animado || va === vb ? '' : `<animate attributeName="${attr}" values="${va};${vb};${va}" dur="${dur}s" keyTimes="0;0.5;1" calcMode="spline" keySplines="0.45 0 0.55 1;0.45 0 0.55 1" repeatCount="indefinite"/>`);
  const trazos = (k) => a[k].map((t, i) => `<path d="${linea(t)}">${anima('d', linea(t), linea(b[k][i]))}</path>`).join('');
  return `<svg class="monigote" viewBox="0 0 100 100" aria-hidden="true"><g class="apoyo">${trazos('a')}</g><g class="cuerpo">${trazos('t')}</g><circle cx="${r(a.c[0])}" cy="${r(a.c[1])}" r="8.5">${anima('cx', r(a.c[0]), r(b.c[0]))}${anima('cy', r(a.c[1]), r(b.c[1]))}</circle></svg>`;
}
