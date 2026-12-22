// Convierte rag/*.md en src/indice.json. Con la llave agrega vectores; sin ella deja solo el texto.
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { vectorizar, MODELO_VECTOR, DIMENSIONES } from '../src/gemini.js';

const raiz = new URL('..', import.meta.url);
const trozos = readdirSync(new URL('rag/', raiz)).filter((f) => f.endsWith('.md')).sort().flatMap((f) => {
  const [cabeza, ...secciones] = readFileSync(new URL(`rag/${f}`, raiz), 'utf8').split(/^## /m);
  const tema = cabeza.match(/^# (.+)$/m)[1].trim();
  return secciones.map((s) => { const [titulo, ...resto] = s.split('\n'); return { tema, titulo: titulo.trim(), texto: resto.join('\n').trim() }; });
});

const env = new URL('.dev.vars', raiz);
const llave = existsSync(env) && readFileSync(env, 'utf8').match(/^GEMINI_API_KEY=(.+)$/m)?.[1];
if (llave) {
  for (let i = 0; i < trozos.length; i += 10) {
    await Promise.all(trozos.slice(i, i + 10).map(async (t) => {
      // La red o el cupo por minuto pueden fallar un momento: reintenta antes de rendirse
      for (let n = 1; !t.v; n++) {
        try { t.v = (await vectorizar(llave, `title: ${t.titulo} | text: ${t.texto}`, 20000)).map((x) => +x.toFixed(4)); }
        catch (e) { if (n === 4) throw e; await new Promise((s) => setTimeout(s, n * 4000)); }
      }
    }));
  }
}
writeFileSync(new URL('src/indice.json', raiz), JSON.stringify({ modelo: llave ? MODELO_VECTOR : null, dimensiones: DIMENSIONES, trozos }));
console.log(`${trozos.length} apuntes, ${trozos.filter((t) => t.v).length} con vector`);
