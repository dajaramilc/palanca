// Nutrición, el día: semana, avance, macros, comidas, agua y ayuno. Aquí también se registra lo que comes (foto, texto, búsqueda, código de barras, etiqueta, repetir y solo macros).
import { S, $, ui, esc, num, fecha, plural, registrar, cabecera, pintar, guardar, abrir, volver, cerrar, avisar, api, vista, hayIA, avisoIA } from '../nucleo/nucleo.js';
import { voltear } from '../nucleo/movimiento.js';
import { icono } from '../nucleo/dibujos.js';
import { cadaLatido } from '../nucleo/tiempo.js';
import { guardarFoto, borrarFoto, urlDe, reducir, enBase64, elegirFotos } from '../nucleo/fotos.js';
import { clave, enLista, inicioSemana } from '../logica/logica.js';
import { validarCodigo, leerCodigo } from '../logica/ean.js';
import * as N from '../logica/nutricion.js';
import { E, asegurar, ocultas, repintar, tabla, tablaYa, conTabla, elegirAlimento, detalle, gramosDe, cantidad, duenos, por, ORIGEN, porciento } from './alimentos.js';

/* ---------- Fechas y nombres ---------- */
const dia = () => E().dia ?? clave(Date.now());
const hoyClave = () => clave(Date.now());
const aMediodia = (d) => new Date(`${d}T12:00:00`);
const mas = (d, n) => { const f = aMediodia(d); f.setDate(f.getDate() + n); return clave(f); };
const largo = (d) => fecha(aMediodia(d), { weekday: 'long', day: 'numeric', month: 'long' });
const cuando = (d) => (d === hoyClave() ? 'Hoy' : d === mas(hoyClave(), -1) ? 'Ayer' : d === mas(hoyClave(), 1) ? 'Mañana' : '');
const planComidas = () => (asegurar().plan?.comidas?.length ? S.nutricion.plan.comidas : N.COMIDAS);
const comidaDe = (id) => planComidas().find((c) => c.id === id) || { id, nombre: String(id) };
const AL = { desayuno: 'al desayuno', almuerzo: 'al almuerzo', cena: 'a la cena', merienda: 'a las meriendas' };
const EN = { desayuno: 'en el desayuno', almuerzo: 'en el almuerzo', cena: 'en la cena', merienda: 'en las meriendas' };
const al = (id) => AL[id] || `a «${comidaDe(id).nombre}»`;
const en = (id) => EN[id] || `en «${comidaDe(id).nombre}»`;
// Por la hora, para quien abre un alimento sin elegir comida
const sugerida = () => { const h = new Date().getHours(), ids = planComidas().map((c) => c.id), id = h < 10 ? 'desayuno' : h < 15 ? 'almuerzo' : h < 18 ? 'merienda' : 'cena'; return ids.includes(id) ? id : ids[0]; };
const hm = (ms) => { const m = Math.max(0, Math.floor(ms / 6e4)), h = Math.floor(m / 60); return h ? `${h} h ${m % 60} min` : `${m} min`; };
const nuevoId = () => `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

// El aviso vive dentro de la hoja abierta y el núcleo lo borra al cerrarla: aquí se rescata (igual que en biblioteca.js)
const aviso = $('#aviso'), hoja = $('#hoja');
new MutationObserver(() => { if (!aviso.isConnected) (hoja.open ? hoja : document.body).append(aviso); }).observe(hoja, { childList: true });

// Miniaturas de las fotos guardadas: se piden una vez y se pintan al llegar
const minis = new Map();
window.addEventListener('palanca-fotos', () => minis.clear());
function mini(id) {
  if (minis.has(id)) return minis.get(id);
  minis.set(id, '');
  urlDe(id).then((u) => { minis.set(id, u); if (u) repintar(); }, () => {});
  return '';
}

let ultimo = null; // el día que se pintó, para el color del disco
const datosDia = (d) => { try { return N.delDia(S, d); } catch { return null; } };

/* ---------- Semana ---------- */
const LETRAS = 'LMXJVSD';
function semana(d) {
  const lunes = clave(inicioSemana(aMediodia(d).getTime())), hoy = hoyClave();
  const botones = Array.from({ length: 7 }, (_, i) => {
    const x = mas(lunes, i), r = datosDia(x), est = r?.estado ?? 'vacio', pc = r?.meta ? Math.round(r.avance.kcal * 100) : null;
    const texto = { vacio: 'sin registros', falta: pc === null ? 'con registros, sin meta' : `a medias, ${pc} % de la meta`, 'en rango': `en tu rango, ${pc} % de la meta`, pasado: `sobre tu meta, ${pc} % de la meta` }[est];
    return `<button class="sem-dia toca ${x === hoy ? 'hoy' : ''}" data-a="comDia" data-x="${x}" ${x === d ? 'aria-current="date"' : ''} aria-label="${largo(x)}, ${texto}"><span aria-hidden="true">${LETRAS[i]}</span><b class="num" aria-hidden="true">${Number(x.slice(8))}</b><i class="punto ${est === 'vacio' ? 'vacio' : est === 'falta' ? 'medio' : 'lleno'}" aria-hidden="true"></i></button>`;
  }).join('');
  return `<section class="placa semana" data-k="semana"><div class="sem-cab"><button class="redondo" data-a="comDia" data-x="-1" aria-label="Día anterior">${icono('volver')}</button>
    <div class="sem-titulo"><h2>${cuando(d) ? `${cuando(d)}, ` : ''}${largo(d)}</h2>${d === hoy ? '' : `<button class="enlace" data-a="comDia" data-x="${hoy}">Volver a hoy</button>`}</div>
    <button class="redondo" data-a="comDia" data-x="+1" aria-label="Día siguiente">${icono('sigue')}</button></div>
    <div class="sem-dias" role="group" aria-label="Días de esta semana">${botones}</div></section>`;
}

/* ---------- Avance del día: una barra curva con marcas en 90 y 110 % ---------- */
const GR = Math.PI / 180, CX = 140, CY = 128, RAD = 96, DESDE = 150, BARRIDO = 240, TOPE = 1.25;
const punto = (f, r = RAD) => [CX + r * Math.cos((DESDE + BARRIDO * f) * GR), CY + r * Math.sin((DESDE + BARRIDO * f) * GR)].map((x) => Math.round(x * 10) / 10);
const arco = (a, b) => `M${punto(a).join(' ')}A${RAD} ${RAD} 0 ${(b - a) * BARRIDO > 180 ? 1 : 0} 1 ${punto(b).join(' ')}`;
const marca = (pc) => { const f = pc / TOPE, [x, y] = punto(f, RAD + 34); return `<path d="M${punto(f, RAD - 14).join(' ')}L${punto(f, RAD + 14).join(' ')}"/><text x="${x}" y="${y + 4}" text-anchor="middle">${Math.round(pc * 100)} %</text>`; };
function estadoDia(r, oc) {
  if (r.estado === 'vacio') return 'Sin registros';
  if (!r.meta) return 'Sin meta todavía';
  const pc = Math.round(r.avance.kcal * 100);
  return { falta: oc ? `Falta el ${100 - pc} % del día` : `Te faltan ${num(r.queda.kcal)} kcal`, 'en rango': 'En tu rango', pasado: oc ? `${pc - 100} % sobre tu meta` : `${num(Math.round(r.v[0] - r.meta.kcal))} kcal sobre tu meta` }[r.estado];
}
function principal(r) {
  const oc = ocultas(), meta = r.meta, kcal = r.v[0] ?? 0, pc = meta ? Math.round(r.avance.kcal * 100) : 0;
  const [bajo, alto] = [kcal * (1 - r.margen), kcal * (1 + r.margen)].map((x) => num(Math.round(x)));
  const margen = r.estado === 'vacio' ? '' : oc ? `<p class="tenue chico">Tus registros pueden variar cerca de un ${num(Math.round(r.margen * 100))} %. Una foto no es una báscula.</p>`
    : `<p class="tenue chico">Entre <b class="num">${bajo}</b> y <b class="num">${alto}</b> kcal, según cómo registraste. Una foto no es una báscula.</p>`;
  if (!meta) {
    return `<section class="placa tinta principal" id="principal" data-k="principal"><div class="fila"><h2>Lo que llevas hoy</h2><span class="estado-dia">${estadoDia(r, oc)}</span></div>
      <p class="solo-cifra">${oc ? `<b class="num" data-cuenta>${r.comidas.reduce((n, c) => n + c.registros.reduce((m, x) => m + (x.items?.length || 0), 0), 0)}</b> <span>${r.estado === 'vacio' ? 'alimentos' : 'alimentos anotados'}</span>` : `<b class="num" data-cuenta>${num(kcal)}</b> <span>kcal comidas</span>`}</p>${margen}</section>`;
  }
  const f = Math.min(1, r.avance.kcal / TOPE), etiqueta = oc ? `${pc} % de tu meta` : `${num(kcal)} de ${num(meta.kcal)} kcal, ${pc} % de tu meta`;
  return `<section class="placa tinta principal" id="principal" data-k="principal"><div class="fila"><h2>${oc ? 'Avance del día' : 'Energía del día'}</h2><span class="estado-dia">${estadoDia(r, oc)}</span></div>
    <div class="dial" role="img" aria-label="${etiqueta}"><svg viewBox="0 0 280 196" aria-hidden="true"><path class="d-pista" d="${arco(0, 1)}"/><path class="d-rango" d="${arco(0.9 / TOPE, 1.1 / TOPE)}"/>
      <path class="d-avance ${r.estado === 'en rango' ? 'bien' : ''}" d="${arco(0, 1)}" pathLength="1" style="stroke-dashoffset:${(1 - f).toFixed(3)}"/><g class="d-marcas">${marca(0.9)}${marca(1.1)}</g></svg>
      <div class="dial-centro">${oc ? `<b class="num"><span data-cuenta>${pc}</span> %</b><span>de tu meta</span>` : `<b class="num" data-cuenta>${num(kcal)}</b><span>de ${num(meta.kcal)} kcal</span><span class="num fuerte">${pc} %</span>`}</div></div>
    ${meta.entreno ? '<p class="tenue chico centro">Hoy toca entreno: tu meta sube para acompañarlo.</p>' : ''}${margen}</section>`;
}

/* ---------- Macros ---------- */
const MACROS = [['p', 'Proteína', ''], ['c', 'Carbohidratos', 'menta'], ['g', 'Grasa', 'coral']];
function macros(r) {
  const meta = r.meta, e = r.energia, total = e.p + e.c + e.g;
  const filas = MACROS.map(([k, nombre, color], i) => {
    const v = r.v[i + 1] ?? 0, pc = meta?.[k] > 0 ? v / meta[k] : 0;
    return `<li class="macro" data-k="m-${k}"><b>${nombre}</b><span class="num"><span data-cuenta>${num(v)}</span>${meta?.[k] ? ` de ${num(meta[k])}` : ''} g</span>
      ${meta?.[k] ? `<i class="tubo ${color}" style="--v:${Math.min(1, pc).toFixed(3)}"></i><span class="num tenue chico">${porciento(pc)} de tu meta${v < meta[k] ? `, faltan ${num(Math.round(meta[k] - v))} g` : ''}</span>` : ''}</li>`;
  }).join('');
  const extra = [['fibra', 'Fibra', 4, 'g'], ['azucar', 'Azúcar', 5, 'g'], ['saturada', 'Grasa saturada', 6, 'g'], ['sodio', 'Sodio', 7, 'mg']].map(([k, t, i, u]) => {
    const v = r.v[i], falta = r.incompletos.includes(k);
    return `<li class="valor" data-k="x-${k}"><span>${t}</span><b class="num">${v === null ? 'Sin dato' : `${num(v)}${k === 'fibra' && meta?.fibra ? ` de ${num(meta.fibra)}` : ''} ${u}`}</b><span class="tenue chico">${falta && v !== null ? 'Puede ser más' : ''}</span></li>`;
  }).join('');
  return `<section class="placa densa macros" data-k="macros"><h2>Macros</h2><ul class="pila">${filas}</ul>
    ${total ? `<div class="energia-macros"><h3>De dónde viene tu energía</h3><div class="reparto-e" role="img" aria-label="${e.p} % proteína, ${e.c} % carbohidratos, ${e.g} % grasa">
      <i class="e-p" style="--o:0;--w:${e.p / 100}"></i><i class="e-c" style="--o:${e.p / 100};--w:${e.c / 100}"></i><i class="e-g" style="--o:${(e.p + e.c) / 100};--w:${e.g / 100}"></i></div>
      <p class="chico num">Proteína ${e.p} %, carbohidratos ${e.c} % y grasa ${e.g} %.</p></div>` : ''}
    <details class="desplegable" data-k="mas"><summary>Fibra, azúcar, grasa saturada y sodio</summary><ul class="valores">${extra}</ul>${r.incompletos.length ? '<p class="tenue chico">Algunos alimentos no traen todos los datos, así que esos totales pueden ser mayores.</p>' : ''}</details></section>`;
}

// La meta guardada no cambia sola: se avisa y la persona decide
const revisarMeta = () => `<section class="placa densa sin-meta" data-k="revisarmeta"><h2>Mejoré el cálculo de tu meta</h2><p>Ahora separa tu día a día de los entrenos y reparte mejor la proteína, los carbohidratos y la grasa. Tu meta sigue igual hasta que la guardes de nuevo.</p>
    <button class="boton" data-a="dieta" data-x="metas">${icono('meta')}Revisar mi meta</button></section>`;

function sinMeta() {
  const kg = [...(S.peso || [])].sort((a, b) => b.t - a.t)[0]?.kg, falta = N.calcularMeta({ perfil: S.perfil, kg, plan: S.nutricion.plan }).falta || [];
  const nombres = { peso: 'tu peso', altura: 'tu estatura', nacimiento: 'tu año de nacimiento' };
  return `<section class="placa densa sin-meta" data-k="sinmeta"><h2>Todavía no tienes una meta</h2><p>${falta.length ? `Para calcularla necesito ${enLista(falta.map((f) => nombres[f]))}.` : 'Se crea en Metas, con tu objetivo y tu actividad.'} Mientras tanto puedes anotar lo que comes.</p>
    <button class="boton" data-a="dieta" data-x="metas">${icono('meta')}Crear mi meta</button></section>`;
}

/* ---------- Comidas ---------- */
function tarjeta(c, r) {
  const items = c.registros.flatMap((reg) => (reg.items || []).map((it, i) => ({ reg, it, i }))), oc = ocultas(), meta = r.meta, kcal = c.v[0] ?? 0, toca = meta && c.parte ? N.metaComida(meta, c.parte) : null;
  if (!items.length) {
    return `<section class="placa comida-vacia" data-k="c-${esc(c.id)}"><div><h2>${esc(c.nombre)}</h2><p class="tenue">${meta && c.parte ? (oc ? `Pensada para el ${Math.round(c.parte * 100)} % del día.` : `Pensada para unas ${num(toca.kcal)} kcal.`) : 'Sin registros todavía.'}</p>${toca ? `<p class="tenue chico num">Proteína ${num(toca.p)} g, carbos ${num(toca.c)} g, grasa ${num(toca.g)} g</p>` : ''}</div>
      <button class="boton claro" data-a="registrar" data-x="${esc(c.id)}" aria-label="Agregar ${esc(al(c.id))}">${icono('mas')}Agregar</button></section>`;
  }
  const fotos = c.registros.filter((x) => x.foto), cifra = (it) => (it.v?.[0] === null || it.v?.[0] === undefined ? 'Sin dato' : oc ? (meta?.kcal ? porciento(it.v[0] / meta.kcal) : `${num(it.v[1] ?? 0)} g prot.`) : `${num(it.v[0])} kcal`);
  return `<section class="placa densa comida" data-k="c-${esc(c.id)}"><div class="fila"><div><h2>${esc(c.nombre)}</h2>${meta?.kcal ? `<p class="tenue chico num">${porciento(kcal / meta.kcal)} de tu meta del día</p>` : ''}</div>${oc ? '' : `<b class="kcal-comida num"><span data-cuenta>${num(kcal)}</span> kcal</b>`}</div>
    <div class="tres num">${[['p', 'Proteína', 1], ['c', 'Carbos', 2], ['g', 'Grasa', 3]].map(([k, t, i]) => `<span class="m-${k}"><b>${c.v[i] === null ? 'Sin dato' : `${num(c.v[i])} g`}</b><small>${t}${toca ? ` de ${num(toca[k])}` : ''}</small></span>`).join('')}</div>
    ${fotos.length ? `<div class="fotos-fila">${fotos.map((x) => { const u = mini(x.foto); return `<button class="mini toca" data-a="comVerFoto" data-x="${x.id}" aria-label="Ver la foto de ${esc(c.nombre.toLowerCase())}">${u ? `<img src="${u}" alt="" width="56" height="56">` : icono('foto')}</button>`; }).join('')}</div>` : ''}
    <ul class="lista">${items.map(({ reg, it, i }) => `<li data-k="${reg.id}-${i}"><button class="item toca" data-a="comItem" data-x="${reg.id}:${i}"><span class="cuerpo-item"><b>${esc(it.nombre || 'Sin nombre')}</b><span class="tenue chico num">${[it.g > 0 && `${num(it.g)} g`, ORIGEN[it.origen]?.toLowerCase()].filter(Boolean).join(', ')}</span></span><span class="dato num">${cifra(it)}</span></button></li>`).join('')}</ul>
    <button class="boton claro" data-a="registrar" data-x="${esc(c.id)}" aria-label="Agregar ${esc(al(c.id))}">${icono('mas')}Agregar</button>
    <div class="acciones"><button class="enlace" data-a="comCopiar" data-x="${esc(c.id)}">${icono('copiar')}Copiar a otra fecha</button><button class="enlace rojo" data-a="comVaciar" data-x="${esc(c.id)}">${icono('borrar')}Vaciar</button></div></section>`;
}

/* ---------- Agua, ayuno y cierre del día ---------- */
function agua(d, r) {
  const ml = S.agua?.[d] ?? 0, meta = r.meta?.agua || 0;
  return `<section class="placa agua" data-k="agua"><div class="fila"><h2>Agua</h2><span class="num"><b data-cuenta>${num(ml)}</b>${meta ? ` de ${num(meta)}` : ''} ml</span></div>
    ${meta ? `<i class="tubo agua-tubo" style="--v:${Math.min(1, ml / meta).toFixed(3)}"></i>` : ''}
    <div class="par"><button class="boton claro" data-a="comAgua" data-x="250">${icono('agua')}Sumar 250 ml</button><button class="boton claro" data-a="comAgua" data-x="500">${icono('agua')}Sumar 500 ml</button></div></section>`;
}
const HORAS = [12, 14, 16];
function ayuno() {
  const a = S.ayuno, h = E().horas ?? 16;
  if (!a) {
    return `<section class="placa ayuno" data-k="ayuno"><div><h2>Ayuno</h2><p class="tenue">Opcional. Cuenta las horas que pasas sin comer.</p></div>
      <div class="segmentos" style="--n:3;--i:${HORAS.indexOf(h)}" role="group" aria-label="Horas de ayuno">${HORAS.map((x) => `<button data-a="comHoras" data-x="${x}" aria-pressed="${x === h}">${x} h</button>`).join('')}</div>
      <button class="boton claro" data-a="comAyuno" data-x="empezar">${icono('reloj')}Empezar ayuno de ${h} h</button></section>`;
  }
  const ms = Date.now() - a.inicio, meta = a.horas * 36e5, listo = ms >= meta, hora = new Date(a.inicio).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' }), desde = `Empezaste a las ${hora}${hora.endsWith('.') ? '' : '.'}`; // «p. m.» ya trae el punto
  return `<section class="placa ayuno activo" data-k="ayuno"><div class="fila"><h2>Ayuno de ${a.horas} h</h2><b class="num">${hm(ms)}</b></div><i class="tubo ${listo ? 'menta' : ''}" style="--v:${Math.min(1, ms / meta).toFixed(3)}"></i>
    <p class="tenue" role="status">${listo ? `Cumpliste tus ${a.horas} horas.` : `Faltan ${hm(meta - ms)} para tus ${a.horas} horas.`} ${desde}</p>
    <button class="boton claro" data-a="comAyuno" data-x="terminar">Terminar ayuno</button></section>`;
}
function cierre(d, r) {
  const marcado = S.diasComida?.[d], anotado = r.comidas.some((c) => c.registros.length), por_ = marcado ? 'Lo marcaste tú.' : !r.meta ? 'Sin meta no puedo saberlo solo: márcalo tú.' : r.completo ? 'Lo veo completo porque anotaste dos comidas y llegaste al 60 % de tu meta.' : 'Lo veo incompleto: pido dos comidas y el 60 % de tu meta, o que me lo marques.';
  return `<section class="placa cierre" data-k="cierre"><h2>¿Anotaste todo lo del día?</h2><p class="tenue">Un día completo cuenta para ajustar tu meta cada semana. ${por_}</p>
    <div class="segmentos" style="--n:2;--i:${r.completo ? 0 : 1}" role="group" aria-label="Estado del día"><button data-a="comMarcar" data-x="completo" aria-pressed="${r.completo}">Completo</button><button data-a="comMarcar" data-x="incompleto" aria-pressed="${!r.completo}">Incompleto</button></div>
    ${marcado ? '<button class="enlace" data-a="comMarcar" data-x="auto">Que Palanca lo decida</button>' : ''}
    ${anotado ? `<button class="enlace copiar-dia" data-a="comCopiar" data-x="">${icono('copiar')}Copiar todo el día a otra fecha</button>` : ''}</section>`;
}
const PLAN = [['metas', 'Metas', 'Calorías y macros', 'meta'], ['menu', 'Menú', 'Qué comer', 'calendario'], ['compras', 'Compras', 'Lista del súper', 'lista'], ['informe', 'Informe', 'Tu semana', 'progreso']];
const plan = () => `<section class="placa densa plan" data-k="plan"><h2>Tu plan</h2><div class="plan-rejilla">${PLAN.map(([x, t, s, i]) => `<button class="loseta toca" data-a="dieta" data-x="${x}">${icono(i)}<b>${t}</b><span class="tenue chico">${s}</span></button>`).join('')}</div></section>`;

function html() {
  asegurar();
  const d = dia(), r = datosDia(d), racha = N.rachaComida(S);
  ultimo = r;
  const cab = cabecera('Nutrición', racha > 1 ? `${racha} días seguidos anotando` : '');
  if (!r) return `${cab}${semana(d)}<section class="placa densa" data-k="error"><h2>No pude calcular este día</h2><p>Tus registros siguen guardados en el teléfono. Intenta otra vez o cambia de día.</p><button class="boton claro" data-a="comReintentar">${icono('girar')}Intentar otra vez</button></section>`;
  return `${cab}${semana(d)}${principal(r)}${!r.meta ? sinMeta() : S.nutricion.meta?.kcal && !S.nutricion.meta.manual && S.nutricion.meta.calculo !== N.CALCULO ? revisarMeta() : ''}${macros(r)}${r.comidas.map((c) => tarjeta(c, r)).join('')}${agua(d, r)}${ayuno()}${cierre(d, r)}${plan()}`;
}

// Mientras corre un ayuno, el texto se refresca cada minuto
let pararLatido = null, minuto = '';
function latido() {
  if (S.ayuno && !pararLatido) {
    minuto = hm(Date.now() - S.ayuno.inicio);
    pararLatido = cadaLatido(() => {
      if (vista !== 'comida' || !S.ayuno) { pararLatido?.(); pararLatido = null; return; }
      const m = hm(Date.now() - S.ayuno.inicio);
      if (m !== minuto) { minuto = m; pintar(); }
    });
  } else if (!S.ayuno && pararLatido) { pararLatido(); pararLatido = null; }
}

/* ---------- Registrar: guardar lo que se comió ---------- */
const flujo = () => E().reg;
const limpio = ({ id, nombre, g, v, origen, min, max, seguro, ia }) => ({ id, nombre, g, v, origen, ...(min != null && { min }), ...(max != null && { max }), ...(seguro != null && { seguro }), ...(ia != null && { ia }) });
function agregarRegistro(items, { comida, dia: d, foto = null }) {
  const t = new Date(), [a, m, x] = d.split('-').map(Number);
  t.setFullYear(a, m - 1, x); // la hora de ahora, en el día elegido: así quedan en orden
  const r = { id: nuevoId(), t: t.getTime(), dia: d, comida, items: items.map(limpio), foto, nota: '' };
  S.comidas.push(r); guardar();
  return r;
}
const quitarRegistros = (ids) => { S.comidas = S.comidas.filter((x) => !ids.includes(x.id)); guardar(); repintar(); };
function agregarUno(a, g, origen, d = flujo()) {
  const r = agregarRegistro([N.nuevoItem(a, g, origen)], d);
  repintar();
  avisar(`${a.nombre}, ${num(g)} g, ${en(d.comida)}.`, { boton: 'Deshacer', al: () => quitarRegistros([r.id]) });
}
// Con un alimento abierto sin haber elegido comida, va a la que toca por la hora
por.destino = () => { const comida = sugerida(), d = { comida, dia: dia() }; return { boton: `Agregar ${al(comida)}`, al: (a, g, o) => { cerrar(); agregarUno(a, g, o, d); } }; };
// Para las listas dentro del registro: elegir agrega y deja la hoja abierta
const destinoDe = (d) => ({ boton: `Agregar ${al(d.comida)}`, al: (a, g, o) => { volver(); agregarUno(a, g, o, d); } });

const CAMINOS = [
  ['foto', 'camara', 'Foto del plato', 'Una o dos fotos y la IA propone qué hay', true], ['texto', 'voz', 'Escribir o dictar', 'Cuéntalo con tus palabras', true],
  ['buscar', 'buscar', 'Buscar en la tabla', 'Alimentos, recetas y los tuyos'], ['codigo', 'codigo', 'Código de barras', 'Lee el paquete con la cámara'],
  ['etiqueta', 'foto', 'Etiqueta', 'Foto de la tabla nutricional', true], ['repetir', 'girar', 'Repetir', 'Recientes, favoritos o lo de ayer'], ['macros', 'editar', 'Solo macros', 'Calorías y macros a mano'],
];
function hojaCaminos() {
  const r = flujo(), ia = hayIA();
  return `<p class="tenue">${cuando(r.dia) ? `${cuando(r.dia)}, ` : ''}${largo(r.dia)}.</p><ul class="caminos">${CAMINOS.map(([k, i, t, s, usaIA]) => `<li data-k="${k}"><button class="camino toca" data-a="comCamino" data-x="${k}">${icono(i)}<span class="cuerpo-item"><b>${t}</b><span class="tenue chico">${s}${usaIA && !ia ? '. Necesita activar la IA' : ''}</span></span>${icono('sigue')}</button></li>`).join('')}</ul>`;
}
const sinIA = () => `<div class="nota pila">${avisoIA()}<button class="enlace" data-a="ir" data-x="ajustes">Ya tengo un código de acceso</button></div>
  <div class="pila"><p class="tenue">Mientras tanto puedes hacerlo de otra forma:</p><div class="opciones"><button class="ficha" data-a="comCamino" data-x="buscar">${icono('buscar')}Buscar</button><button class="ficha" data-a="comCamino" data-x="codigo">${icono('codigo')}Código de barras</button><button class="ficha" data-a="comCamino" data-x="macros">${icono('editar')}Solo macros</button></div></div>`;
const AVISO_IA = '<p class="nota">La foto y lo que escribas pasan por el servidor de Palanca y llegan a la IA que tenga configurada: Gemini (Google), Claude (Anthropic) o NVIDIA. En el nivel gratuito de Gemini, Google puede usarlos para mejorar sus productos y puede haber revisión humana. Evita fotos con caras o datos personales.</p>';
const errorIA = (o, donde) => `<div class="nota pila" role="status"><p><b>No pude terminar.</b> ${esc(o.error)}</p>${hayIA() ? `<button class="boton claro" data-a="comAnalizar" data-x="${donde}">${icono('girar')}Intentar otra vez</button>` : ''}${o.modo === 'foto' ? '<button class="enlace" data-a="comATexto">Describirlo con texto</button>' : ''}</div>`;
const fotosHtml = (lista, donde, quitar = true) => (lista.length ? `<ul class="marco-fotos">${lista.map((f, i) => `<li data-k="f${i}"><img src="${f.url}" alt="Foto ${i + 1} de tu comida">${quitar ? `<button class="redondo" data-a="comQuitarFoto" data-x="${donde}:${i}" aria-label="Quitar la foto ${i + 1}">${icono('cerrar')}</button>` : ''}</li>`).join('')}</ul>` : '');
function esperando(o, donde, texto) {
  const s = Math.floor((Date.now() - o.desde) / 1000);
  return `<div class="espera pila" role="status">${fotosHtml(o.fotos || [], donde, false)}<h3>${o.fase === 'preparando' ? 'Preparando lo que enviarás' : texto}</h3><p class="tenue">Han pasado <b class="num">${s}</b> s. Puede tardar hasta un minuto.</p><button class="boton claro" data-a="comCancelar" data-x="${donde}">Cancelar</button></div>`;
}

function hojaIA() {
  const ia = flujo().ia, foto = ia.modo === 'foto';
  if (!hayIA()) return `${ia.error ? errorIA(ia, 'ia') : ''}${sinIA()}`;
  if (ia.estado === 'espera') return esperando(ia, 'ia', foto ? 'La IA está mirando tu plato' : 'La IA está leyendo lo que escribiste');
  const puede = foto ? ia.fotos.length > 0 : ia.texto.trim().length > 0, primera = !S.nutricion.avisoIA;
  return `${ia.error ? errorIA(ia, 'ia') : ''}${primera ? AVISO_IA : ''}
    ${foto ? `<div class="opciones"><button class="boton claro" data-a="comFoto" data-x="camara:ia" ${ia.fotos.length >= 2 ? 'disabled' : ''}>${icono('camara')}Tomar foto</button><button class="boton claro" data-a="comFoto" data-x="galeria:ia" ${ia.fotos.length >= 2 ? 'disabled' : ''}>${icono('foto')}Elegir de la galería</button></div>${fotosHtml(ia.fotos, 'ia')}<p class="tenue chico">${ia.fotos.length ? 'Puedes agregar una segunda foto del mismo plato.' : 'Una o dos fotos del mismo plato.'}</p>` : ''}
    <label class="campo">${foto ? '¿Qué es y cuánto?' : 'Qué comiste y cuánto'}<textarea class="texto" rows="${foto ? 3 : 5}" maxlength="1200" data-e="comTexto" placeholder="${foto ? 'Ejemplo: pollo sin aceite y 150 g de arroz' : 'Ejemplo: dos huevos, una arepa con queso y café con leche'}">${esc(ia.texto)}</textarea><small>${foto ? 'Es opcional. Ayuda a la IA a acertar.' : 'Con el micrófono del teclado del teléfono puedes dictarlo.'}</small></label>
    ${foto ? `<label class="campo">Diámetro del plato en cm<input class="texto num" inputmode="decimal" autocomplete="off" data-e="comPlato" value="${esc(ia.plato)}" placeholder="Opcional"><small>Sirve de escala para calcular el tamaño de la porción.</small></label>` : ''}
    <button class="boton" data-a="comAnalizar" data-x="ia" ${puede ? '' : 'disabled'}>${icono('buscar')}Analizar ${foto ? (ia.fotos.length > 1 ? 'las fotos' : 'la foto') : 'el texto'}</button>`;
}

// Una llamada a /api/comida con estado real. Devuelve la respuesta, o null si falló o se canceló (el error queda en o.error)
async function llamar(o, hacerCuerpo) {
  const r = flujo(), token = (o.token = (o.token || 0) + 1);
  Object.assign(o, { estado: 'espera', error: '', desde: Date.now(), fase: 'preparando' });
  clearInterval(o.reloj); o.reloj = setInterval(() => (o.estado === 'espera' && flujo() === r ? pintar() : clearInterval(o.reloj)), 1000);
  pintar();
  try {
    const cuerpo = await hacerCuerpo();
    if (flujo() !== r || o.token !== token) return null;
    o.fase = 'enviando'; pintar();
    const res = await api('comida', cuerpo);
    return flujo() === r && o.token === token ? res : null;
  } catch (e) {
    if (flujo() === r && o.token === token) o.error = e.message;
    return null;
  } finally { if (flujo() === r && o.token === token) { clearInterval(o.reloj); o.estado = 'pide'; pintar(); } }
}
const platoCm = (ia) => { const t = String(ia.plato).trim().replace(',', '.'); return t ? Number(t) : null; };
async function analizar() {
  const r = flujo(), ia = r.ia, foto = ia.modo === 'foto', cm = foto ? platoCm(ia) : null;
  if (cm !== null && !(cm >= 5 && cm <= 80)) return avisar('El diámetro del plato va de 5 a 80 cm. Corrígelo o déjalo vacío.');
  const res = await llamar(ia, async () => ({ modo: ia.modo, ...(foto ? { fotos: await Promise.all(ia.fotos.map((f) => enBase64(f.blob))), plato: cm } : {}), texto: ia.texto.trim() }));
  if (!res) return;
  if (!res.items?.length) { ia.error = `La IA no encontró comida. ${res.aviso || 'Prueba con otra foto o descríbela con texto.'}`; return pintar(); }
  try { await tabla(); } catch (e) { ia.error = e.message; return pintar(); }
  S.nutricion.avisoIA = true; guardar();
  r.rev = armarRevision(res, ia);
  abrir('Revisa lo que vio la IA', hojaRevision, { clase: 'hoja-reg' });
}
function armarRevision(res, ia) {
  const t = tablaYa(), origen = ia.fotos.length ? (ia.texto.trim() ? 'foto-texto' : 'foto') : 'texto';
  const items = res.items.map((x) => {
    const a = x.id ? t.por.get(x.id) : null, base = N.nuevoItem(a, x.g, origen, { ...(a ? {} : { nombre: x.nombre }), min: x.min, max: x.max, seguro: x.seguro });
    const it = N.aplicar(S.nutricion.factores, base), g = it.g || 1;
    // ia es lo que dijo la IA: con eso aprende al guardar. rmin y rmax son el rango relativo, para que siga valiendo si cambias los gramos
    return { ...it, ia: it.ia ?? base.g, rmin: it.min != null ? it.min / g : null, rmax: it.max != null ? it.max / g : null, supuesto: !!x.supuesto, visto: x.nombre, cand: (x.otras || []).filter((id) => t.por.has(id)), unidades: x.unidades, u: 'g', n: it.g };
  });
  return { nombre: res.nombre, aviso: res.aviso, items, preguntas: (res.preguntas || []).map((p) => ({ texto: p.texto, opciones: p.opciones, elegida: null })), fotos: ia.fotos.map((f) => f.url), origen, guardarFoto: false, guardando: false };
}
// Pone otra cantidad (o otro alimento) en un item de la revisión, con valores y rango nuevos
function rehacer(it, a, c) {
  const g = gramosDe(a, c), base = N.nuevoItem(a, g, it.origen, { seguro: it.seguro, ...(it.rmin != null ? { min: Math.round(g * it.rmin), max: Math.round(g * it.rmax) } : {}) });
  return { ...c, ...base, u: c.u, n: c.n };
}
duenos.r = {
  leer: (i) => { const it = flujo().rev.items[i]; return [tablaYa()?.por.get(it.id), it]; },
  poner: (i, c, a) => { flujo().rev.items[i] = rehacer(flujo().rev.items[i], a, c); },
};

const TRES = (v) => `<div class="tres num">${[['p', 'Proteína', 1], ['c', 'Carbos', 2], ['g', 'Grasa', 3]].map(([k, t, i]) => `<span class="m-${k}"><b>${v[i] === null ? 'Sin dato' : `${num(v[i])} g`}</b><small>${t}</small></span>`).join('')}</div>`;
function tarjetaItem(it, i, t) {
  const a = it.id ? t.por.get(it.id) : null, oc = ocultas(), rg = N.rango(it), nombre = a?.nombre || it.nombre || 'Sin identificar';
  return `<article class="tarjeta-al ${it.supuesto ? 'supuesto' : ''}" data-k="ri-${i}"><div class="fila"><h3>${esc(nombre)}</h3><button class="redondo" data-a="comQuitarItem" data-x="${i}" aria-label="Quitar ${esc(nombre)}">${icono('cerrar')}</button></div>
    ${a && it.visto && N.normal(it.visto) !== N.normal(a.nombre) ? `<p class="tenue chico">La IA lo vio como «${esc(it.visto)}».</p>` : ''}
    ${it.supuesto ? `<p class="marca-supuesto"><b>Supuesto.</b> La IA lo agregó sin verlo en la foto.</p><button class="enlace rojo" data-a="comQuitarItem" data-x="${i}">${icono('borrar')}Quitar, no lo comí</button>` : ''}
    ${a ? `${cantidad(`r${i}`, a, it)}${it.unidades ? `<p class="tenue chico num">La IA contó ${plural(it.unidades, 'unidad', 'unidades')}, más o menos.</p>` : ''}${oc ? '' : `<p class="kcal-item num"><b data-cuenta>${num(it.v[0] ?? 0)}</b> kcal</p>`}${TRES(it.v)}
      <p class="tenue chico num">${oc ? '' : `Entre ${num(rg.min)} y ${num(rg.max)} kcal. `}${it.seguro > 0 ? `Seguridad de la IA: ${porciento(it.seguro)}.` : ''}</p>`
    : `<div class="nota pila"><p>No encontré «${esc(it.nombre)}» en la tabla. Búscalo para usar sus valores.</p><button class="boton claro" data-a="comBuscarOtro" data-x="${i}">${icono('buscar')}Buscar el alimento</button></div>`}
    ${a && it.cand?.length ? `<div class="pila"><p class="tenue chico">Otras opciones. Toca una para cambiar:</p><div class="opciones">${it.cand.map((id) => `<button class="ficha" data-a="comCandidato" data-x="${i}:${id}">${esc(t.por.get(id).nombre)}</button>`).join('')}</div></div>` : ''}
    ${a ? `<button class="enlace" data-a="comBuscarOtro" data-x="${i}">${icono('buscar')}Buscar otro alimento</button>` : ''}</article>`;
}
function hojaRevision() {
  return conTabla((t) => {
    const r = flujo(), rev = r.rev, oc = ocultas(), tot = N.sumar(rev.items), sin = rev.items.filter((i) => !i.id).length, kcal = tot.v[0] ?? 0;
    const [bajo, alto] = [kcal * (1 - tot.margen), kcal * (1 + tot.margen)].map((x) => num(Math.round(x)));
    return `${rev.fotos.length ? `<div class="marco-foto">${rev.fotos.map((u, i) => `<img src="${u}" alt="Tu foto ${i + 1}">`).join('')}</div>` : ''}
      <p><b>${esc(rev.nombre || 'Tu comida')}.</b> Revisa los gramos: son una estimación.</p>${rev.aviso ? `<p class="nota">${esc(rev.aviso)}</p>` : ''}
      <div class="pila">${rev.items.map((it, i) => tarjetaItem(it, i, t)).join('')}</div>
      <button class="boton claro" data-a="comOtro">${icono('mas')}Agregar otro alimento</button>
      ${rev.preguntas.length ? `<section class="pila"><h3>Para afinar</h3>${rev.preguntas.map((p, pi) => `<div class="preg" data-k="p${pi}"><p><b>${esc(p.texto)}</b></p><div class="opciones">${p.opciones.map((o, oi) => `<button class="ficha" data-a="comResponder" data-x="${pi}:${oi}" aria-pressed="${p.elegida === oi}">${esc(o.texto)}${o.g > 0 ? `<small class="tenue num">${num(o.g)} g</small>` : ''}</button>`).join('')}</div></div>`).join('')}</section>` : ''}
      <section class="total pila" data-k="total"><div class="fila"><h3>Total</h3>${oc ? '' : `<b class="num"><span data-cuenta>${num(kcal)}</span> kcal</b>`}</div>${oc || !rev.items.length ? '' : `<p class="tenue chico num">Entre ${bajo} y ${alto} kcal, según cómo se registró.</p>`}${TRES(tot.v)}</section>
      ${rev.fotos.length ? `<label class="interruptor"><span>Guardar la foto en este teléfono</span><input type="checkbox" data-c="comGuardarFoto" ${rev.guardarFoto ? 'checked' : ''}><i></i></label>` : ''}
      <div class="pie-al"><button class="boton" data-a="comGuardar" ${rev.items.length && !sin && !rev.guardando ? '' : 'disabled'}>Guardar ${esc(en(r.comida))}</button>${sin ? '<p class="tenue chico centro">Falta identificar un alimento o quitarlo.</p>' : rev.items.length ? '' : '<p class="tenue chico centro">No queda ningún alimento para guardar.</p>'}</div>`;
  });
}
async function guardarRevision() {
  const r = flujo(), rev = r.rev;
  if (rev.guardando) return;
  rev.guardando = true; pintar();
  let foto = null;
  if (rev.guardarFoto && r.ia?.fotos[0]) {
    const f = r.ia.fotos[0];
    try { foto = await guardarFoto({ tipo: 'comida', blob: f.blob, ancho: f.ancho, alto: f.alto }); } catch (e) { avisar(e.message); }
  }
  // Aprende de lo que corregiste en las fotos; si deshaces, vuelve a como estaba
  const antes = S.nutricion.factores;
  for (const it of rev.items) if (it.id && ['foto', 'foto-texto'].includes(it.origen)) S.nutricion.factores = N.aprender(S.nutricion.factores, it.id, it.ia, it.g);
  const guardado = agregarRegistro(rev.items, { comida: r.comida, dia: r.dia, foto });
  cerrar(); repintar();
  avisar(`Guardado ${en(r.comida)}.`, { boton: 'Deshacer', al: () => { S.nutricion.factores = antes; quitarRegistros([guardado.id]); } });
}

/* ---------- Código de barras ---------- */
let cam = null;
function leerRecorte(v, lienzo, ctx) {
  const vw = v.videoWidth, vh = v.videoHeight, W = v.clientWidth, H = v.clientHeight;
  if (!vw || !W) return null;
  // Lo que se ve en el visor es el centro del video; se lee el recuadro de la guía
  const s = Math.max(W / vw, H / vh), cw = (W / s) * 0.8, ch = (H / s) * 0.45, k = Math.min(1, 640 / cw);
  lienzo.width = Math.round(cw * k); lienzo.height = Math.round(ch * k);
  ctx.drawImage(v, (vw - cw) / 2, (vh - ch) / 2, cw, ch, 0, 0, lienzo.width, lienzo.height);
  const { data, width, height } = ctx.getImageData(0, 0, lienzo.width, lienzo.height);
  return leerCodigo(data, width, height);
}
// La cámara se cierra siempre: al leer, al salir de la hoja, al ocultar la app y si falla
function pararCamara() {
  if (!cam) return;
  clearInterval(cam.timer); cam.flujo?.getTracks().forEach((t) => t.stop());
  const v = $('#cam-video'); if (v) v.srcObject = null;
  cam = null;
}
async function iniciarCamara() {
  const c = flujo()?.cod;
  if (!c) return;
  pararCamara();
  const v = $('#cam-video');
  if (!v) return;
  const mia = (cam = {});
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('sin camara');
    const flujo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
    if (cam !== mia) { flujo.getTracks().forEach((t) => t.stop()); return; } // se salió mientras pedía permiso
    mia.flujo = flujo; v.srcObject = flujo; await v.play().catch(() => {});
    if (cam !== mia) return;
    const lienzo = document.createElement('canvas'), ctx = lienzo.getContext('2d', { willReadFrequently: true });
    mia.timer = setInterval(() => {
      if (cam !== mia || mia.ocupado) return;
      mia.ocupado = true;
      try { const codigo = leerRecorte(v, lienzo, ctx); if (codigo) { pararCamara(); buscarCodigo(codigo); } } finally { mia.ocupado = false; }
    }, 125);
  } catch (e) {
    if (cam !== mia) return;
    pararCamara(); c.camara = 'fallo';
    c.error = e.name === 'NotAllowedError' ? 'No diste permiso para usar la cámara. Pídelo otra vez o escribe el número. Si no vuelve a preguntar, cierra Palanca del todo y ábrela de nuevo.' : 'No pude abrir la cámara. Escribe el número del código.';
    pintar();
  }
}
document.addEventListener('visibilitychange', () => { const c = flujo()?.cod; if (document.hidden) pararCamara(); else if (c?.estado === 'camara' && c.camara !== 'fallo' && $('#cam-video')) iniciarCamara(); });

const CAMPOS = [['kcal', 'Energía', 'kcal'], ['p', 'Proteína', 'g'], ['c', 'Carbohidratos', 'g'], ['g', 'Grasa', 'g'], ['fibra', 'Fibra', 'g'], ['azucar', 'Azúcar', 'g'], ['saturada', 'Grasa saturada', 'g'], ['sodio', 'Sodio', 'mg']];
const TOPES = [1000, 100, 100, 100, 100, 100, 100, 100000];
// Open Food Facts a nuestros 8 valores por 100 g. Si falta el kcal sale de los kJ; su sodio viene en gramos; sin sodio, sale de la sal (2,5 g de sal por 1 g de sodio)
function deOFF(p) {
  const n = p?.nutriments || {}, x = (k) => { const f = typeof n[k] === 'string' ? Number(n[k].replace(',', '.')) : n[k]; return n[k] !== '' && n[k] != null && Number.isFinite(f) && f >= 0 ? f : null; };
  const kcal = x('energy-kcal_100g') ?? (x('energy_100g') !== null ? x('energy_100g') / 4.184 : null);
  const sodio = x('sodium_100g') !== null ? x('sodium_100g') * 1000 : x('salt_100g') !== null ? (x('salt_100g') / 2.5) * 1000 : null, dudas = [];
  const v = [kcal, x('proteins_100g'), x('carbohydrates_100g'), x('fat_100g'), x('fiber_100g'), x('sugars_100g'), x('saturated-fat_100g'), sodio].map((q, i) => {
    if (q === null || q > TOPES[i]) { dudas.push(CAMPOS[i][0]); return ''; }
    return String(i === 0 || i === 7 ? Math.round(q) : Math.round(q * 100) / 100).replace('.', ',');
  });
  const porcion = Number(String(p?.serving_quantity ?? '').replace(',', '.'));
  return { nombre: String(p?.product_name || '').trim().slice(0, 60), marca: String(p?.brands || '').split(',')[0].trim().slice(0, 40), porcion: porcion >= 1 && porcion <= 3000 ? String(porcion).replace('.', ',') : '', v, dudas };
}
const nuevaEti = () => ({ fotos: [], estado: 'pide', error: '', form: null, codigo: '', fuente: 'etiqueta' });
async function buscarCodigo(codigo) {
  const r = flujo(), c = r.cod;
  if (!c) return;
  Object.assign(c, { estado: 'buscando', codigo, error: '' }); pintar();
  try {
    await tabla();
    const propio = S.nutricion.propios.find((p) => p.codigo === codigo);
    if (propio) { c.estado = 'propio'; c.propio = propio.id; pintar(); return usarPropio(propio, 'codigo'); }
    const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${codigo}.json?fields=product_name,brands,nutriments,serving_quantity`, { signal: AbortSignal.timeout(12000) });
    if (!res.ok && res.status !== 404) throw new Error('servidor');
    const j = await res.json().catch(() => null);
    if (flujo() !== r) return;
    const form = j?.status === 1 && j.product ? deOFF(j.product) : null;
    if (!form || form.v.every((x) => x === '')) { c.estado = 'noEsta'; return pintar(); }
    r.eti = { ...nuevaEti(), form, codigo, fuente: 'openfoodfacts' }; c.estado = 'listo';
  } catch (e) {
    if (flujo() !== r) return;
    c.estado = 'error'; c.error = 'No pude consultar Open Food Facts. Revisa tu conexión e intenta otra vez.';
  }
  pintar();
}
const visor = '<div class="visor" data-fijo data-k="visor"><video id="cam-video" playsinline muted autoplay></video><i class="mira" aria-hidden="true"></i></div><p class="tenue chico centro" role="status">Apunta al código de barras. Se lee solo.</p>';
function hojaCodigo() {
  const c = flujo().cod;
  const manual = `<form class="pila" data-f="comCodigo" novalidate><label class="campo">O escribe el número del código<input class="texto num" name="codigo" inputmode="numeric" autocomplete="off" maxlength="13" value="${esc(c.texto)}" data-e="comCodigoTxt" placeholder="7702004003509"><small>Tiene 8, 12 o 13 dígitos y está debajo de las barras.</small></label><button class="boton claro">${icono('buscar')}Buscar este código</button></form>`;
  if (c.estado === 'buscando') return `<p class="nota" role="status">Buscando el código ${esc(c.codigo)} en Open Food Facts.</p>`;
  if (c.estado === 'propio') return `<div class="nota pila" role="status"><p>Este código ya estaba guardado como «${esc(S.nutricion.propios.find((p) => p.id === c.propio)?.nombre || 'tu alimento')}».</p><button class="boton" data-a="comUsarPropio">Usar este alimento</button><button class="enlace" data-a="comOtroCodigo">Escanear otro código</button></div>`;
  if (c.estado === 'noEsta') return `<div class="nota pila" role="status"><p><b>El código ${esc(c.codigo)} no está en Open Food Facts</b> o no trae datos de nutrición. Puedes fotografiar la etiqueta del paquete o escribir los valores.</p>
    <button class="boton" data-a="comCamino" data-x="etiqueta-codigo">${icono('foto')}Foto de la etiqueta</button><button class="boton claro" data-a="comEscribirEti">${icono('editar')}Escribir los valores</button><button class="enlace" data-a="comOtroCodigo">Probar con otro código</button></div>`;
  if (c.estado === 'error') return `<div class="nota pila" role="status"><p>${esc(c.error)}</p><button class="boton claro" data-a="comReintentarCodigo">${icono('girar')}Intentar otra vez</button><button class="enlace" data-a="comOtroCodigo">Probar con otro código</button></div>`;
  if (c.estado === 'listo') return `<p class="tenue chico">Open Food Facts lo escribe su comunidad: puede tener errores. Compáralo con el paquete.</p>${formularioEtiqueta()}`;
  return `${c.error ? `<p class="nota" role="status">${esc(c.error)}</p>` : ''}${c.camara === 'fallo' ? `<button class="boton claro" data-k="otra-camara" data-a="comOtroCodigo">${icono('camara')}Abrir la cámara otra vez</button>` : visor}${manual}`;
}

/* ---------- Etiqueta: foto, formulario y alimento propio ---------- */
function formularioEtiqueta() {
  const f = flujo().eti.form, v = f.v.map((x) => (String(x).trim() === '' ? null : Number(String(x).trim().replace(',', '.')))).map((x) => (Number.isFinite(x) ? x : null));
  const chequeo = N.revisarEtiqueta(v);
  return `<form class="pila" data-f="comEtiqueta" novalidate>
    <label class="campo">Nombre<input class="texto" maxlength="60" autocomplete="off" data-e="comEti" data-id="nombre" value="${esc(f.nombre)}"></label>
    <label class="campo">Marca<input class="texto" maxlength="40" autocomplete="off" data-e="comEti" data-id="marca" value="${esc(f.marca)}"></label>
    <label class="campo">Tamaño de una porción, en gramos<input class="texto num" inputmode="decimal" autocomplete="off" data-e="comEti" data-id="porcion" value="${esc(f.porcion)}"></label>
    <h3>Valores por cada 100 g</h3>${CAMPOS.map(([k, t, u], i) => { const duda = f.dudas.includes(k); return `<label class="campo ${duda ? 'duda' : ''}" data-k="e-${k}">${t}, en ${u}<input class="texto num" inputmode="decimal" autocomplete="off" data-e="comEti" data-id="v${i}" value="${esc(f.v[i])}">${duda ? `<small class="aviso-duda">${f.v[i] === '' ? 'Falta este dato.' : 'Revisa este dato.'}</small>` : ''}</label>`; }).join('')}
    ${chequeo.cuadra === false ? `<p class="nota" role="status">La energía no cuadra con los macros. Con 4 kcal por gramo de proteína y de carbohidratos y 9 por gramo de grasa salen ${num(v[0] - chequeo.diferencia)} kcal, y escribiste ${num(v[0])}. Revisa los valores.</p>` : ''}
    <button class="boton">Guardar y usar</button></form>`;
}
function hojaEtiqueta() {
  const e = flujo().eti;
  if (e.form) return formularioEtiqueta();
  if (!hayIA()) return `${e.error ? errorIA(e, 'eti') : ''}${sinIA()}`;
  if (e.estado === 'espera') return esperando(e, 'eti', 'La IA está leyendo la etiqueta');
  return `${e.error ? errorIA({ ...e, modo: 'eti' }, 'eti') : ''}${!S.nutricion.avisoIA ? AVISO_IA : ''}
    <p>Fotografía la tabla nutricional del paquete, de frente y con buena luz. Tú revisas los valores antes de guardar.</p>
    <div class="opciones"><button class="boton claro" data-a="comFoto" data-x="camara:eti" ${e.fotos.length ? 'disabled' : ''}>${icono('camara')}Tomar foto</button><button class="boton claro" data-a="comFoto" data-x="galeria:eti" ${e.fotos.length ? 'disabled' : ''}>${icono('foto')}Elegir de la galería</button></div>${fotosHtml(e.fotos, 'eti')}
    <button class="boton" data-a="comAnalizar" data-x="eti" ${e.fotos.length ? '' : 'disabled'}>${icono('buscar')}Leer la etiqueta</button>`;
}
async function leerEtiqueta() {
  const r = flujo(), e = r.eti, res = await llamar(e, async () => ({ modo: 'etiqueta', fotos: [await enBase64(e.fotos[0].blob)] }));
  if (!res) return;
  S.nutricion.avisoIA = true; guardar();
  const aTexto = (x, i) => (x === null || x === undefined ? '' : String(i === 0 || i === 7 ? Math.round(x) : Math.round(x * 100) / 100).replace('.', ','));
  const claves = new Set(CAMPOS.map((c) => c[0]));
  e.form = { nombre: res.nombre || '', marca: res.marca || '', porcion: res.porcion ? String(res.porcion).replace('.', ',') : '', v: res.v.map(aTexto), dudas: [...new Set([...(res.dudas || []).filter((d) => claves.has(d)), ...res.v.flatMap((x, i) => (x === null ? [CAMPOS[i][0]] : []))])] };
  pintar();
}
async function usarPropio(a, origen) {
  const r = flujo();
  await tabla();
  const t = tablaYa().por.get(a.id), tiene = t?.porciones?.length > 0;
  detalle(a.id, { u: tiene ? 0 : 'g', n: tiene ? 1 : 100, destino: { boton: `Agregar ${al(r.comida)}`, al: (x, g) => { cerrar(); agregarUno(x, g, origen, r); } } });
}
function guardarEtiqueta() {
  const r = flujo(), e = r.eti, f = e.form, nombre = f.nombre.trim();
  const v = f.v.map((x) => (String(x).trim() === '' ? null : Number(String(x).trim().replace(',', '.'))));
  if (!nombre) return avisar('Ponle un nombre al alimento.');
  if (v[0] === null) return avisar('Falta la energía en kcal.');
  if (v.some((x, i) => x !== null && !(x >= 0 && x <= TOPES[i]))) return avisar('Hay un valor fuera de rango. Revisa los números.');
  const g = Number(String(f.porcion).replace(',', '.')), previo = e.codigo && S.nutricion.propios.find((p) => p.codigo === e.codigo);
  const a = { id: previo?.id || e.id || `mio-${Date.now().toString(36)}`, nombre, grupo: 'platos', v: v.map((x) => (x === null ? null : Math.round(x * 100) / 100)), porciones: g > 0 && g <= 3000 ? [['1 porción', g]] : [], otros: f.marca.trim(), fuente: e.fuente, ...(e.codigo ? { codigo: e.codigo } : {}) };
  e.id = a.id; S.nutricion.propios = [...S.nutricion.propios.filter((p) => p.id !== a.id), a]; guardar();
  usarPropio(a, e.codigo ? 'codigo' : 'etiqueta');
}

/* ---------- Repetir ---------- */
function hojaRepetir() {
  return conTabla((t) => {
    const r = flujo(), usados = N.recientes(S, r.comida, 8), ayer = mas(r.dia, -1), oc = ocultas();
    const delAyer = S.comidas.filter((x) => x.dia === ayer && x.comida === r.comida).flatMap((x) => x.items || []), kAyer = delAyer.reduce((s, it) => s + (it.v?.[0] ?? 0), 0);
    const fila = (id, g, k) => { const a = t.por.get(id); return a ? `<li class="fila-rep" data-k="${k}-${esc(id)}"><button class="item toca" data-a="alimento" data-x="${esc(id)}:${g}"><span class="cuerpo-item"><b>${esc(a.nombre)}</b><span class="tenue chico num">${num(g)} g${oc ? '' : `, ${num(N.valores(a, g)[0] ?? 0)} kcal`}</span></span></button><button class="redondo" data-a="comRepetir" data-x="${esc(id)}:${g}" aria-label="Agregar ${esc(a.nombre)}, ${num(g)} g">${icono('mas')}</button></li>` : ''; };
    const porcion = (id) => { const a = t.por.get(id); return a ? (S.nutricion.porciones[id]?.[0]?.[1] ?? a.porciones[0]?.[1] ?? 100) : 0; };
    const recs = usados.map((u) => fila(u.id, u.g || porcion(u.id), 'r')).join(''), favs = S.nutricion.favoritos.map((id) => fila(id, porcion(id), 'f')).join('');
    return `<section class="pila" data-k="s-rec"><h3>Recientes ${esc(en(r.comida))}</h3>${recs ? `<ul class="lista">${recs}</ul>` : `<p class="tenue chico">Todavía no hay recientes ${esc(en(r.comida))}. Aparecen cuando guardes comidas.</p>`}</section>
      <section class="pila" data-k="s-fav"><h3>Favoritos</h3>${favs ? `<ul class="lista">${favs}</ul>` : '<p class="tenue chico">Marca el corazón en la ficha de un alimento para verlo aquí.</p>'}</section>
      <section class="pila" data-k="s-ayer"><h3>Lo de ayer</h3>${delAyer.length ? `<p>${esc(enLista(delAyer.map((it) => it.nombre || 'Sin nombre').slice(0, 4)))}${delAyer.length > 4 ? ` y ${delAyer.length - 4} más` : ''}${oc ? '' : `, unas ${num(Math.round(kAyer))} kcal`}.</p><button class="boton claro" data-a="comAyer">${icono('copiar')}Copiar lo de ayer ${esc(al(r.comida))}</button>` : `<p class="tenue chico">Ayer no anotaste nada ${esc(en(r.comida))}.</p>`}</section>`;
  });
}

/* ---------- Solo macros ---------- */
function hojaMacros() {
  const m = flujo().mac;
  return `<form class="pila" data-f="comMacros" novalidate><label class="campo">Nombre, opcional<input class="texto" maxlength="60" autocomplete="off" data-e="comMac" data-id="nombre" value="${esc(m.nombre)}" placeholder="Ejemplo: pastel de la oficina"></label>
    ${[['Calorías, en kcal', 0], ['Proteína, en g', 1], ['Carbohidratos, en g', 2], ['Grasa, en g', 3]].map(([t, i]) => `<label class="campo">${t}<input class="texto num" inputmode="decimal" autocomplete="off" data-e="comMac" data-id="v${i}" value="${esc(m.v[i])}"></label>`).join('')}
    <p class="tenue chico">Si dejas las calorías vacías, las calculo con los macros: 4 kcal por gramo de proteína y de carbohidratos, y 9 por gramo de grasa.</p>
    <button class="boton">${m.editar ? 'Guardar cambios' : `Agregar ${esc(al(flujo().comida))}`}</button></form>${m.editar ? `<button class="enlace rojo" data-a="comItemQuitar" data-x="${m.editar}">${icono('borrar')}Quitar de la comida</button>` : ''}`;
}
function guardarMacros() {
  const r = flujo(), m = r.mac, x = m.v.map((t) => (String(t).trim() === '' ? null : Number(String(t).trim().replace(',', '.'))));
  if (x.every((q) => q === null)) return avisar('Escribe al menos un valor.');
  if (x.some((q, i) => q !== null && !(q >= 0 && q <= (i === 0 ? 5000 : 1000)))) return avisar('Hay un valor fuera de rango. Revisa los números.');
  const [kcal, p, c, g] = x, calculado = kcal ?? Math.round(4 * ((p || 0) + (c || 0)) + 9 * (g || 0));
  const item = N.nuevoItem(null, 0, 'rapido', { nombre: m.nombre.trim() || 'Solo macros', v: [calculado, p, c, g] });
  if (m.editar) {
    const [rid, i] = m.editar.split(':'), reg_ = S.comidas.find((q) => q.id === rid), antes = reg_.items[Number(i)];
    reg_.items[Number(i)] = item; guardar(); cerrar(); repintar();
    return avisar('Cambios guardados.', { boton: 'Deshacer', al: () => { reg_.items[Number(i)] = antes; guardar(); repintar(); } });
  }
  const guardado = agregarRegistro([item], { comida: r.comida, dia: r.dia });
  cerrar(); repintar();
  avisar(`${item.nombre} ${en(r.comida)}.`, { boton: 'Deshacer', al: () => quitarRegistros([guardado.id]) });
}

/* ---------- Editar, copiar y borrar ---------- */
function soltarFotos(o) { if (!o) return; clearInterval(o.reloj); o.fotos?.forEach((f) => URL.revokeObjectURL(f.url)); }
function limpiar() {
  const r = flujo();
  if (!r) return;
  pararCamara();
  soltarFotos(r.ia); soltarFotos(r.eti);
  E().reg = null; E().destino = null;
}
function guardarCambio(rid, i, a, g) {
  const rg = S.comidas.find((q) => q.id === rid), antes = rg.items[i], k = antes.g > 0 ? g / antes.g : 1;
  rg.items[i] = limpio(N.nuevoItem(a, g, antes.origen, { ...(antes.min != null ? { min: Math.round(antes.min * k), max: Math.round(antes.max * k) } : {}), ...(antes.seguro != null ? { seguro: antes.seguro } : {}), ...(antes.ia != null ? { ia: antes.ia } : {}) }));
  guardar(); cerrar(); repintar();
  avisar('Cambios guardados.', { boton: 'Deshacer', al: () => { rg.items[i] = antes; guardar(); repintar(); } });
}
function hojaCopiar() {
  const c = E().copia, de = dia(), chips = [[hoyClave(), 'Hoy'], [mas(hoyClave(), 1), 'Mañana']].filter(([f]) => f !== de);
  return `<form class="pila" data-f="comCopiarA" novalidate><p>${c.comida ? `Copia lo que anotaste ${esc(en(c.comida))} el ${largo(de)}.` : `Copia todo lo que anotaste el ${largo(de)}.`} Las fotos no se copian.</p>
    <label class="campo">Copiar a la fecha<input class="texto" type="date" name="a" value="${c.a}" data-c="comFechaCopia"></label>
    ${chips.length ? `<div class="opciones">${chips.map(([f, t]) => `<button type="button" class="ficha" data-a="comFecha" data-x="${f}" aria-pressed="${c.a === f}">${t}</button>`).join('')}</div>` : ''}
    <button class="boton">${icono('copiar')}Copiar</button></form>`;
}

// Quitar un alimento ya guardado, con deshacer
function quitarGuardado(x) {
  const [rid, i] = x.split(':'), rg = S.comidas.find((q) => q.id === rid);
  if (!rg) return;
  const items = [...rg.items], pos = S.comidas.indexOf(rg);
  rg.items.splice(Number(i), 1);
  if (!rg.items.length) S.comidas.splice(pos, 1);
  guardar(); cerrar(); repintar();
  avisar('Quitado de la comida.', { boton: 'Deshacer', al: () => { const ahora = S.comidas.find((q) => q.id === rid); if (ahora) ahora.items = items; else S.comidas.splice(Math.min(pos, S.comidas.length), 0, { ...rg, items }); guardar(); repintar(); } });
}

registrar({
  vistas: {
    comida: {
      html,
      al: () => { if (Date.now() - (E().pre || 0) > 3e4) { E().pre = Date.now(); tabla().catch(() => {}); } latido(); },
      material: () => (ultimo?.estado === 'en rango' ? '#17c3a0' : '#6b2fd9'),
    },
  },
  acciones: {
    comDia: (x) => {
      const actual = dia(), nuevo = /^[+-]1$/.test(x) ? mas(actual, Number(x)) : x;
      if (nuevo === actual) return;
      voltear('#principal', () => { E().dia = nuevo; pintar(); }, 'Y', nuevo > actual ? 1 : -1);
    },
    comReintentar: () => pintar(),
    comAgua: (x) => {
      const d = dia(), antes = S.agua[d] ?? 0, ml = Number(x);
      S.agua[d] = antes + ml; guardar(); pintar();
      avisar(`Sumaste ${num(ml)} ml de agua.`, { boton: 'Deshacer', al: () => { if (antes) S.agua[d] = antes; else delete S.agua[d]; guardar(); pintar(); } });
    },
    comHoras: (x) => { E().horas = Number(x); pintar(); },
    comAyuno: (x) => {
      if (x === 'empezar') { S.ayuno = { inicio: Date.now(), horas: E().horas ?? 16 }; guardar(); voltear('[data-k=ayuno]', pintar, 'X', 1); return; }
      const antes = S.ayuno; S.ayuno = null; guardar(); voltear('[data-k=ayuno]', pintar, 'X', -1);
      avisar(`Ayuno terminado. Duró ${hm(Date.now() - antes.inicio)}.`, { boton: 'Deshacer', al: () => { S.ayuno = antes; guardar(); pintar(); } });
    },
    comMarcar: (x) => { const d = dia(); if (x === 'auto') delete S.diasComida[d]; else S.diasComida[d] = x; guardar(); pintar(); },

    registrar: (x) => { E().reg = { comida: x, dia: dia() }; abrir(`Agregar ${al(x)}`, hojaCaminos, { clase: 'hoja-reg', alCerrar: limpiar }); },
    comCamino: async (x) => {
      const r = flujo(), cierra = { clase: 'hoja-reg' };
      if (x === 'buscar') return elegirAlimento((a, g, o) => agregarUno(a, g, o), { titulo: 'Buscar alimento', boton: `Agregar ${al(r.comida)}`, varios: true, comida: r.comida });
      if (x === 'foto' || x === 'texto') { soltarFotos(r.ia); r.ia = { modo: x, fotos: [], texto: '', plato: '', estado: 'pide', error: '' }; return abrir(x === 'foto' ? 'Foto del plato' : 'Escribir o dictar', hojaIA, cierra); }
      if (x === 'codigo') { r.cod = { estado: 'camara', texto: '', error: '', camara: '' }; await abrir('Código de barras', hojaCodigo, { ...cierra, alCerrar: pararCamara }); return iniciarCamara(); }
      if (x === 'etiqueta' || x === 'etiqueta-codigo') { soltarFotos(r.eti); r.eti = { ...nuevaEti(), codigo: x === 'etiqueta' ? '' : r.cod.codigo }; return abrir('Etiqueta', hojaEtiqueta, cierra); }
      if (x === 'repetir') { E().destino = destinoDe(r); return abrir('Repetir', hojaRepetir, cierra); }
      if (x === 'macros') { r.mac = { nombre: '', v: ['', '', '', ''] }; return abrir('Solo macros', hojaMacros, cierra); }
    },
    comFoto: async (x) => {
      const [como, donde] = x.split(':'), o = flujo()?.[donde], tope = donde === 'ia' ? 2 : 1;
      if (!o) return;
      const archivos = await elegirFotos({ camara: como === 'camara', varias: como === 'galeria' && tope > 1 });
      for (const f of archivos.slice(0, tope - o.fotos.length)) {
        try { const { blob, ancho, alto } = await reducir(f, 1280, 0.82); if (flujo()?.[donde] !== o) return; o.fotos.push({ blob, ancho, alto, url: URL.createObjectURL(blob) }); } catch (e) { avisar(e.message); }
      }
      if (flujo()) { o.error = ''; pintar(); }
    },
    comQuitarFoto: (x) => { const [donde, i] = x.split(':'), [f] = flujo()[donde].fotos.splice(Number(i), 1); URL.revokeObjectURL(f.url); pintar(); },
    comATexto: () => { const ia = flujo().ia; ia.fotos.forEach((f) => URL.revokeObjectURL(f.url)); Object.assign(ia, { modo: 'texto', fotos: [], error: '', estado: 'pide' }); abrir('Escribir o dictar', hojaIA, { en: true, clase: 'hoja-reg' }); },
    comCancelar: (x) => { const o = flujo()[x]; o.token = (o.token || 0) + 1; clearInterval(o.reloj); o.estado = 'pide'; pintar(); },
    comAnalizar: (x) => (x === 'eti' ? leerEtiqueta() : analizar()),

    comQuitarItem: (x) => {
      if (String(x).includes(':')) return quitarGuardado(x);
      const rev = flujo().rev, i = Number(x), [it] = rev.items.splice(i, 1), p = rev.preguntas[it.deRespuesta], eleg = p?.elegida;
      if (p) p.elegida = null;
      pintar();
      avisar(`Quitado: ${it.nombre}.`, { boton: 'Deshacer', al: () => { rev.items.splice(i, 0, it); if (p) p.elegida = eleg; pintar(); } });
    },
    comCandidato: (x) => {
      const [i, id] = x.split(':'), rev = flujo().rev, it = rev.items[Number(i)], a = tablaYa().por.get(id);
      voltear(`[data-k="ri-${i}"]`, () => { rev.items[Number(i)] = { ...rehacer(it, a, { ...it, u: 'g', n: it.g }), cand: [it.id, ...it.cand.filter((c) => c !== id)].filter(Boolean) }; pintar(); }, 'Y', 1);
    },
    comBuscarOtro: (x) => {
      const rev = flujo().rev, i = Number(x), it = rev.items[i];
      elegirAlimento((a, g) => { const ahora = rev.items[i]; rev.items[i] = { ...rehacer(ahora, a, { ...ahora, u: 'g', n: g }), cand: [] }; pintar(); }, { titulo: 'Buscar el alimento', boton: 'Usar este alimento', q: it.id ? '' : it.nombre, g: it.g });
    },
    comOtro: () => { const rev = flujo().rev; elegirAlimento((a, g, o) => { rev.items.push({ ...N.nuevoItem(a, g, o), u: 'g', n: g, cand: [], supuesto: false }); pintar(); }, { titulo: 'Agregar otro alimento', boton: 'Agregar a la lista' }); },
    comResponder: (x) => {
      const [pi, oi] = x.split(':').map(Number), rev = flujo().rev, p = rev.preguntas[pi], t = tablaYa();
      rev.items = rev.items.filter((it) => it.deRespuesta !== pi);
      if (p.elegida === oi) p.elegida = null;
      else {
        p.elegida = oi;
        const o = p.opciones[oi], a = o.id && t.por.get(o.id);
        if (a && o.g > 0) rev.items.push({ ...N.nuevoItem(a, o.g, rev.origen), u: 'g', n: o.g, cand: [], supuesto: false, deRespuesta: pi });
      }
      pintar();
    },
    comGuardar: () => guardarRevision(),

    comOtroCodigo: () => { Object.assign(flujo().cod, { estado: 'camara', error: '', camara: '', texto: '' }); pintar(); iniciarCamara(); },
    comReintentarCodigo: () => buscarCodigo(flujo().cod.codigo),
    comEscribirEti: () => { const r = flujo(); r.eti = { ...nuevaEti(), codigo: r.cod.codigo, form: { nombre: '', marca: '', porcion: '', v: Array(8).fill(''), dudas: [] } }; abrir('Escribir los valores', hojaEtiqueta, { clase: 'hoja-reg' }); },
    comUsarPropio: () => { const c = flujo().cod, a = S.nutricion.propios.find((p) => p.id === c.propio); if (a) usarPropio(a, 'codigo'); },

    comRepetir: (x) => { const [id, g] = x.split(':'), a = tablaYa()?.por.get(id); if (a) agregarUno(a, Number(g), 'porcion'); },
    comAyer: () => {
      const r = flujo(), copia = N.copiarDia(S, mas(r.dia, -1), r.dia, r.comida);
      if (!copia.length) return avisar(`Ayer no anotaste nada ${en(r.comida)}.`);
      S.comidas.push(...copia); guardar(); repintar();
      avisar(`Copiaste lo de ayer ${al(r.comida)}.`, { boton: 'Deshacer', al: () => quitarRegistros(copia.map((c) => c.id)) });
    },

    comItem: async (x) => {
      const [rid, i] = x.split(':'), rg = S.comidas.find((q) => q.id === rid), it = rg?.items[Number(i)];
      if (!it) return;
      try { await tabla(); } catch (e) { return avisar(e.message); }
      if (it.origen === 'rapido' || !it.id || !tablaYa().por.has(it.id)) {
        E().reg = { comida: rg.comida, dia: rg.dia, mac: { nombre: it.nombre || '', v: it.v.slice(0, 4).map((q) => (q === null ? '' : String(q).replace('.', ','))), editar: x } };
        return abrir('Editar', hojaMacros, { clase: 'hoja-reg', alCerrar: limpiar });
      }
      detalle(it.id, { g: it.g, destino: { boton: 'Guardar cambios', al: (a, g) => guardarCambio(rid, Number(i), a, g), extra: () => `<button class="enlace rojo" data-a="comItemQuitar" data-x="${x}">${icono('borrar')}Quitar de la comida</button>` } });
    },
    comItemQuitar: (x) => quitarGuardado(x),
    comVaciar: (x) => {
      const d = dia(), quitados = S.comidas.filter((q) => q.dia === d && q.comida === x);
      if (!quitados.length) return;
      voltear(`[data-k="c-${x}"]`, () => { S.comidas = S.comidas.filter((q) => !quitados.includes(q)); guardar(); pintar(); }, 'X', 1);
      avisar(`Vaciaste ${comidaDe(x).nombre.toLowerCase()}.`, { boton: 'Deshacer', al: () => { S.comidas.push(...quitados); guardar(); repintar(); } });
    },
    comCopiar: (x) => { E().copia = { comida: x || null, a: mas(dia(), 1) }; abrir(x ? `Copiar ${comidaDe(x).nombre.toLowerCase()}` : 'Copiar el día', hojaCopiar, { clase: 'hoja-reg' }); },
    comFecha: (x) => { E().copia.a = x; pintar(); },
    comVerFoto: (x) => {
      abrir('Foto de tu comida', () => {
        const rg = S.comidas.find((q) => q.id === x);
        if (!rg?.foto) return '<p class="nota">Esta foto ya no está.</p>';
        const u = mini(rg.foto);
        return `${u ? `<div class="marco-foto"><img src="${u}" alt="Foto de ${esc(comidaDe(rg.comida).nombre.toLowerCase())}"></div>` : '<p class="nota" role="status">Cargando la foto.</p>'}<p class="tenue chico">Está guardada solo en este teléfono.</p>
          <button class="enlace rojo" data-a="comBorrarFoto" data-x="${x}" data-seguro="Toca otra vez para quitar la foto">${icono('borrar')}Quitar la foto</button>`;
      }, { clase: 'hoja-reg' });
    },
    comBorrarFoto: async (x) => {
      const rg = S.comidas.find((q) => q.id === x);
      if (!rg?.foto) return;
      try { await borrarFoto(rg.foto); } catch (e) { return avisar(e.message); }
      minis.delete(rg.foto); rg.foto = null; guardar(); cerrar(); repintar(); avisar('Quité la foto.');
    },
  },
  formularios: {
    comCodigo: (d) => {
      const c = flujo().cod, t = String(d.get('codigo') || '').replace(/\D/g, '');
      c.texto = t;
      if (!validarCodigo(t)) { c.error = 'Ese número no es un código de barras válido. Revisa los dígitos: deben ser 8, 12 o 13.'; return pintar(); }
      c.error = ''; pararCamara(); buscarCodigo(t);
    },
    comEtiqueta: () => guardarEtiqueta(),
    comMacros: () => guardarMacros(),
    comCopiarA: (d) => {
      const c = E().copia, a = String(d.get('a') || c.a), de = dia();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(a) || Number.isNaN(aMediodia(a).getTime())) return avisar('Elige una fecha válida.');
      if (a === de) return avisar('Elige una fecha distinta a la que estás viendo.');
      const copia = N.copiarDia(S, de, a, c.comida || undefined);
      if (!copia.length) return avisar('No hay nada que copiar.');
      S.comidas.push(...copia); guardar(); cerrar(); repintar();
      avisar(`Copiado a ${cuando(a) ? cuando(a).toLowerCase() : largo(a)}.`, { boton: 'Deshacer', al: () => quitarRegistros(copia.map((q) => q.id)) });
    },
  },
  cambios: {
    comGuardarFoto: (v) => { flujo().rev.guardarFoto = v; pintar(); },
    comFechaCopia: (v) => { E().copia.a = v; pintar(); },
  },
  entradas: {
    comTexto: (v) => { flujo().ia.texto = v; pintar(); },
    comPlato: (v) => { flujo().ia.plato = v; },
    comCodigoTxt: (v) => { flujo().cod.texto = v; },
    comEti: (v, el) => {
      const f = flujo().eti.form, id = el.dataset.id;
      if (id[0] === 'v') { const i = Number(id.slice(1)); f.v[i] = v; f.dudas = f.dudas.filter((k) => k !== CAMPOS[i][0]); } else f[id] = v;
      pintar();
    },
    comMac: (v, el) => { const m = flujo().mac, id = el.dataset.id; if (id[0] === 'v') m.v[Number(id.slice(1))] = v; else m[id] = v; },
  },
});
