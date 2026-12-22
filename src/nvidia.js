// Respaldo cuando Gemini se queda sin cupo o no responde. Se activa con NVIDIA_API_KEY; sin ella no se usa.
const URL_CHAT = 'https://integrate.api.nvidia.com/v1/chat/completions';
const TEXTO = ['nvidia/nemotron-3.5-super-vl-120b-a12b', 'nvidia/nemotron-3.5-lightning-30b-a3b'];
const CON_FOTO = ['nvidia/nemotron-3.5-super-vl-120b-a12b'];

// Del esquema de Gemini (tipos en mayúscula y nullable) al JSON Schema normal
export function aEsquema({ type, nullable, properties, items, ...resto }) {
  const tipo = type.toLowerCase();
  return { ...resto, type: nullable ? [tipo, 'null'] : tipo, ...(items && { items: aEsquema(items) }),
    ...(properties && { properties: Object.fromEntries(Object.entries(properties).map(([k, v]) => [k, aEsquema(v)])) }) };
}

export async function generarNvidia(llave, { sistema, mensajes, esquema, fin }) {
  let estado = 0;
  for (const modelo of mensajes.some((m) => m.fotos?.length) ? CON_FOTO : TEXTO) {
    const queda = fin - Date.now();
    if (queda < 2500) break;
    try {
      const r = await fetch(URL_CHAT, {
        method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${llave}` },
        signal: AbortSignal.timeout(Math.min(30000, queda)),
        body: JSON.stringify({
          model: modelo, max_tokens: 4096, temperature: 0.3, chat_template_kwargs: { enable_thinking: false },
          messages: [{ role: 'system', content: sistema }, ...mensajes.map((m) => ({
            role: m.rol === 'coach' ? 'assistant' : 'user',
            content: m.fotos?.length ? [...m.fotos.map((f) => ({ type: 'image_url', image_url: { url: `data:image/jpeg;base64,${f}` } })), { type: 'text', text: m.texto }] : m.texto,
          }))],
          ...(esquema && { response_format: { type: 'json_schema', json_schema: { name: 'respuesta', schema: aEsquema(esquema) } } }),
        }),
      });
      estado = r.status;
      if (r.ok) {
        const texto = ((await r.json()).choices?.[0]?.message?.content || '').trim();
        if (texto && (!esquema || esJson(texto))) return { texto, modelo };
        estado = 502;
      } else console.log('nvidia', modelo, r.status, (await r.text()).slice(0, 200));
    } catch (e) { estado = 504; console.log('nvidia', modelo, e.name); }
  }
  throw Object.assign(new Error('NVIDIA no respondió'), { estado });
}
const esJson = (t) => { try { JSON.parse(t); return true; } catch { return false; } };
