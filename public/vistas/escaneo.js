// Escaneo corporal: antes de empezar, cámara con guía, repaso, medida y resultado. Solo para mayores de edad.
import { S, $, $$, ui, esc, num, fecha, registrar, cabecera, ir, pintar, guardar, avisar, api, hayIA, avisoIA } from '../nucleo/nucleo.js';
import { voltear, quieto, LLEGA } from '../nucleo/movimiento.js';
import { icono, anillo } from '../nucleo/dibujos.js';
import { elegirFotos, reducir, enBase64, guardarFoto, foto as leerGuardada, urlDe, borrarFoto } from '../nucleo/fotos.js';
import { prepararSonido, sonar, hablar, despierta } from '../nucleo/tiempo.js';
import { PESO_MB, descargado, cargar, modoVideo, leerVideo, leerFoto, escalar, taparCara, liberar } from '../nucleo/vision.js';
import { esAndroid } from '../nucleo/instalar.js';
import { MUSCULOS } from '../datos/datos.js';
import { clave } from '../logica/logica.js';
import { VISTAS, EDAD_ESCANEO, GRUPOS_IA, CIFRAS, edadDe, revisar, movido, medir, margen, cifra, comparar, resumen } from '../logica/escaneo.js';

const NOMBRE = { frente: 'Frente', perfil: 'Perfil', espalda: 'Espalda' };
const MUSCULO = { hombros: 'hombro', pecho: 'pecho', brazos: 'triceps', espalda: 'dorsal', abdomen: 'abdomen', piernas: 'cuadriceps' };
const PRIVACIDAD = 'Las fotos viajan con la cara tapada a la IA configurada: Gemini (Google), Claude (Anthropic) o NVIDIA. En el nivel gratuito de Gemini, Google puede usarlas para mejorar sus productos y personas pueden revisarlas.';
const dia = (t) => fecha(t, { day: 'numeric', month: 'short', year: 'numeric' });
const signo = (v, dec) => (v > 0 ? '+' : '') + cifra(v, dec);
const adulto = () => edadDe(S.perfil?.nacimiento) >= EDAD_ESCANEO;

/* ---------- Siluetas ---------- */
const CUERPO = 'M88 72C88 86 84 92 70 96C52 100 44 108 42 124L32 196L22 262C20 272 26 276 32 274C36 272 38 268 39 262L52 200L62 140C66 170 72 196 72 214C72 236 64 250 64 270L70 370L68 470C68 484 58 488 58 492H90C92 486 90 476 90 470L94 376L100 288L106 376L110 470C110 476 108 486 110 492H142C142 488 132 484 132 470L130 370L136 270C136 250 128 236 128 214C128 196 134 170 138 140L148 200L161 262C162 268 164 272 168 274C174 276 180 272 178 262L168 196L158 124C156 108 148 100 130 96C116 92 112 86 112 72';
const FIGURA = {
  frente: `<ellipse cx="100" cy="42" rx="25" ry="32"/><path d="${CUERPO}"/>`,
  perfil: '<ellipse cx="103" cy="42" rx="26" ry="32"/><path d="M92 72C90 88 80 96 76 112C70 140 80 180 84 214C80 240 68 250 70 278C74 310 84 340 86 372L90 470L86 492H134C134 482 116 480 112 470L112 372C118 340 124 310 122 270C120 245 112 230 112 214C118 190 130 160 126 130C122 108 112 92 111 72"/><path fill="none" d="M99 118C91 170 96 222 102 268"/>',
  espalda: `<ellipse cx="100" cy="42" rx="25" ry="32"/><path d="${CUERPO}"/><path fill="none" d="M100 104V236M68 270Q84 284 100 270Q116 284 132 270"/>`,
};
const figura = (vista) => `<svg class="esc-figura" viewBox="0 0 200 500" aria-hidden="true">${FIGURA[vista]}</svg>`;

/* ---------- Antes de empezar ---------- */
// Al recargar para pedir otra vez la cámara se conserva la forma de medir que había elegido
function volver() {
  try { const m = sessionStorage.getItem('palanca.escaneo'); sessionStorage.removeItem('palanca.escaneo'); return m === 'ia' ? 'ia' : 'local'; } catch { return 'local'; }
}
const nuevo = () => ({
  fase: 'intro', vista: 'frente', fotos: {}, modo: volver(), altura: String(S.perfil.altura || ''), peso: S.peso.length ? num(S.peso.at(-1).kg, 1) : '', codigo: '',
  cara: 'user', voz: true, guia: '', cuenta: '', temporizador: 0,
});
let bajado = true; // hasta saber si el medidor ya está en el teléfono, no se avisa
descargado().then((si) => { bajado = si; if (!si && ui.esc?.fase === 'intro' && $('#vista .esc-inicio')) pintar(); });

function puerta() {
  const edad = edadDe(S.perfil?.nacimiento);
  if (edad >= EDAD_ESCANEO) return '';
  return `${cabecera('Escaneo corporal', '', 'cuerpo')}${edad === null
    ? `<section class="placa morada" data-k="edad"><h2>¿En qué año naciste?</h2><p>El escaneo mira fotos de tu cuerpo, así que es solo para personas de ${EDAD_ESCANEO} años o más.</p>
      <form class="pila" data-f="escNacimiento"><label class="campo">Año de nacimiento<input class="texto num" name="nacimiento" inputmode="numeric" maxlength="4" required></label><button class="boton claro">Guardar y seguir</button></form></section>`
    : `<section class="placa" data-k="menor"><h2>Todavía no está disponible para ti</h2><p>El escaneo corporal es solo para personas de ${EDAD_ESCANEO} años o más. Todo lo demás de Palanca sigue igual: tus entrenos, tus niveles y tu avance.</p><p class="tenue chico">Si escribiste mal el año, cámbialo en tu perfil.</p>
      <button class="boton" data-a="ir" data-x="cuerpo">Volver a Cuerpo</button><button class="enlace" data-a="ir" data-x="ajustes">Abrir mi perfil</button></section>`}`;
}

const dato = (nombre, texto, f, largo) => `<label class="campo">${texto}<input class="texto num" name="${nombre}" inputmode="decimal" maxlength="${largo}" required value="${esc(f[nombre])}" data-e="escDato"></label>`;
const modo = (f, valor, titulo, texto) => `<label class="esc-modo"><input type="radio" name="modo" value="${valor}" ${f.modo === valor ? 'checked' : ''} data-c="escModo"><span class="ficha"><b>${titulo}</b><span>${texto}</span></span></label>`;

function intro(f) {
  return `${cabecera('Escaneo corporal', 'Para verte avanzar', 'cuerpo')}
    <section class="placa tinta esc-inicio" data-k="inicio"><h2>Tres fotos, unos dos minutos</h2>
      <ul class="esc-tres">${VISTAS.map((v) => `<li>${figura(v)}<span>${NOMBRE[v]}</span></li>`).join('')}</ul>
      <p>Te guío con voz y disparo solo. Perfil y espalda se pueden saltar.</p></section>
    <section class="placa" data-k="como"><h2>Cómo ponerte</h2><ul class="motivos">${['Ropa deportiva ajustada', 'Luz de frente, no detrás de ti', 'Fondo despejado', 'Teléfono apoyado a la altura de la cintura', 'Tú a 2 o 3 metros, de cuerpo entero'].map((t) => `<li>${t}</li>`).join('')}</ul></section>
    <form class="pila" data-f="escIniciar" data-k="form" novalidate>
      <section class="placa densa" data-k="privacidad"><fieldset class="pila"><legend>Tus fotos</legend>
        ${modo(f, 'local', 'Medir solo en el teléfono', 'Nada sale de aquí. Sacas proporciones, simetría y postura.')}
        ${modo(f, 'ia', 'Medir y pedir valoración a la IA', PRIVACIDAD)}</fieldset>
        ${f.modo === 'ia' && !hayIA() ? `<div class="pila" data-k="aviso-ia">${avisoIA()}</div><label class="campo" data-k="codigo">Código de acceso<input class="texto" type="password" name="codigo" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(f.codigo)}" data-e="escDato"><small>Es el mismo que activa el coach.</small></label>` : ''}</section>
      <section class="placa" data-k="hoy"><h2>Tus datos de hoy</h2><div class="esc-dos">${dato('altura', 'Estatura en cm', f, 5)}${dato('peso', 'Peso en kg', f, 5)}</div></section>
      ${f.error ? `<p class="nota" data-k="error" role="alert">${esc(f.error)}</p>` : ''}
      ${bajado ? '' : `<p class="nota" data-k="descarga">La primera vez descargo el medidor, hasta ${PESO_MB} MB. Con wifi va mejor.</p>`}
      <button class="boton" data-k="abrir" ${f.probando ? 'disabled' : ''}>${icono('camara')}${f.probando ? 'Probando el código' : 'Abrir la cámara'}</button>
    </form>`;
}

/* ---------- Cámara ---------- */
let flujo = null, pedido = 0, lazoId = 0, ultimo = 0, desde = 0, previo = null, hablada = '', habladaEn = 0;

function apagar() {
  pedido++; cancelAnimationFrame(lazoId); lazoId = 0; desde = 0; previo = null;
  if (ui.esc) { ui.esc.pidiendo = false; ui.esc.temporizador = 0; ui.esc.cuenta = ''; ui.esc.bien = false; }
  if (!flujo) return;
  flujo.getTracks().forEach((t) => t.stop()); flujo = null; despierta(false);
}
const FALLAS = {
  negada: ['Falta el permiso de la cámara', 'Sin él no puedo guiarte. Toca «Pedir permiso otra vez» y elige Permitir, o usa fotos de la galería.', 'Pedir permiso otra vez'],
  bloqueada: ['La cámara está bloqueada', `${esAndroid ? 'Deja oprimido el icono de Palanca, abre la información de la app, entra en Permisos y activa la cámara.' : 'En tu iPhone abre Ajustes, busca Safari, entra en Cámara y elige Preguntar o Permitir.'} Después vuelve y prueba otra vez. También puedes usar fotos de la galería.`, 'Probar otra vez'],
  otra: ['No pude abrir la cámara', 'Puede que otra app la esté usando o que este equipo no tenga. Cierra las demás y prueba otra vez, o elige las fotos de la galería.'],
};
let negada = false; // ya dijo que no desde que abrió la app
async function encender(f) {
  const n = ++pedido, t0 = performance.now(); f.pidiendo = true;
  try {
    const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: f.cara, width: { ideal: 1920 }, height: { ideal: 1080 } } });
    if (n !== pedido || !$('#vista #esc-video')) { if (n === pedido) f.pidiendo = false; return s.getTracks().forEach((t) => t.stop()); }
    flujo = s; despierta(true);
  } catch (e) {
    if (n !== pedido) return;
    // Un «no» al instante no lo dio la persona: ya estaba bloqueada, o el iPhone recuerda el «no» hasta recargar
    const permiso = e.name === 'NotAllowedError' || e.name === 'SecurityError', alInstante = performance.now() - t0 < 500;
    f.falla = !permiso ? 'otra' : alInstante && (esAndroid || !negada) ? 'bloqueada' : 'negada';
    negada ||= permiso;
  }
  f.pidiendo = false; pintar();
}

// Un cambio en el texto grande o en la cuenta llega girando, sin redibujar la pantalla
function girar(el, texto) {
  if (!el) return;
  el.textContent = texto;
  if (texto !== '' && !quieto()) el.animate([{ transform: 'perspective(600px) rotateX(-75deg)', opacity: 0 }, { transform: 'perspective(600px) rotateX(0deg)', opacity: 1 }], { duration: 300, easing: LLEGA });
}
// La voz dice cada indicación nueva sin atropellarse, y la repite si la persona no se mueve
function decir(f, texto, tipo) {
  if (f.guia !== texto) { f.guia = texto; girar($('#vista #esc-guia'), texto); }
  const ahora = performance.now();
  if (!f.voz || !tipo || ahora - habladaEn < (tipo === hablada ? 7000 : 2200)) return;
  hablada = tipo; habladaEn = ahora; hablar(texto, true);
}
function contarAtras(f, n) {
  if (f.cuenta === n) return;
  f.cuenta = n; girar($('#vista #esc-cuenta'), n);
  if (n === '' || n > 3) return;
  sonar(1, 660); if (f.voz) hablar(String(n), true);
}

// En iPhone el vídeo puede quedar negro aunque la cámara entregue imagen: lo que se ve es una copia de cada cuadro
function verse(v) {
  const c = $('#vista #esc-lienzo');
  if (!c || c.hidden || !v || v.readyState < 2 || !v.videoWidth) return;
  const e = Math.min(1, 1280 / Math.max(v.videoWidth, v.videoHeight)), w = Math.round(v.videoWidth * e), h = Math.round(v.videoHeight * e);
  if (c.width !== w || c.height !== h) Object.assign(c, { width: w, height: h });
  c.getContext('2d').drawImage(v, 0, 0, w, h);
}

function lazo(t) {
  lazoId = requestAnimationFrame(lazo);
  verse($('#vista #esc-video'));
  if (t - ultimo < 110) return;
  ultimo = t;
  const v = $('#vista #esc-video'), f = ui.esc;
  if (!v || !f) return apagar();
  if (f.fase !== 'camara' || f.tomando || v.readyState < 2) return;
  if (f.temporizador) {
    const quedan = Math.ceil((f.temporizador - t) / 1000);
    if (quedan <= 0) return tomar(f, v);
    if (quedan > 3 && f.cuenta !== quedan) sonar(1, 440, 0.08);
    return contarAtras(f, quedan);
  }
  if (!f.listo) return decir(f, f.sinGuia ? 'Sin guía. Usa los 10 segundos' : 'Preparando la guía');
  let p = null;
  try { p = leerVideo(v, t); } catch { f.sinGuia = true; f.listo = false; return; }
  const r = revisar(p, f.vista, v.videoWidth, v.videoHeight), quietoAhi = r.ok && !movido(previo, p);
  previo = p;
  if (f.bien !== r.ok) { f.bien = r.ok; $('#vista #esc-silueta')?.classList.toggle('bien', r.ok); }
  if (!quietoAhi) desde = 0;
  if (!r.ok) { contarAtras(f, ''); return decir(f, r.texto, r.pide); }
  desde ||= t;
  const van = t - desde - 1200;
  if (van < 0) { contarAtras(f, ''); return decir(f, r.texto, r.pide); }
  const n = 3 - Math.floor(van / 900);
  return n > 0 ? contarAtras(f, n) : tomar(f, v);
}

function tomar(f, v) {
  f.tomando = true; sonar(1, 1320, 0.35);
  const c = Object.assign(document.createElement('canvas'), { width: v.videoWidth, height: v.videoHeight });
  c.getContext('2d').drawImage(v, 0, 0);
  aceptar(f, c);
}

// Lo que ve el medidor en una foto, y si algo conviene repetir
async function mirarFoto(x, vista) {
  x.mirando = true;
  try {
    const c = escalar(x.lienzo), l = await leerFoto(c);
    x.lectura = l && { ...l, w: c.width, h: c.height };
    const r = l && revisar(l.p, vista, c.width, c.height);
    x.sirve = vista !== 'frente' || !!medir({ frente: x.lectura });
    x.aviso = !x.sirve ? 'En esta foto no veo tu cuerpo completo. Repítela.' : !l ? 'No veo a nadie completo en esta foto.' : r.ok ? '' : `Se puede usar, pero la próxima: ${r.texto.toLowerCase()}.`;
  } catch {
    x.lectura = undefined; x.sirve = true; x.aviso = 'No pude cargar el medidor. Mido al terminar; la primera vez necesito internet.';
  }
  x.mirando = false;
}

async function aceptar(f, origen) {
  let r;
  try { r = await reducir(origen, 1600); } catch (e) { f.tomando = false; return avisar(e.message); }
  if (f !== ui.esc) return;
  const x = { blob: r.blob, lienzo: r.lienzo, ancho: r.ancho, alto: r.alto, url: URL.createObjectURL(r.blob), mirando: true };
  Object.assign(f, { actual: x, tomando: false, temporizador: 0, cuenta: '', guia: '', bien: false });
  await voltear('#esc-giro', () => { f.fase = 'repaso'; pintar(); }, 'Y', 1);
  await mirarFoto(x, f.vista); pintar();
}

const soltar = (x) => { if (x?.url) URL.revokeObjectURL(x.url); };
const olvidarFotos = () => { Object.values(ui.esc?.fotos || {}).forEach(soltar); soltar(ui.esc?.actual); };
function aCamara(f, vista, sentido) {
  Object.assign(f, { guia: '', cuenta: '', temporizador: 0, bien: false, actual: null });
  desde = 0; previo = null; hablada = '';
  if (f.listo) modoVideo();
  voltear('#esc-giro', () => { f.vista = vista; f.fase = 'camara'; pintar(); }, 'Y', sentido);
}
function sigue(f) {
  const vista = VISTAS[VISTAS.indexOf(f.vista) + 1];
  if (vista) return aCamara(f, vista, 1);
  procesar(f);
}

function camara(f) {
  const repaso = f.fase === 'repaso', x = f.actual, falla = !repaso && FALLAS[f.falla], n = VISTAS.indexOf(f.vista) + 1;
  return `<section class="esc-camara" data-k="camara" aria-label="Cámara del escaneo">
    <div class="esc-barra" data-k="barra"><button class="redondo" data-a="escSalir" aria-label="Salir de la cámara">${icono('cerrar')}</button>
      <h1>${NOMBRE[f.vista]}<span>Foto ${n} de 3</span></h1>
      <button class="redondo" data-a="escVoz" aria-pressed="${f.voz}" aria-label="Guía con voz">${icono('sonido')}</button>
      <button class="redondo" data-a="escGirar" aria-label="Cambiar de cámara" ${repaso ? 'disabled' : ''}>${icono('girar')}</button></div>
    <div class="esc-escenario" data-k="escenario">
      <div id="esc-giro" data-k="giro">
        <video id="esc-video" data-k="video" class="${f.cara === 'user' ? 'espejo' : ''}" playsinline muted autoplay aria-hidden="true" ${repaso ? 'hidden' : ''}></video>
        <canvas id="esc-lienzo" data-k="lienzo" class="${f.cara === 'user' ? 'espejo' : ''}" aria-hidden="true" ${repaso || falla ? 'hidden' : ''}></canvas>
        ${repaso ? `<img data-k="foto" src="${x.url}" alt="Foto de ${NOMBRE[f.vista].toLowerCase()} que acabas de tomar">` : falla ? '' : `<div class="esc-silueta ${f.bien ? 'bien' : ''}" id="esc-silueta" data-k="silueta-${f.vista}">${figura(f.vista)}</div>`}
      </div>
      ${repaso ? '' : falla ? `<div class="esc-falla" data-k="falla" role="alert"><h2>${falla[0]}</h2><p>${falla[1]}</p><button class="boton claro" data-a="escReintentar">${falla[2] || 'Probar otra vez'}</button><button class="enlace" data-a="escSalir">Volver</button></div>`
    : `<b class="esc-cuenta num" id="esc-cuenta" data-k="cuenta" aria-hidden="true">${f.cuenta}</b><p class="esc-guia" id="esc-guia" data-k="guia" role="status">${esc(f.guia || 'Abriendo la cámara')}</p>`}
    </div>
    ${repaso ? `<div class="esc-mandos" data-k="mandos-repaso"><p class="esc-aviso" role="status">${x.mirando ? 'Mirando la foto' : esc(x.aviso || 'Se ve bien.')}</p>
        <button class="boton claro" data-a="escRepetir">Repetir</button><button class="boton menta" data-a="escUsar" ${x.mirando || !x.sirve ? 'disabled' : ''}>Usar esta</button></div>`
    : `<div class="esc-mandos" data-k="mandos-camara"><button class="boton claro" data-a="escTemporizador" aria-pressed="${!!f.temporizador}" ${falla ? 'disabled' : ''}>${icono('reloj')}${f.temporizador ? 'Cancelar' : 'En 10 segundos'}</button>
        <button class="boton claro" data-a="escGaleria">${icono('foto')}Galería</button>
        ${f.vista === 'frente' ? '' : `<button class="enlace" data-a="escSaltar">Saltar ${NOMBRE[f.vista].toLowerCase()}</button>`}</div>`}
  </section>`;
}

/* ---------- Procesar ---------- */
async function pedirIA(e, fotos) {
  const envio = [], lados = [], sinCara = [];
  for (const lado of VISTAS) {
    const x = fotos[lado];
    if (!x?.lectura) continue;
    // La cara se tapa en una copia a tamaño completo, antes de reducirla
    const copia = escalar(x.lienzo, 1600);
    if (!taparCara(copia, x.lectura.p) && lado !== 'espalda') { sinCara.push(NOMBRE[lado].toLowerCase()); continue; }
    envio.push(await enBase64((await reducir(copia, 1024, 0.82)).blob)); lados.push(lado);
  }
  const omitidas = sinCara.length ? `No envié la foto de ${sinCara.join(' ni la de ')} porque no encontré la cara para taparla.` : '';
  if (!envio.length) throw new Error(omitidas || 'No encontré una persona en las fotos, así que no envié ninguna.');
  const medida = Object.fromEntries(Object.entries(e.medida).filter(([, v]) => typeof v === 'number'));
  const r = await api('escaneo', { fotos: envio, lados, datos: { sexo: S.perfil.sexo, edad: edadDe(S.perfil.nacimiento), altura: S.perfil.altura, peso: e.peso, medida } });
  e.ia = r.sirve ? r : null;
  e.iaAviso = r.sirve ? omitidas : r.motivo;
  e.resumen = resumen(e.medida, e.peso, e.ia, S.ajustes.puntajes); guardar();
}

// Un fallo al bajar el medidor llega en inglés: se explica en claro
const enClaro = (e) => (/fetch|import|wasm|model|network/i.test(e.message) ? 'No pude descargar el medidor. Revisa la conexión; tus fotos siguen aquí.' : e.message);

async function procesar(f) {
  apagar();
  Object.assign(f, { fase: 'proceso', paso: 0, fallo: '', pasos: ['Preparando el medidor', 'Midiendo en tu teléfono', ...(f.modo === 'ia' ? ['La IA está mirando, tarda entre 10 y 60 segundos'] : [])] });
  pintar(); scrollTo(0, 0);
  try {
    await cargar();
    for (const [lado, x] of Object.entries(f.fotos)) if (x.lectura === undefined) await mirarFoto(x, lado);
    f.paso = 1; pintar();
    const medida = medir({ frente: f.fotos.frente.lectura, perfil: f.fotos.perfil?.lectura });
    if (!medida) throw new Error('En la foto de frente no se ve tu cuerpo completo. Repítela.');
    const t = Date.now(), fotos = {}, peso = S.peso.at(-1)?.kg ?? null;
    for (const [lado, x] of Object.entries(f.fotos)) fotos[lado] = await guardarFoto({ tipo: 'escaneo', lado, blob: x.blob, ancho: x.ancho, alto: x.alto, t });
    // Primero se guarda lo medido: si la IA falla o se cierra la app, no se pierde
    const e = { t, peso, fotos, medida, ia: null, resumen: resumen(medida, peso, null) };
    S.escaneos.push(e); guardar();
    if (f.modo === 'ia') {
      f.paso = 2; pintar();
      try { await pedirIA(e, f.fotos); } catch (err) { e.iaAviso = err.message; guardar(); }
    }
    Object.values(f.fotos).forEach(soltar); liberar(); ui.esc = null;
    ir('escaneo', { t }, 'dentro');
  } catch (e) {
    f.fallo = enClaro(e);
    pintar();
  }
}

function proceso(f) {
  return `${cabecera('Tu escaneo')}
    <section class="placa tinta" data-k="proceso"><h2>${f.fallo ? 'No pude terminar' : 'Un momento'}</h2>
      ${f.fallo ? `<p role="alert">${esc(f.fallo)}</p><button class="boton menta" data-a="escProcesar">Intentar otra vez</button><button class="enlace" data-a="escFrente">Repetir la foto de frente</button>`
    : `<i class="tubo menta" style="--v:${((f.paso + 0.6) / f.pasos.length).toFixed(2)}"></i><ol class="esc-pasos" role="status">${f.pasos.map((p, i) => `<li data-k="${i}" class="${i < f.paso ? 'hecho' : i === f.paso ? 'va' : ''}">${i < f.paso ? icono('listo') : '<i></i>'}<span>${p}</span></li>`).join('')}</ol>`}</section>`;
}

/* ---------- Resultado ---------- */
const URLS = {}, pidiendoFoto = new Set();
window.addEventListener('palanca-fotos', () => Object.keys(URLS).forEach((k) => delete URLS[k]));
const imagen = (id, alt) => (URLS[id] ? `<img data-k="${esc(id)}" src="${URLS[id]}" alt="${esc(alt)}">` : `<span class="esc-sin" data-k="sin-${esc(id)}" ${id in URLS ? '' : `data-foto="${esc(id)}"`} role="status">${id in URLS ? 'La foto ya no está en este teléfono' : 'Cargando foto'}</span>`);
function cargarFotos() {
  for (const el of $$('#vista [data-foto]')) {
    const id = el.dataset.foto;
    if (pidiendoFoto.has(id)) continue;
    pidiendoFoto.add(id);
    urlDe(id).catch(() => '').then((u) => { URLS[id] = u; pidiendoFoto.delete(id); pintar(); });
  }
}
const como = (texto) => `<details class="esc-como"><summary>Cómo se mide</summary><p>${texto}</p></details>`;

const LINEAS = [['hombros', 'Hombros'], ['cintura', 'Cintura'], ['cadera', 'Cadera']];
function visor(e, v) {
  const m = e.medida, lados = VISTAS.filter((l) => e.fotos?.[l]), lado = lados.includes(v.lado) ? v.lado : lados[0] || 'frente';
  const hay = lado === 'frente' && !!m.lineas?.hombros, dibujo = hay && v.lineas && URLS[e.fotos.frente];
  return `<section class="placa tinta esc-visor" data-k="visor">
    <div id="esc-giro" data-k="giro"><div class="esc-marco" style="--a:${m.lineas?.aspecto || 0.75}" data-k="${lado}">${imagen(e.fotos?.[lado] || '', `Foto de ${NOMBRE[lado]?.toLowerCase()} del ${dia(e.t)}`)}
      ${dibujo ? `<svg class="esc-lineas" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true">${LINEAS.map(([k]) => { const [x0, y, x1] = m.lineas[k], d = `M${x0} ${y}H${x1}`; return `<path class="sombra" d="${d}"/><path class="${k}" d="${d}"/>`; }).join('')}</svg>` : ''}</div></div>
    ${hay && v.lineas ? `<ul class="esc-leyenda" data-k="leyenda">${LINEAS.map(([k, t]) => `<li><i class="${k}"></i>${t}</li>`).join('')}</ul>` : ''}
    ${lados.length > 1 ? `<div class="segmentos" data-k="lados" role="group" aria-label="Foto que ves" style="--n:${lados.length};--i:${lados.indexOf(lado)}">${lados.map((l) => `<button data-a="escLado" data-x="${l}" aria-pressed="${l === lado}">${NOMBRE[l]}</button>`).join('')}</div>` : ''}
    ${hay ? `<button class="enlace" data-k="ver" data-a="escLineas" aria-pressed="${v.lineas}">${icono('ojo')}${v.lineas ? 'Ocultar las líneas' : 'Mostrar las líneas'}</button>` : ''}
  </section>`;
}

function valoracion(e, v) {
  const ia = e.ia, aviso = e.iaAviso ? `<p class="nota" role="status">${esc(e.iaAviso)}</p>` : '';
  if (!ia) return `<section class="placa morada" data-k="sin-ia"><h2>Valoración de la IA</h2>${aviso || '<p>Este escaneo tiene solo lo medido en tu teléfono.</p>'}
    <p class="tenue chico">${PRIVACIDAD}</p>
    ${v.pideCodigo && !hayIA() ? `<div class="pila" data-k="aviso-ia">${avisoIA()}</div><form class="pila" data-k="codigo" data-f="escCodigo"><label class="campo">Código de acceso<input class="texto" type="password" name="codigo" autocomplete="off" autocapitalize="off" spellcheck="false" required></label><button class="boton claro">Activar y pedir valoración</button></form>`
    : `<button class="boton claro" data-k="pedir" data-a="escPedirIA" ${v.pidiendo ? 'disabled' : ''}>${v.pidiendo ? 'La IA está mirando, tarda entre 10 y 60 segundos' : 'Pedir valoración a la IA'}</button>`}</section>`;
  const vistos = Object.entries(GRUPOS_IA).filter(([k]) => Number.isFinite(ia.grupos?.[k]));
  return `<section class="placa morada esc-ia" data-k="ia"><h2>Valoración de la IA</h2>${aviso}
    ${S.ajustes.puntajes ? `<div class="esc-total">${anillo([[ia.total / 100, 'var(--menta)']], 150, `<b class="num" data-cuenta>${num(ia.total, 0)}</b><span>de 100</span>`, `Puntaje total ${num(ia.total, 0)} de 100`)}</div>
      <ul class="esc-grupos">${vistos.map(([k, t]) => `<li data-k="${k}"><span>${t}</span><i class="tubo menta" style="--v:${ia.grupos[k] / 100}"></i><b class="num">${num(ia.grupos[k], 0)}</b></li>`).join('')}</ul>` : ''}
    <p>${esc(ia.resumen)}</p>
    ${ia.grasa ? `<div class="esc-grasa"><span>Grasa corporal estimada</span><b class="num">${num(ia.grasa.min, 0)} a ${num(ia.grasa.max, 0)} %</b></div>` : ''}
    <p class="tenue chico">${ia.seguro < 0.5 ? 'La foto deja ver poco: toma estas cifras con cautela.' : 'Son estimaciones a partir de tus fotos, con un margen de unos 5 puntos.'}</p>
    ${ia.respaldo ? '<p class="tenue chico">La hizo NVIDIA, la IA de respaldo. Puede puntuar distinto, así que compárala con cautela.</p>' : ''}
    ${como('La IA mira cada grupo muscular en las fotos y lo puntúa con la misma escala para todos: 50 es una persona activa que no entrena, 65 entrena con constancia, 75 es avanzado, 85 muy avanzado y 95 de élite. El total es el promedio de los grupos que se ven. La grasa es un rango a ojo y cambia con la luz y la ropa.')}</section>
    ${enfoque(ia)}`;
}

function enfoque(ia) {
  const mias = S.perfil.prioridad || [];
  if (!ia.fuerte?.length && !ia.mejorar?.length) return '';
  return `<section class="placa densa" data-k="enfoque">
    ${ia.fuerte?.length ? `<div><h2>Qué va mejor</h2><ul class="esc-fuertes">${ia.fuerte.map((k) => `<li>${icono('listo')}${GRUPOS_IA[k]}</li>`).join('')}</ul></div>` : ''}
    ${ia.mejorar?.length ? `<h2>En qué enfocarte</h2><ul class="lista">${ia.mejorar.map(({ grupo, porque }) => {
    const m = MUSCULO[grupo], ya = mias.includes(m);
    return `<li data-k="${grupo}" class="esc-mejora"><h3>${GRUPOS_IA[grupo]}</h3><p>${esc(porque)}</p>
        <button class="ficha" data-a="escPrioridad" data-x="${grupo}" aria-pressed="${ya}">${icono(ya ? 'listo' : 'meta')}${ya ? 'Ya es prioridad' : 'Darle prioridad en mi plan'}</button>
        <p class="tenue chico">Suma series de ${MUSCULOS[m].toLowerCase()} a tus entrenos.</p></li>`;
  }).join('')}</ul>` : ''}</section>`;
}

const COMO = {
  hombroCintura: 'El ancho de tu silueta en los hombros dividido por el de la parte más estrecha de la cintura, sin contar los brazos.',
  hombroCadera: 'El ancho de tu silueta en los hombros dividido por el de la parte más ancha de la cadera, sin contar los brazos.',
  cinturaCadera: 'El ancho de la cintura dividido por el de la cadera, vistos de frente. No es lo mismo que medir el contorno con cinta.',
  piernaTorso: 'De la cadera al tobillo, dividido por el trecho de los hombros a la cadera. Depende de tus huesos: casi no cambia.',
  hombros: 'El ángulo de la línea que une tus hombros frente a la horizontal. Si el teléfono quedó ladeado, también se nota aquí.',
  cadera: 'El ángulo de la línea que une los dos lados de la cadera frente a la horizontal.',
  cabeza: 'En la foto de perfil, cuánto se adelanta la oreja respecto del hombro, medido en grados desde la vertical.',
  tronco: 'En la foto de perfil, cuánto se inclina la línea de la cadera al hombro, medido en grados desde la vertical.',
};
const fila = (k, m, valor) => `<li data-k="${k}"><div class="fila"><span>${CIFRAS[k][0]}</span><b class="num">${valor}${m.ok ? ` <small>± ${cifra(margen(k, m.medida), CIFRAS[k][2])}${CIFRAS[k][3]}</small>` : ''}</b></div>${como(COMO[k])}</li>`;

function simetria(e) {
  const m = e.medida;
  const texto = ({ nombre, d }) => (Math.abs(d) < 3 ? 'Parejo' : `${num(Math.abs(d))} % más ${nombre.startsWith('Altura') ? 'arriba' : nombre.startsWith('Ancho') ? 'ancho' : 'largo'} a la ${d > 0 ? 'izquierda' : 'derecha'}`);
  return `<section class="placa esc-simetria" data-k="simetria"><h2>Simetría</h2>
    <p class="esc-grande num"><b data-cuenta>${num(m.simetria, 0)}</b> de 100 <small>± ${margen('simetria', m)}</small></p>
    <ul class="esc-lados">${(m.lados || []).map((l) => `<li data-k="${esc(l.nombre)}"><span>${esc(l.nombre)}</span><i aria-hidden="true" style="--d:${Math.max(-1, Math.min(1, l.d / 12))}"><b></b></i><span class="chico">${texto(l)}</span></li>`).join('')}</ul>
    ${como('Comparo el lado izquierdo con el derecho en la foto de frente: largos, alturas y anchos. La cifra es 100 menos la diferencia promedio en porcentaje. Pararte torcido o girado la baja.')}</section>`;
}

function proporciones(e) {
  const m = e.medida, l = ['hombroCintura', 'hombroCadera', 'cinturaCadera', 'piernaTorso'];
  return `<section class="placa densa esc-cifras" data-k="proporciones"><h2>Proporciones</h2><ul class="lista">${l.map((k) => fila(k, { ok: m[k] != null, medida: m }, m[k] == null ? 'Sin dato' : cifra(m[k], 2))).join('')}</ul>
    ${m.hombroCintura == null ? '<p class="nota">No pude separar tu silueta del fondo. Con una pared lisa y buena luz salen los anchos.</p>' : ''}</section>`;
}

function postura(e) {
  const m = e.medida;
  const lado = (v) => (Math.abs(v) <= margen('hombros', m) ? 'Parejos' : `${cifra(Math.abs(v))}° más arriba el ${v > 0 ? 'izquierdo' : 'derecho'}`);
  const adelante = (v) => (v == null ? 'Sin foto de perfil' : `${cifra(Math.abs(v))}° hacia ${v >= 0 ? 'adelante' : 'atrás'}`);
  return `<section class="placa esc-cifras" data-k="postura"><h2>Postura</h2><ul class="lista">
    ${fila('hombros', { ok: true, medida: m }, lado(m.hombros))}${fila('cadera', { ok: true, medida: m }, lado(m.cadera))}
    ${fila('cabeza', { ok: m.cabeza != null, medida: m }, adelante(m.cabeza))}${fila('tronco', { ok: m.tronco != null, medida: m }, adelante(m.tronco))}</ul>
    <p class="tenue chico">Es cómo quedaste parado en la foto. No es un diagnóstico.</p></section>`;
}

function comparacion(e, v) {
  const otros = S.escaneos.filter((x) => x.t !== e.t).sort((a, b) => b.t - a.t);
  if (!otros.length) return '<section class="placa" data-k="comparar"><h2>Comparar</h2><p class="tenue">Cuando tengas otro escaneo verás aquí qué cambió. Repítelo en unas cuatro semanas, en el mismo sitio y con la misma luz.</p></section>';
  const otro = otros.find((x) => x.t === v.otro) || otros.find((x) => x.t < e.t) || otros.at(-1);
  const [a, b] = otro.t < e.t ? [otro, e] : [e, otro];
  const filas = comparar(a, b, S.ajustes.puntajes), lado = a.fotos?.[v.lado] && b.fotos?.[v.lado] ? v.lado : 'frente';
  return `<section class="placa esc-comparar" data-k="comparar"><h2>Comparar</h2>
    <label class="campo">Con el escaneo del<select class="texto" data-c="escFecha">${otros.map((x) => `<option value="${x.t}" ${x === otro ? 'selected' : ''}>${dia(x.t)}${clave(x.t) === clave(e.t) ? `, ${fecha(x.t, { hour: '2-digit', minute: '2-digit' })}` : ''}</option>`).join('')}</select></label>
    ${a.fotos?.[lado] && b.fotos?.[lado] ? `<div class="esc-corte" data-k="corte-${a.t}-${b.t}-${lado}" style="--a:${b.medida.lineas?.aspecto || 0.75}">${imagen(b.fotos[lado], `Después, ${dia(b.t)}`)}<div>${imagen(a.fotos[lado], `Antes, ${dia(a.t)}`)}</div><i aria-hidden="true"></i></div>
      <label class="campo">Desliza para ver antes y después<input type="range" min="0" max="100" value="${v.corte}" data-e="escCorte"></label>
      <div class="fila chico"><span>Antes: ${dia(a.t)}</span><span>Después: ${dia(b.t)}</span></div>` : ''}
    <ul class="lista">${filas.map((f) => `<li data-k="${f.clave}" class="fila"><span>${f.etiqueta}<small class="num">de ${cifra(f.antes, f.dec)} a ${cifra(f.ahora, f.dec)}${f.uni}</small></span><b class="num ${f.cambio ? 'si' : 'no'}">${f.cambio ? `${signo(f.dif, f.dec)}${f.uni === ' de 100' ? '' : f.uni}` : 'Sin cambio'}</b></li>`).join('')}</ul>
    <p class="tenue chico">Lo que no supera el margen de la foto cuenta como sin cambio.</p></section>`;
}

function historial(e) {
  const nota = (x) => (S.ajustes.puntajes && x.ia ? `${num(x.ia.total, 0)} de 100` : `Simetría ${num(x.medida?.simetria ?? 0, 0)}`);
  return `<section class="placa densa" data-k="historial"><h2>Tus escaneos</h2>
    <ul class="lista">${[...S.escaneos].sort((a, b) => b.t - a.t).map((x) => `<li data-k="${x.t}"><button class="item toca" data-a="escaneo" data-x="${x.t}" ${x.t === e.t ? 'aria-current="true"' : ''}><span class="cuerpo-item"><b>${dia(x.t)}</b><span class="tenue chico">${x.t === e.t ? 'El que estás viendo' : x.peso ? `${num(x.peso)} kg` : 'Sin peso'}</span></span><span class="dato num">${nota(x)}</span></button></li>`).join('')}</ul>
    <button class="boton claro" data-a="compartir" data-x="escaneo:${e.t}">${icono('compartir')}Compartir las cifras</button>
    <button class="boton" data-a="escanear">${icono('camara')}Hacer otro escaneo</button>
    <button class="enlace rojo" data-a="escBorrar" data-x="${e.t}" data-seguro="Toca otra vez para borrar">${icono('borrar')}Borrar este escaneo y sus fotos</button></section>`;
}

const vistaDe = (t) => (ui.ver?.t === t ? ui.ver : (ui.ver = { t, lado: 'frente', lineas: true, corte: 50 }));
function resultado(t) {
  const e = S.escaneos.find((x) => x.t === t);
  if (!e?.medida) return `${cabecera('Tu escaneo', '', 'cuerpo')}<section class="placa" data-k="nada"><h2>Ese escaneo no está</h2><p>Puede que lo hayas borrado. Haz uno nuevo y aquí verás tus cifras.</p><button class="boton" data-a="escanear">${icono('camara')}Hacer un escaneo</button></section>`;
  const v = vistaDe(t);
  return `${cabecera('Tu escaneo', dia(e.t), 'cuerpo')}${visor(e, v)}${valoracion(e, v)}${simetria(e)}${proporciones(e)}${postura(e)}${comparacion(e, v)}${historial(e)}`;
}

/* ---------- Pedir la valoración después ---------- */
async function valorar() {
  const v = ui.ver, e = S.escaneos.find((x) => x.t === v.t);
  if (!e || v.pidiendo || !adulto()) return;
  v.pidiendo = true; e.iaAviso = ''; pintar();
  try {
    const fotos = {};
    for (const lado of VISTAS) {
      const g = e.fotos?.[lado] && await leerGuardada(e.fotos[lado]);
      if (!g) continue;
      const { lienzo } = await reducir(new Blob([g.bytes], { type: g.mime }), 1600), c = escalar(lienzo);
      fotos[lado] = { lienzo, lectura: await leerFoto(c) };
    }
    if (!Object.keys(fotos).length) throw new Error('Las fotos de este escaneo ya no están en el teléfono.');
    await pedirIA(e, fotos);
  } catch (err) { e.iaAviso = enClaro(err); guardar(); }
  v.pidiendo = false; liberar(); pintar();
}

document.addEventListener('visibilitychange', () => {
  if (!$('#vista .esc-camara')) return;
  if (document.hidden) apagar(); else pintar();
});

registrar({
  vistas: {
    escaneo: {
      menu: false, lugar: 'cuerpo',
      html: (datos) => {
        const cerrado = puerta();
        if (cerrado) return cerrado;
        if (datos?.t) return resultado(datos.t);
        const f = (ui.esc ??= nuevo());
        return f.fase === 'intro' ? intro(f) : f.fase === 'proceso' ? proceso(f) : camara(f);
      },
      al: (datos) => {
        const f = ui.esc;
        if (datos?.t || !f || !adulto()) { apagar(); return cargarFotos(); }
        if (f.fase !== 'camara' && f.fase !== 'repaso') return apagar();
        if (f.fase !== 'camara') return;
        if (!flujo && !f.pidiendo && !f.falla) encender(f);
        const v = $('#vista #esc-video');
        if (v && flujo && v.srcObject !== flujo) { v.muted = true; v.srcObject = flujo; v.play().catch(() => {}); }
        if (flujo && !lazoId) lazoId = requestAnimationFrame(lazo);
      },
    },
  },
  acciones: {
    escanear: () => { apagar(); olvidarFotos(); ui.esc = null; ir('escaneo'); },
    escaneo: (t) => { apagar(); olvidarFotos(); ui.esc = null; ir('escaneo', { t: Number(t) }); },
    escSalir: () => { apagar(); liberar(); const f = ui.esc; olvidarFotos(); Object.assign(f, { fase: 'intro', vista: 'frente', fotos: {}, actual: null, listo: false, falla: '' }); pintar(); },
    escVoz: () => { ui.esc.voz = !ui.esc.voz; if (!ui.esc.voz) window.speechSynthesis?.cancel(); pintar(); },
    escGirar: () => { const f = ui.esc; apagar(); f.cara = f.cara === 'user' ? 'environment' : 'user'; f.falla = ''; f.guia = ''; voltear('#esc-giro', pintar, 'Y', 1); },
    escReintentar: () => {
      const f = ui.esc;
      // El iPhone no vuelve a preguntar hasta recargar la página. Si ya hay fotos tomadas no se recarga, para no perderlas
      if (f.falla !== 'otra' && !esAndroid && !Object.keys(f.fotos).length) {
        try { sessionStorage.setItem('palanca.escaneo', f.modo); } catch { /* solo se pierde la forma de medir */ }
        return location.replace('./?ir=escaneo');
      }
      f.falla = ''; pintar();
    },
    escTemporizador: () => {
      const f = ui.esc;
      prepararSonido(); f.tomando = false;
      f.temporizador = f.temporizador ? 0 : performance.now() + 10000; f.cuenta = ''; desde = 0; f.guia = '';
      decir(f, f.temporizador ? 'Ponte en tu sitio' : 'Cuenta cancelada', f.temporizador ? 'reloj' : 'cancelada'); pintar();
    },
    escGaleria: async () => {
      const f = ui.esc;
      f.temporizador = 0; f.cuenta = ''; f.tomando = true;
      const [archivo] = await elegirFotos();
      if (archivo && f === ui.esc) return aceptar(f, archivo);
      f.tomando = false; pintar();
    },
    escSaltar: () => { const f = ui.esc; soltar(f.fotos[f.vista]); delete f.fotos[f.vista]; sigue(f); },
    escRepetir: () => { const f = ui.esc; soltar(f.actual); aCamara(f, f.vista, -1); },
    escUsar: () => { const f = ui.esc; if (!f.actual || f.actual.mirando || !f.actual.sirve) return; soltar(f.fotos[f.vista]); f.fotos[f.vista] = f.actual; sigue(f); },
    escProcesar: () => procesar(ui.esc),
    escFrente: () => { const f = ui.esc; Object.assign(f, { fase: 'camara', vista: 'frente', actual: null, guia: '', falla: '' }); f.listo = false; cargar().then(() => { f.listo = true; modoVideo(); }, () => { f.sinGuia = true; }); pintar(); },
    escLado: (lado) => { const v = ui.ver, antes = VISTAS.indexOf(v.lado); if (lado === v.lado) return; voltear('#esc-giro', () => { v.lado = lado; pintar(); }, 'Y', VISTAS.indexOf(lado) > antes ? 1 : -1); },
    escLineas: () => { ui.ver.lineas = !ui.ver.lineas; pintar(); },
    escPrioridad: (grupo) => {
      const m = MUSCULO[grupo], l = (S.perfil.prioridad ||= []), i = l.indexOf(m), nombre = MUSCULOS[m].toLowerCase();
      if (i < 0 && l.length >= 3) return avisar('Ya tienes 3 prioridades. Quita una para sumar otra.', { boton: 'Abrir perfil', al: () => ir('ajustes') });
      if (i < 0) l.push(m); else l.splice(i, 1);
      guardar(); pintar(); avisar(i < 0 ? `Tu plan ahora le da prioridad a ${nombre}.` : `Quitaste la prioridad de ${nombre}.`);
    },
    escPedirIA: () => { if (hayIA()) return valorar(); ui.ver.pideCodigo = true; pintar(); },
    escBorrar: async (t) => {
      const i = S.escaneos.findIndex((x) => x.t === Number(t));
      if (i < 0) return;
      const [e] = S.escaneos.splice(i, 1);
      guardar();
      for (const id of Object.values(e.fotos || {})) { delete URLS[id]; await borrarFoto(id).catch(() => {}); }
      avisar('Borraste el escaneo y sus fotos.');
      if (S.escaneos.length) ir('escaneo', { t: S.escaneos.at(-1).t }, 'dentro'); else ir('cuerpo');
    },
  },
  formularios: {
    escNacimiento: (d, form) => {
      const y = Number(d.get('nacimiento'));
      if (!Number.isInteger(y) || y < 1920 || y > new Date().getFullYear()) { form.elements.nacimiento.focus(); return avisar('Escribe un año de cuatro cifras, desde 1920.'); }
      S.perfil.nacimiento = y; guardar(); pintar();
    },
    escIniciar: async () => {
      const f = ui.esc, altura = Number(f.altura.replace(',', '.')), peso = Number(f.peso.replace(',', '.'));
      const falta = (texto) => { f.error = texto; pintar(); };
      if (f.probando || !adulto()) return;
      if (!(altura >= 100 && altura <= 230)) return falta('Escribe tu estatura en centímetros, entre 100 y 230.');
      if (!(peso >= 30 && peso <= 300)) return falta('Escribe tu peso en kilos, entre 30 y 300.');
      if (f.modo === 'ia' && !hayIA() && !f.codigo.trim()) return falta('Para la valoración de la IA escribe un código de acceso, o elige medir solo en el teléfono.');
      // Sonido y voz se preparan dentro del toque, como pide iOS
      prepararSonido(); if (f.voz) hablar('Vamos', true);
      if (f.modo === 'ia' && !hayIA()) {
        S.codigo = f.codigo.trim(); f.probando = true; f.error = ''; pintar();
        try { await api('estado'); guardar(); } catch (e) { S.codigo = ''; f.probando = false; return falta(e.message); }
        f.probando = false;
      }
      S.perfil.altura = altura;
      const t = Date.now(), antes = S.peso.findLast((p) => clave(p.t) === clave(t));
      if (antes?.kg !== peso) { if (antes) S.peso.splice(S.peso.indexOf(antes), 1); S.peso.push({ t, kg: peso }); }
      guardar();
      Object.assign(f, { fase: 'camara', vista: 'frente', error: '', falla: '', sinGuia: false, listo: false, guia: '', codigo: '' });
      cargar().then(() => { f.listo = true; bajado = true; modoVideo(); }, () => { f.sinGuia = true; });
      pintar(); scrollTo(0, 0);
    },
    escCodigo: async (d) => {
      const v = ui.ver;
      S.codigo = String(d.get('codigo') || '').trim();
      try { await api('estado'); } catch (e) { S.codigo = ''; guardar(); return avisar(e.message); }
      guardar(); v.pideCodigo = false; valorar();
    },
  },
  cambios: {
    escModo: (valor) => { ui.esc.modo = valor; ui.esc.error = ''; pintar(); },
    escFecha: (valor) => voltear('#vista [data-k="comparar"]', () => { ui.ver.otro = Number(valor); pintar(); }, 'X'),
  },
  entradas: {
    escDato: (valor, el) => { ui.esc[el.name] = valor; },
    escCorte: (valor, el) => { ui.ver.corte = Number(valor); el.closest('.placa').querySelector('.esc-corte')?.style.setProperty('--c', `${valor}%`); },
  },
});
