// Claude, de Anthropic. Se activa con ANTHROPIC_API_KEY y va de primero; sin ella no se usa. CLAUDE_MODELO cambia el modelo.
import Anthropic from '@anthropic-ai/sdk';

const MODELO = 'claude-opus-5-6';
// En estos modelos, si un filtro rechaza la pregunta por error, Anthropic la pasa sola a otro modelo suyo
const CON_RELEVO = /^claude-(opus-5|sonnet-5-[56]|fable-5)/;

// Del esquema de Gemini al JSON Schema de Claude, que no admite nullable ni largos de lista: el largo va como descripción
export function aClaude({ type, nullable, properties, items, minItems, maxItems, ...resto }) {
  const largo = [minItems && `mínimo ${minItems}`, maxItems && `máximo ${maxItems}`].filter(Boolean).join(', ');
  const e = { ...resto, type: type.toLowerCase(), ...(items && { items: aClaude(items) }), ...(largo && { description: `Elementos: ${largo}` }),
    ...(properties && { properties: Object.fromEntries(Object.entries(properties).map(([k, v]) => [k, aClaude(v)])), additionalProperties: false }) };
  return nullable ? { anyOf: [e, { type: 'null' }] } : e;
}

// Código de la falla para el mensaje a la persona. Sin saldo llega como 400 y solo se distingue por el texto
function estadoDe(e) {
  if (e instanceof Anthropic.APIUserAbortError || e instanceof Anthropic.APIConnectionError) return 504;
  if (e instanceof Anthropic.APIError) return /credit balance/i.test(e.message) ? 402 : e.status === 529 ? 503 : e.status || 502;
  return 502;
}

export async function generarClaude({ llave, modelo = MODELO }, { sistema, mensajes, esquema, ms, reintentos = 0 }) {
  const cliente = new Anthropic({ apiKey: llave, maxRetries: reintentos });
  let r;
  try {
    r = await cliente.beta.messages.create({
      model: modelo, max_tokens: 16000, system: sistema,
      output_config: { effort: 'low', ...(esquema && { format: { type: 'json_schema', schema: aClaude(esquema) } }) },
      ...(CON_RELEVO.test(modelo) && { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' }),
      messages: mensajes.map((m) => ({
        role: m.rol === 'coach' ? 'assistant' : 'user',
        content: [...(m.fotos || []).map((data) => ({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data } })), { type: 'text', text: m.texto }],
      })),
    }, { signal: AbortSignal.timeout(ms), timeout: ms });
  } catch (e) { throw Object.assign(new Error(`Claude: ${e.message}`.slice(0, 300)), { estado: estadoDe(e) }); }
  const texto = r.stop_reason === 'end_turn' ? (r.content.findLast((b) => b.type === 'text')?.text || '').trim() : '';
  if (!texto) throw Object.assign(new Error(`Claude no terminó: ${r.stop_reason}`), { estado: 502 });
  return { texto, modelo: r.model };
}
