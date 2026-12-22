import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import tabla from '../public/datos/alimentos.json' with { type: 'json' };
import { buscarAlimentos, parejos } from '../src/alimentos.js';

// Aísla el JSON en memoria para que la prueba funcione también después de indexar.
async function conIndice(nombre, indice) {
  const gancho = registerHooks({
    resolve(spec, ctx, siguiente) {
      if (spec === './vectores-alimentos.json') return { url: 'data:application/json,' + encodeURIComponent(JSON.stringify(indice)), shortCircuit: true };
      return siguiente(spec === './alimentos.js' ? spec + '?' + nombre : spec, ctx);
    },
  });
  try {
    const { comida } = await import('../src/comida.js?' + nombre);
    const { buscarAlimentos } = await import('../src/alimentos.js?' + nombre);
    return { comida, buscarAlimentos };
  } finally { gancho.deregister(); }
}
const { comida } = await conIndice('vacio', { dim: 256, ids: [], datos: '' });

const consultas = [
  ['dos huevos pericos', 'huevos-pericos'], ['arroz blanco', 'arroz-blanco-cocido'],
  ['ají casero', 'aji-casero'], ['bandeja paisa', 'bandeja-paisa'],
  ['fríjoles paisas', 'frijoles-colombianos'], ['arepa con quesito', 'arepa-de-queso'],
  ['arepa de huevo costeña', 'arepa-de-huevo'], ['arepa de choclo con queso', 'arepa-de-choclo-con-queso'],
  ['arroz con coco costeño', 'arroz-con-coco'], ['sancocho de gallina', 'sancocho-de-gallina'],
  ['sancocho trifasico', 'sancocho-trifasico'], ['agua de panela con limón', 'aguapanela-con-limon'],
  ['tamal tolimense', 'tamal-tolimense'], ['ajiaco bogotano', 'ajiaco'],
  ['patacones', 'platano-verde-frito-patacon'], ['patacones con hogao', 'patacon-con-hogao'],
  ['empanadas de carne', 'empanada-de-carne'], ['arroz con pollo', 'arroz-con-pollo'],
  ['sopa de mondongo', 'mondongo'], ['yuca hervida', 'yuca-cocida'],
  ['lechona tolimense', 'lechona'], ['mojarra frita', 'mojarra-frita'],
  ['un tinto sin azúcar', 'cafe-negro'], ['jugo de mora en leche sin azúcar', 'jugo-de-mora-en-leche-sin-azucar'],
  ['pan de bono', 'pandebono'], ['queso campesino', 'queso-fresco'],
  ['arroz atollado valluno', 'arroz-atollado'], ['pollo sudado', 'sudado-de-pollo'],
  ['plátanos maduros fritos', 'platano-maduro-frito'], ['posta negra cartagenera', 'posta-negra'],
  ['papa salada', 'papa-cocida-con-cascara-pelada-despues'], ['carne desmechada', 'carne-desmechada'],
  ['caldo de costilla', 'caldo-de-costilla'], ['una taza de arroz integral cocido', 'arroz-integral-cocido'],
  ['café con leche', 'cafe-con-leche'], ['mazamorra paisa', 'mazamorra-con-leche'],
  ['jugo de lulo con azúcar', 'jugo-de-lulo-con-azucar'], ['bocadillo con queso', 'bocadillo-con-queso'],
  ['banano con avena y maní', 'batido-de-banano-avena-y-mani'], ['arroz con leche', 'arroz-con-leche-casero'],
];

test('primer puesto por palabras en 40 consultas colombianas', (t) => {
  assert.equal(consultas.length, 40);
  const fallas = [];
  for (const [nombre, id] of consultas) {
    const primero = buscarAlimentos(nombre, null)[0]?.id;
    if (primero !== id) fallas.push([nombre, primero, id]);
  }
  t.diagnostic(`${40 - fallas.length}/40 aciertos. Fallas: ${JSON.stringify(fallas)}`);
  assert.ok(fallas.length <= 4);
});

test('estado, preparación, ingrediente, plato y margen', () => {
  for (const [nombre, opciones, id] of [
    ['arroz', { crudo: true }, 'arroz-blanco-crudo'], ['arroz', { crudo: false }, 'arroz-blanco-cocido'],
    ['arroz sin aceite', {}, 'arroz-blanco-cocido'], ['pollo', { preparacion: 'hervido' }, 'pollo-hervido-sin-piel'],
    ['plátano maduro', { preparacion: 'asado' }, 'platano-maduro-asado'],
    ['plátano maduro', { preparacion: 'frito' }, 'platano-maduro-frito'],
    ['huevos', { preparacion: 'revueltos' }, 'huevo-revuelto'], ['huevo', { preparacion: 'hervido' }, 'huevo-cocido'],
    ['batata', { preparacion: 'al horno' }, 'batata-al-horno'],
    ['arroz con pollo', { crudo: false }, 'arroz-con-pollo'],
  ]) assert.equal(buscarAlimentos(nombre, null, { ...opciones, n: 1 })[0]?.id, id);
  assert.ok(parejos(buscarAlimentos('sancocho')));
  assert.ok(!parejos(buscarAlimentos('sancocho de gallina')));
  assert.deepEqual(buscarAlimentos('zumbalú frito'), []);
});

function medir(t, buscar, vector) {
  const tiempos = [];
  // El límite del Worker es CPU del hilo, sin contar esperas ni otros hilos de Node.
  const cpu = process.threadCpuUsage || process.cpuUsage;
  for (let i = 0; i < 35; i++) {
    const inicio = cpu();
    for (let j = 0; j < 10; j++) buscar(consultas[j][0], vector);
    const { user, system } = cpu(inicio);
    if (i >= 10) tiempos.push((user + system) / 1000);
  }
  const mediana = tiempos.sort((a, b) => a - b)[12];
  t.diagnostic(`10 búsquedas en caliente, mediana de 25 lotes: ${mediana.toFixed(2)} ms de CPU`);
  assert.ok(mediana < (process.env.CI ? 30 : 8)); // Las máquinas de CI son más lentas que la meta local.
}
test('10 búsquedas por palabras en menos de 8 ms', (t) => medir(t, buscarAlimentos, null));

const env = { GEMINI_API_KEY: 'simulada' }, foto = '/9j/AA==';
const pedir = async (cuerpo) => (await comida(env, cuerpo)).json();
const escrito = { modo: 'texto', texto: 'dos huevos pericos' };
const entrada = { modo: 'foto', fotos: [foto, foto], plato: 26, texto: 'sin aceite' };
const producto = { modo: 'etiqueta', fotos: [foto] };
const despensa = { modo: 'ideas', queda: { kcal: 500, p: 30, c: 60, g: 15 }, tengo: 'huevos, arroz y atún', dieta: 'normal', evita: ['tomate'] };
const plato = (...nombres) => ({ nombre: 'Almuerzo', items: nombres.map((nombre) => ({ nombre, g: 150, min: 120, max: 180, seguro: 0.8 })) });
function simular(t, ...respuestas) {
  const llamadas = [];
  t.mock.method(globalThis, 'fetch', async (url, op) => {
    llamadas.push({ url, ...JSON.parse(op.body) });
    const paso = respuestas.shift(), r = typeof paso === 'function' ? paso() : paso;
    if (r instanceof Error) throw r;
    if (typeof r === 'number') return new Response('', { status: r });
    if (url.endsWith(':batchEmbedContents')) return Response.json(r || { embeddings: [] });
    return Response.json({ candidates: [{ content: { parts: [{ text: typeof r === 'string' ? r : JSON.stringify(r) }] } }] });
  });
  return llamadas;
}

test('foto con descripción, dos ángulos, límites, supuestos y preguntas', async (t) => {
  const pregunta = { texto: '¿Llevaba mantequilla?', opciones: [{ texto: 'Sí', nombre: 'Mantequilla con sal', g: 15 },
    { texto: 'No', g: 0 }, { texto: 'Otra', id: 'inventado', g: 15 }] };
  const llamadas = simular(t, { nombre: 'Almuerzo', items: [
    { nombre: 'Arroz blanco cocido', g: 150, min: 220, max: 50, seguro: 2, id: 'falso', kcal: 100 },
    { nombre: 'Huevo frito', g: -9, min: -1, max: 5000, seguro: -2, unidades: 2, supuesto: true },
    { nombre: 'Tirulín', g: 9000, id: 'inventado' }, ...Array(16).fill({ nombre: 'Banano', g: 80 }),
  ], preguntas: [pregunta, pregunta, pregunta] });
  const r = await pedir(entrada), partes = llamadas[0].contents[0].parts;
  assert.equal(llamadas[0].generationConfig.responseSchema.type, 'OBJECT');
  assert.deepEqual(partes.slice(0, 2).map((p) => p.inlineData.data), entrada.fotos);
  assert.deepEqual(JSON.parse(partes[2].text), { texto: 'sin aceite', plato: 26 });
  assert.equal(r.items.length, 14);
  const [a, b, c] = r.items;
  assert.deepEqual([a.id, a.g, a.min, a.max, a.seguro, a.kcal], ['arroz-blanco-cocido', 150, 150, 150, 1, undefined]);
  assert.deepEqual([b.g, b.min, b.max, b.seguro, b.unidades, b.supuesto], [1, 1, 3000, 0, 2, true]);
  assert.deepEqual([c.g, c.id, c.otras], [3000, null, []]);
  assert.equal(r.preguntas.length, 2);
  assert.deepEqual(r.preguntas[0].opciones, [{ texto: 'Sí', id: 'mantequilla-con-sal', g: 15 }, { texto: 'No', id: null, g: 0 }]);
});

test('texto sin fotos, descarta basura y no desempata un nombre exacto', async (t) => {
  const llamadas = simular(t, 'ruido {"items":[]}', { items: [null, {}, { nombre: 'A', g: 'mucho' }, ...plato('Huevos pericos').items] });
  const r = await pedir(escrito);
  assert.equal(llamadas.length, 2);
  assert.equal(llamadas[1].contents[0].parts.length, 1);
  assert.equal(r.items.length, 1);
  assert.equal(r.items[0].id, 'huevos-pericos');
  assert.ok(r.items[0].otras.length <= 5);
});

test('una sola consulta de desempate sin fotos, ignora ids ajenos y conserva alternativas', async (t) => {
  const llamadas = simular(t, plato('Sancocho', 'Tamal', 'Banano'), { elecciones: [
    { indice: 0, id: 'sancocho-de-res' }, { indice: 1, id: 'banano' },
  ] });
  const r = await pedir(entrada);
  assert.equal(llamadas.length, 2);
  const partes = llamadas[1].contents[0].parts;
  assert.equal(partes.length, 1);
  assert.deepEqual(JSON.parse(partes[0].text).dudas.map((d) => d.indice), [0, 1]);
  assert.equal(r.items[0].id, 'sancocho-de-res');
  assert.ok(r.items[0].otras.includes('sancocho-de-gallina'));
  assert.ok(!r.items[0].otras.includes(r.items[0].id));
  assert.equal(r.items[1].id, buscarAlimentos('tamal')[0].id);
});

test('con fallo del desempate o poco tiempo conserva el primero', async (t) => {
  let ahora = 0;
  t.mock.method(Date, 'now', () => ahora);
  const llamadas = simular(t, plato('Sancocho'), 403, () => { ahora += 57900; return plato('Sancocho'); });
  for (let i = 0; i < 2; i++) assert.equal((await pedir(escrito)).items[0].id, 'sancocho-de-gallina');
  assert.equal(llamadas.length, 3);
});

test('agotado el presupuesto no inicia otro intento', async (t) => {
  let ahora = 0;
  t.mock.method(Date, 'now', () => ahora);
  const llamadas = simular(t, () => { ahora += 25000; return 503; }, () => { ahora += 18000; return 429; },
    () => { ahora += 15000; return new DOMException('Tiempo', 'TimeoutError'); });
  await assert.rejects(pedir(entrada), { estado: 504 });
  assert.equal(llamadas.length, 3);
});

test('foto sin comida y respuesta imposible de leer', async (t) => {
  simular(t, { items: [], aviso: 'No veo comida.' }, 'basura', '[] ruido', 'sin datos', 'null', {});
  assert.deepEqual(await pedir(entrada), { nombre: '', items: [], preguntas: [], aviso: 'No veo comida.' });
  await assert.rejects(pedir(escrito), { estado: 502 });
  await assert.rejects(pedir(escrito), { mostrar: 502 });
  await assert.rejects(pedir(escrito), { mostrar: 422 });
});

test('rechaza entradas y fotos inválidas sin consultar la IA', async (t) => {
  const llamadas = simular(t);
  for (const x of [null, {}, { modo: 'texto', texto: ' ' }, { modo: 'ideas' }, { modo: 'foto' },
    { ...entrada, fotos: ['png'] }, { ...entrada, fotos: [foto, 3] }, { ...entrada, fotos: ['/9j/A'] },
    { ...producto, fotos: [foto, foto] }]) await assert.rejects(pedir(x), { mostrar: 400 });
  await assert.rejects(pedir({ ...entrada, fotos: ['/9j/' + 'A'.repeat(2800000)] }), { mostrar: 413 });
  assert.equal(llamadas.length, 0);
});

test('etiqueta por porción y por 100 g, ilegibles, valores imposibles y energía incoherente', async (t) => {
  const e = { nombre: 'Pan', marca: 'Casa', porcion: 25, por: 'porcion', v: [65, 2, 12, 1, null, 1, 0, 80] };
  simular(t, e, { ...e, por: '100g', v: [600, 8, 48, 4, 150, -1, 0, 320], dudas: ['marca'] }, { ...e, porcion: null }, { por: '100g' });
  assert.deepEqual(await pedir(producto), { ...e, v: [260, 8, 48, 4, null, 4, 0, 320], dudas: ['fibra'] });
  const r = await pedir(producto);
  assert.deepEqual(r.v, [600, 8, 48, 4, null, null, 0, 320]);
  assert.deepEqual(r.dudas, ['marca', 'fibra', 'azucar', 'kcal']);
  await assert.rejects(pedir(producto), { mostrar: 422 });
  await assert.rejects(pedir(producto), { mostrar: 422 });
});

test('tres ideas de la lista, dentro de la energía disponible y sin ids inventados', async (t) => {
  const ideas = ['huevo-cocido', 'arroz-blanco-cocido', 'atun-en-agua-enlatado'].map((id) => ({
    nombre: id, como: 'Prepara. Sirve.', items: [{ id, g: 8000 }, { id: 'inventado', g: 3 }, { id: 'tomate', g: 10 }],
  }));
  const llamadas = simular(t, { ideas }, { ideas: ideas.slice(1) });
  const r = await pedir(despensa);
  const datos = JSON.parse(llamadas[0].contents[0].parts[0].text);
  assert.ok(datos.tabla.length < 25 && !datos.tabla.some(([id]) => id === 'tomate'));
  assert.equal(r.ideas.length, 3);
  r.ideas.forEach(({ items }, i) => {
    assert.equal(items.length, 1);
    const [{ id, g }] = items;
    assert.equal(id, ideas[i].items[0].id);
    assert.ok(g >= 1 && g <= 3000 && g * tabla.alimentos.find((f) => f[0] === id)[3] / 100 <= 500);
  });
  await assert.rejects(pedir(despensa), { mostrar: 422 });
});

test('las ideas excluyen alimentos de la dieta, incluso en platos compuestos', async (t) => {
  const llamadas = simular(t, { ideas: [] });
  await assert.rejects(pedir({ ...despensa, dieta: 'vegana', tengo: 'arroz con pollo, arepa de queso, huevos', evita: ['tomates'] }), { mostrar: 422 });
  const { tabla } = JSON.parse(llamadas[0].contents[0].parts[0].text);
  assert.ok(tabla.some(([id]) => id === 'arroz-blanco-cocido'));
  assert.ok(tabla.every(([id]) => !/pollo|huevo|atun|queso|tomate/.test(id)));
});

test('índice parcial Int8, un lote de consultas, caída de vectores y rendimiento', async (t) => {
  const ids = tabla.alimentos.map((f) => f[0]).filter((id) => id !== 'huevos-pericos');
  const datos = Buffer.alloc(ids.length * 256);
  ids.forEach((id, i) => { datos[256 * i] = id === 'banano' ? 127 : -127; });
  const indice = { dim: 256, ids, datos: datos.toString('base64') };
  const { comida: conVectores, buscarAlimentos: buscar } = await conIndice('parcial', indice);
  const values = [1, ...Array(255).fill(0)], r = plato('Nombrelocal', 'Huevos pericos');
  const llamadas = simular(t, r, { embeddings: [{ values }, { values: [0] }] }, r, 503);
  const primera = await (await conVectores(env, escrito)).json();
  assert.deepEqual(primera.items.map((x) => x.id), ['banano', 'huevos-pericos']);
  assert.equal(llamadas[1].requests.length, 2);
  const segunda = await (await conVectores(env, escrito)).json();
  assert.deepEqual(segunda.items.map((x) => x.id), [null, 'huevos-pericos']);
  assert.equal(llamadas.length, 4);
  medir(t, buscar, values);
});
