// Fallas encontradas en la revisión de la versión 2: que no vuelvan
import test from 'node:test';
import assert from 'node:assert/strict';
import { medir, revisar } from '../public/logica/escaneo.js';
import { resumenAnual, estadoInicial } from '../public/logica/logica.js';
import { construirTarjeta } from '../public/logica/tarjetas.js';
import { grafica } from '../public/nucleo/dibujos.js';
import { generar } from '../src/gemini.js';

const punto = (x, y) => [x, y, 1];
test('una pose colapsada no da cifras inventadas', () => {
  const p = Array.from({ length: 33 }, () => punto(0.5, 0.5));
  assert.equal(revisar(p, 'perfil', 720, 1280).pide, 'nadie');
  const m = medir({ frente: { p, mascara: null, w: 720, h: 1280 } });
  assert.ok(m.simetria === null || Number.isFinite(m.simetria));
  for (const l of m.lados || []) assert.ok(Number.isFinite(l.d), l.nombre);
});

test('el resumen del año aguanta entrenos sin ejercicios', () => {
  const e = { ...estadoInicial(), sesiones: [{ fecha: new Date(2026, 5, 1).getTime(), min: 20, items: [] }] };
  assert.equal(resumenAnual(e, 2026).favorito.veces, 0);
});

test('la tarjeta del escaneo respeta «sin puntajes» y no publica datos internos', () => {
  const e = { ...estadoInicial(), escaneos: [{ t: 1, medida: { calidad: 0.85, cabeza: 12, simetria: 94 }, ia: { total: 71, grupos: { pecho: 70 } } }] };
  const con = JSON.stringify(construirTarjeta(e, 'escaneo:1')), sin = JSON.stringify(construirTarjeta({ ...e, ajustes: { ...e.ajustes, puntajes: false } }, 'escaneo:1'));
  assert.match(con, /71/); assert.match(con, /12°/); assert.doesNotMatch(con, /[Cc]alidad/); assert.doesNotMatch(sin, /71/);
});

test('el nombre de un ejercicio propio no rompe la gráfica', () => {
  assert.doesNotMatch(grafica([{ t: 1, v: 1 }, { t: 2, v: 2 }], '', { etiqueta: '"><img src=x>' }), /<img/);
});

test('con poco tiempo se pregunta a Gemini y no a NVIDIA', async (t) => {
  const urls = [];
  t.mock.method(globalThis, 'fetch', async (u) => { urls.push(String(u)); return Response.json({ candidates: [{ content: { parts: [{ text: 'hola' }] } }] }); });
  await generar('g', { sistema: '', mensajes: [{ rol: 'yo', texto: 'x' }], tope: 6500, respaldo: 'n' });
  assert.match(urls[0], /googleapis/); assert.equal(urls.length, 1);
});

test('con fotos, si los modelos grandes no contestan, el liviano alcanza a responder', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  t.mock.method(AbortSignal, 'timeout', (ms) => ({ ms }));
  t.mock.method(globalThis, 'fetch', async (u, o) => {
    if (!String(u).includes('lite')) { t.mock.timers.tick(o.signal.ms); throw new DOMException('', 'TimeoutError'); }
    assert.ok(o.signal.ms >= 8000, `le quedan ${o.signal.ms} ms`);
    return Response.json({ candidates: [{ content: { parts: [{ text: 'listo' }] } }] });
  });
  for (const respaldo of [undefined, 'n']) assert.equal((await generar('g', { sistema: '', mensajes: [{ rol: 'yo', texto: 'x', fotos: ['a'] }], respaldo })).texto, 'listo');
});
