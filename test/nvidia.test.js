import test from 'node:test';
import assert from 'node:assert/strict';
import { generar } from '../src/gemini.js';
import { aEsquema } from '../src/nvidia.js';

const esquema = { type: 'OBJECT', required: ['a'], properties: { a: { type: 'NUMBER', nullable: true }, b: { type: 'ARRAY', maxItems: 2, items: { type: 'STRING' } } } };
const pedido = { sistema: 's', esquema, mensajes: [{ rol: 'yo', texto: 'hola' }, { rol: 'coach', texto: 'dime' }, { rol: 'yo', texto: 'plato', fotos: ['/9j/AA=='] }] };
const red = (t, nvidia) => {
  const llamadas = [];
  t.mock.method(console, 'log', () => {});
  t.mock.method(globalThis, 'fetch', async (url, op) => {
    llamadas.push({ url, op, cuerpo: JSON.parse(op.body) });
    return url.includes('nvidia.com') ? nvidia() : new Response('', { status: 429 });
  });
  return llamadas;
};
const bien = () => Response.json({ choices: [{ message: { content: '{"a":1}' } }] });

test('el esquema de Gemini pasa a JSON Schema', () => {
  assert.deepEqual(aEsquema(esquema), { type: 'object', required: ['a'], properties: { a: { type: ['number', 'null'] }, b: { type: 'array', maxItems: 2, items: { type: 'string' } } } });
});

test('sin cupo en Gemini responde NVIDIA, con foto y turnos', async (t) => {
  const llamadas = red(t, bien);
  const r = await generar('llave-g', { ...pedido, respaldo: 'llave-n' });
  assert.equal(r.texto, '{"a":1}');
  const ultima = llamadas.at(-1), m = ultima.cuerpo.messages;
  assert.equal(ultima.op.headers.authorization, 'Bearer llave-n');
  assert.deepEqual(m.map((x) => x.role), ['system', 'user', 'assistant', 'user']);
  assert.match(m[3].content[0].image_url.url, /^data:image\/jpeg;base64,/);
  assert.ok(!JSON.stringify(ultima.cuerpo).includes('llave-g'));
});

test('sin llave de respaldo no se llama a NVIDIA', async (t) => {
  const llamadas = red(t, bien);
  await assert.rejects(generar('g', pedido), { estado: 429 });
  assert.ok(llamadas.every((x) => !x.url.includes('nvidia')));
});

test('si NVIDIA también falla se informa la causa de Gemini', async (t) => {
  red(t, () => new Response('', { status: 503 }));
  await assert.rejects(generar('g', { ...pedido, respaldo: 'n' }), { estado: 429 });
});

test('sin llave de Gemini, NVIDIA responde sola, también con poco tiempo', async (t) => {
  const llamadas = red(t, bien);
  assert.equal((await generar(undefined, { ...pedido, respaldo: 'n', tope: 15000 })).texto, '{"a":1}');
  assert.ok(llamadas.length === 1 && llamadas[0].url.includes('nvidia'));
});
