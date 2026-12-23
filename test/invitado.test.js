import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.js';

const base = { CODIGO: 'mio', GEMINI_API_KEY: 'llave-mia', NVIDIA_API_KEY: 'nvidia-mia', ANTHROPIC_API_KEY: 'claude-mia', CODIGO_2: 'suyo', GEMINI_API_KEY_2: 'llave-suya', CODIGO_3: 'tercero', GEMINI_API_KEY_3: 'llave-tercera' };
const pedir = (env, codigo, ruta = 'coach') => worker.fetch(new Request(`https://p.dev/api/${ruta}`, { method: 'POST', headers: { 'x-codigo': codigo }, body: JSON.stringify({ mensajes: [{ rol: 'yo', texto: 'hola' }] }) }), env);
// Anota con qué llaves salen las peticiones; todas fallan, para ver también a dónde va el respaldo
const espiar = (t) => {
  const llaves = new Set();
  t.mock.method(console, 'log', () => {});
  t.mock.method(globalThis, 'fetch', async (_, op) => { const h = new Headers(op.headers); llaves.add(h.get('x-goog-api-key') || h.get('authorization')); return new Response('{}', { status: 429 }); });
  return llaves;
};

test('cada código usa solo su llave, incluso cuando la IA falla', async (t) => {
  let l = espiar(t); assert.equal((await pedir(base, 'suyo')).status, 502); assert.deepEqual([...l], ['llave-suya']); t.mock.restoreAll();
  l = espiar(t); assert.equal((await pedir(base, 'tercero')).status, 502); assert.deepEqual([...l], ['llave-tercera']); t.mock.restoreAll();
  l = espiar(t); await pedir(base, 'mio'); assert.ok(l.has('llave-mia')); assert.ok(![...l].some((x) => x.includes('suya')));
});
test('sin su llave o con otro código, el segundo no abre', async (t) => {
  const l = espiar(t);
  for (const [env, c] of [[{ ...base, GEMINI_API_KEY_2: undefined }, 'suyo'], [{ ...base, CODIGO_2: undefined }, 'undefined'], [{ ...base, GEMINI_API_KEY_3: undefined }, 'tercero'], [base, 'otro'], [base, '']]) assert.equal((await pedir(env, c)).status, 401);
  assert.equal(l.size, 0);
});
test('sin Google, sus notificaciones no se mezclan con las del dueño', async () => {
  const nombres = [], env = { ...base, AVISOS: { idFromName: (n) => nombres.push(n), get: () => ({ fetch: async () => new Response('{}') }) } };
  await pedir(env, 'suyo', 'avisos'); await pedir(env, 'tercero', 'avisos'); await pedir(env, 'mio', 'avisos'); assert.deepEqual(nombres, ['invitado', 'invitado-3', 'yo']);
});
