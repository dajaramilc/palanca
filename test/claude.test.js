import test from 'node:test';
import assert from 'node:assert/strict';
import { generar, servicios } from '../src/gemini.js';
import { aClaude } from '../src/claude.js';

const esquema = { type: 'OBJECT', required: ['a'], properties: { a: { type: 'NUMBER', nullable: true }, b: { type: 'ARRAY', minItems: 8, maxItems: 8, items: { type: 'STRING' } } } };
const pedido = { sistema: 's', esquema, mensajes: [{ rol: 'yo', texto: 'hola' }, { rol: 'coach', texto: 'dime' }, { rol: 'yo', texto: 'plato', fotos: ['/9j/AA=='] }] };
const claude = { llave: 'llave-c' };
const mensaje = (extra = {}) => Response.json({ id: 'm', type: 'message', role: 'assistant', model: 'claude-opus-5-6', stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: '', signature: '' }, { type: 'text', text: '{"a":1}' }], usage: { input_tokens: 1, output_tokens: 1 }, ...extra });
const falla = (status, message) => Response.json({ type: 'error', error: { type: 'x', message } }, { status });
const red = (t, responde) => {
  const llamadas = [];
  t.mock.method(console, 'log', () => {});
  t.mock.method(globalThis, 'fetch', async (url, op) => {
    llamadas.push({ url: String(url), h: new Headers(op.headers), cuerpo: JSON.parse(op.body) });
    return String(url).includes('anthropic.com') ? responde() : Response.json({ candidates: [{ content: { parts: [{ text: '{"a":2}' }] } }] });
  });
  return llamadas;
};

test('el esquema pasa sin nullable ni largos, y cerrado', () => {
  assert.deepEqual(aClaude(esquema), { type: 'object', required: ['a'], additionalProperties: false, properties: { a: { anyOf: [{ type: 'number' }, { type: 'null' }] }, b: { type: 'array', items: { type: 'string' }, description: 'Elementos: mínimo 8, máximo 8' } } });
});
test('con llave de Claude responde Claude, con foto y turnos, y no se llama a Gemini', async (t) => {
  const l = red(t, mensaje), r = await generar('llave-g', { ...pedido, claude });
  assert.equal(r.texto, '{"a":1}'); assert.equal(l.length, 1);
  assert.equal(l[0].h.get('authorization'), 'Bearer llave-c'); assert.equal(l[0].cuerpo.model, 'claude-opus-5-6');
  assert.deepEqual(l[0].cuerpo.messages.map((m) => m.role), ['user', 'assistant', 'user']);
  assert.equal(l[0].cuerpo.messages[2].content[0].source.media_type, 'image/jpeg');
});
test('si Claude falla o se niega, sigue Gemini', async (t) => {
  for (const mala of [() => falla(500, 'x'), () => mensaje({ stop_reason: 'refusal', content: [] }), () => mensaje({ stop_reason: 'schema_enforcement_failed' })]) {
    red(t, mala); assert.equal((await generar('g', { ...pedido, claude })).texto, '{"a":2}'); t.mock.restoreAll();
  }
});
test('Claude solo: informa llave mala y falta de saldo', async (t) => {
  red(t, () => falla(401, 'invalid x-api-key')); await assert.rejects(generar(undefined, { ...pedido, claude }), { estado: 401 }); t.mock.restoreAll();
  red(t, () => falla(400, 'Your credit balance is too low')); await assert.rejects(generar(undefined, { ...pedido, claude }), { estado: 402 });
});
test('sin ANTHROPIC_API_KEY no se usa, y CLAUDE_MODELO cambia el modelo', async (t) => {
  assert.equal(servicios({ GEMINI_API_KEY: 'g' }).claude, undefined);
  const l = red(t, mensaje); await generar(undefined, { ...pedido, ...servicios({ ANTHROPIC_API_KEY: 'c', CLAUDE_MODELO: 'claude-haiku-5-5' }) });
  assert.equal(l[0].cuerpo.model, 'claude-haiku-5-5'); assert.equal(l[0].cuerpo.fallbacks, undefined);
});
