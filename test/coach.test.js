import test from 'node:test';
import assert from 'node:assert/strict';
import { coach, ajustar, armarEntreno, leerRespuesta, APUNTES } from '../src/coach.js';
import { minutos } from '../public/logica/plan.js';

const env = { GEMINI_API_KEY: 'simulada' };
const vectorFalso = Array(256).fill(0.1);

// Simula respuestas de fetch para embedContent y generateContent de Gemini
function simular(t, respuestas) {
  const llamadas = [];
  let i = 0;
  t.mock.method(globalThis, 'fetch', async (url, op) => {
    const cuerpo = JSON.parse(op.body);
    llamadas.push({ url, cuerpo });
    if (url.endsWith(':embedContent')) {
      const v = typeof respuestas.vector === 'function' ? respuestas.vector() : respuestas.vector;
      if (v instanceof Error) throw v;
      if (typeof v === 'number') return new Response('', { status: v });
      return Response.json({ embedding: { values: v || vectorFalso } });
    }
    const lista = Array.isArray(respuestas.generar) ? respuestas.generar : [respuestas.generar];
    const paso = lista[Math.min(i++, lista.length - 1)];
    const r = typeof paso === 'function' ? paso(llamadas.length, cuerpo) : paso;
    if (r instanceof Error) throw r;
    if (typeof r === 'number') return new Response('', { status: r });
    return Response.json({ candidates: [{ content: { parts: [{ text: typeof r === 'string' ? r : JSON.stringify(r) }] } }] });
  });
  return llamadas;
}

test('coach: respuesta normal con citas verificadas y sin entreno', async (t) => {
  assert.ok(APUNTES > 10);
  const llamadas = simular(t, {
    generar: { respuesta: 'Haz 4 series de dominadas con 2 minutos de descanso [1, 3].', entreno: null },
  });
  const res = await coach(env, {
    mensajes: [{ rol: 'yo', texto: '¿Cómo progreso en dominadas?' }],
    contexto: 'Nivel intermedio, barra disponible.',
    disponibles: ['dom', 'flex', 'sent'],
  });
  assert.equal(res.status, 200);
  const datos = await res.json();
  assert.equal(datos.texto, 'Haz 4 series de dominadas con 2 minutos de descanso [1, 3].');
  assert.equal(datos.entreno, null);
  assert.equal(datos.porSignificado, true);
  assert.deepEqual(datos.fuentes.map((f) => f.n), [1, 3]);
  for (const f of datos.fuentes) {
    assert.ok(f.tema && f.titulo && f.texto);
    assert.equal(typeof f.fuente, 'string');
  }
  const gen = llamadas.find((l) => l.url.endsWith(':generateContent'));
  assert.equal(gen.cuerpo.generationConfig.responseSchema.type, 'OBJECT');
});

test('coach: ignora citas inventadas y funciona si falla el vector', async (t) => {
  simular(t, {
    vector: 503,
    generar: { respuesta: 'Descansa bien entre series [0] [2] [9] [99].', entreno: null },
  });
  const res = await coach(env, {
    mensajes: [{ rol: 'yo', texto: '¿Cuánto descanso entre series de fuerza?' }],
    contexto: 'Objetivo fuerza.',
  });
  const datos = await res.json();
  assert.equal(datos.porSignificado, false);
  assert.deepEqual(datos.fuentes.map((f) => f.n), [2]);
  assert.equal(datos.entreno, null);
});

test('coach: entreno propuesto filtra ids inventados, acota valores y recorta al límite de tiempo', async (t) => {
  simular(t, {
    generar: {
      respuesta: 'Aquí tienes un entreno rápido para hoy [1].',
      entreno: {
        motivo: 'Entreno corto de empuje y tirón.',
        limite: 12,
        items: [
          { ej: 'dom', series: 9, descanso: 300 },
          { ej: 'dom', series: 4, descanso: 90 },
          { ej: 'inventado-xyz', series: 4, descanso: 90 },
          { ej: 'banca', series: 4, descanso: 90 },
          { ej: 'flex', series: 0, descanso: 10 },
          { ej: 'sent', series: 6, descanso: 180 },
          { ej: 'hollow', series: 5, descanso: 120 },
        ],
      },
    },
  });
  const res = await coach(env, {
    mensajes: [{ rol: 'yo', texto: 'Ármame un entreno de 12 minutos para hoy' }],
    contexto: 'Sin gimnasio.',
    items: [{ ej: 'flex', series: 3, descanso: 90 }],
    disponibles: ['dom', 'flex', 'sent', 'hollow'],
  });
  assert.equal(res.status, 200);
  const datos = await res.json();
  assert.ok(datos.entreno);
  // banca no estaba en disponibles, inventado-xyz no existe y dom estaba repetido
  const ids = datos.entreno.items.map((i) => i.ej);
  assert.ok(ids.every((id) => ['dom', 'flex', 'sent', 'hollow'].includes(id)));
  assert.equal(new Set(ids).size, ids.length);
  for (const item of datos.entreno.items) {
    assert.ok(item.series >= 1 && item.series <= 6);
    assert.ok(item.descanso >= 30 && item.descanso <= 180);
  }
  assert.ok(minutos(datos.entreno.items) <= 12);
  assert.match(datos.entreno.motivo, /Quité algunas series para que quepa en 12 minutos\./);
});

test('coach: si todos los ids del entreno son inventados conserva la respuesta sin entreno', async (t) => {
  simular(t, {
    generar: {
      respuesta: 'Prueba entrenar torso hoy [1].',
      entreno: { motivo: 'Torso', limite: 0, items: [{ ej: 'no-existe', series: 3, descanso: 60 }] },
    },
  });
  const res = await coach(env, {
    mensajes: [{ rol: 'yo', texto: 'Dame una rutina' }],
    disponibles: ['flex', 'dom'],
  });
  const datos = await res.json();
  assert.equal(datos.texto, 'Prueba entrenar torso hoy [1].');
  assert.equal(datos.entreno, null);
});

test('coach: si el JSON llega mal o como texto plano no pierde la respuesta', async (t) => {
  // 1) Campo entreno mal formado dentro de JSON válido
  simular(t, { generar: { respuesta: 'Haz flexiones inclinadas [1].', entreno: 'no-es-objeto' } });
  let datos = await (await coach(env, { mensajes: [{ rol: 'yo', texto: '¿Cómo empiezo flexiones?' }], disponibles: ['flex'] })).json();
  assert.equal(datos.texto, 'Haz flexiones inclinadas [1].');
  assert.equal(datos.entreno, null);

  // 2) JSON con cadena sola
  simular(t, { generar: JSON.stringify('Calienta 5 minutos antes de tirar [1].') });
  datos = await (await coach(env, { mensajes: [{ rol: 'yo', texto: '¿Cómo caliento?' }], disponibles: ['flex'] })).json();
  assert.equal(datos.texto, 'Calienta 5 minutos antes de tirar [1].');
  assert.equal(datos.entreno, null);

  // 3) Gemini devuelve texto plano (rompe el esquema y activa el respaldo sin esquema)
  simular(t, { generar: 'Sube 1 repetición por semana cuando completes el rango [1].' });
  datos = await (await coach(env, { mensajes: [{ rol: 'yo', texto: '¿Cuándo subo?' }], disponibles: ['flex'] })).json();
  assert.equal(datos.texto, 'Sube 1 repetición por semana cuando completes el rango [1].');
  assert.equal(datos.entreno, null);
  assert.deepEqual(datos.fuentes.map((f) => f.n), [1]);

  // 4) JSON vacío cae al respaldo sin esquema
  simular(t, { generar: [{}, 'Mantén los codos cerca del cuerpo [1].'] });
  datos = await (await coach(env, { mensajes: [{ rol: 'yo', texto: 'Técnica de flexiones' }], disponibles: ['flex'] })).json();
  assert.equal(datos.texto, 'Mantén los codos cerca del cuerpo [1].');
  assert.equal(datos.entreno, null);

  // 5) JSON cortado a mitad rescata el campo respuesta sin basura JSON
  const cortado = leerRespuesta('{"respuesta": "Descansa 90 s entre series [2].", "entreno": {"motivo": "cor', ['flex']);
  assert.equal(cortado.texto, 'Descansa 90 s entre series [2].');
  assert.equal(cortado.entreno, null);
});

test('coach: rechaza mensajes vacíos y recorta historiales o mensajes enormes', async (t) => {
  const llamadas = simular(t, { generar: { respuesta: 'Entendido.', entreno: null } });
  for (const malo of [[], null, [{ rol: 'yo', texto: '   ' }], [{ rol: 'coach', texto: 'Hola' }]]) {
    const r = await coach(env, { mensajes: malo });
    assert.equal(r.status, 400);
  }
  assert.equal(llamadas.length, 0);

  // Historial de 14 mensajes, empezando por coach y con texto y contexto enormes
  const muchos = [
    { rol: 'coach', texto: 'Saludo viejo' },
    ...Array.from({ length: 12 }, (_, k) => ({ rol: k % 2 ? 'coach' : 'yo', texto: `Mensaje ${k}` })),
    { rol: 'yo', texto: 'a'.repeat(5000) },
  ];
  const res = await coach(env, { mensajes: muchos, contexto: 'c'.repeat(9000) });
  assert.equal(res.status, 200);
  const gen = llamadas.find((l) => l.url.endsWith(':generateContent'));
  assert.ok(gen.cuerpo.contents.length <= 8);
  assert.equal(gen.cuerpo.contents[0].role, 'user');
  assert.equal(gen.cuerpo.contents.at(-1).parts[0].text.length, 2000);
  assert.ok(gen.cuerpo.systemInstruction.parts[0].text.length < 15000);
});

test('coach: propaga errores de cupo o saturación de Gemini', async (t) => {
  simular(t, { generar: 429 });
  await assert.rejects(
    () => coach(env, { mensajes: [{ rol: 'yo', texto: 'Hola' }] }),
    (e) => e.estado === 429,
  );
});

test('ajustar: mantiene contrato externo, comparte validación y recorte de tiempo', async (t) => {
  assert.equal((await ajustar(env, { pedido: '   ', disponibles: ['flex'] })).status, 400);
  assert.equal((await ajustar(env, { pedido: 'Más corto', disponibles: ['no-existe'] })).status, 400);

  simular(t, {
    generar: {
      motivo: 'Cambié la barra por flexiones.',
      limite: 10,
      items: [
        { ej: 'flex', series: 6, descanso: 150 },
        { ej: 'sent', series: 6, descanso: 150 },
        { ej: 'falso', series: 4, descanso: 90 },
      ],
    },
  });
  const res = await ajustar(env, {
    pedido: 'Solo tengo 10 minutos',
    items: [{ ej: 'dom', series: 4, descanso: 120 }],
    disponibles: ['flex', 'sent'],
    contexto: 'Casa.',
  });
  assert.equal(res.status, 200);
  const datos = await res.json();
  assert.deepEqual(Object.keys(datos).sort(), ['items', 'motivo']);
  assert.ok(datos.items.every((i) => ['flex', 'sent'].includes(i.ej)));
  assert.ok(minutos(datos.items) <= 10);
  assert.match(datos.motivo, /10 minutos/);

  // Si no queda ningún ejercicio válido devuelve 422
  simular(t, { generar: { motivo: 'Nada', limite: 0, items: [{ ej: 'falso', series: 3, descanso: 60 }] } });
  const vacio = await ajustar(env, { pedido: 'Cambia', items: [], disponibles: ['flex'], contexto: '' });
  assert.equal(vacio.status, 422);

  // armarEntreno limita a 8 ejercicios como máximo
  const diez = Array.from({ length: 10 }, (_, k) => ({
    ej: ['flex', 'dom', 'sent', 'hollow', 'fondo', 'pica', 'puente', 'zancada', 'bulgara', 'remo-aus'][k],
    series: 3,
    descanso: 60,
  }));
  const armado = armarEntreno({ motivo: 'Muchos', limite: 0, items: diez }, diez.map((x) => x.ej));
  assert.equal(armado.items.length, 8);
});
