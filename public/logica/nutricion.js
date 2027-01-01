// Nutrición: la tabla cuenta, las metas, el día, el ajuste semanal y la búsqueda. Sin pantalla ni red.
import { DIA, clave, inicioSemana, media } from './logica.js';
import { mifflin } from './medidas.js';

export const NUTRIENTES = ['kcal', 'p', 'c', 'g', 'fibra', 'azucar', 'saturada', 'sodio'];
// Cuánto puede fallar cada forma de registrar, en fracción
export const MARGEN = { peso: 0.05, etiqueta: 0.1, codigo: 0.1, porcion: 0.15, receta: 0.15, rapido: 0.2, texto: 0.2, 'foto-texto': 0.2, foto: 0.3 };
export const COMIDAS = [{ id: 'desayuno', nombre: 'Desayuno', parte: 0.25 }, { id: 'almuerzo', nombre: 'Almuerzo', parte: 0.35 }, { id: 'cena', nombre: 'Cena', parte: 0.25 }, { id: 'merienda', nombre: 'Meriendas', parte: 0.15 }];
export const PROTEINA = { bajar: 2, mantener: 1.8, subir: 1.8 }; // g por kg si la persona no eligió
export const CALCULO = 2; // sube cuando cambia la forma de calcular la meta, para ofrecer revisarla
// El día sin contar los entrenos: sentado, a ratos de pie, de pie casi siempre, trabajo físico
const VIDA = [1.4, 1.5, 1.65, 1.85];
const GRASA = { bajar: 0.25, mantener: 0.3, subir: 0.3 }; // parte de la energía
const RITMOS = { bajar: [0.25, 1, 0.5], subir: [0.125, 0.5, 0.25], mantener: [0, 0, 0] };

const entre = (v, a, b) => Math.min(b, Math.max(a, v));
const positivo = (x) => Number.isFinite(x) && x > 0;
const dato = (x) => (Number.isFinite(x) && x >= 0 ? x : null); // lo que no es una cantidad válida no se conoce
const decimas = (x) => Math.round(x * 10) / 10;
const redondo = (i, x) => (x === null ? null : i === 0 || i === 7 ? Math.round(x) : decimas(x));
const conComa = (x) => String(x).replace('.', ',');
const vacio = () => NUTRIENTES.map(() => null);

/* ---------- Tabla ---------- */
const VACIAS = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'y', 'en', 'al', 'a', 'un', 'una']);
export const normal = (t) => String(t ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
// Raíz que junta singular y plural: tomate y tomates, pan y panes, nuez y nueces
export const raiz = (p) => (p.length > 3 ? p.replace(/s$/, '').replace(/e$/, '').replace(/z$/, 'c') : p);
export const raices = (t) => normal(t).split(' ').filter((p) => p && !VACIAS.has(p)).map(raiz);

function alimento(x) {
  return { ...x, nombre: String(x.nombre ?? x.id), grupo: x.grupo || 'platos', v: NUTRIENTES.map((_, i) => dato(x.v?.[i])), porciones: (x.porciones || []).filter((p) => positivo(p?.[1])), otros: x.otros || '' };
}

// La receta se vuelve un alimento más: sus ingredientes repartidos en 100 g
function deReceta(r, por) {
  const items = (r.items || []).filter((i) => por.has(i.id) && positivo(i.g));
  const total = items.reduce((s, i) => s + i.g, 0);
  if (!total) return null;
  const v = NUTRIENTES.map((_, k) => {
    const partes = items.map((i) => por.get(i.id).v[k]);
    return partes.includes(null) ? null : partes.reduce((s, x, j) => s + x * items[j].g, 0) / total;
  });
  const porciones = positivo(r.porciones) ? r.porciones : 1;
  return alimento({ id: r.id, nombre: r.nombre, grupo: 'platos', v, porciones: [['1 porción', decimas(total / porciones)]], otros: 'receta', fuente: 'receta' });
}

export function abrirTabla(json, propios = [], recetas = []) {
  const por = new Map();
  for (const f of json?.alimentos || []) por.set(f[0], alimento({ id: f[0], nombre: f[1], grupo: f[2], v: f.slice(3, 11), porciones: f[11], otros: f[12], fuente: f[13] }));
  for (const p of propios || []) if (p?.id) por.set(p.id, alimento(p));
  for (const r of recetas || []) { const a = r?.id && deReceta(r, por); if (a) por.set(a.id, a); }
  const lista = [...por.values()], vocabulario = new Set();
  const indice = lista.map((a) => {
    const n = raices(a.nombre), o = raices(a.otros);
    for (const p of [...n, ...o]) vocabulario.add(p);
    return { a, texto: normal(a.nombre), n, o };
  });
  return { lista, por, grupos: json?.grupos || {}, indice, vocabulario: [...vocabulario] };
}

/* ---------- Cuentas de cada alimento ---------- */
export function valores(a, g) {
  if (!a?.v) return vacio();
  const n = positivo(g) ? g : 0;
  return a.v.map((x, i) => (x === null ? null : redondo(i, (x * n) / 100)));
}

// Sin alimento (registro rápido, o la IA no lo encontró) valen los datos de extra
export function nuevoItem(a, g, origen = 'porcion', extra = {}) {
  const n = positivo(g) ? decimas(g) : 0;
  return {
    id: a?.id ?? null, nombre: a?.nombre ?? '', g: n, origen, ...extra,
    v: a ? valores(a, n) : NUTRIENTES.map((_, i) => redondo(i, dato(extra.v?.[i]))),
  };
}

// El rango de la IA solo vale mientras nadie haya pesado ni corregido
const DE_IA = new Set(['foto', 'foto-texto', 'texto']);
function limitesRelativos(item) {
  const m = MARGEN[item?.origen] ?? MARGEN.foto, ia = DE_IA.has(item?.origen) && positivo(item.g);
  return [
    Math.max(0, Math.min(1 - m, ia && dato(item.min) !== null ? item.min / item.g : 1)),
    Math.max(1 + m, ia && dato(item.max) !== null ? item.max / item.g : 1),
  ];
}
export function rango(item) {
  const kcal = dato(item?.v?.[0]) ?? 0, [a, b] = limitesRelativos(item);
  return { min: Math.round(kcal * a), max: Math.round(kcal * b) };
}

// v suma lo que se sabe; queda en null solo si nadie trae ese dato
export function sumar(items) {
  const lista = (items || []).filter(Boolean), incompletos = [];
  const v = NUTRIENTES.map((n, i) => {
    const hay = lista.map((x) => dato(x.v?.[i])).filter((x) => x !== null);
    if (hay.length < lista.length) incompletos.push(n);
    return lista.length && !hay.length ? null : redondo(i, hay.reduce((s, x) => s + x, 0));
  });
  let kcal = 0, margen = 0;
  for (const it of lista) {
    const e = dato(it.v?.[0]) ?? 0, [a, b] = limitesRelativos(it);
    kcal += e; margen += (e * (b - a)) / 2;
  }
  return { v, incompletos, margen: kcal ? Math.round((margen / kcal) * 1000) / 1000 : 0, g: decimas(lista.reduce((s, x) => s + (dato(x.g) ?? 0), 0)) };
}

export function revisarEtiqueta(v) {
  const [kcal, p, c, g] = (Array.isArray(v) ? v : []).map(dato);
  if ([kcal, p, c, g].some((x) => x === null || x === undefined)) return { cuadra: null, diferencia: null };
  const diferencia = Math.round(kcal - (4 * (p + c) + 9 * g));
  // La fibra, los polialcoholes y el redondeo de la etiqueta explican hasta un 20 %
  return { cuadra: Math.abs(diferencia) <= Math.max(25, 0.2 * kcal), diferencia };
}

/* ---------- Metas ---------- */
// Los planes viejos guardaban un solo nivel con los entrenos adentro: cuenta lo que pasaba de lo que daban los días
export function vidaDe(plan, perfil) {
  if (VIDA[plan?.vida]) return plan.vida;
  const dias = perfil?.dias ?? 3, suya = dias < 1 ? 0 : dias < 3 ? 1 : dias < 6 ? 2 : 3;
  return Number.isInteger(plan?.actividad) ? entre(plan.actividad - suya, 0, 3) : 0;
}

// Una hora de fuerza, con descansos, cuesta unas 5 veces el reposo: se suman 4 por kg y hora, promediadas en la semana
const gastoEntreno = (perfil, kg) => (4 * kg * entre(perfil?.dias || 0, 0, 7) * ((perfil?.duracion || 60) / 60)) / 7;

// La proteína y la grasa mínima van por peso, la grasa por energía y los carbohidratos son lo que queda.
// Por encima de un índice de masa corporal de 27 solo cuenta una cuarta parte de cada kilo: la grasa de más no pide tanta proteína.
export function repartir(kcal, { kg, cm, plan: P = {}, objetivo = P.objetivo }) {
  const limite = 27 * (cm / 100) ** 2, ref = kg > limite ? limite + 0.25 * (kg - limite) : kg;
  const porKg = P.dieta === 'proteina' ? 2.2 : entre(positivo(P.proteina) ? P.proteina : PROTEINA[objetivo] ?? PROTEINA.mantener, 1.6, 2.2);
  const p = Math.round(porKg * ref);
  const g = Math.round(Math.max(P.dieta === 'baja-carbo' ? (kcal * 0.8 - 4 * p) / 9 : (kcal * (GRASA[objetivo] ?? GRASA.mantener)) / 9, 0.7 * ref));
  return { p, c: Math.max(0, Math.round((kcal - 4 * p - 9 * g) / 4)), g, fibra: Math.round((14 * kcal) / 1000), agua: Math.round((33 * kg) / 250) * 250, ref };
}

// Lo que le toca a una comida según su parte del día
export const metaComida = (meta, parte) => Object.fromEntries(['kcal', 'p', 'c', 'g'].map((k) => [k, Math.round((meta?.[k] || 0) * (parte || 0))]));

export function planInicial() {
  return {
    objetivo: 'mantener', ritmo: 0.5, vida: 0, proteina: PROTEINA.mantener,
    dieta: 'normal', entreno: true, ajuste: true, ocultar: false, evita: [], comidas: COMIDAS.map((c) => ({ ...c })),
  };
}

export function calcularMeta({ perfil, kg, plan, gasto, ahora = Date.now() } = {}) {
  const edad = new Date(ahora).getFullYear() - perfil?.nacimiento, cm = perfil?.altura;
  // Fuera de estos rangos casi seguro es un error de tecleo (altura en metros, año incompleto)
  const falta = [!(kg >= 25 && kg <= 350) && 'peso', !(cm >= 100 && cm <= 250) && 'altura', !(edad >= 10 && edad <= 110) && 'nacimiento'].filter(Boolean);
  if (falta.length) return { falta };
  const P = { ...planInicial(perfil), proteina: null, ...plan }, avisos = [], sexo = perfil.sexo === 'm' ? 'm' : 'h';
  let objetivo = RITMOS[P.objetivo] ? P.objetivo : 'mantener';
  if (edad < 18 && objetivo !== 'mantener') { objetivo = 'mantener'; avisos.push('Eres menor de 18 años, así que la meta es para mantener. Para cambiar de peso, habla con un profesional.'); }
  const basal = mifflin(sexo, kg, cm, edad), factor = VIDA[vidaDe(plan, perfil)], entreno = gastoEntreno(perfil, kg);
  const medido = gasto?.kcal >= 800 && gasto.kcal <= 8000, total = medido ? gasto.kcal : basal * factor + entreno;
  const [minimo, maximo, normalRitmo] = RITMOS[objetivo];
  const semana = entre(positivo(P.ritmo) ? P.ritmo : normalRitmo, minimo, maximo);
  let cambio = ((semana / 100) * kg * 7700) / 7;
  const tope = total * (objetivo === 'bajar' ? 0.25 : 0.15);
  if (cambio > tope) { cambio = tope; avisos.push(objetivo === 'bajar' ? 'Ese ritmo pide un déficit muy grande. Lo dejo en el 25 % de tu gasto.' : 'Ese ritmo pide comer de más. Lo dejo en el 15 % sobre tu gasto.'); }
  let kcal = Math.round((total + (objetivo === 'bajar' ? -cambio : cambio)) / 10) * 10;
  const piso = Math.max(basal, sexo === 'h' ? 1500 : 1200);
  if (kcal < piso) { kcal = Math.ceil(piso / 10) * 10; avisos.push('Subí la meta hasta el mínimo recomendable: no conviene comer menos que eso.'); }
  const { ref, ...macros } = repartir(kcal, { kg, cm, plan: P, objetivo });
  if (ref < kg) avisos.push('La proteína y la grasa salen de un peso de referencia según tu altura, no del peso total.');
  if (objetivo === 'bajar' && total - kcal > 500) avisos.push('Con un déficit tan grande cuesta ganar músculo. Si es lo que buscas, baja más despacio.');
  return {
    kcal, ...macros,
    pasos: { basal: Math.round(basal), factor, entreno: Math.round(entreno), gasto: Math.round(total), ajuste: Math.round(kcal - total) + 0, medido }, avisos,
  };
}

/* ---------- Fechas y peso ---------- */
const fecha = (dia) => { if (typeof dia !== 'string') return new Date(dia); const [a, m, d] = dia.split('-').map(Number); return new Date(a, m - 1, d, 12); };
const mas = (dia, n) => { const d = fecha(dia); d.setDate(d.getDate() + n); d.setHours(12, 0, 0, 0); return clave(d); };
const numero = (dia) => { const [a, m, d] = dia.split('-').map(Number); return Date.UTC(a, m - 1, d) / DIA; };
const pesajes = (estado) => (estado.peso || []).filter((p) => p?.kg >= 25 && p.kg <= 350 && Number.isFinite(p.t)).sort((a, b) => a.t - b.t);
// El último peso anotado hasta ese día; si todos son posteriores, el primero
const pesoDe = (estado, dia) => { const l = pesajes(estado); return (l.filter((p) => clave(p.t) <= dia).at(-1) || l[0])?.kg; };

// Días de entreno de la semana: primero los que ya tienen sesión (hasta completar los del perfil);
// lo que falte va a los días siguientes a la última sesión, preferiendo lunes, martes, jueves y viernes.
// Así siempre son los mismos en número y la semana suma igual.
function entrena(estado, dia, n) {
  const lunes = clave(inicioSemana(fecha(dia).getTime())), dias = [0, 1, 2, 3, 4, 5, 6].map((i) => mas(lunes, i));
  const con = new Set((estado.sesiones || []).map((s) => clave(s.fecha)));
  const hechos = dias.filter((d) => con.has(d)).slice(0, n);
  const ultimo = hechos.length ? dias.indexOf(hechos.at(-1)) : -1;
  const libres = [0, 1, 3, 4, 2, 5, 6].filter((i) => !con.has(dias[i]));
  const orden = [...libres.filter((i) => i > ultimo), ...libres.filter((i) => i < ultimo)];
  return [...hechos, ...orden.slice(0, n - hechos.length).map((i) => dias[i])].includes(dia);
}

export function metaDe(estado, dia) {
  const plan = estado.nutricion?.plan, kg = pesoDe(estado, dia), guardada = estado.nutricion?.meta;
  const base = positivo(guardada?.kcal) ? guardada : calcularMeta({ perfil: estado.perfil, kg, plan, gasto: estado.nutricion?.gasto, ahora: fecha(dia) });
  if (base.falta) return null;
  const m = {
    kcal: Math.round(base.kcal), p: dato(base.p) ?? 0, c: dato(base.c) ?? 0, g: dato(base.g) ?? 0,
    fibra: dato(base.fibra) ?? Math.round((14 * base.kcal) / 1000), agua: dato(base.agua) ?? (kg ? Math.round((33 * kg) / 250) * 250 : 2000),
    manual: !!base.manual, entreno: false,
  };
  const n = Math.round(estado.perfil?.dias);
  if (plan?.entreno === false || !(n >= 1 && n <= 6)) return m;
  // +10 % los días de entreno, pero el descanso no baja más del 15 %, ni de la mitad de sus carbohidratos, ni del mínimo
  const basal = mifflin(estado.perfil.sexo === 'm' ? 'm' : 'h', kg, estado.perfil.altura, fecha(dia).getFullYear() - estado.perfil.nacimiento);
  const piso = Math.max(basal || 0, estado.perfil.sexo === 'm' ? 1200 : 1500);
  const baja = Math.max(0, Math.min((0.1 * m.kcal * n) / (7 - n), 0.15 * m.kcal, 2 * m.c, m.kcal - piso));
  const toca = entrena(estado, dia, n), delta = toca ? (baja * (7 - n)) / n : -baja;
  return { ...m, kcal: Math.round(m.kcal + delta), c: Math.max(0, Math.round(m.c + delta / 4)), entreno: toca };
}

/* ---------- El día ---------- */
// Porcentajes enteros que suman 100: los restos más grandes se llevan lo que sobra
function reparto(v) {
  const e = [4 * (v[1] || 0), 4 * (v[2] || 0), 9 * (v[3] || 0)], total = e[0] + e[1] + e[2];
  if (!total) return { p: 0, c: 0, g: 0 };
  const x = e.map((y) => (100 * y) / total), n = x.map(Math.floor);
  const orden = [0, 1, 2].sort((a, b) => x[b] - n[b] - (x[a] - n[a]));
  for (let i = 0, falta = 100 - n[0] - n[1] - n[2]; i < falta; i++) n[orden[i]]++;
  return { p: n[0], c: n[1], g: n[2] };
}

export function delDia(estado, dia) {
  const registros = (estado.comidas || []).filter((r) => r.dia === dia).sort((a, b) => a.t - b.t);
  const plan = estado.nutricion?.plan?.comidas?.length ? estado.nutricion.plan.comidas : COMIDAS;
  // Si se quitó una comida del plan, lo ya anotado no se pierde
  const sueltas = [...new Set(registros.map((r) => r.comida))].filter((id) => !plan.some((c) => c.id === id));
  const comidas = [...plan, ...sueltas.map((id) => ({ id, nombre: String(id || 'Otras'), parte: 0 }))].map((c) => {
    const suyos = registros.filter((r) => r.comida === c.id);
    return { id: c.id, nombre: c.nombre, parte: c.parte, registros: suyos, v: sumar(suyos.flatMap((r) => r.items || [])).v };
  });
  const items = registros.flatMap((r) => r.items || []), total = sumar(items), meta = metaDe(estado, dia);
  const agua = dato(estado.agua?.[dia]) ?? 0, hecho = { kcal: total.v[0] ?? 0, p: total.v[1] ?? 0, c: total.v[2] ?? 0, g: total.v[3] ?? 0, fibra: total.v[4] ?? 0, agua };
  const avance = {}, queda = {};
  for (const k in hecho) {
    avance[k] = positivo(meta?.[k]) ? hecho[k] / meta[k] : 0;
    queda[k] = meta ? Math.max(0, decimas(meta[k] - hecho[k])) : 0;
  }
  const dicho = estado.diasComida?.[dia];
  const completo = dicho ? dicho === 'completo' : !!meta && comidas.filter((c) => c.registros.some((r) => r.items?.length)).length >= 2 && hecho.kcal >= 0.6 * meta.kcal;
  const estadoDia = !items.length ? 'vacio' : !meta || hecho.kcal < 0.9 * meta.kcal ? 'falta' : hecho.kcal <= 1.1 * meta.kcal ? 'en rango' : 'pasado';
  return { comidas, v: total.v, meta, avance, queda, energia: reparto(total.v), margen: total.margen, incompletos: total.incompletos, completo, estado: estadoDia };
}

/* ---------- Ajuste semanal ---------- */
// Media móvil exponencial (0,1 por día). La misma media se lleva sobre las fechas (tau):
// así el retraso de la tendencia no achica el ritmo y con un cambio parejo el resultado es exacto.
function tendencia(puntos) {
  const inicio = puntos.filter((p) => p.d < puntos[0].d + 7).slice(0, 3);
  let v = media(inicio.map((p) => p.kg)), tau = media(inicio.map((p) => p.d)), d = inicio.at(-1).d;
  const estados = [{ d, v, tau }];
  for (const p of puntos.slice(inicio.length)) {
    const f = 0.9 ** (p.d - d);
    v = p.kg + (v - p.kg) * f; tau = p.d + (tau - p.d) * f; d = p.d;
    estados.push({ d, v, tau });
  }
  return estados;
}

export function ajusteSemanal(estado, ahora = Date.now()) {
  const no = (falta) => ({ listo: false, falta }), N = estado.nutricion || {};
  if (N.plan?.ajuste === false) return no('El ajuste semanal está apagado. Actívalo en tu plan.');
  if (N.meta?.manual) return no('Tu meta es manual. Vuelve a la meta calculada para que se ajuste sola.');
  const hoy = clave(ahora), h = numero(hoy), porDia = new Map();
  for (const p of pesajes(estado)) {
    const d = numero(clave(p.t));
    if (d <= h) porDia.set(d, [...(porDia.get(d) || []), p.kg]);
  }
  const puntos = [...porDia].map(([d, l]) => ({ d, kg: media(l) }));
  const completos = [];
  for (let i = 28; i >= 1; i--) {
    const dia = mas(hoy, -i), x = delDia(estado, dia);
    if (x.completo && positivo(x.v[0])) completos.push({ d: h - i, kcal: x.v[0] });
  }
  const dias5 = completos.filter((c) => c.d >= h - 11).length, pesos3 = puntos.filter((p) => p.d > h - 11).length;
  const faltan = [dias5 < 5 && `${5 - dias5} ${5 - dias5 === 1 ? 'día completo' : 'días completos'} de comida`, pesos3 < 3 && `${3 - pesos3} ${3 - pesos3 === 1 ? 'pesaje' : 'pesajes'}`].filter(Boolean);
  if (faltan.length) return no(`Te faltan ${faltan.join(' y ')} en la última semana y media.`.replace('faltan 1 ', 'falta 1 '));
  const desde = Math.max(h - 28, puntos[0].d, completos[0].d), dias = h - desde;
  if (dias < 14) return no(`Llevo ${dias} ${dias === 1 ? 'día' : 'días'} de datos. Con 14 ya puedo medir tu gasto.`);
  const serie = tendencia(puntos), ini = serie.filter((x) => x.d <= desde).at(-1) || serie[0], fin = serie.at(-1);
  if (fin.tau - ini.tau < 5) return no('Necesito pesajes repartidos a lo largo de dos semanas.');
  const kg = fin.v, base = { perfil: estado.perfil, kg, plan: N.plan, ahora };
  const formula = calcularMeta(base);
  if (formula.falta) return no(`Completa tu perfil: ${formula.falta.join(', ')}.`);
  const tope = (0.015 * kg) / 7; // más de 1,5 % por semana es agua, no grasa
  const ritmo = entre((fin.v - ini.v) / (fin.tau - ini.tau), -tope, tope);
  const usados = completos.filter((c) => c.d >= desde), peso = Math.min(1, usados.length / 21);
  const medido = entre(media(usados.map((c) => c.kcal)) - ritmo * 7700, 0.7 * formula.pasos.gasto, 1.3 * formula.pasos.gasto);
  const gasto = Math.round((peso * medido + (1 - peso) * formula.pasos.gasto) / 10) * 10;
  const antes = positivo(N.meta?.kcal) ? N.meta.kcal : formula.kcal;
  const ideal = calcularMeta({ ...base, gasto: { kcal: gasto } }).kcal;
  const cambio = Math.abs(ideal - antes) < 30 ? 0 : Math.round(entre(ideal - antes, -150, 150));
  const semana = decimas(ritmo * 7), comoVa = semana ? `tu peso ${semana < 0 ? 'baja' : 'sube'} ${conComa(Math.abs(semana))} kg por semana` : 'tu peso casi no cambia';
  const motivo = `Gastas cerca de ${gasto} kcal al día y ${comoVa}. ${cambio ? `${cambio > 0 ? 'Subo' : 'Bajo'} la meta ${Math.abs(cambio)} kcal.` : 'La meta sigue igual.'}`;
  return { listo: true, gasto, kcal: antes + cambio, cambio, motivo, dias: usados.length };
}

/* ---------- Lo que aprende de las correcciones ---------- */
export function aprender(factores = {}, id, estimado, real) {
  if (!id || !positivo(estimado) || !positivo(real)) return factores;
  const r = real / estimado;
  if (Math.abs(r - 1) < 0.05) return factores;
  const { k = 1, n = 0 } = factores[id] || {};
  // Con tope de 9 datos previos, lo nuevo sigue pesando aunque lleves meses
  const previos = Math.min(n, 9);
  return { ...factores, [id]: { k: Math.round(((k * previos + entre(r, 0.5, 2)) / (previos + 1)) * 1000) / 1000, n: previos + 1 } };
}

// ia guarda lo que dijo la IA: es lo que se pasa como «estimado» a aprender
export function aplicar(factores, item) {
  const f = factores?.[item?.id];
  if (!f || !(f.n >= 2) || !positivo(f.k) || !positivo(item.g) || item.ia || !['foto', 'foto-texto'].includes(item.origen)) return item;
  const k = entre(f.k, 0.5, 2), por = (x) => (positivo(x) ? Math.round(x * k) : x), g = Math.round(item.g * k);
  return { ...item, ia: item.g, g, min: por(item.min), max: por(item.max), v: NUTRIENTES.map((_, i) => redondo(i, dato(item.v?.[i]) === null ? null : (item.v[i] * g) / item.g)) };
}

/* ---------- Búsqueda ---------- */
// Lo de todos los días: ante nombres igual de parecidos, esto va primero
const BASICOS = new Set(('huevo-cocido huevo-revuelto huevo-frito arroz-blanco-cocido arroz-integral-cocido pasta-cocida avena-en-hojuelas-cruda arepa-blanca arepa-amarilla pan-blanco-tajado pan-integral-tajado papa-cocida-sin-cascara yuca-cocida platano-maduro-asado platano-maduro-frito '
  + 'pechuga-de-pollo-a-la-plancha pechuga-de-pollo-asada contramuslo-de-pollo-sin-piel-asado carne-molida-de-res-90-magra-cocida carne-desmechada muchacho-de-res-asado lomo-de-cerdo-asado chuleta-de-cerdo-a-la-plancha atun-en-agua-enlatado tilapia-cocida salmon-de-criadero-cocido '
  + 'leche-entera leche-descremada leche-semidescremada-2 queso-fresco queso-blanco queso-mozzarella-semidescremado queso-cottage-2 yogur-griego-natural-descremado yogur-natural-entero frijol-rojo-cocido frijol-cargamanto-cocido lentejas-cocidas garbanzos-cocidos '
  + 'banano manzana-con-cascara pera naranja mandarina papaya pina mango fresas uvas aguacate tomate lechuga-batavia cebolla-cabezona zanahoria-cruda brocoli-cocido ensalada-mixta aceite-de-oliva aceite-de-canola mantequilla-con-sal almendras mani-tostado-sin-sal mantequilla-de-mani-cremosa cafe-negro cafe-con-leche agua').split(' '));

// Un solo error: una letra cambiada, de más, de menos o dos al revés
function casi(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}

export function buscar(tabla, texto, { n = 30, recientes: usados = [], favoritos = [], grupo } = {}) {
  const usadosId = usados.map((x) => x?.id ?? x), fav = new Set(favoritos), rec = new Map(usadosId.map((id, i) => [id, 1 - i / (usadosId.length + 1)]));
  const gusto = (a) => (fav.has(a.id) ? 0.45 : 0) + 0.55 * (rec.get(a.id) || 0);
  const escrito = normal(texto), sueltas = escrito.split(' ').filter((p) => p && !VACIAS.has(p));
  const indice = (tabla?.indice || []).filter((x) => !grupo || x.a.grupo === grupo);
  if (!sueltas.length) return indice.map((x) => x.a).sort((a, b) => gusto(b) - gusto(a)).slice(0, n);
  // Cuánto se parece cada palabra del vocabulario a cada palabra escrita
  const parecidas = sueltas.map((p) => {
    const r = raiz(p), mapa = new Map();
    for (const w of tabla.vocabulario) {
      const q = w === r ? 1 : w.startsWith(r) || w.startsWith(p) ? 0.7 : p.length < 5 ? 0 : casi(r, w) ? 0.45 : casi(r, w.slice(0, r.length)) || casi(r, w.slice(0, r.length + 1)) ? 0.3 : 0;
      if (q) mapa.set(w, q);
    }
    return mapa;
  });
  const salida = [];
  for (const x of indice) {
    let puntos = 0, todas = true;
    for (const mapa of parecidas) {
      let mejor = 0;
      for (let i = 0; i < x.n.length; i++) mejor = Math.max(mejor, (mapa.get(x.n[i]) || 0) * (i ? 1 : 1.3));
      for (const w of x.o) mejor = Math.max(mejor, (mapa.get(w) || 0) * 0.8);
      if (!mejor) { todas = false; break; }
      puntos += mejor;
    }
    if (!todas) continue;
    if (x.texto === escrito) puntos += 10;
    else if (x.texto.startsWith(escrito)) puntos += 0.3;
    // Corto primero; lo crudo casi nunca es lo que se comió
    puntos -= x.n.length * 0.06 + x.texto.length * 0.002 + (/ crud[oa]s?$/.test(x.texto) ? 0.1 : 0);
    salida.push([puntos + gusto(x.a) + (BASICOS.has(x.a.id) ? 0.4 : 0), x.a]);
  }
  return salida.sort((a, b) => b[0] - a[0] || a[1].nombre.length - b[1].nombre.length).slice(0, n).map((x) => x[1]);
}

/* ---------- Equivalencias ---------- */
const ESTADOS = /\b(crud[oa]s?|cocid[oa]s?|hervid[oa]s?|asad[oa]s?|estofad[oa]s?|a la plancha|a la parrilla)\b/;
const sinEstado = (a) => raices(a.nombre.toLowerCase().replace(ESTADOS, ' ')).join(' ');
const estadoDe = (a) => normal(a.nombre).match(ESTADOS)?.[1] || '';

// g gramos de id equivalen a g × k gramos de otro
export function crudoCocido(tabla, id) {
  const a = tabla?.por.get(id), estado = a && estadoDe(a);
  if (!estado || !positivo(a.v[0])) return null;
  const crudo = estado.startsWith('crud'), base = sinEstado(a), gusto = ['cocid', 'hervid', 'asad', 'a la pl', 'a la pa', 'estofad'];
  const otros = tabla.lista.filter((b) => { const e = b !== a && estadoDe(b); return e && e.startsWith('crud') !== crudo && positivo(b.v[0]) && sinEstado(b) === base; });
  if (!otros.length) return null;
  const lugar = (b) => gusto.findIndex((g) => estadoDe(b).startsWith(g));
  const otro = otros.sort((x, y) => lugar(x) - lugar(y))[0];
  return { otro: otro.id, k: a.v[0] / otro.v[0] };
}

const PAPEL = { carnes: 'proteina', pescado: 'proteina', huevos: 'proteina', suplementos: 'proteina', granos: 'base', panes: 'base', tuberculos: 'base', 'frutos-secos': 'grasa', grasas: 'grasa' };
export const papel = (a) => (/^aguacate/.test(a.id) ? 'grasa' : a.grupo === 'lacteos' ? (/queso/i.test(a.nombre) ? 'proteina' : 'lacteo') : PAPEL[a.grupo] || a.grupo);

export function equivalentes(tabla, a, g, por = 'kcal') {
  const k = Math.max(0, NUTRIENTES.indexOf(por)), objetivo = a?.v?.[k] * g / 100;
  if (!positivo(objetivo)) return [];
  const perfil = (x) => { const e = [4 * (x.v[1] || 0), 4 * (x.v[2] || 0), 9 * (x.v[3] || 0)], t = e[0] + e[1] + e[2] || 1; return e.map((y) => y / t); };
  const suyo = perfil(a), rol = papel(a), crudo = estadoDe(a).startsWith('crud'), vistas = new Set([sinEstado(a)]);
  return tabla.lista
    // Harinas y salvados son ingredientes, no algo que se sirva en su lugar
    .filter((b) => b.id !== a.id && papel(b) === rol && positivo(b.v[k]) && estadoDe(b).startsWith('crud') === crudo && !/^(harina|fecula|semola|salvado|germen|perlas)/.test(b.id))
    .map((b) => ({ alimento: b, g: Math.round((objetivo * 100) / b.v[k] / 5) * 5, lejos: perfil(b).reduce((s, x, i) => s + Math.abs(x - suyo[i]), 0) + (b.grupo === a.grupo ? 0 : 0.3) + b.nombre.length / 500 - (BASICOS.has(b.id) ? 0.4 : 0) }))
    .filter((x) => x.g >= 5 && x.g <= 1000)
    .sort((x, y) => x.lejos - y.lejos)
    // Una sola versión de cada cosa: ocho pechugas no son ocho opciones
    .filter((x) => { const c = sinEstado(x.alimento).split(' ').slice(0, 2).join(' '); return !vistas.has(c) && vistas.add(c); })
    .slice(0, 12)
    .map(({ alimento: b, g: gr }) => ({ alimento: b, g: gr, v: valores(b, gr) }));
}

export function comparar(a, b) {
  const x = a?.v || vacio(), y = b?.v || vacio();
  return { a: x, b: y, dif: x.map((n, i) => (n === null || y[i] === null ? null : redondo(i, y[i] - n))) };
}

/* ---------- Historial de comida ---------- */
export function recientes(estado, comida, n = 8) {
  const suyos = (estado.comidas || []).filter((r) => !comida || r.comida === comida).sort((a, b) => b.t - a.t);
  const ultimo = suyos[0]?.t, ids = new Map();
  for (const r of suyos) for (const it of r.items || []) {
    if (!it.id) continue;
    const x = ids.get(it.id) || { puntos: 0, g: [] };
    x.puntos += 0.5 ** ((ultimo - r.t) / (14 * DIA));
    if (x.g.length < 5 && positivo(it.g)) x.g.push(it.g);
    ids.set(it.id, x);
  }
  // La mediana de las últimas cinco veces: un día raro no cambia lo habitual
  return [...ids].sort((a, b) => b[1].puntos - a[1].puntos).slice(0, n)
    .map(([id, x]) => ({ id, g: x.g.sort((a, b) => a - b)[Math.floor((x.g.length - 1) / 2)] || 0 }));
}

// Devuelve los registros nuevos; quien llama los agrega a S.comidas
export function copiarDia(estado, de, a, comida) {
  const marca = Date.now().toString(36);
  return (estado.comidas || []).filter((r) => r.dia === de && (!comida || r.comida === comida)).map((r, i) => {
    const t = fecha(a), h = new Date(r.t);
    t.setHours(h.getHours(), h.getMinutes(), 0, 0);
    return { ...r, id: `copia-${a}-${marca}-${i}`, t: t.getTime(), dia: a, foto: null, items: (r.items || []).map((it) => ({ ...it, v: [...(it.v || vacio())] })) };
  });
}

// Días seguidos anotando algo; hoy sin anotar todavía no rompe la racha
export function rachaComida(estado, ahora = Date.now()) {
  const con = new Set((estado.comidas || []).filter((r) => r.items?.length).map((r) => r.dia));
  let dia = clave(ahora), racha = 0;
  if (!con.has(dia)) dia = mas(dia, -1);
  while (con.has(dia)) { racha++; dia = mas(dia, -1); }
  return racha;
}

export function informe(estado, lunes) {
  const primero = clave(fecha(lunes)), crudos = [0, 1, 2, 3, 4, 5, 6].map((i) => { const dia = mas(primero, i); return { dia, ...delDia(estado, dia) }; });
  const con = crudos.filter((d) => d.estado !== 'vacio'), llenos = con.filter((d) => d.completo);
  const promedio = (l) => (l.length ? Math.round(media(l)) : null);
  const v = llenos.length ? NUTRIENTES.map((_, i) => { const hay = llenos.map((d) => d.v[i]).filter((x) => x !== null); return hay.length ? redondo(i, media(hay)) : null; }) : null;
  const metas = (llenos.length ? llenos : crudos).map((d) => d.meta).filter(Boolean);
  const meta = metas.length ? Object.fromEntries(['kcal', 'p', 'c', 'g', 'fibra', 'agua'].map((k) => [k, promedio(metas.map((m) => m[k]))])) : null;
  const enRango = llenos.filter((d) => d.estado === 'en rango').length;
  const proteinaCumplida = llenos.filter((d) => d.meta && d.v[1] >= 0.9 * d.meta.p).length;
  // Cambio de peso: media de esta semana contra la anterior; si no hay anterior, lo que se movió dentro de la semana
  const pesos = (desde) => pesajes(estado).filter((p) => clave(p.t) >= desde && clave(p.t) <= mas(desde, 6)).map((p) => p.kg);
  const esta = pesos(primero), antes = pesos(mas(primero, -7));
  const pesoCambio = esta.length && antes.length ? decimas(media(esta) - media(antes)) : esta.length > 1 ? decimas(esta.at(-1) - esta[0]) : null;
  const lejos = (d) => Math.abs(d.v[0] / d.meta.kcal - 1) + Math.max(0, 1 - d.v[1] / (d.meta.p || 1));
  const mejor = llenos.filter((d) => d.meta).sort((a, b) => lejos(a) - lejos(b))[0]?.dia ?? null;
  const margen = sumar(con.flatMap((d) => d.comidas.flatMap((c) => c.registros.flatMap((r) => r.items || [])))).margen;

  const frases = [];
  if (!con.length) frases.push('No anotaste comidas esta semana.', 'Con dos comidas al día ya puedo sacar promedios.');
  else if (!llenos.length) frases.push(`Anotaste ${con.length === 1 ? 'un día' : `${con.length} días`}, pero ninguno completo.`, 'Un día completo tiene dos comidas o más y llega al 60 % de tu meta.');
  else {
    frases.push(llenos.length === 1 ? 'Solo un día quedó completo, así que el promedio dice poco.' : `${llenos.length} de 7 días quedaron completos.`);
    if (!positivo(v[0])) frases.push('A esos días les faltan las calorías, así que no saco el promedio.');
    else if (meta) {
      const dif = Math.round((v[0] - meta.kcal) / 10) * 10;
      frases.push(Math.abs(dif) < 100 ? `Comiste cerca de tu meta: ${v[0]} kcal en promedio.` : `Comiste ${v[0]} kcal en promedio, unas ${Math.abs(dif)} ${dif < 0 ? 'menos' : 'más'} que tu meta.`);
      frases.push(`Llegaste a la proteína ${proteinaCumplida} de ${llenos.length} ${llenos.length === 1 ? 'día' : 'días'}.`);
    } else frases.push(`Comiste ${v[0]} kcal en promedio.`);
  }
  if (pesoCambio !== null && frases.length < 4) frases.push(pesoCambio ? `Tu peso ${pesoCambio < 0 ? 'bajó' : 'subió'} ${conComa(Math.abs(pesoCambio))} kg.` : 'Tu peso se mantuvo.');

  return {
    dias: crudos.map((d) => ({ dia: d.dia, v: d.v, meta: d.meta, completo: d.completo, estado: d.estado })),
    completos: llenos.length, media: v, meta, enRango, proteinaCumplida, pesoCambio, energia: reparto(v || vacio()), mejor, margen, frases,
  };
}

// Separado por punto y coma porque los decimales van con coma
export function csvComidas(estado) {
  const celda = (x) => {
    if (x === null || x === undefined) return '';
    let t = typeof x === 'number' ? conComa(x) : String(x);
    if (typeof x !== 'number' && /^[=+\-@\t\r]/.test(t)) t = `'${t}`; // que la hoja de cálculo no lo tome como fórmula
    return /[;"\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
  };
  const nombres = new Map(((estado.nutricion?.plan?.comidas) || COMIDAS).map((c) => [c.id, c.nombre]));
  const filas = [['Fecha', 'Comida', 'Alimento', 'Gramos', 'Energía (kcal)', 'Proteína (g)', 'Carbohidratos (g)', 'Grasa (g)', 'Fibra (g)', 'Azúcar (g)', 'Grasa saturada (g)', 'Sodio (mg)', 'Cómo se registró', 'Nota']];
  for (const r of [...(estado.comidas || [])].sort((a, b) => a.t - b.t))
    for (const it of r.items || []) filas.push([r.dia, nombres.get(r.comida) || r.comida, it.nombre, dato(it.g), ...NUTRIENTES.map((_, i) => dato(it.v?.[i])), it.origen, r.nota]);
  return '﻿' + filas.map((f) => f.map(celda).join(';')).join('\r\n') + '\r\n';
}

export const estadoNutricion = () => ({
  nutricion: { plan: planInicial(null), meta: null, gasto: null, ajustes: [], factores: {}, porciones: {}, propios: [], recetas: [], favoritos: [], menu: {}, compras: {} },
  comidas: [], agua: {}, diasComida: {}, ayuno: null,
});
