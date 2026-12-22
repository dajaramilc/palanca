import test from 'node:test';
import assert from 'node:assert/strict';
import { leerCSV, normal, importar, exportarCSV } from '../public/logica/importar.js';

const EJ = {
  banca: { id: 'banca', nombre: 'Press de banca', en: 'Bench Press (Barbell)|Barbell Bench Press', unidad: 'r', peso: true },
  dom: { id: 'dom', nombre: 'Dominada', en: 'Pull Up', unidad: 'r' },
  hollow: { id: 'hollow', nombre: 'Posición hueca', en: 'Hollow Hold', unidad: 's' },
  curl: { id: 'curl', nombre: 'Curl de bíceps', en: 'Bicep Curl (Dumbbell)', unidad: 'r', peso: true },
  martillo: { id: 'martillo', nombre: 'Curl martillo', en: 'Bicep Curl (Cable)', unidad: 'r', peso: true },
};

const CABECERA_HEVY = '"title","start_time","end_time","exercise_title","exercise_notes","set_index","set_type","weight_kg","reps","distance_km","duration_seconds","rpe"';
const serieHevy = (titulo, inicio, fin, ej, i, tipo, kg, reps, seg = '', rpe = '', nota = '') =>
  `"${titulo}","${inicio}","${fin}","${ej}","${nota}",${i},"${tipo}",${kg},${reps},,${seg},${rpe}`;
const A = ['Empuje, día 1', '28 Mar 2025, 17:29', '28 Mar 2025, 18:34'];
const HEVY = '\uFEFF' + [CABECERA_HEVY,
  serieHevy(...A, 'Bench Press (Barbell)', 0, 'warmup', 40, 10, '', '', 'suave, sin dolor\ny ""lento""'),
  serieHevy(...A, 'Bench Press (Barbell)', 1, 'normal', 60.1, 8, '', 8.5),
  serieHevy(...A, 'Bench Press (Barbell)', 2, 'failure', 60, 6),
  serieHevy(...A, 'Hollow Hold', 0, 'normal', '', '', 30),
  serieHevy(...A, 'Máquina inventada', 0, 'normal', 10, 12),
  '',
  serieHevy('Tirón', '2 Jan 2025, 07:05', '2 Jan 2025, 07:50', 'Pull Up (Assisted)', 0, 'dropset', '', 5),
  serieHevy('Vacío', '3 Jan 2025, 07:05', '3 Jan 2025, 07:50', 'Pull Up', 0, 'normal', '', ''),
].join('\r\n') + '\r\n';

const STRONG = [
  'Date;Workout Name;Duration;Exercise Name;Set Order;Weight;Reps;Distance;Seconds;RPE',
  '2025-03-28 17:29:00;"Pecho; y brazo";1h 5m;Barbell Bench Press;W;135;10;0;0;',
  '2025-03-28 17:29:00;"Pecho; y brazo";1h 5m;Barbell Bench Press;Rest Timer;0;0;0;90;',
  '2025-03-28 17:29:00;"Pecho; y brazo";1h 5m;Barbell Bench Press;1;135,5;8;0;0;9',
  '2025-03-28 17:29:00;"Pecho; y brazo";1h 5m;Hollow Hold;D;0;0;0;25;',
  '2025-03-28 17:29:00;"Pecho; y brazo";1h 5m;Bicep Curl;1;20;10;0;0;',
  '2025-03-28 17:29:00;"Pecho; y brazo";1h 5m;Raro;1;5;10;0;0;',
  '2025-03-28 17:29:00;"Pecho; y brazo";1h 5m;Rarísimo;1;5;10;0;0;',
  '2025-03-28 17:29:00;"Pecho; y brazo";1h 5m;Rarísimo;F;5;10;0;0;',
  '2025-02-01 08:00:00;Corto;2700s;Pull Up;F;0;4;0;0;',
].join('\n');

test('leerCSV: BOM, comillas, saltos de línea y líneas vacías', () => {
  assert.deepEqual(leerCSV('\uFEFFa,b\n\n"x, y","di ""hola""\notra"\n\n'), [{ a: 'x, y', b: 'di "hola"\notra' }]);
  assert.deepEqual(leerCSV('a;b\r\n1,5;2'), [{ a: '1,5', b: '2' }]);
});

test('normal: minúsculas, sin tildes ni signos', () => {
  assert.equal(normal('  Posición   HUECA (¡suelo!) '), 'posicion hueca suelo');
});

test('Hevy: sesiones ordenadas, tipos, segundos y desconocidos', () => {
  const r = importar(HEVY, EJ);
  assert.equal(r.origen, 'hevy');
  assert.deepEqual(r.sinReconocer, [{ nombre: 'Máquina inventada', series: 1 }]);
  assert.deepEqual(r.sesiones, [
    { fecha: new Date(2025, 0, 2, 7, 5).getTime(), nombre: 'Tirón', min: 45, origen: 'hevy', items: [{ ej: 'dom', series: [{ r: 5, kg: null, ok: true, t: 'd' }] }] },
    { fecha: new Date(2025, 2, 28, 17, 29).getTime(), nombre: 'Empuje, día 1', min: 65, origen: 'hevy', items: [
      { ej: 'banca', series: [{ r: 10, kg: 40, ok: true, t: 'c' }, { r: 8, kg: 60, ok: true, rpe: 8.5 }, { r: 6, kg: 60, ok: true, t: 'f' }] },
      { ej: 'hollow', series: [{ r: 30, kg: null, ok: true }] },
    ] },
  ]);
});

test('Hevy en libras: weight_lbs se pasa a kilos', () => {
  const r = importar(HEVY.replace('weight_kg', 'weight_lbs'), EJ);
  assert.equal(r.sesiones[1].items[0].series[0].kg, 18.25);
});

test('Strong: libras, punto y coma, Rest Timer, duración y desconocidos', () => {
  const r = importar(STRONG, EJ, true);
  assert.equal(r.origen, 'strong');
  assert.deepEqual(r.sesiones.map((s) => [s.nombre, s.min]), [['Corto', 45], ['Pecho; y brazo', 65]]);
  assert.equal(r.sesiones[1].fecha, new Date(2025, 2, 28, 17, 29).getTime());
  assert.deepEqual(r.sesiones[1].items, [
    { ej: 'banca', series: [{ r: 10, kg: 61.25, ok: true, t: 'c' }, { r: 8, kg: 61.5, ok: true, rpe: 9 }] },
    { ej: 'hollow', series: [{ r: 25, kg: null, ok: true, t: 'd' }] },
  ]);
  // «Bicep Curl» sin paréntesis tiene dos candidatos: no se adivina
  assert.deepEqual(r.sinReconocer, [{ nombre: 'Rarísimo', series: 2 }, { nombre: 'Bicep Curl', series: 1 }, { nombre: 'Raro', series: 1 }]);
  assert.equal(importar(STRONG, EJ).sesiones[1].items[0].series[0].kg, 135);
});

test('Strong: la columna Weight Unit manda sobre la opción', () => {
  const csv = 'Date,Workout Name,Exercise Name,Set Order,Weight,Weight Unit,Reps\n2025-03-28 17:29:00,x,Pull Up,1,10,';
  assert.equal(importar(`${csv}kg,5`, EJ, true).sesiones[0].items[0].series[0].kg, 10);
  assert.equal(importar(`${csv}lbs,5`, EJ).sesiones[0].items[0].series[0].kg, 4.5);
});

test('un archivo que no es de Hevy ni de Strong da error', () => {
  for (const texto of ['nombre,precio\npan,2', '']) assert.throws(() => importar(texto, EJ), { message: 'Ese archivo no es una exportación de Hevy ni de Strong.' });
});

test('exportar: columnas, escapes y fórmulas neutralizadas', () => {
  const texto = exportarCSV([{ fecha: Date.UTC(2025, 2, 28, 17, 29), nombre: '=SUMA(A1), "x"', items: [
    { ej: 'banca', series: [{ r: 8, kg: 60, ok: true, rpe: 9, t: 'c' }] },
    { ej: 'hollow', series: [{ r: 30, kg: null, ok: true }] },
    { ej: '@raro', series: [{ r: 1, kg: null, ok: true }] },
  ] }], EJ);
  const [a, b, c] = leerCSV(texto);
  assert.deepEqual(a, { fecha: '2025-03-28T17:29:00.000Z', entreno: '\'=SUMA(A1), "x"', ejercicio: 'Press de banca', serie: '1', repeticiones: '8', segundos: '', kilos: '60', rpe: '9', tipo: 'calentamiento' });
  assert.deepEqual([b.repeticiones, b.segundos, b.kilos, b.tipo], ['', '30', '', 'normal']);
  assert.equal(c.ejercicio, "'@raro");
});
