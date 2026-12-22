// Alimentos: la tabla, el buscador y la ficha de un alimento. comida.js y dieta.js los usan desde aquí.
// elegirAlimento(alElegir, { titulo, boton, varios, comida, q, g }) abre un buscador con recientes y favoritos y, al elegir, llama a alElegir(alimento, gramos, origen).
// Antes de llamar cierra sus hojas (las dos, o solo la ficha si varios es true) para que alElegir pueda abrir otra.
import { S, $, ui, esc, num, registrar, pintar, guardar, abrir, volver, avisar } from '../nucleo/nucleo.js';
import { icono } from '../nucleo/dibujos.js';
import { clave } from '../logica/logica.js';
import * as N from '../logica/nutricion.js';

export const E = () => (ui.nut ??= {});
// Si falta lo de nutrición, se crea sin pisar nada de lo que ya hay
export function asegurar() {
  const base = N.estadoNutricion();
  for (const k in base) S[k] ??= base[k];
  for (const k in base.nutricion) S.nutricion[k] ??= base.nutricion[k];
  return S.nutricion;
}
export const ocultas = () => !!asegurar().plan?.ocultar;
export const diaVisto = () => E().dia ?? clave(Date.now());
// pintar() falla mientras una hoja se está cerrando (ya no tiene contenido): se espera a que termine
export function repintar() { const d = $('#hoja'); if (d.open && d.dataset.sale !== undefined) setTimeout(repintar, 60); else pintar(); }

/* ---------- Tabla ---------- */
let json, bajando, hecha = null, firma = '';
async function cargar() {
  if (json) return json;
  try {
    bajando ??= fetch(new URL('../datos/alimentos.json', import.meta.url)).then((r) => { if (!r.ok) throw new Error(); return r.json(); });
    return (json = await bajando);
  } catch { bajando = null; throw new Error('No pude cargar la tabla de alimentos. Revisa tu conexión e intenta otra vez.'); }
}
// Sin esperar: la tabla ya armada, o null si todavía no se descargó. Se rehace solo si cambiaron tus alimentos o tus recetas
export function tablaYa() {
  if (!json) return null;
  const n = asegurar(), f = JSON.stringify([n.propios, n.recetas]);
  if (f !== firma) { firma = f; hecha = N.abrirTabla(json, n.propios, n.recetas); }
  return hecha;
}
export async function tabla() { await cargar(); return tablaYa(); }

// Pinta lo que necesita la tabla; mientras baja o si falla, dice qué pasa
export function conTabla(pintarCon) {
  const t = tablaYa(), e = E();
  if (t) return pintarCon(t);
  if (!e.baja) {
    e.baja = { error: '' };
    tabla().then(() => { e.baja = null; repintar(); }, (x) => { e.baja = { error: x.message }; repintar(); });
  }
  return e.baja.error
    ? `<div class="nota pila" role="status"><p>${esc(e.baja.error)}</p><button class="boton claro" data-a="aliOtraVez">${icono('girar')}Intentar otra vez</button></div>`
    : '<p class="nota" role="status">Cargando la tabla de alimentos.</p>';
}

/* ---------- Cantidad: n unidades de u, que es "g" o el lugar de una porción ---------- */
export const porcionesDe = (a) => [...(S.nutricion?.porciones?.[a.id] || []), ...(a.porciones || [])];
export const gramosDe = (a, c) => Math.min(5000, Math.round((c.u === 'g' ? c.n : c.n * (porcionesDe(a)[c.u]?.[1] ?? 0)) * 10) / 10);
const aNumero = (t) => { const v = Number(String(t).trim().replace(',', '.')); return Number.isFinite(v) && v > 0 ? v : 0; };
const enCampo = (n) => String(Math.round(n * 100) / 100).replace('.', ',');
const pasoDe = (c) => (c.u === 'g' ? (c.n < 50 ? 5 : c.n < 200 ? 10 : 25) : 0.5);
// Dueños de cada cantidad que se edita: det es la ficha; comida.js suma los suyos
export const duenos = { det: { leer: () => [porId(E().det.id), E().det], poner: (_, c) => Object.assign(E().det, c) } };
const porId = (id) => tablaYa()?.por.get(id);
const dueno = (id) => { const [, p, r] = id.match(/^([a-z]+)(.*)$/); return [duenos[p], r]; };
function cambiarCantidad(id, parte, alTerminar) {
  const [d, r] = dueno(id), [a, c] = d.leer(r);
  if (!a) return;
  const nuevo = { ...c, ...parte };
  if (parte.u !== undefined && parte.u !== c.u) nuevo.n = parte.u === 'g' ? Math.max(1, Math.round(gramosDe(a, c))) : Math.max(0.5, Math.round((gramosDe(a, c) / (porcionesDe(a)[parte.u]?.[1] || 1)) * 2) / 2);
  d.poner(r, nuevo, a); alTerminar?.();
}
export const cantidad = (id, a, c) => {
  const nombre = esc(a.nombre), unidades = [['g', 'Gramos'], ...porcionesDe(a).map(([t, g], i) => [i, `${t}, ${num(g)} g`])];
  return `<div class="cant" data-k="cant-${id}"><div class="cant-pasos"><button class="redondo toca" data-a="aliMas" data-x="${id}:-1" aria-label="Menos ${nombre}" ${c.n <= 0 ? 'disabled' : ''}>${icono('menos')}</button>
    <label class="campo"><span class="oculto">Cantidad de ${nombre}</span><input class="texto num" inputmode="decimal" autocomplete="off" data-e="aliN" data-id="${id}" value="${enCampo(c.n)}"></label>
    <button class="redondo toca" data-a="aliMas" data-x="${id}:1" aria-label="Más ${nombre}">${icono('mas')}</button></div>
    <label class="campo"><span class="oculto">Unidad de ${nombre}</span><select class="texto" data-c="aliU" data-id="${id}">${unidades.map(([v, t]) => `<option value="${v}" ${String(v) === String(c.u) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
    ${c.u === 'g' ? '' : `<p class="tenue chico num">Son ${num(gramosDe(a, c))} g.</p>`}</div>`;
};

// El campo con el cursor dentro no se actualiza solo al repintar: se pone a mano
export function sincronizar(id) {
  const [d, r] = dueno(id), c = d?.leer(r)[1], i = $(`[data-e=aliN][data-id="${id}"]`);
  if (i && c) i.value = enCampo(c.n);
}

/* ---------- Textos ---------- */
export const ORIGEN = { peso: 'Pesado', etiqueta: 'Etiqueta', codigo: 'Código de barras', porcion: 'Medida casera', texto: 'Texto', foto: 'Foto', 'foto-texto': 'Foto con descripción', receta: 'Receta', rapido: 'Solo macros' };
const NUT = [['kcal', 'Energía', 'kcal'], ['p', 'Proteína', 'g'], ['c', 'Carbohidratos', 'g'], ['g', 'Grasa', 'g'], ['fibra', 'Fibra', 'g'], ['azucar', 'Azúcar', 'g'], ['saturada', 'Grasa saturada', 'g'], ['sodio', 'Sodio', 'mg']];
export const porciento = (x) => `${num(Math.round(x * 100))} %`;
const grupoDe = (a) => tablaYa()?.grupos[a.grupo] || '';
function fuente(a) {
  const f = String(a.fuente || '');
  if (f.startsWith('usda:')) { const n = f.slice(5).replace(/\D/g, ''); return n ? `USDA FoodData Central, alimento <a href="https://fdc.nal.usda.gov/food-details/${n}/nutrients" target="_blank" rel="noopener">${n}</a>.` : 'USDA FoodData Central.'; }
  if (f === 'receta') return 'Receta calculada: suma de ingredientes de la misma tabla, con pesos típicos estimados.';
  if (f === 'etiqueta') return 'Tomado de una etiqueta que tú revisaste.';
  if (f === 'openfoodfacts') return `Open Food Facts${a.codigo ? `, código ${esc(a.codigo)}` : ''}. Lo escribe su comunidad: revísalo con el paquete.`;
  return a.id.startsWith('mio-') ? 'Alimento tuyo.' : 'Sin fuente anotada.';
}

/* ---------- Buscador ---------- */
const fila = (a, g) => {
  const oc = ocultas();
  return `<li data-k="${esc(a.id)}"><button class="item toca" data-a="aliTocar" data-x="${esc(a.id)}${g ? `:${g}` : ''}"><span class="cuerpo-item"><b>${esc(a.nombre)}</b><span class="tenue chico">${esc(grupoDe(a))}</span></span>
    <span class="dato num">${g ? `${num(g)} g` : oc ? `${num(a.v[1] ?? 0)} g prot.` : `${num(a.v[0] ?? 0)} kcal`}<small class="tenue">${g ? (oc ? '' : `${num(N.valores(a, g)[0] ?? 0)} kcal`) : 'por 100 g'}</small></span></button></li>`;
};
function hojaLista() {
  const e = E().ali, n = asegurar();
  return conTabla((t) => {
    const q = e.q.trim(), usados = N.recientes(S, e.comida, 8), favoritos = n.favoritos;
    const sec = (titulo, filas, vacio) => `<section class="pila" data-k="s-${titulo}"><h3>${titulo}</h3>${filas.length ? `<ul class="lista">${filas.join('')}</ul>` : `<p class="tenue chico">${vacio}</p>`}</section>`;
    let cuerpo;
    if (q) {
      const r = N.buscar(t, q, { n: 30, recientes: usados, favoritos });
      cuerpo = r.length ? `<ul class="lista" role="status" aria-label="${r.length} resultados">${r.map((a) => fila(a)).join('')}</ul>` : `<p class="nota" role="status">No encontré «${esc(q)}». Revisa la ortografía o prueba con una palabra más corta.</p>`;
    } else {
      const rec = usados.flatMap(({ id, g }) => (t.por.get(id) ? [fila(t.por.get(id), g || null)] : [])), fav = favoritos.flatMap((id) => (t.por.get(id) ? [fila(t.por.get(id))] : []));
      cuerpo = `${sec('Recientes', rec, 'Todavía no hay recientes. Aparecen cuando guardes comidas.')}${sec('Favoritos', fav, 'Marca el corazón en la ficha de un alimento para verlo aquí.')}`;
    }
    return `<label class="campo">Nombre del alimento<input class="texto" type="search" enterkeyhint="search" autocomplete="off" data-e="aliBuscar" value="${esc(e.q)}" placeholder="Arroz, arepa, pollo"></label>${cuerpo}`;
  });
}
// Cuenta cuántas hojas lleva abiertas el flujo, para saber cuántas quitar al elegir
function abrirHoja(titulo, contenido, op = {}) {
  const e = E(); e.nivel = (e.nivel || 0) + 1;
  return abrir(titulo, contenido, { ...op, alCerrar: () => { e.nivel--; op.alCerrar?.(); } });
}
export function elegirAlimento(alElegir, { titulo = 'Buscar alimento', boton = 'Elegir', varios = false, comida, q = '', g = 0 } = {}) {
  const e = E(), base = e.nivel || 0;
  const destino = { boton, al: (a, g, origen) => { for (let n = e.nivel - base - (varios ? 1 : 0); n > 0; n--) volver(); alElegir(a, g, origen); } };
  e.ali = { q, g, comida, modo: 'elegir' }; e.destino = destino;
  return abrirHoja(esc(titulo), hojaLista, { clase: 'hoja-ali', alCerrar: () => { if (e.destino === destino) e.destino = null; } });
}
// Para otras pantallas: el destino que ofrece la ficha cuando nadie eligió uno
export const por = { destino: null };

/* ---------- Ficha ---------- */
const CRUDO = (t, a) => N.crudoCocido(t, a.id);
function hojaFicha() {
  return conTabla((t) => {
    const d = E().det, a = t.por.get(d.id);
    if (!a) return '<p class="nota">Este alimento ya no está en la tabla.</p>';
    const g = gramosDe(a, d), v = N.valores(a, g), meta = N.metaDe(S, diaVisto()), oc = ocultas(), fav = S.nutricion.favoritos.includes(a.id), ver = (d.ver ??= {});
    const filas = NUT.map(([k, t2, u], i) => (i === 0 ? '' : `<li class="valor" data-k="v-${k}"><span>${t2}</span><b class="num">${v[i] === null ? 'Sin dato' : `${num(v[i])} ${u}`}</b><span class="num tenue">${meta?.[k] > 0 && v[i] !== null ? porciento(v[i] / meta[k]) : ''}</span></li>`)).join('');
    const cc = CRUDO(t, a), otro = cc && t.por.get(cc.otro), gOtro = cc && Math.round(g * cc.k);
    const p30 = a.v[1] >= 1 ? Math.round(((30 * 100) / a.v[1]) / 5) * 5 : 0;
    const eq = ver.eq ? N.equivalentes(t, a, g, d.por || 'kcal').slice(0, 8) : [], comp = d.comp && t.por.get(d.comp);
    const dest = d.destino ?? E().destino ?? por.destino?.();
    return `<div class="ficha-al">
      <div class="fila"><p class="tenue">${esc(grupoDe(a))}. Por 100 g: ${oc ? `${num(a.v[1] ?? 0)} g de proteína` : `${num(a.v[0] ?? 0)} kcal`}.</p>
        <button class="redondo" data-a="aliFav" data-x="${esc(a.id)}" aria-pressed="${fav}" aria-label="${fav ? 'Quitar de favoritos' : 'Guardar en favoritos'}">${icono('favorito')}</button></div>
      ${cantidad('det', a, d)}
      <p class="energia fila">${oc ? '<span></span>' : `<span><b class="num" data-cuenta>${num(v[0] ?? 0)}</b> kcal</span>`}<span class="num tenue">${meta?.kcal > 0 && v[0] !== null ? `${porciento(v[0] / meta.kcal)} de tu día` : ''}</span></p>
      <ul class="valores">${filas}</ul>
      ${meta ? '' : '<p class="tenue chico">Todavía no tienes una meta, así que no calculo el porcentaje del día.</p>'}
      ${otro ? `<div class="nota pila"><p>${esc(a.nombre)} con ${num(g)} g equivale a ${num(gOtro)} g de ${esc(otro.nombre.toLowerCase())}.</p><button class="enlace" data-a="aliCrudo" data-x="${esc(otro.id)}:${gOtro}">${icono('cambiar')}Ver como ${esc(otro.nombre.toLowerCase())}</button></div>` : ''}
      <div class="nota pila">${p30 ? `<p>Para 30 g de proteína necesitas unos ${num(p30)} g${oc ? '' : `, con ${num(N.valores(a, p30)[0] ?? 0)} kcal`}.</p><button class="enlace" data-a="aliProteina" data-x="${p30}">Usar esa cantidad</button>` : '<p>Este alimento casi no tiene proteína: no sirve para llegar a 30 g.</p>'}</div>
      <section class="pila"><button class="enlace" data-a="aliSec" data-x="eq" aria-expanded="${!!ver.eq}">${icono(ver.eq ? 'abajo' : 'sigue')}Equivalentes</button>
        ${ver.eq ? `<div class="segmentos" style="--n:4;--i:${['kcal', 'p', 'c', 'g'].indexOf(d.por || 'kcal')}" role="group" aria-label="Igualar por">${[['kcal', 'Energía'], ['p', 'Proteína'], ['c', 'Carbos'], ['g', 'Grasa']].map(([k, t2]) => `<button data-a="aliPor" data-x="${k}" aria-pressed="${(d.por || 'kcal') === k}">${t2}</button>`).join('')}</div>
        ${eq.length ? `<ul class="lista">${eq.map((x) => `<li data-k="e-${esc(x.alimento.id)}"><button class="item toca" data-a="alimento" data-x="${esc(x.alimento.id)}:${x.g}"><span class="cuerpo-item"><b>${esc(x.alimento.nombre)}</b><span class="tenue chico">Aporta lo mismo en ${esc(NUT[Math.max(0, N.NUTRIENTES.indexOf(d.por || 'kcal'))][1].toLowerCase())}</span></span><span class="dato num">${num(x.g)} g</span></button></li>`).join('')}</ul>` : '<p class="tenue chico">Este alimento no tiene suficiente de eso para buscar equivalentes.</p>'}` : ''}</section>
      <section class="pila"><button class="enlace" data-a="aliSec" data-x="comp" aria-expanded="${!!ver.comp}">${icono(ver.comp ? 'abajo' : 'sigue')}Comparar con otro</button>
        ${ver.comp ? (comp ? tablaComparar(a, comp, g) : '<button class="boton claro" data-a="aliComparar">Elegir con qué comparar</button>') : ''}</section>
      <p class="tenue chico">Fuente: ${fuente(a)}</p></div>
      ${dest ? `<div class="pie-al"><button class="boton" data-a="aliElegir" ${g > 0 ? '' : 'disabled'}>${esc(dest.boton)}</button>${dest.extra?.() || ''}</div>` : ''}`;
  });
}
function tablaComparar(a, b, g) {
  const c = N.comparar({ v: N.valores(a, g) }, { v: N.valores(b, g) }), oc = ocultas();
  const celda = (x, u) => (x === null ? 'Sin dato' : `${num(x)} ${u}`), signo = (x) => (x === null ? '' : `${x > 0 ? '+' : ''}${num(x)}`);
  return `<p class="tenue chico">Con ${num(g)} g de cada uno.</p><div class="comparar" role="table" aria-label="Comparación"><div role="row" class="cab"><span role="columnheader">Valor</span><span role="columnheader">${esc(a.nombre)}</span><span role="columnheader">${esc(b.nombre)}</span><span role="columnheader">Cambio</span></div>
    ${NUT.map(([k, t, u], i) => (oc && i === 0 ? '' : `<div role="row"><span role="rowheader">${t}</span><span role="cell" class="num">${celda(c.a[i], u)}</span><span role="cell" class="num">${celda(c.b[i], u)}</span><b role="cell" class="num">${signo(c.dif[i])}</b></div>`)).join('')}</div>
    <button class="enlace" data-a="aliComparar">${icono('cambiar')}Elegir otro</button>`;
}
// op: { g, u, n, destino, en: true reemplaza la hoja actual }. Si no hay tabla todavía, la espera
export async function detalle(id, op = {}) {
  try { await tabla(); } catch (e) { return avisar(e.message); }
  const a = porId(id);
  if (!a) return avisar('No encontré ese alimento en la tabla.');
  const g = op.g > 0 ? op.g : porcionesDe(a)[0]?.[1] ? porcionesDe(a)[0][1] : 100;
  const d = { u: 'g', n: Math.round(g * 10) / 10, ...(op.u !== undefined ? { u: op.u, n: op.n } : {}), id, destino: op.destino };
  E().det = d;
  // Cada ficha recuerda lo suyo: al volver de un equivalente, la de abajo sigue mostrando su alimento
  return abrirHoja(esc(a.nombre), () => { E().det = d; return hojaFicha(); }, { clase: 'hoja-ali', en: op.en });
}

registrar({
  acciones: {
    alimento: (x) => { const [id, g] = x.split(':'); detalle(id, { g: Number(g) || 0 }); },
    aliTocar: (x) => {
      const [id, g] = x.split(':');
      if (E().ali?.modo === 'comparar') { E().det.comp = id; volver(); return; }
      detalle(id, { g: Number(g) || E().ali?.g || 0 });
    },
    aliOtraVez: () => { E().baja = null; pintar(); },
    aliMas: (x) => { const [id, s] = x.split(/:(?=-?\d$)/), [d, r] = dueno(id), [a, c] = d.leer(r); if (!a) return; cambiarCantidad(id, { n: Math.max(0, Math.round((c.n + pasoDe(c) * Number(s)) * 100) / 100) }, () => { pintar(); sincronizar(id); }); },
    aliFav: (id) => { const f = S.nutricion.favoritos, i = f.indexOf(id); if (i < 0) f.push(id); else f.splice(i, 1); guardar(); pintar(); },
    aliSec: (k) => { const v = (E().det.ver ??= {}); v[k] = !v[k]; pintar(); },
    aliPor: (k) => { E().det.por = k; pintar(); },
    aliCrudo: (x) => { const [id, g] = x.split(':'); detalle(id, { g: Number(g), destino: E().det.destino, en: true }); }, // hoja nueva: cambia también el título
    aliProteina: (g) => { Object.assign(E().det, { u: 'g', n: Number(g), escrito: false }); pintar(); sincronizar('det'); },
    aliComparar: () => { const antes = E().ali; E().ali = { q: '', modo: 'comparar' }; abrirHoja('Comparar con', hojaLista, { clase: 'hoja-ali', alCerrar: () => { E().ali = antes; } }); },
    aliElegir: () => {
      const d = E().det, a = porId(d.id), dest = d.destino ?? E().destino ?? por.destino?.(), g = a && gramosDe(a, d);
      if (!(g > 0)) return avisar('Pon una cantidad mayor que cero.');
      // Solo cuenta como pesado si la persona escribió los gramos: la cantidad que viene puesta es una medida casera
      dest.al(a, g, d.u === 'g' && d.escrito ? 'peso' : 'porcion');
    },
  },
  cambios: { aliU: (v, el) => cambiarCantidad(el.dataset.id, { u: v === 'g' ? 'g' : Number(v) }, () => { pintar(); sincronizar(el.dataset.id); }) },
  entradas: {
    aliBuscar: (v) => { E().ali.q = v; pintar(); },
    aliN: (v, el) => cambiarCantidad(el.dataset.id, { n: aNumero(v), escrito: true }, pintar),
  },
});
