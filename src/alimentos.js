// La tabla y los dos índices se comparten entre peticiones del mismo Worker.
import tabla from '../public/datos/alimentos.json' with { type: 'json' };
import vectores from './vectores-alimentos.json' with { type: 'json' };
import { DIMENSIONES } from './gemini.js';

const limpiar = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const palabras = (s) => s.split(' ').filter((p) => p.length > 1 && !/^(de|del|el|la|las|los|un|una|unos|unas|al|en|con|sin|dos|tres|por|para|taza|porcion|gramos|unidad|\d+)$/.test(p))
  .map((p) => p.replace(/(on|ol|or|al|ar)es$/, '$1').replace(/([aeiou])s$/, '$1').replace(/^(crud|cocid|frit|asad|hervid|hornead|revuelt)a$/, '$1o'));
const metodo = (s) => s.match(/\b(frit[ao]|asad[ao]|hervid[ao]|sancochad[ao]|hornead[ao]|revuelt[ao]|horno|plancha|parrilla)s?\b/)?.[1]
  .replace(/^hornead.$/, 'horno').replace(/^sancochad.$/, 'hervido').replace(/^(frit|asad|hervid|revuelt)a$/, '$1o');
const estado = (s) => /\bcrud[oa]s?\b/.test(s) ? true : /\bcocid[oa]s?\b/.test(s) || metodo(s) ? false : null;
const indice = new Map();
const fichas = tabla.alimentos.map((fila, i) => {
  const [id, nombre, grupo] = fila, titulo = limpiar(nombre), principales = palabras(titulo);
  const alias = palabras(limpiar(fila[12] || '')), todas = principales.concat(principales, alias);
  for (const p of new Set(todas)) {
    if (!indice.has(p)) indice.set(p, []);
    indice.get(p).push({ i, peso: todas.filter((x) => x === p).length });
  }
  return { id, nombre, titulo, principales, clave: principales.join(' '), corta: palabras(id.replaceAll('-', ' ')).join(' '),
    largo: todas.length, crudo: estado(titulo), metodo: metodo(titulo), alias,
    plato: grupo === 'platos' || grupo === 'rapida' };
});

// BM25: tanto la frecuencia como la longitud del documento son fijas.
const media = fichas.reduce((s, f) => s + f.largo, 0) / fichas.length;
for (const filas of indice.values()) {
  const idf = Math.log((fichas.length + 1) / (filas.length + 0.5));
  for (const f of filas) f.peso = idf * 2.2 * f.peso / (f.peso + 1.2 * (0.25 + 0.75 * fichas[f.i].largo / media));
}

const dim = DIMENSIONES, numeros = Int8Array.from(atob(vectores.datos), (c) => c.charCodeAt(0));
const posiciones = new Map(fichas.map((f, i) => [f.id, i]));
const vectoresValidos = [];
if (vectores.dim === dim) vectores.ids.forEach((id, k) => {
  const i = posiciones.get(id), inicio = k * dim;
  if (i === undefined || inicio + dim > numeros.length) return;
  let suma = 0;
  for (let j = inicio; j < inicio + dim; j++) suma += numeros[j] ** 2;
  if (suma) vectoresValidos.push({ i, inicio, norma: Math.sqrt(suma) });
});
// Con la tabla a medias, los alimentos con vector ganarían siempre a los demás: hasta completarla se busca solo por palabras
export const hayVectores = vectoresValidos.length >= fichas.length * 0.95;

function cosenos(vector) {
  if (!hayVectores || vector?.length !== dim || !vector.every?.(Number.isFinite)) return [];
  // Producto escalar entero. Incluso 256 productos de Int8 por Int16 caben en Int32.
  const escala = Math.hypot(...vector);
  if (!escala || !Number.isFinite(escala)) return [];
  const consulta = Int16Array.from(vector, (x) => Math.round(x / escala * 32767));
  return comparar(numeros, consulta, Math.hypot(...consulta), vectoresValidos);
}

function comparar(a, b, norma, filas) {
  const lista = [];
  for (let i = 0; i < filas.length; i++) {
    const v = filas[i], inicio = v.inicio;
    let suma = 0;
    for (let j = 0; j < 256; j += 4) {
      const k = inicio + j;
      suma = (suma + a[k] * b[j] + a[k + 1] * b[j + 1] + a[k + 2] * b[j + 2] + a[k + 3] * b[j + 3]) | 0;
    }
    const valor = suma / (norma * v.norma);
    if (valor >= 0.6) lista.push([v.i, valor]);
  }
  return lista;
}

const mayor = (a, b) => b[1] - a[1];
export const parejos = (lista) => lista.length > 1 && lista[0].puntos - lista[1].puntos < 0.15;

// Para nombres sin detalle, busca primero la presentación común del ingrediente.
const usual = new Map([['arroz', 'arroz blanco cocido'], ['frijol', 'frijol rojo cocido'], ['frijol cocido', 'frijol rojo cocido'], ['arepa', 'arepa blanca'],
  ['pollo', 'pollo asado sin piel'], ['atun', 'atun en agua'], ['huevo', 'huevo cocido'], ['cafe', 'cafe negro'],
  ['hamburguesa', 'hamburguesa casera de res'], ['salmon', 'salmon de criadero cocido'], ['carne', 'carne de res guisada'], ['carne molido', 'carne molida guisada'], ['carne molida', 'carne molida guisada']]);

export function buscarAlimentos(nombre, vector, { crudo, preparacion = '', n = 6 } = {}) {
  let texto = limpiar(nombre).replace(/^(un )?tinto( sin azucar)?$/, 'cafe negro').replace(/\bpan de bono\b/, 'pandebono')
    .replace(/^arroz( blanco)? sin aceite$/, 'arroz blanco cocido').replace(/^arroz crudo$/, 'arroz blanco crudo');
  const forma = metodo(limpiar(preparacion || '')) || metodo(texto);
  const bruto = crudo ?? estado(texto) ?? (forma ? false : null);
  const simple = palabras(texto).join(' ');
  if (/^pescado( plancha)?$/.test(simple) && !bruto && (!forma || forma === 'plancha')) texto = texto.replace(/^pescado\b/, 'tilapia');
  if (usual.has(simple) && !forma && !bruto) texto = usual.get(simple);
  if (bruto && /^(arroz|huevo|pollo|frijol)$/.test(simple)) texto = ({ arroz: 'arroz blanco', huevo: 'huevo', pollo: 'pollo entero', frijol: 'frijol rojo' })[simple] + ' crudo';
  const q = [...new Set(palabras(texto))];
  const clave = q.join(' '), sin = texto.match(/\bsin (\w+)/)?.[1], con = texto.match(/\bcon (\w+)/)?.[1];
  const bm = new Map(), puntos = new Map();
  for (const p of q) {
    for (const f of indice.get(p) || []) bm.set(f.i, (bm.get(f.i) || 0) + f.peso);
  }
  if (forma && !q.includes(forma)) {
    for (const f of indice.get(forma) || []) if (bm.has(f.i)) bm.set(f.i, bm.get(f.i) + f.peso);
  }
  // No basta con compartir «frito» o «cocido» con un alimento desconocido.
  const base = q.filter((p) => !/^(crudo|cocido|frito|asado|hervido|horno|horneado|plancha|parrilla)$/.test(p));
  for (const lista of [[...bm], cosenos(vector)]) {
    lista.sort(mayor).slice(0, 24).forEach(([i], pos) => puntos.set(i, (puntos.get(i) || 0) + 8 / (8 + pos)));
  }
  const resultados = [];
  for (const [i, valor] of puntos) {
    const f = fichas[i], comunes = base.filter((p) => f.principales.includes(p)).length;
    const coincide = comunes + base.filter((p) => !f.principales.includes(p) && f.alias.includes(p)).length;
    if (bm.has(i) && (!coincide || coincide * 2 < base.length || coincide === 1 && base.length > 1 && !f.principales.includes(base[0]) && !f.alias.includes(base[0]))) continue;
    if (sin && f.principales.includes(sin) && !f.titulo.includes('sin ' + sin)) continue;
    if (con && f.titulo.includes('sin ' + con)) continue;
    let p = valor + (0.4 * coincide + 0.25 * comunes) / (base.length || 1);
    if (texto === f.titulo || clave === f.clave && !!sin === f.titulo.includes('sin ')) p += 1;
    else if (f.corta === clave || f.clave === clave + ' casero' || forma && f.clave === clave + ' ' + forma) p += 0.5;
    if (f.principales[0] === base[0]) p += 0.18;
    if (sin && f.titulo.includes('sin ' + sin)) p += 0.35;
    if (bruto !== null && f.crudo !== null) p += bruto === f.crudo ? 0.35 : -1;
    else if (bruto === null && f.crudo === true) p -= 0.15;
    if (forma) {
      const hervido = forma === 'hervido' && f.principales.includes('cocido');
      p += forma === f.metodo ? 0.6 : hervido || f.alias.includes(forma) || forma === 'horno' && f.alias.includes('asado') ? 0.4 : f.metodo ? -0.35 : 0;
    }
    if (f.plato) {
      const completo = comunes >= 2 || f.principales.length === 1 || /^(sancocho|ajiaco|tamal|lasana|calentado|sopa|empanada|mazamorra)$/.test(base[0]);
      p += completo ? 0.2 : -0.4;
      if (f.titulo.includes('de restaurante') && !q.includes('restaurante')) p -= 0.25;
    }
    if (p > 0) resultados.push({ id: f.id, nombre: f.nombre, puntos: p });
  }
  return resultados.sort((a, b) => b.puntos - a.puntos).slice(0, n);
}
