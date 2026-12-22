export const json = (datos, status = 200) => Response.json(datos, { status, headers: { 'cache-control': 'no-store' } });
// Un error cuyo mensaje se puede mostrar tal cual en la app
export const alto = (texto, status = 400) => Object.assign(new Error(texto), { mostrar: status });
