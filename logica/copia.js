// La copia en la nube: qué viaja y cómo se unen dos copias que chocan. Sin pantalla ni red, para probarlo.

// La contraseña y lo que está en marcha en este teléfono no viajan. Las fotos tampoco: viven aparte, en IndexedDB
const FUERA = ['codigo', 'activa', 'intervalo', 'fotos'];
const porTiempo = (campo) => (a, b) => a[campo] - b[campo];
// Listas que se unen elemento a elemento: cómo se reconoce cada uno y en qué orden quedan
const LISTAS = {
  sesiones: [(x) => x.fecha, porTiempo('fecha')],
  otras: [(x) => `${x.fecha}|${x.tipo}`, porTiempo('fecha')],
  peso: [(x) => x.t, porTiempo('t')],
  medidas: [(x) => x.t ?? x.fecha, porTiempo('t')],
  comidas: [(x) => x.id, porTiempo('t')],
  escaneos: [(x) => x.t, porTiempo('t')],
  pausas: [(x) => x.desde, porTiempo('desde')],
  rutinas: [(x) => x.id],
  propios: [(x) => x.id],
};
// Objetos con una entrada por día o por nombre
const MAPAS = ['agua', 'diasComida', 'notas', 'niveles', 'retos'];

export const paraCopia = (estado) => Object.fromEntries(Object.entries(estado).filter(([k]) => !FUERA.includes(k)));
// JSON con las llaves en orden: dos copias iguales dan el mismo texto
export const estable = (v) => JSON.stringify(v, (_, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, x[k]])) : x));
export function huella(datos) {
  const t = estable(datos);
  let a = 5381, b = 52711;
  for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = (a * 33 + c) >>> 0; b = (b * 31 + c) >>> 0; }
  return `${t.length}.${a.toString(36)}.${b.toString(36)}`;
}

const hueco = (v) => v === null || v === undefined || v === '' || (typeof v === 'object' && !Object.keys(v).length);
export const vacio = (d) => !d || (!d.perfil && Object.keys(LISTAS).every((k) => !d[k]?.length));

// Llave y huella corta de cada cosa sincronizada: con eso se sabe después qué lado cambió, sin guardar la copia
export function indice(datos) {
  const r = {};
  for (const [k, v] of Object.entries(datos)) {
    if (LISTAS[k]) for (const x of v || []) r[`${k}:${LISTAS[k][0](x)}`] = huella(x);
    else if (MAPAS.includes(k)) for (const [n, x] of Object.entries(v || {})) r[`${k}:${n}`] = huella(x);
    else if (v !== undefined) r[k] = huella(v);
  }
  return r;
}

// Une dos copias mirando lo último que se sincronizó (antes, de indice()): manda el lado que cambió y, si cambiaron los dos, la nueva.
// Lo que falta en un lado y el otro no ha tocado, se borró. Sin índice se suma todo y no se pisa algo con vacío
export function unir(nueva, vieja, antes = {}) {
  const igual = (k, v) => antes[k] !== undefined && antes[k] === huella(v);
  // Cada lado llega como [valor], o [] si no lo tiene
  const cual = (k, a, b) => {
    if (a.length && b.length) return igual(k, a[0]) ? b : a;
    const solo = a.length ? a : b;
    return solo.length && igual(k, solo[0]) ? [] : solo;
  };
  const r = {};
  for (const k of new Set([...Object.keys(vieja), ...Object.keys(nueva)])) {
    if (LISTAS[k] || MAPAS.includes(k)) {
      const [llave, orden] = LISTAS[k] || [];
      const abrir = (d) => new Map(llave ? (d[k] || []).map((x) => [llave(x), x]) : Object.entries(d[k] || {}));
      const a = abrir(nueva), b = abrir(vieja), de = (m, n) => (m.has(n) ? [m.get(n)] : []);
      const quedan = [...new Set([...b.keys(), ...a.keys()])].flatMap((n) => cual(`${k}:${n}`, de(a, n), de(b, n)).map((x) => [n, x]));
      if (!llave) r[k] = Object.fromEntries(quedan);
      else { const lista = quedan.map(([, x]) => x); r[k] = orden ? lista.sort(orden) : lista; }
      continue;
    }
    const de = (d) => (d[k] === undefined ? [] : [d[k]]);
    for (const v of cual(k, de(nueva), de(vieja))) r[k] = antes[k] === undefined && hueco(v) && !hueco(vieja[k]) ? vieja[k] : v;
  }
  return r;
}

// Qué hacer. local y remoto: { datos, modificado }; base: lo último que se sincronizó, { rev, huella, indice }; rev: la de la nube ahora
export function decidir({ local, remoto, base = {}, rev }) {
  const nada = { accion: 'nada' }, subir = { accion: 'subir', datos: local.datos }, igual = huella(local.datos) === base.huella;
  if (vacio(remoto?.datos)) return vacio(local.datos) || (base.rev === rev && igual) ? nada : subir;
  const bajar = { accion: 'bajar', datos: remoto.datos };
  if (vacio(local.datos)) return bajar; // nunca se reemplaza algo por nada
  if (base.rev === rev) return igual ? nada : subir; // nadie más cambió la nube: manda este teléfono, con sus borrados
  if (estable(local.datos) === estable(remoto.datos)) return nada;
  if (igual) return bajar; // aquí no cambió nada desde la última vez
  const [nueva, vieja] = (local.modificado || 0) >= (remoto.modificado || 0) ? [local, remoto] : [remoto, local];
  const datos = unir(nueva.datos, vieja.datos, base.indice);
  if (estable(datos) === estable(local.datos)) return subir;
  return estable(datos) === estable(remoto.datos) ? bajar : { accion: 'unir', datos };
}
