import test from 'node:test';
import assert from 'node:assert/strict';
import { crearICS, escaparTexto, plegar, horaValida, diasSugeridos, primeraVez } from '../public/logica/recordatorio.js';

// Martes 22 de diciembre de 2026, 13:00 hora local de quien corre la prueba
const AHORA = new Date(2026, 11, 22, 13, 0, 0);
const desplegar = (ics) => ics.replace(/\r\n /g, '');
const lineas = (ics) => desplegar(ics).split('\r\n').filter(Boolean);

test('escaparTexto protege coma, punto y coma, barra y saltos de línea', () => {
  assert.equal(escaparTexto('a,b;c\\d'), 'a\\,b\\;c\\\\d');
  assert.equal(escaparTexto('uno\ndos\r\ntres'), 'uno\\ndos\\ntres');
  assert.equal(escaparTexto(null), '');
});

test('plegar deja líneas cortas como están', () => {
  assert.equal(plegar('SUMMARY:Entrenar'), 'SUMMARY:Entrenar');
});

test('plegar corta a 75 octetos con espacio al inicio de la continuación', () => {
  const larga = `DESCRIPTION:${'a'.repeat(200)}`, plegada = plegar(larga), partes = plegada.split('\r\n');
  assert.ok(partes.length > 1);
  for (const [i, parte] of partes.entries()) {
    assert.ok(Buffer.byteLength(parte) <= 75, `la línea ${i} pasa de 75 octetos`);
    if (i) assert.ok(parte.startsWith(' '));
  }
  assert.equal(plegada.replace(/\r\n /g, ''), larga);
});

test('plegar cuenta octetos y no parte letras con tilde ni emojis', () => {
  const texto = `SUMMARY:${'ñandú 💪 '.repeat(30)}`, plegada = plegar(texto);
  for (const parte of plegada.split('\r\n')) assert.ok(Buffer.byteLength(parte) <= 75);
  assert.equal(plegada.replace(/\r\n /g, ''), texto);
  assert.ok(!plegada.includes('\uFFFD'));
});

test('horaValida pide HH:MM de 24 horas', () => {
  for (const h of ['00:00', '06:30', '18:05', '23:59']) assert.ok(horaValida(h), h);
  for (const h of ['24:00', '7:30', '18:60', '', 'tarde', null, undefined]) assert.ok(!horaValida(h), String(h));
});

test('el archivo usa CRLF en todas las líneas y termina con salto', () => {
  const ics = crearICS({ dias: [0, 2, 4], hora: '18:30' }, AHORA);
  assert.ok(ics.endsWith('\r\n'));
  assert.ok(!/(^|[^\r])\n/.test(ics), 'hay un salto de línea sin retorno de carro');
  assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n'));
});

test('trae versión, UID y repetición semanal con los días en el orden de la semana', () => {
  const l = lineas(crearICS({ dias: [4, 0, 2, 2], hora: '18:30' }, AHORA));
  assert.ok(l.includes('VERSION:2.0'));
  assert.ok(l.some((x) => /^UID:.+@.+/.test(x)));
  assert.ok(l.includes('RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR'));
  assert.ok(l.includes('BEGIN:VALARM') && l.includes('ACTION:DISPLAY') && l.includes('TRIGGER:PT0S'));
});

test('la hora es local, sin Z ni zona, y empieza en el primer día elegido que viene', () => {
  const l = lineas(crearICS({ dias: [0, 2, 4], hora: '18:30' }, AHORA));
  // Hoy es martes: el primer día elegido que llega es el miércoles 23
  assert.ok(l.includes('DTSTART:20261223T183000'));
  assert.ok(!l.some((x) => x.startsWith('DTSTART') && /Z$|TZID/.test(x)));
  assert.match(l.find((x) => x.startsWith('DTSTAMP')), /^DTSTAMP:\d{8}T\d{6}Z$/);
});

test('si hoy es un día elegido y la hora aún no pasó, empieza hoy; si ya pasó, la semana siguiente', () => {
  assert.equal(primeraVez([1], '18:30', AHORA).getDate(), 22);
  assert.equal(primeraVez([1], '12:00', AHORA).getDate(), 29);
});

test('el alarma puede avisar antes y la duración tiene un mínimo', () => {
  const l = lineas(crearICS({ dias: [1], hora: '07:00', antes: 15, duracion: 1 }, AHORA));
  assert.ok(l.includes('TRIGGER:-PT15M'));
  assert.ok(l.includes('DURATION:PT5M'));
});

test('el título y la descripción se escapan y las líneas largas se pliegan', () => {
  const ics = crearICS({ dias: [3], hora: '06:15', titulo: 'Tirón, empuje; piernas', descripcion: `Hoy toca ${'mucho '.repeat(40)}` }, AHORA);
  assert.ok(lineas(ics).includes('SUMMARY:Tirón\\, empuje\\; piernas'));
  for (const linea of ics.split('\r\n')) assert.ok(Buffer.byteLength(linea) <= 75, linea);
});

test('sin días o con hora mala lanza un error que se puede mostrar', () => {
  assert.throws(() => crearICS({ dias: [], hora: '18:00' }, AHORA), /al menos un día/);
  assert.throws(() => crearICS({ dias: [9, -1, 1.5], hora: '18:00' }, AHORA), /al menos un día/);
  assert.throws(() => crearICS({ dias: [1], hora: '6pm' }, AHORA), /18:30/);
  assert.throws(() => crearICS(undefined, AHORA), /al menos un día/);
});

test('diasSugeridos reparte según los entrenos por semana y no comparte la lista', () => {
  assert.deepEqual(diasSugeridos(2), [0, 3]);
  assert.deepEqual(diasSugeridos(4), [0, 1, 3, 4]);
  assert.deepEqual(diasSugeridos(99), [0, 2, 4]);
  diasSugeridos(3).push(6);
  assert.deepEqual(diasSugeridos(3), [0, 2, 4]);
});
