export const json = (datos, status = 200) => Response.json(datos, { status, headers: { 'cache-control': 'no-store' } });
// Un error cuyo mensaje se puede mostrar tal cual en la app
export const alto = (texto, status = 400) => Object.assign(new Error(texto), { mostrar: status });

// Compara sin que el tiempo de respuesta delate cuánto coincide
export async function mismoCodigo(a, b) {
  const h = (t) => crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
  const [x, y] = (await Promise.all([h(a), h(b)])).map((v) => new Uint8Array(v));
  return x.reduce((d, v, i) => d | (v ^ y[i]), 0) === 0;
}

// Contra CSRF: una escritura autorizada por cookie tiene que venir de la propia app y en JSON
export const propio = (req) => req.headers.get('origin') === new URL(req.url).origin && (req.headers.get('content-type') || '').startsWith('application/json');

// Lee el cuerpo por trozos y corta en cuanto pasa del tope, venga o no con content-length
export async function leerTexto(req, tope, mensaje = 'La petición pesa demasiado.') {
  const grande = () => alto(mensaje, 413);
  if (Number(req.headers.get('content-length')) > tope) throw grande();
  if (!req.body) return '';
  const lector = req.body.getReader(), partes = [];
  let total = 0;
  for (;;) {
    const { done, value } = await lector.read();
    if (done) return new Blob(partes).text();
    if ((total += value.byteLength) > tope) { lector.cancel().catch(() => {}); throw grande(); }
    partes.push(value);
  }
}
export async function leerJson(req, tope) {
  const t = await leerTexto(req, tope);
  try { return JSON.parse(t); } catch { return null; }
}
