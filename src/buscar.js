// Búsqueda del RAG: palabras (BM25) y significado (vectores), unidas por posición.
const VACIAS = new Set('a al algo ante como con cual cuando de del desde donde el ella en entre era es esta este esto ha hace hacer hay la las le lo los mas me mi mis muy no o para pero por porque que se si sin sobre son su sus tan te tengo todo tu un una uno y ya yo puedo debo cuanto cuanta cuantos cuantas'.split(' '));

export const palabras = (t) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .split(/[^a-z0-9]+/).filter((p) => p.length > 1 && !VACIAS.has(p)).map((p) => (p.length > 4 ? p.replace(/(es|s)$/, '') : p));

export function porPalabras(trozos, consulta) {
  const docs = trozos.map((t) => palabras(`${t.tema} ${t.titulo} ${t.titulo} ${t.texto}`));
  const media = docs.reduce((s, d) => s + d.length, 0) / docs.length;
  const q = [...new Set(palabras(consulta))];
  return docs.map((d, i) => {
    let p = 0;
    for (const w of q) {
      const f = d.filter((x) => x === w).length;
      if (!f) continue;
      const n = docs.filter((x) => x.includes(w)).length;
      p += Math.log(1 + (docs.length - n + 0.5) / (n + 0.5)) * ((f * 2.2) / (f + 1.2 * (0.25 + (0.75 * d.length) / media)));
    }
    return { i, p };
  }).filter((x) => x.p > 0).sort((a, b) => b.p - a.p);
}

export function porSignificado(trozos, vector) {
  const punto = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
  const norma = (a) => Math.sqrt(punto(a, a)) || 1;
  const nq = norma(vector);
  return trozos.map((t, i) => ({ i, p: t.v ? punto(t.v, vector) / (norma(t.v) * nq) : 0 })).sort((a, b) => b.p - a.p);
}

export function buscar(trozos, consulta, vector, k = 5) {
  const listas = [porPalabras(trozos, consulta).slice(0, 12)];
  if (vector) listas.push(porSignificado(trozos, vector).slice(0, 12));
  const puntos = new Map();
  for (const l of listas) l.forEach((x, pos) => puntos.set(x.i, (puntos.get(x.i) || 0) + 1 / (30 + pos)));
  return [...puntos].sort((a, b) => b[1] - a[1]).slice(0, k).map(([i]) => trozos[i]);
}
