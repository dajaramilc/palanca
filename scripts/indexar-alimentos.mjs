// Ejecutar con GEMINI_API_KEY. Cada lote guardado permite retomar el trabajo si se agota el cupo.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { setTimeout as esperar } from 'node:timers/promises';
import tabla from '../public/datos/alimentos.json' with { type: 'json' };
import { vectorizarVarios, DIMENSIONES as dim, MODELO_VECTOR } from '../src/gemini.js';

const llave = process.env.GEMINI_API_KEY;
if (!llave) throw new Error('Define GEMINI_API_KEY antes de indexar.');
const archivo = new URL('../src/vectores-alimentos.json', import.meta.url);
const antes = existsSync(archivo) ? JSON.parse(readFileSync(archivo, 'utf8')) : {};
const datos = Buffer.from(antes.datos || '', 'base64');
const posiciones = new Map((antes.ids || []).map((id, i) => [id, i * dim]));
const filas = tabla.alimentos.map((fila) => {
  const [id, nombre, grupo] = fila, texto = `title: ${nombre} | text: ${fila[12]}, ${grupo}`;
  const huella = createHash('sha256').update(MODELO_VECTOR + texto).digest('hex').slice(0, 16);
  const i = posiciones.get(id);
  const vale = antes.dim === dim && antes.huellas?.[id] === huella && i + dim <= datos.length;
  return { id, texto, huella, vector: vale ? datos.subarray(i, i + dim) : null };
});

function guardar() {
  const listas = filas.filter((f) => f.vector);
  writeFileSync(archivo, JSON.stringify({ dim, ids: listas.map((f) => f.id),
    datos: Buffer.concat(listas.map((f) => f.vector)).toString('base64'),
    huellas: Object.fromEntries(listas.map((f) => [f.id, f.huella])) }));
  console.log(`${listas.length} de ${filas.length} alimentos con vector`);
}

const faltan = filas.filter((f) => !f.vector);
if (!faltan.length) guardar();
for (let i = 0; i < faltan.length; i += 50) {
  const lote = faltan.slice(i, i + 50);
  for (let intento = 1; ; intento++) {
    try {
      const vectores = await vectorizarVarios(llave, lote.map((f) => f.texto), 20000);
      lote.forEach((f, j) => {
        const v = vectores[j], norma = v?.length === dim && v.every(Number.isFinite) && Math.hypot(...v);
        if (!norma) throw new Error(`Vector inválido para ${f.id}`);
        f.vector = Buffer.from(v.map((x) => Math.round(127 * x / norma)));
      });
      guardar();
      if (i + 50 < faltan.length) await esperar(33000); // el plan gratuito deja 100 textos por minuto
      break;
    } catch (e) {
      if (intento >= 5 || ![429, 503].includes(e.estado)) throw e;
      await esperar(e.estado === 429 ? 62000 : 4000 * 2 ** (intento - 1));
    }
  }
}
