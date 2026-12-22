// Planificador de menús sin IA: elige por papeles y cuadra los gramos. Sin pantalla ni red.
import { COMIDAS, valores, raices, crudoCocido, equivalentes } from './nutricion.js';

const entre = (v, a, b) => Math.min(b, Math.max(a, v));
const positivo = (x) => Number.isFinite(x) && x > 0;
const MACROS = ['kcal', 'p', 'c', 'g'];

/* ---------- Qué se come en cada comida (ids de la tabla) ---------- */
const PLANTILLAS = {
  desayuno: {
    proteina: 'huevo-revuelto huevo-cocido huevos-pericos queso-cottage-2 yogur-griego-natural-descremado pechuga-de-pavo-en-tajadas tofu-firme tofu-regular',
    base: 'arepa-blanca arepa-amarilla arepa-paisa-sin-sal pan-integral-tajado avena-en-hojuelas-cruda tortilla-de-maiz',
    fruta: 'banano papaya pina fresas mango melon-cantalupo manzana-con-cascara',
    grasa: 'aguacate queso-blanco mantequilla-de-mani-cremosa almendras',
    bebida: 'cafe-negro cafe-con-leche leche-semidescremada-2 jugo-de-mora-sin-azucar bebida-de-soya-sin-azucar',
  },
  almuerzo: {
    proteina: 'pechuga-de-pollo-a-la-plancha carne-molida-de-res-90-magra-cocida muchacho-de-res-asado tilapia-cocida lomo-de-cerdo-asado contramuslo-de-pollo-sin-piel-asado pollo-guisado carne-desmechada tofu-firme tempeh-cocido carne-vegetal-para-hamburguesa albondigas-vegetales',
    base: 'arroz-blanco-cocido arroz-integral-cocido papa-cocida-sin-cascara yuca-cocida platano-maduro-asado pasta-cocida quinua-cocida',
    legumbre: 'frijol-rojo-cocido frijol-cargamanto-cocido lentejas-cocidas garbanzos-cocidos frijol-negro-cocido',
    verdura: 'ensalada-mixta tomate brocoli-cocido zanahoria-cruda lechuga-batavia habichuela-cocida ahuyama-cocida',
    grasa: 'aguacate aceite-de-oliva aceite-de-canola',
    bebida: 'limonada-sin-azucar agua jugo-de-maracuya-sin-azucar jugo-de-lulo-sin-azucar',
  },
  cena: {
    proteina: 'pechuga-de-pollo-asada atun-en-agua-enlatado huevo-revuelto tilapia-cocida merluza-cocida cadera-de-res-magra-asada tofu-firme tempeh-cocido lentejas-cocidas',
    base: 'arepa-blanca arroz-blanco-cocido papa-cocida-sin-cascara platano-verde-cocido pan-integral-tajado batata-cocida tortilla-de-harina',
    verdura: 'tomate lechuga-romana brocoli-cocido zanahoria-cocida espinaca-cocida champinones-salteados pepino-cohombro-con-cascara',
    grasa: 'aguacate aceite-de-oliva',
    bebida: 'agua infusion-de-hierbas limonada-sin-azucar',
  },
  merienda: {
    proteina: 'yogur-griego-natural-descremado queso-cottage-2 yogur-natural-bajo-en-grasa proteina-de-suero-en-polvo-whey edamame-cocido proteina-de-soya-en-polvo',
    fruta: 'banano manzana-con-cascara fresas mandarina pera uvas papaya',
    grasa: 'almendras mani-tostado-sin-sal nueces mantequilla-de-mani-cremosa semillas-de-calabaza',
  },
};
// Refuerzo de proteína para las dietas en las que la comida sola no suele alcanzar
const POLVO = 'proteina-de-suero-en-polvo-whey aislado-de-proteina-de-soya';
const FRUTA_BAJA = 'fresas mora papaya melon-cantalupo';

/* ---------- Dieta y lo que se evita ---------- */
const CARNE = /\b(pollo|carne(?! vegetal)|cerdo|res|pavo|atun|pescado|jamon|tocineta|chorizo|salchicha(?! vegetal)|camaron)/;
const ANIMAL = /\b(huevos?|queso|yogur|leche(?! de coco)|suero|whey|mantequilla(?! de)|miel)\b/;
const texto = (t) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
function sirve(tabla, a, dieta, evita) {
  const nombre = texto(a.nombre);
  if ((dieta === 'vegetariana' || dieta === 'vegana') && (a.grupo === 'carnes' || a.grupo === 'pescado' || CARNE.test(nombre))) return false;
  if (dieta === 'vegana' && (a.grupo === 'huevos' || a.grupo === 'lacteos' || ANIMAL.test(nombre))) return false;
  if (!evita.length) return true;
  const suyas = new Set(raices(`${a.nombre} ${a.otros} ${a.grupo} ${tabla.grupos[a.grupo] || ''}`));
  // Basta que estén todas las palabras de una de las cosas que se evitan
  return !evita.some((e) => { const p = raices(e); return p.length && p.every((x) => suyas.has(x)); });
}

/* ---------- Cuánto se puede servir de cada cosa ---------- */
// [mínimo, máximo, habitual] en gramos
const RANGOS = [
  [/^(agua$|cafe-negro|te-|infusion|limonada|jugo-.*sin-azucar)/, [200, 300, 240]],
  [/^(cafe-con-leche|leche-|bebida-de-)/, [100, 350, 220]],
  [/^(aceite-|mantequilla-(con|sin)|ghee|mayonesa)/, [5, 30, 10]],
  [/^(semillas|linaza|ajonjoli|tahini)/, [5, 30, 15]],
  [/^mantequilla-de/, [10, 40, 20]],
  [/proteina|albumina/, [10, 60, 25]],
  [/^(aguacate|ensalada-de-aguacate)/, [30, 150, 60]],
  [/^(avena-en|granola)/, [20, 100, 45]],
  [/^queso-cottage|^yogur/, [80, 300, 170]],
  [/^queso/, [20, 90, 35]],
  [/^(tofu|edamame)/, [60, 300, 140]],
  [/^(tempeh|carne-vegetal|albondigas-vegetales)/, [60, 220, 120]],
  [/^pechuga-de-pavo-en/, [40, 150, 80]],
];
const POR_GRUPO = {
  carnes: [60, 250, 130], pescado: [60, 250, 130], huevos: [50, 200, 100], lacteos: [50, 300, 150], granos: [80, 350, 150], panes: [30, 160, 70], tuberculos: [80, 300, 140],
  legumbres: [50, 220, 110], verduras: [70, 220, 100], frutas: [60, 300, 130], 'frutos-secos': [10, 50, 25], grasas: [5, 30, 10], platos: [80, 300, 160], bebidas: [150, 350, 240], suplementos: [10, 60, 25],
};
// Huevos, arepas, tajadas y tortillas se sirven enteros
const UNIDAD = /^1 (huevo|arepa|tajada|tortilla|pan pita)/;
const unidad = (a) => (/^(huevo|arepa|pan-|tortilla)/.test(a.id) && a.porciones.find((p) => UNIDAD.test(p[0]))?.[1]) || 0;

function limites(a, escala = 1) {
  const [min, max, tipico] = RANGOS.find(([r]) => r.test(a.id))?.[1] || POR_GRUPO[a.grupo] || [10, 300, 100];
  const paso = unidad(a);
  if (paso) return { min: paso, max: paso * Math.max(2, Math.round((a.grupo === 'huevos' ? 4 : 3) * escala)), tipico: paso * 2, paso };
  const a5 = (x) => Math.round(x / 5) * 5;
  // Un vaso es un vaso: las bebidas no crecen con la meta
  const e = a.grupo === 'bebidas' ? 1 : escala;
  return { min: a5(min * Math.min(1, e)), max: a5(max * e), tipico, paso: 5 };
}

/* ---------- Cuadrar gramos (mínimos cuadrados con límites) ---------- */
// metas: [{ quienes: índices, t: [kcal, p, c, g] (null = no importa), w: [pesos] }]
function ajustar(vars, metas) {
  const filas = [];
  for (const m of metas) m.t.forEach((t, k) => {
    if (!(t >= 0) || !m.w[k]) return;
    const escala = Math.sqrt(m.w[k]) / Math.max(t, [200, 20, 25, 15][k]);
    filas.push({ c: vars.map((v, j) => (m.quienes.includes(j) ? v.n[k] * escala : 0)), t: t * escala });
  });
  const x = vars.map((v) => entre(v.tipico, v.min, v.max));
  // Un leve tirón hacia la cantidad habitual evita platos raros cuando hay varias soluciones
  const tira = (j) => 0.004 / Math.max(vars[j].tipico, 25) ** 2;
  const r = filas.map((f) => f.c.reduce((s, c, j) => s + c * x[j], -f.t));
  const mover = (j, nuevo) => { const d = nuevo - x[j]; x[j] = nuevo; filas.forEach((f, i) => (r[i] += f.c[j] * d)); };
  for (let vuelta = 0; vuelta < 300; vuelta++) {
    let movido = 0;
    for (let j = 0; j < x.length; j++) {
      let g = tira(j) * (x[j] - vars[j].tipico), h = tira(j);
      for (let i = 0; i < filas.length; i++) { g += filas[i].c[j] * r[i]; h += filas[i].c[j] ** 2; }
      const nuevo = entre(x[j] - g / h, vars[j].min, vars[j].max);
      movido = Math.max(movido, Math.abs(nuevo - x[j])); mover(j, nuevo);
    }
    if (movido < 0.05) break;
  }
  // A medidas servibles, y luego pasos sueltos mientras mejoren el total
  const error = () => r.reduce((s, e) => s + e * e, 0) + x.reduce((s, y, j) => s + tira(j) * (y - vars[j].tipico) ** 2, 0);
  const paso = (v) => v.paso, tope = (v) => Math.floor(v.max / paso(v)) * paso(v), suelo = (v) => Math.ceil(v.min / paso(v)) * paso(v);
  vars.forEach((v, j) => mover(j, entre(Math.round(x[j] / paso(v)) * paso(v), suelo(v), tope(v))));
  for (let vuelta = 0, mejora = true; mejora && vuelta < 60; vuelta++) {
    mejora = false;
    vars.forEach((v, j) => {
      for (const d of [paso(v), -paso(v)]) {
        const antes = x[j], e = error();
        if (antes + d < suelo(v) - 1e-9 || antes + d > tope(v) + 1e-9) continue;
        mover(j, antes + d);
        if (error() < e - 1e-12) { mejora = true; break; }
        mover(j, antes);
      }
    });
  }
  return x.map((y) => Math.round(y * 10) / 10);
}

const variable = (a, lim) => ({ n: MACROS.map((_, k) => (a.v[k] || 0) / 100), ...lim });
const objetivo = (meta) => MACROS.map((n) => (meta?.[n] >= 0 ? meta[n] : null));

export function cuadrar(tabla, items, metaComida) {
  const lista = (items || []).filter((i) => tabla.por.has(i.id));
  const escala = positivo(metaComida?.kcal) ? entre(metaComida.kcal / 700, 1, 1.6) : 1;
  const vars = lista.map((i) => {
    const a = tabla.por.get(i.id), lim = limites(a, escala);
    // Los gramos que ya traía (de la IA o de la persona) son el punto de partida
    return variable(a, positivo(i.g) ? { ...lim, tipico: entre(i.g, lim.min, lim.max) } : lim);
  });
  const x = ajustar(vars, [{ quienes: vars.map((_, j) => j), t: objetivo(metaComida), w: [4, 2, 1.5, 1.5] }]);
  return (items || []).map((i) => (lista.includes(i) ? { ...i, g: x[lista.indexOf(i)] } : { ...i }));
}

/* ---------- Planificar el día ---------- */
function azar(semilla) {
  let s = semilla >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const mezcla = (t) => [...String(t)].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
const plantilla = (c) => PLANTILLAS[c.id] || PLANTILLAS[c.parte >= 0.2 ? 'cena' : 'merienda'];

// Las ranuras de una comida según la dieta: [papel, ids, opcional]
function ranuras(c, dieta) {
  const r = Object.entries(plantilla(c)).map(([papel, ids]) => [papel, ids.split(' '), false]);
  const merienda = !plantilla(c).base;
  if (['vegetariana', 'vegana', 'proteina'].includes(dieta) && !['almuerzo', 'cena'].includes(c.id)) r.push(['refuerzo', POLVO.split(' '), true]);
  if (dieta !== 'baja-carbo') return r;
  const bajas = r.filter((x) => x[0] !== 'legumbre').map(([papel, ids]) => [papel, papel === 'fruta' ? FRUTA_BAJA.split(' ') : ids, papel === 'base' || papel === 'fruta']);
  return merienda ? bajas : [...bajas, ['aceite', ['aceite-de-oliva', 'aceite-de-canola'], true]];
}

function elegir(lista, rnd, preferidos) {
  const pesos = lista.map((a) => (preferidos.has(a.id) ? 5 : 1));
  let n = rnd() * pesos.reduce((s, p) => s + p, 0);
  return lista.find((_, i) => (n -= pesos[i]) < 0) || lista.at(-1);
}

export function planificar(tabla, { meta, plan, dia = '', fijas = [], semilla = 0, preferidos = [] } = {}) {
  const comidas = plan?.comidas?.length ? plan.comidas : COMIDAS, dieta = plan?.dieta, evita = plan?.evita || [];
  const puestas = new Map(fijas.map((f) => [f.comida, (f.items || []).map((i) => ({ id: i.id, g: i.g }))]));
  const fija = (c) => ({ comida: c.id, items: puestas.get(c.id), fija: true });
  if (!positivo(meta?.kcal) || !tabla?.lista.length) return comidas.filter((c) => puestas.has(c.id)).map(fija);
  // Lo fijo se descuenta; lo que queda se reparte entre las comidas libres
  const comido = [0, 0, 0, 0];
  for (const c of comidas) for (const i of puestas.get(c.id) || []) valores(tabla.por.get(i.id), i.g).slice(0, 4).forEach((x, k) => (comido[k] += x || 0));
  const resto = objetivo(meta).map((t, k) => (t === null ? null : Math.max(0, t - comido[k])));
  const libres = comidas.filter((c) => !puestas.has(c.id)), partes = libres.reduce((s, c) => s + (c.parte || 0.01), 0);
  const escala = entre(meta.kcal / 2200, 0.7, 1.5), gustos = new Set(preferidos), base = (mezcla(dia) + semilla * 2654435761) >>> 0;
  let mejor = null;
  // Si una combinación no alcanza las metas se prueba otra; siempre en el mismo orden para la misma semilla
  for (let intento = 0; intento < 16 && !(mejor?.error <= 1); intento++) {
    const rnd = azar(base + intento * 7919), usados = new Set([...puestas.values()].flat().map((i) => i.id));
    const elegidos = [];
    for (const c of libres) {
      for (const [papel, ids, opcional] of ranuras(c, dieta)) {
        const validos = ids.map((id) => tabla.por.get(id)).filter((a) => a && sirve(tabla, a, dieta, evita));
        if (!validos.length) continue;
        const nuevos = validos.filter((a) => !usados.has(a.id) || papel === 'bebida' || papel === 'aceite');
        const a = elegir(nuevos.length ? nuevos : validos, rnd, gustos);
        usados.add(a.id);
        const lim = limites(a, escala);
        const flexible = opcional || /^aceite-/.test(a.id) || (dieta === 'baja-carbo' && papel === 'fruta');
        elegidos.push({ comida: c.id, a, suelo: flexible && !/^aceite-/.test(a.id) ? lim.min : 0, ...variable(a, flexible ? { ...lim, min: 0, tipico: papel === 'base' ? lim.tipico / 3 : lim.paso } : lim) });
      }
    }
    const todos = elegidos.map((_, j) => j);
    const cuadre = () => ajustar(elegidos, [
      { quienes: todos, t: resto, w: [12, 4, 3, 3] },
      ...libres.map((c) => ({ quienes: todos.filter((j) => elegidos[j].comida === c.id), t: resto.map((t) => (t === null ? null : (t * (c.parte || 0.01)) / partes)), w: [0.5, 0.15, 0, 0] })),
    ]);
    let x = cuadre();
    // Lo opcional se sirve en una porción de verdad o no se sirve: nada de 5 g de fruta
    const pizcas = elegidos.filter((v, j) => x[j] > 0 && x[j] < v.suelo);
    if (pizcas.length) {
      for (const v of pizcas) { if (x[elegidos.indexOf(v)] >= v.suelo / 2) v.min = v.suelo; else v.max = 0; }
      x = cuadre();
    }
    // error ≤ 1: energía a ±5 % y cada macro a ±10 %
    const error = Math.max(...objetivo(meta).map((t, k) => (positivo(t) ? Math.abs(comido[k] + elegidos.reduce((s, v, j) => s + v.n[k] * x[j], 0) - t) / (t * (k ? 0.1 : 0.05)) : 0)));
    if (!mejor || error < mejor.error) mejor = { error, items: elegidos.map((v, j) => ({ comida: v.comida, id: v.a.id, g: x[j] })) };
  }
  return comidas.map((c) => (puestas.has(c.id) ? fija(c) : { comida: c.id, items: mejor.items.filter((i) => i.comida === c.id && i.g > 0).map(({ id, g }) => ({ id, g })), fija: false }));
}

// Sin el plan a mano, se respeta la dieta que el menú ya deja ver
function dietaDe(tabla, menu) {
  const todos = menu.flatMap((c) => c.items.map((i) => tabla.por.get(i.id))).filter(Boolean);
  return ['vegana', 'vegetariana'].find((d) => todos.length && todos.every((a) => sirve(tabla, a, d, []))) || 'normal';
}

export function cambiarItem(tabla, menu, comida, i, semilla = 0, plan) {
  const c = menu.find((x) => x.comida === comida), viejo = c?.items[i], a = viejo && tabla.por.get(viejo.id);
  if (!a) return menu;
  const dieta = plan?.dieta ?? dietaDe(tabla, menu), evita = plan?.evita || [];
  const ranura = ranuras({ id: comida, parte: 0.25 }, dieta).find((r) => r[1].includes(a.id));
  const ids = ranura ? ranura[1] : [a.id, ...equivalentes(tabla, a, viejo.g || 100).map((x) => x.alimento.id)];
  const puestos = new Set(c.items.map((x) => x.id)), desde = ids.indexOf(a.id);
  const opciones = [...ids.slice(desde + 1), ...ids.slice(0, desde)].filter((id) => !puestos.has(id) && tabla.por.has(id) && sirve(tabla, tabla.por.get(id), dieta, evita));
  if (!opciones.length) return menu;
  const id = opciones[Math.abs(Math.trunc(semilla)) % opciones.length];
  // La comida debe seguir aportando lo mismo que antes del cambio
  const antes = [0, 0, 0, 0];
  for (const x of c.items) valores(tabla.por.get(x.id), x.g).slice(0, 4).forEach((n, k) => (antes[k] += n || 0));
  const items = cuadrar(tabla, c.items.map((x, j) => (j === i ? { id, g: limites(tabla.por.get(id)).tipico } : x)), Object.fromEntries(MACROS.map((n, k) => [n, antes[k]])));
  return menu.map((x) => (x === c ? { ...x, items } : x));
}

/* ---------- Compras ---------- */
const coma = (x) => String(Math.round(x * 10) / 10).replace('.', ',');
const peso = (g) => (g >= 1000 ? `${coma(g / 1000)} kg` : `${Math.round(g)} g`);
function medida(tabla, a, g) {
  const u = unidad(a);
  if (u) {
    const n = Math.ceil(g / u - 0.05), cosa = a.porciones.find((p) => UNIDAD.test(p[0]))[0].match(UNIDAD)[1];
    return `${n} ${n === 1 ? cosa : cosa === 'pan pita' ? 'panes pita' : `${cosa}s`}`;
  }
  if (/^(cafe|te-|infusion)/.test(a.id)) { const n = Math.ceil(g / 240 - 0.05); return `${n} ${n === 1 ? 'taza' : 'tazas'}`; }
  if (a.grupo === 'bebidas' || /^leche/.test(a.id)) return g >= 1000 ? `${coma(g / 1000)} L` : `${Math.round(g)} ml`;
  // El arroz, la pasta y las legumbres se compran secos
  const c = (a.grupo === 'granos' || a.grupo === 'legumbres') && crudoCocido(tabla, a.id);
  return c && c.k < 1 ? `${peso(Math.round((g * c.k) / 10) * 10)} en seco` : peso(g);
}

// menus: S.nutricion.menu (objeto por día) o una lista de menús
export function compras(tabla, menus) {
  const total = new Map();
  for (const menu of Object.values(menus || {})) for (const c of menu || []) for (const i of c.items || [])
    if (tabla.por.has(i.id) && positivo(i.g) && i.id !== 'agua') total.set(i.id, (total.get(i.id) || 0) + i.g);
  const porGrupo = new Map(Object.keys(tabla.grupos).map((g) => [g, []]));
  for (const [id, g] of total) {
    const a = tabla.por.get(id);
    if (!porGrupo.has(a.grupo)) porGrupo.set(a.grupo, []);
    porGrupo.get(a.grupo).push({ id, nombre: a.nombre, g: Math.round(g), medida: medida(tabla, a, g) });
  }
  return [...porGrupo].filter(([, l]) => l.length).map(([grupo, items]) => ({ grupo, nombre: tabla.grupos[grupo] || grupo, items: items.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')) }));
}
