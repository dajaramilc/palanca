import test from 'node:test';
import assert from 'node:assert/strict';
import { escaneo } from '../src/escaneo.js';

const FOTO = '/9j/' + 'A'.repeat(40);
const datos = { sexo: 'h', edad: 20, altura: 175, peso: 72, medida: { simetria: 94, hombroCintura: 1.4, otra: 'ignora esto' } };
const pedido = (extra = {}) => ({ fotos: [FOTO, FOTO], lados: ['frente', 'perfil'], datos, ...extra });
const buena = { sirve: true, motivo: '', grupos: { hombros: 70, pecho: 60, brazos: 140, espalda: null, abdomen: 55.4, piernas: -3 }, grasa: { min: 16, max: 15 }, fuerte: ['hombros', 'hombros', 'nariz'], mejorar: [{ grupo: 'piernas', porque: 'x'.repeat(400) }, { grupo: 'piernas', porque: 'otra' }, { grupo: 'cara', porque: 'no' }], resumen: 'Bien.', seguro: 3 };

// Simula a Gemini sin salir a la red
function conGemini(t, respuesta) {
  const enviados = [];
  t.mock.method(globalThis, 'fetch', async (url, op) => {
    enviados.push({ url: String(url), cuerpo: JSON.parse(op.body) });
    return Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(respuesta) }] } }] });
  });
  return enviados;
}
const pedir = async (cuerpo) => (await escaneo({ GEMINI_API_KEY: 'x' }, cuerpo)).json();

test('rechaza menores y peticiones sin edad antes de llamar a la IA', async (t) => {
  const enviados = conGemini(t, buena);
  for (const edad of [17, undefined, '25', 19.5]) await assert.rejects(pedir(pedido({ datos: { ...datos, edad } })), (e) => e.mostrar === 403);
  await assert.rejects(pedir(pedido({ datos: undefined })), (e) => e.mostrar === 403);
  assert.equal(enviados.length, 0);
});

test('rechaza fotos y lados que no cuadran', async (t) => {
  const enviados = conGemini(t, buena);
  for (const mal of [{ fotos: [] }, { fotos: [FOTO, 'hola'] }, { lados: ['frente'] }, { lados: ['frente', 'frente'] }, { lados: ['frente', 'arriba'] }]) {
    await assert.rejects(pedir(pedido(mal)), (e) => e.mostrar === 400, JSON.stringify(mal));
  }
  assert.equal(enviados.length, 0);
});

test('manda las fotos con un esquema y acota lo que vuelve; el total lo calcula el código', async (t) => {
  const enviados = conGemini(t, buena);
  const r = await pedir(pedido());
  const partes = enviados[0].cuerpo.contents[0].parts;
  assert.equal(partes.filter((p) => p.inlineData).length, 2);
  assert.doesNotMatch(partes.at(-1).text, /ignora esto/);
  assert.ok(enviados[0].cuerpo.generationConfig.responseSchema.properties.grupos);
  assert.deepEqual(r.grupos, { hombros: 70, pecho: 60, brazos: 100, espalda: null, abdomen: 55, piernas: 0 });
  assert.equal(r.total, 57);
  assert.deepEqual(r.grasa, { min: 13, max: 18 });
  assert.deepEqual(r.fuerte, ['hombros']);
  assert.equal(r.mejorar.length, 1);
  assert.equal(r.mejorar[0].porque.length, 160);
  assert.equal(r.seguro, 1);
});

test('si la foto no sirve, solo vuelve el motivo', async (t) => {
  conGemini(t, { ...buena, sirve: false, motivo: 'No veo a una sola persona. Repite la foto a solas.' });
  assert.deepEqual(await pedir(pedido()), { sirve: false, motivo: 'No veo a una sola persona. Repite la foto a solas.' });
});

test('sin ningún grupo visible tampoco sirve', async (t) => {
  conGemini(t, { ...buena, grupos: {} });
  const r = await pedir(pedido());
  assert.equal(r.sirve, false);
  assert.ok(r.motivo);
});

test('sin cupo en Gemini el escaneo lo hace NVIDIA y queda marcado', async (t) => {
  const urls = [];
  t.mock.method(console, 'log', () => {});
  t.mock.method(globalThis, 'fetch', async (url) => {
    urls.push(String(url));
    return String(url).includes('nvidia.com') ? Response.json({ choices: [{ message: { content: JSON.stringify(buena) } }] }) : new Response('', { status: 429 });
  });
  const r = await (await escaneo({ GEMINI_API_KEY: 'x', NVIDIA_API_KEY: 'n' }, pedido())).json();
  assert.equal(r.respaldo, true);
  assert.equal(r.total, 57);
  assert.match(urls.at(-1), /nvidia\.com/);
  await assert.rejects(pedir(pedido()), (e) => e.estado === 429); // sin llave de NVIDIA, igual que antes
});
