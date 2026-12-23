// Coach: conversación con apuntes propios, propuestas de entreno y control de privacidad.
import { S, $, ui, vista, hoy, fuerza, esc, plural, registrar, cabecera, pintar, guardar, abrir, avisar, api, ir, hayIA, avisoIA } from '../nucleo/nucleo.js';
import { voltear, quieto, LLEGA } from '../nucleo/movimiento.js';
import { icono, figuraEj } from '../nucleo/dibujos.js';
import { EJ, FAMILIAS, MUSCULOS, ZONAS } from '../datos/datos.js';
import * as L from '../logica/logica.js';
import * as P from '../logica/plan.js';
import { aplicar, deshacer } from '../logica/acciones.js';
import { nombreLibre } from '../logica/rutinas.js';
import { soloHoy } from './hoy.js';

const MAX_CHAT = 40;
const ALTO_MAX_CAMPO = 140; // ~5 líneas a 17 px con interlineado 1,4
const ARTICULO_ZONA = { muneca: 'la muñeca', codo: 'el codo', hombro: 'el hombro', lumbar: 'la espalda baja', rodilla: 'la rodilla' };

let idSecuencia = 0;
let paginaVista = null;
const clavesVistas = new Set();

const claveMensaje = (m, i) => m.id || `m-${i}`;
const nuevoId = (prefijo) => `${prefijo}-${Date.now().toString(36)}-${++idSecuencia}`;

/* ---------- Funciones puras de contexto y sugerencias ---------- */

// Promedios diarios de los últimos 7 días frente a la meta de nutrición (solo si hay registros)
function resumenNutricion7Dias(estado, ahora = Date.now()) {
  const comidas = Array.isArray(estado.comidas) ? estado.comidas : [];
  if (!comidas.length) return '';
  const diasRecientes = new Set(Array.from({ length: 7 }, (_, k) => L.clave(ahora - k * L.DIA)));
  const porDia = new Map();
  for (const reg of comidas) {
    const dia = reg?.dia || (reg?.t ? L.clave(reg.t) : '');
    if (!diasRecientes.has(dia)) continue;
    for (const item of reg.items || []) {
      const v = item?.v;
      if (!Array.isArray(v)) continue;
      const tot = porDia.get(dia) || { kcal: 0, p: 0, c: 0, g: 0, conDatos: false };
      const [kcal, p, c, g] = v.map((x) => (Number.isFinite(x) ? x : 0));
      if (kcal > 0 || p > 0 || c > 0 || g > 0) {
        tot.kcal += kcal; tot.p += p; tot.c += c; tot.g += g; tot.conDatos = true;
        porDia.set(dia, tot);
      }
    }
  }
  const validos = [...porDia.values()].filter((d) => d.conDatos);
  if (!validos.length) return '';
  const n = validos.length;
  const prom = (k) => Math.round(validos.reduce((s, d) => s + d[k], 0) / n);
  const meta = estado.nutricion?.meta;
  const frente = (valor, objetivo, unidad = '') => (Number.isFinite(objetivo) && objetivo > 0 ? `${valor}${unidad} (meta ${Math.round(objetivo)}${unidad})` : `${valor}${unidad}`);
  return `Nutrición (últimos 7 días, promedio de ${n} ${n === 1 ? 'día' : 'días'}): ${frente(prom('kcal'), meta?.kcal, ' kcal')}, proteína ${frente(prom('p'), meta?.p, ' g')}, carbohidratos ${frente(prom('c'), meta?.c, ' g')}, grasa ${frente(prom('g'), meta?.g, ' g')}.`;
}

// Texto exacto que se envía al servidor y se muestra en «Qué ve el coach»
function contextoCompleto(estado, plan, ahora = Date.now()) {
  const base = L.contextoCoach(estado, plan);
  if (!estado.ajustes?.compartir) return base;
  const nutri = resumenNutricion7Dias(estado, ahora);
  return [base, nutri].filter(Boolean).join('\n');
}

// Cuatro preguntas naturales según el estado real de la persona
function sugerenciasCoach(estado, f) {
  const lista = [];
  // 1. Músculo más atrasado según fuerza
  const atrasado = Object.entries(f?.musculos || {}).filter(([, v]) => v).sort((a, b) => a[1].puntos - b[1].puntos)[0]?.[0];
  lista.push(atrasado
    ? `¿Cómo puedo mejorar ${MUSCULOS[atrasado].toLowerCase()} sin descuidar el resto?`
    : '¿Cómo reparto mis entrenos esta semana para empezar bien?');

  // 2. Próximo escalón de su palanca meta o de la primera palanca en progreso
  const candidatas = [...(estado.perfil?.metas || []), ...Object.keys(FAMILIAS)];
  let siguientePaso = '';
  for (const fam of candidatas) {
    const pasos = FAMILIAS[fam]?.pasos;
    const actual = L.pasoActual(estado, fam);
    if (pasos && actual >= 0 && actual + 1 < pasos.length) {
      siguientePaso = pasos[actual + 1][1];
      break;
    }
  }
  lista.push(siguientePaso
    ? `¿Qué me falta para sacar ${siguientePaso.toLowerCase()}?`
    : '¿Cómo sé cuándo subir de escalón en una palanca?');

  // 3. Molestia activa si la marcó; si no, pedir un entreno corto
  const molestia = estado.perfil?.molestias?.find((z) => ZONAS[z]);
  lista.push(molestia
    ? `Tengo molestia en ${ARTICULO_ZONA[molestia] || ZONAS[molestia].toLowerCase()}, ¿qué puedo entrenar hoy sin cargarlo?`
    : 'Ármame un entreno corto de 25 minutos para hoy');

  // 4. Proteína si registra comida; si no, ajuste o duda de proteína
  const registraComida = Array.isArray(estado.comidas) && estado.comidas.length > 0;
  if (registraComida) lista.push('¿Cómo voy con mi proteína esta semana y qué puedo ajustar?');
  else if (molestia) lista.push('Ármame un entreno de 25 minutos para hoy con mi equipo');
  else lista.push('¿Cuánta proteína necesito al día para mi objetivo?');

  // 5. Los tipos de entreno: un consejo del plan y un cambio que el coach hace solo
  lista.push('¿Qué plan de la semana me conviene: fuerza, mixto, circuito, cardio o movilidad?', 'Hoy estoy sin energía, cámbiame el entreno por movilidad');
  return lista;
}

/* ---------- Formato seguro de respuestas (todo pasa por esc) ---------- */

function formatearLinea(texto, mapaFuentes, idx) {
  const seguro = esc(texto).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  return seguro.replace(/\[([\d,\s]+)\]/g, (_, contenido) => contenido.split(',').map((trozo) => {
    const n = Number(trozo.trim());
    const f = mapaFuentes.get(n);
    if (!f) return n ? `[${n}]` : '';
    return `<button type="button" class="cita-btn toca" data-a="verApunte" data-x="${idx}:${n}" aria-label="Ver apunte ${n}: ${esc(f.titulo)}">[${n}]</button>`;
  }).filter(Boolean).join(' '));
}

function formatearRespuesta(texto, fuentes, idx) {
  const mapa = new Map((fuentes || []).map((f) => [f.n, f]));
  const lineas = String(texto || '').replace(/\r\n/g, '\n').split('\n');
  const bloques = [];
  let lista = null;
  const cerrarLista = () => {
    if (!lista) return;
    bloques.push(`<${lista.tipo} class="coach-lista${lista.tipo === 'ol' ? ' coach-lista-num' : ''}">${lista.items.map((x) => `<li>${x}</li>`).join('')}</${lista.tipo}>`);
    lista = null;
  };
  for (const cruda of lineas) {
    const linea = cruda.trim();
    if (!linea) { cerrarLista(); continue; }
    const mUl = linea.match(/^[-*•]\s+(.+)/);
    const mOl = !mUl && linea.match(/^\d+[.)]\s+(.+)/);
    if (mUl) {
      if (lista?.tipo !== 'ul') { cerrarLista(); lista = { tipo: 'ul', items: [] }; }
      lista.items.push(formatearLinea(mUl[1], mapa, idx));
    } else if (mOl) {
      if (lista?.tipo !== 'ol') { cerrarLista(); lista = { tipo: 'ol', items: [] }; }
      lista.items.push(formatearLinea(mOl[1], mapa, idx));
    } else {
      cerrarLista();
      bloques.push(`<p>${formatearLinea(linea, mapa, idx)}</p>`);
    }
  }
  cerrarLista();
  return bloques.join('');
}

const formatearUsuario = (texto) => String(texto || '').replace(/\r\n/g, '\n').split('\n').map((l) => `<p>${esc(l) || '&nbsp;'}</p>`).join('');

/* ---------- Piezas de pantalla ---------- */

function planActualSeguro() {
  try { return S.perfil ? hoy() : null; } catch { return null; }
}

function vistaSinCodigo() {
  return `<section class="placa densa coach-activar" id="coach-cuerpo" data-k="activar">
    <h2>Activar el coach</h2>
    <p>Responde dudas de calistenia, técnica y nutrición apoyado en apuntes propios y en tus registros. También puede armarte un entreno para hoy con lo que tienes a mano.</p>
    ${avisoIA()}
    <details class="pila"${ui.errorCodigo || ui.probandoCodigo ? ' open' : ''}><summary>Ya tengo un código de acceso</summary>
    <form class="pila" data-f="codigoCoach">
      <label class="campo">Código de acceso
        <input class="texto" type="password" name="codigo" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Escribe tu código" required ${ui.probandoCodigo ? 'disabled' : ''}>
      </label>
      ${ui.errorCodigo ? `<p class="coach-error" role="status">${esc(ui.errorCodigo)}</p>` : ''}
      <button class="boton claro" type="submit" ${ui.probandoCodigo ? 'disabled' : ''}>${ui.probandoCodigo ? 'Comprobando código' : 'Activar coach'}</button>
    </form>
    </details>
  </section>`;
}

function tarjetaEntreno(entreno, idx, claveMsg) {
  const items = (entreno?.items || []).filter((i) => EJ[i.ej]);
  if (!items.length) return '';
  return `<section class="placa densa coach-entreno" data-k="entreno-${claveMsg}">
    <div class="coach-entreno-cab">
      <h3>Entreno propuesto</h3>
      <p class="tenue chico num">${plural(items.length, 'ejercicio', 'ejercicios')}, unos ${P.minutos(items)} minutos</p>
    </div>
    ${entreno.motivo ? `<p class="tenue chico">${esc(entreno.motivo)}</p>` : ''}
    <ul class="lista">${items.map((i) => {
      const e = EJ[i.ej];
      return `<li data-k="${i.ej}"><button type="button" class="item toca" data-a="ejercicio" data-x="${i.ej}">${figuraEj(e)}<span class="cuerpo-item"><b>${esc(e.nombre)}</b><span class="tenue chico">Descanso ${i.descanso} s</span></span><span class="dato num">${plural(i.series, 'serie', 'series')}</span></button></li>`;
    }).join('')}</ul>
    <div class="coach-entreno-botones">
      <button type="button" class="boton menta" data-a="usarEntrenoCoach" data-x="${idx}">${icono('empezar')}Usarlo hoy</button>
      <button type="button" class="boton claro" data-a="guardarRutinaCoach" data-x="${idx}">${icono('guardar')}Guardarlo como rutina</button>
    </div>
  </section>`;
}

// Lo que el coach cambió de verdad en la app. Deshacer solo vive mientras la app siga abierta
function tarjetaCambios(c, claveMsg) {
  if (!c?.hechas?.length && !c?.fallidas?.length) return '';
  return `<section class="placa densa coach-cambios" data-k="cambios-${claveMsg}" role="status">
    <h3>${c.deshecho ? 'Cambios deshechos' : c.hechas.length ? 'Cambios hechos' : 'No cambié nada'}</h3>
    ${c.hechas.length ? `<ul class="lista">${c.hechas.map((t) => `<li class="fila">${icono(c.deshecho ? 'girar' : 'listo')}<span>${esc(t)}</span></li>`).join('')}</ul>` : ''}
    ${c.fallidas.length ? `<div class="nota">${c.hechas.length ? '<p class="fuerte">Esto no se pudo:</p>' : ''}${c.fallidas.map((t) => `<p>${esc(t)}</p>`).join('')}</div>` : ''}
    ${c.hechas.length && !c.deshecho ? `<div class="coach-entreno-botones"><button type="button" class="boton menta" data-a="${S.activa ? 'empezar' : 'ir'}" data-x="hoy">${icono('sigue')}${S.activa ? 'Seguir el entreno' : 'Ver en Hoy'}</button>${ui.deshacerCoach?.id === claveMsg ? `<button type="button" class="boton claro" data-a="deshacerCoach">${icono('girar')}Deshacer</button>` : ''}</div>` : ''}
  </section>`;
}

function vistaConversacion() {
  const chat = Array.isArray(S.chat) ? S.chat : [];
  const f = S.perfil ? fuerza() : null;
  const sugs = sugerenciasCoach(S, f);

  const herramientas = `<div class="coach-herramientas" data-k="herramientas">
    <button type="button" class="ficha toca" data-a="verContexto">${icono('ojo')}Qué ve el coach</button>
    ${chat.length ? `<button type="button" class="ficha toca coach-borrar" data-a="borrarChat" ${ui.enviando ? 'disabled' : ''}>${icono('borrar')}Borrar la conversación</button>` : ''}
  </div>`;

  if (!chat.length && !ui.enviando && !ui.errorChat) {
    return `${herramientas}<section class="placa densa coach-inicio" id="coach-cuerpo" data-k="inicio">
      <h2>¿En qué te ayudo hoy?</h2>
      <p class="tenue">Pregunta sobre técnica, progresiones o nutrición, o pídele cambios: tu plan de la semana, el tipo de entreno de hoy o un ejercicio. Los hace al momento y los puedes deshacer.</p>
      <div class="coach-sugerencias">${sugs.map((q) => `<button type="button" class="coach-sug toca" data-a="sugeridaCoach" data-x="${esc(q)}"><span>${esc(q)}</span>${icono('sigue')}</button>`).join('')}</div>
    </section>`;
  }

  const mensajesHtml = chat.map((m, i) => {
    const k = claveMensaje(m, i);
    if (m.rol === 'yo') {
      return `<article class="placa morada coach-msg coach-yo" data-k="msg-${k}" data-coach-nuevo="${k}">${formatearUsuario(m.texto)}</article>`;
    }
    const fuentes = Array.isArray(m.fuentes) ? m.fuentes : [];
    const botonesFuentes = fuentes.length
      ? `<div class="coach-fuentes">${fuentes.map((fu) => `<button type="button" class="ficha toca coach-fuente-btn" data-a="verApunte" data-x="${i}:${fu.n}"><span class="num fuerte">[${fu.n}]</span><span>${esc(fu.titulo)}</span></button>`).join('')}</div>`
      : '';
    return `<article class="placa densa coach-msg coach-ia" data-k="msg-${k}" data-coach-nuevo="${k}">
      <div class="coach-texto">${formatearRespuesta(m.texto, fuentes, i)}</div>
      ${botonesFuentes}
      <div class="coach-pie-msg">
        <button type="button" class="enlace coach-copiar" data-a="copiarCoach" data-x="${i}">${icono('copiar')}Copiar respuesta</button>
      </div>
    </article>${tarjetaCambios(m.cambios, k)}${m.entreno ? tarjetaEntreno(m.entreno, i, k) : ''}`;
  }).join('');

  const pensando = ui.enviando
    ? `<article class="placa coach-msg coach-pensando" data-k="coach-pensando" data-coach-nuevo="pensando" role="status" aria-live="polite"><div class="fila coach-estado-fila">${icono('coach')}<p>Buscando en los apuntes y pensando. Suele tardar entre 5 y 20 segundos</p></div></article>`
    : '';

  const error = ui.errorChat
    ? `<article class="placa coach-msg coach-fallo" data-k="coach-fallo" data-coach-nuevo="fallo" role="status"><p class="coach-fallo-texto">${esc(ui.errorChat.mensaje)}</p><button type="button" class="boton claro" data-a="reintentarCoach">${icono('girar')}Intentar otra vez</button></article>`
    : '';

  return `${herramientas}<div class="coach-hilo" id="coach-cuerpo" data-k="hilo">${mensajesHtml}${pensando}${error}</div>`;
}

function pieCoach() {
  if (!hayIA()) return '';
  return `<div class="coach-barra" data-k="coach-barra">
    <form class="coach-form vidrio" data-f="enviarCoach">
      <label class="coach-etiqueta" for="coach-entrada">Mensaje para el coach</label>
      <div class="coach-fila-campo">
        <textarea id="coach-entrada" class="coach-entrada" name="texto" rows="1" maxlength="2000" placeholder="Escribe tu pregunta" data-e="crecerCoach" ${ui.enviando ? 'disabled' : ''}></textarea>
        <button type="submit" class="coach-enviar toca" aria-label="Enviar pregunta" ${ui.enviando ? 'disabled' : ''}>${icono('subir')}</button>
      </div>
    </form>
  </div>`;
}

/* ---------- Teclado en iPhone y entrada 3D de mensajes nuevos ---------- */

function ajustarTeclado() {
  const barra = $('.coach-barra');
  if (!barra) {
    document.documentElement.style.removeProperty('--barra-coach');
    return;
  }
  const vv = window.visualViewport;
  const teclado = vv ? Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)) : 0;
  barra.style.setProperty('--teclado', `${teclado}px`);
  document.documentElement.style.setProperty('--barra-coach', `${barra.offsetHeight + teclado}px`);
}

function ajustarAlturaCampo(el) {
  if (!el) return;
  el.style.height = 'auto';
  const alto = Math.min(el.scrollHeight, ALTO_MAX_CAMPO);
  el.style.height = `${alto}px`;
  el.style.overflowY = el.scrollHeight > ALTO_MAX_CAMPO ? 'auto' : 'hidden';
  ajustarTeclado();
}

function animarNuevos() {
  const pagina = $('.coach-vista');
  if (!pagina) return;
  const nodos = [...document.querySelectorAll('[data-coach-nuevo]')];
  const actuales = new Set(nodos.map((n) => n.dataset.coachNuevo));
  if (pagina !== paginaVista) {
    // Al entrar a la pantalla, el historial entra con la transición de página y no se repite
    paginaVista = pagina;
    clavesVistas.clear();
    actuales.forEach((k) => clavesVistas.add(k));
    return;
  }
  let huboNuevo = false;
  for (const el of nodos) {
    const k = el.dataset.coachNuevo;
    if (clavesVistas.has(k)) continue;
    clavesVistas.add(k);
    huboNuevo = true;
    if (!quieto() && el.animate) {
      el.getAnimations().forEach((a) => a.cancel());
      el.animate(
        [
          { transform: 'perspective(900px) translateY(28px) rotateX(34deg)', transformOrigin: '50% 100%', opacity: 0 },
          { transform: 'perspective(900px) translateY(0) rotateX(0deg)', transformOrigin: '50% 100%', opacity: 1 },
        ],
        { duration: 420, easing: LLEGA },
      );
    }
  }
  // Limpia llaves que ya salieron (por ejemplo, la placa de «pensando» o un error)
  for (const k of [...clavesVistas]) if (!actuales.has(k)) clavesVistas.delete(k);
  if (huboNuevo) requestAnimationFrame(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: quieto() ? 'auto' : 'smooth' }));
}

if (typeof window !== 'undefined') {
  window.visualViewport?.addEventListener('resize', () => vista === 'coach' && ajustarTeclado());
  window.visualViewport?.addEventListener('scroll', () => vista === 'coach' && ajustarTeclado());
  window.addEventListener('resize', () => vista === 'coach' && ajustarTeclado());
}

/* ---------- Envío y acciones ---------- */

async function consultarCoach() {
  if (ui.enviando) return;
  const plan = planActualSeguro();
  const items = S.activa ? S.activa.items.map((i) => ({ ej: i.ej, series: i.series.filter((s) => s.t !== 'c').length, descanso: i.descanso })) : plan?.items || [];
  const disponibles = S.perfil ? P.disponibles(S, items) : [];
  const contexto = contextoCompleto(S, plan);
  const mensajes = (S.chat || []).slice(-8).map((m) => ({ rol: m.rol, texto: m.texto + (m.cambios?.hechas.length ? `\n(${m.cambios.deshecho ? 'La persona deshizo estos cambios' : 'La app ya hizo estos cambios'}: ${m.cambios.hechas.join(' ')})` : '') }));
  ui.enviando = true;
  ui.errorChat = null;
  pintar();
  try {
    const r = await api('coach', { mensajes, contexto, items, disponibles });
    const id = nuevoId('c'), acciones = Array.isArray(r.acciones) ? r.acciones : [], c = S.perfil && acciones.length ? aplicar(S, acciones, r.entreno) : null;
    if (c?.deshacer) ui.deshacerCoach = { id, ...c.deshacer };
    S.chat.push({
      id, rol: 'coach', texto: r.texto || '',
      fuentes: Array.isArray(r.fuentes) ? r.fuentes : [],
      entreno: acciones.some((x) => x.accion === 'usar_entreno') && c?.hechas.length ? null : r.entreno || null, t: Date.now(),
      ...(c && { cambios: { hechas: c.hechas, fallidas: c.fallidas } }),
    });
    if (S.chat.length > MAX_CHAT) S.chat = S.chat.slice(-MAX_CHAT);
    guardar();
  } catch (e) {
    if (!hayIA()) {
      // api() quitó el código tras un 401: volvemos a la tarjeta de código explicando por qué
      ui.errorCodigo = e.message;
    } else {
      ui.errorChat = { mensaje: e.message };
    }
  } finally {
    ui.enviando = false;
    pintar();
  }
}

function enviarMensaje(textoCrudo) {
  const texto = String(textoCrudo || '').trim();
  if (!texto || ui.enviando) return;
  if (!Array.isArray(S.chat)) S.chat = [];
  S.chat.push({ id: nuevoId('y'), rol: 'yo', texto: texto.slice(0, 2000), t: Date.now() });
  if (S.chat.length > MAX_CHAT) S.chat = S.chat.slice(-MAX_CHAT);
  guardar();
  const campo = $('#coach-entrada');
  if (campo) { campo.value = ''; ajustarAlturaCampo(campo); }
  consultarCoach();
}

async function copiarTexto(texto) {
  try {
    if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(texto); return true; }
  } catch { /* intenta respaldo clásico */ }
  try {
    const area = Object.assign(document.createElement('textarea'), { value: texto });
    area.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  } catch { return false; }
}

function abrirHojaContexto() {
  abrir('Qué ve el coach', () => {
    const texto = contextoCompleto(S, planActualSeguro());
    return `<p class="tenue">Tu nombre nunca se envía. El coach solo cambia tu plan cuando se lo pides. Activa el interruptor si quieres incluir tus medidas corporales y tu resumen de nutrición de los últimos 7 días.</p>
      <label class="interruptor">
        <span>Compartir medidas y comida</span>
        <input type="checkbox" data-c="compartirCoach" ${S.ajustes.compartir ? 'checked' : ''}>
        <i aria-hidden="true"></i>
      </label>
      <div>
        <h3>Texto exacto que se envía</h3>
        ${texto ? `<pre class="nota coach-contexto">${esc(texto)}</pre>` : '<p class="nota">Aún no hay datos de perfil para enviar.</p>'}
      </div>`;
  }, { clase: 'hoja-contexto' });
}

registrar({
  vistas: {
    coach: {
      lugar: 'coach',
      menu: false,
      html: () => `<div class="coach-vista" data-k="coach-vista">${cabecera('Coach', 'Apuntes y ajustes', 'hoy')}${hayIA() ? vistaConversacion() : vistaSinCodigo()}</div>`,
      pie: pieCoach,
      al: () => {
        if (vista !== 'coach') return;
        ajustarTeclado();
        animarNuevos();
      },
    },
  },
  acciones: {
    sugeridaCoach: (texto) => enviarMensaje(texto),
    reintentarCoach: () => {
      if (!S.chat?.length || S.chat.at(-1).rol !== 'yo') return;
      consultarCoach();
    },
    deshacerCoach: () => {
      const d = ui.deshacerCoach, m = S.chat?.find((x) => x.id === d?.id);
      if (!m) return;
      ui.deshacerCoach = null;
      if (!deshacer(S, d)) { pintar(); return avisar('Ya cambiaste algo más después. Ajústalo desde Hoy o pídeselo al coach.'); }
      m.cambios.deshecho = true; guardar(); pintar(); avisar('Todo quedó como antes.');
    },
    verContexto: abrirHojaContexto,
    verApunte: (x) => {
      const [i, n] = String(x || '').split(':').map(Number);
      const fuente = S.chat?.[i]?.fuentes?.find((f) => f.n === n);
      if (!fuente) return avisar('No se encontró ese apunte.');
      abrir(fuente.titulo, `<p class="tenue chico fuerte">${esc(fuente.tema)}</p>
        <div class="pila coach-apunte-texto">${String(fuente.texto || '').split(/\n+/).filter(Boolean).map((p) => `<p>${esc(p)}</p>`).join('')}</div>
        ${fuente.fuente ? `<p class="nota chico">Fuente: ${esc(fuente.fuente)}</p>` : ''}`, { clase: 'hoja-apunte' });
    },
    copiarCoach: async (x) => {
      const m = S.chat?.[Number(x)];
      if (!m?.texto) return;
      avisar((await copiarTexto(m.texto)) ? 'Respuesta copiada.' : 'No se pudo copiar la respuesta.');
    },
    borrarChat: () => {
      if (!S.chat?.length || ui.enviando) return;
      const respaldo = S.chat.map((m) => ({ ...m }));
      S.chat = [];
      ui.errorChat = null;
      clavesVistas.clear();
      guardar();
      pintar();
      avisar('Conversación borrada.', {
        boton: 'Deshacer',
        al: () => { S.chat = respaldo; guardar(); pintar(); },
      });
    },
    usarEntrenoCoach: (x) => {
      const entreno = S.chat?.[Number(x)]?.entreno;
      const items = (entreno?.items || []).filter((i) => EJ[i.ej]);
      if (!items.length) return avisar('Ese entreno ya no tiene ejercicios disponibles.');
      soloHoy({ ajuste: { motivo: entreno.motivo || 'Entreno propuesto por el coach.', items }, minutos: 0, cambios: {}, energia: null });
      ir('hoy');
      avisar('Entreno aplicado para hoy.');
    },
    guardarRutinaCoach: (x) => {
      const entreno = S.chat?.[Number(x)]?.entreno;
      const items = (entreno?.items || []).filter((i) => EJ[i.ej]).map((i) => ({
        ej: i.ej, series: i.series, descanso: i.descanso, min: EJ[i.ej].min, max: EJ[i.ej].max,
      }));
      if (!items.length) return avisar('Ese entreno no tiene ejercicios válidos para guardar.');
      if (!Array.isArray(S.rutinas)) S.rutinas = [];
      const nombre = nombreLibre(S.rutinas, 'Entreno del coach');
      S.rutinas.push({ id: nuevoId('r'), nombre, items });
      guardar();
      pintar();
      avisar(`Guardado en Biblioteca como «${nombre}».`);
    },
  },
  formularios: {
    codigoCoach: async (datos) => {
      const codigo = String(datos.get('codigo') || '').trim();
      if (!codigo) { ui.errorCodigo = 'Escribe el código de acceso.'; pintar(); return; }
      ui.probandoCodigo = true;
      ui.errorCodigo = '';
      S.codigo = codigo;
      guardar();
      pintar();
      try {
        const r = await api('estado');
        ui.probandoCodigo = false;
        ui.apuntes = r.apuntes || 0;
        paginaVista = null;
        voltear('#coach-cuerpo', pintar, 'Y', 1);
        avisar('Coach activado.');
      } catch (e) {
        S.codigo = '';
        guardar();
        ui.probandoCodigo = false;
        ui.errorCodigo = e.message;
        pintar();
      }
    },
    enviarCoach: (datos) => enviarMensaje(datos.get('texto')),
  },
  cambios: {
    compartirCoach: (valor) => {
      S.ajustes.compartir = !!valor;
      guardar();
      pintar();
    },
  },
  entradas: {
    crecerCoach: (_, el) => ajustarAlturaCampo(el),
  },
});
