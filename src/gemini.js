// Llamadas a la API de Gemini (nivel gratuito).
import { generarClaude } from './claude.js';
import { generarNvidia } from './nvidia.js';

const BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
// Del mejor al más liviano, con su espera máxima: el siguiente entra si el anterior está saturado o sin cupo
const MODELOS = [['gemini-helium', 12000], ['gemini-3.8-flash', 8000], ['gemini-flash-lite-latest', 20000]];
// Con fotos tarda más. Las esperas dejan siempre tiempo para el liviano, que responde cuando los otros dos están saturados
const CON_FOTO = [['gemini-helium', 27000], ['gemini-3.8-flash', 12000], ['gemini-flash-lite-latest', 19000]];
export const MODELO_VECTOR = 'gemini-embedding-2';
export const DIMENSIONES = 256;

const pedir = (llave, ruta, cuerpo, ms) => fetch(`${BASE}/${ruta}`, {
  method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': llave },
  body: JSON.stringify(cuerpo), signal: AbortSignal.timeout(ms),
});
const pieza = (t) => ({ content: { parts: [{ text: t }] }, output_dimensionality: DIMENSIONES });

export async function vectorizar(llave, texto, ms = 6000) {
  if (!llave) throw new Error('vector sin llave');
  const r = await pedir(llave, `${MODELO_VECTOR}:embedContent`, pieza(texto), ms);
  if (!r.ok) throw Object.assign(new Error(`vector ${r.status}`), { estado: r.status });
  return (await r.json()).embedding.values;
}
// Varios textos en una sola llamada, en el mismo orden
export async function vectorizarVarios(llave, textos, ms = 8000) {
  if (!llave) throw new Error('vectores sin llave');
  const r = await pedir(llave, `${MODELO_VECTOR}:batchEmbedContents`, { requests: textos.map((t) => ({ model: `models/${MODELO_VECTOR}`, ...pieza(t) })) }, ms);
  if (!r.ok) throw Object.assign(new Error(`vectores ${r.status}`), { estado: r.status });
  return (await r.json()).embeddings.map((e) => e.values);
}

// mensajes: [{ rol: 'yo' | 'coach', texto, fotos?: [base64 JPEG] }]. esquema: la respuesta llega en JSON con esa forma.
// Devuelve { texto, modelo }. tope: tiempo máximo entre todos los intentos. claude: va de primero si hay llave.
// respaldo: llave de NVIDIA, para cuando los demás fallen
export async function generar(llave, { sistema, mensajes, esquema, pensar = 'low', tope = 58000, respaldo, claude }) {
  const fin = Date.now() + tope;
  let estado = 0;
  const hayOtro = Boolean(llave || respaldo);
  if (claude && !(hayOtro && tope < 20000)) { // con poco tiempo no alcanza para dos servicios
    try { return await generarClaude(claude, { sistema, mensajes, esquema, ms: hayOtro ? Math.min(38000, tope - 14000) : tope, reintentos: hayOtro ? 0 : 1 }); } catch (e) { estado = e.estado; console.log(e.message, e.estado); }
  }
  if (llave && fin - Date.now() < 20000) respaldo = undefined; // no alcanza para dos servicios
  // Sin llave de Gemini responde NVIDIA directamente
  for (const [modelo, espera] of !llave ? [] : mensajes.some((m) => m.fotos?.length) ? CON_FOTO : MODELOS) {
    const queda = fin - Date.now();
    if (queda < (respaldo ? 12000 : 2500)) break; // deja tiempo para el respaldo
    try {
      const r = await pedir(llave, `${modelo}:generateContent`, {
        systemInstruction: { parts: [{ text: sistema }] },
        contents: mensajes.map((m) => ({ role: m.rol === 'coach' ? 'model' : 'user', parts: [...(m.fotos || []).map((data) => ({ inlineData: { mimeType: 'image/jpeg', data } })), { text: m.texto }] })),
        generationConfig: {
          maxOutputTokens: 8192, thinkingConfig: { thinkingLevel: pensar },
          ...(esquema && { responseMimeType: 'application/json', responseSchema: esquema }),
        },
      }, Math.min(espera, respaldo ? queda - 9000 : queda));
      estado = r.status;
      if (r.ok) {
        const partes = (await r.json()).candidates?.[0]?.content?.parts || [];
        const texto = partes.filter((p) => !p.thought).map((p) => p.text || '').join('').trim();
        if (texto && (!esquema || esJson(texto))) return { texto, modelo };
        estado = 502;
      } else {
        console.log('gemini', modelo, r.status, (await r.text()).slice(0, 300));
        if (r.status === 400 || r.status === 401 || r.status === 403) break;
      }
    } catch (e) { estado = 504; console.log('gemini', modelo, e.name); }
  }
  if (respaldo) try { return await generarNvidia(respaldo, { sistema, mensajes, esquema, fin }); } catch (e) { console.log(e.message, e.estado); }
  throw Object.assign(new Error('La IA no respondió'), { estado });
}
// Las llaves opcionales del servidor, listas para generar()
export const servicios = (env) => ({ respaldo: env.NVIDIA_API_KEY, claude: env.ANTHROPIC_API_KEY ? { llave: env.ANTHROPIC_API_KEY, modelo: env.CLAUDE_MODELO || undefined } : undefined });
const esJson = (t) => { try { JSON.parse(t); return true; } catch { return false; } };

// Fotos que llegan del teléfono: JPEG en base64, hasta max y sin pasarse de peso. Lanza un error con mensaje para la persona
export function leerFotos(lista, max = 3) {
  const f = (Array.isArray(lista) ? lista : []).slice(0, max).filter((x) => typeof x === 'string' && /^\/9j\/[\w+/]+=*$/.test(x));
  if (!f.length) throw Object.assign(new Error('No llegó ninguna foto. Tómala otra vez.'), { mostrar: 400 });
  if (f.some((x) => x.length > 2.8e6)) throw Object.assign(new Error('La foto pesa demasiado. Tómala otra vez con la cámara de la app.'), { mostrar: 413 });
  return f;
}
