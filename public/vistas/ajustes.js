// Perfil y ajustes: nueve grupos, cada uno en su hoja, para no hacer una lista infinita. Copias, importación y notificaciones viven aquí.
import { S, ui, registrar, cabecera, pintar, guardar, poner, avisar, ir, abrir, volver, entregar, api, esc, num, plural, fecha, hayIA, avisoIA } from '../nucleo/nucleo.js';
import { icono, figuraEj } from '../nucleo/dibujos.js';
import { EJ, EQUIPO, FAMILIAS, LUGARES, MUSCULOS, ZONAS } from '../datos/datos.js';
import { clave, estadoInicial } from '../logica/logica.js';
import { BASE, MODOS, PLANES, ponerModo, ponerPlan } from '../logica/plan.js';
import { exportarCSV, importar } from '../logica/importar.js';
import { leerMFP, nuevoDeMFP, textosDe } from '../logica/mfp.js';
import { crearICS, NOMBRES_DIA } from '../logica/recordatorio.js';
import * as A from '../nucleo/avisos.js';
import * as C from '../nucleo/cuenta.js';

const ANIO = new Date().getFullYear(), EDAD_MINIMA = 14, MAXIMO = 3, LETRAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const HABILIDADES = Object.keys(FAMILIAS).filter((f) => FAMILIAS[f].habilidad);
const OBJETIVOS = {
  fuerza: ['Fuerza', '4 series y 2 min 30 s de descanso. Subes de escalón cuando completas el rango.'],
  musculo: ['Músculo', '4 series y 90 s de descanso. En el gimnasio suma hasta 3 complementos.'],
  habilidades: ['Habilidades', 'Tus habilidades meta con 5 series. El resto del entreno, con 3.'],
};
const EXPERIENCIA = ['Empiezo', 'Unos meses', 'Más de un año', 'Más de tres años'];
const DURACIONES = [[0, 'Sin límite'], [30, '30 min'], [45, '45 min'], [60, '60 min']];
const AVISO_PLAN = 'Listo. Tu plan se rehízo con este cambio.';
const ERROR_COPIA = 'Ese archivo no es una copia de Palanca. Elige el JSON que descargaste desde Perfil y ajustes.';

const p = () => S.perfil || {};
// La cabecera de base con una clase propia: así el título se parte antes del disco de la escena
const cabeceraAjustes = (titulo, sub, atras) => cabecera(titulo, sub, atras).replace('<header class="cabecera', '<header class="cabecera aj-cabecera');
const ficha = (acc, x, texto, activo, extra = '') => `<button type="button" class="ficha" data-a="${acc}" data-x="${x}" aria-pressed="${activo}" ${extra}>${texto}</button>`;
const eleccion = (acc, x, titulo, frase, activo) => `<button type="button" class="eleccion toca" data-a="${acc}" data-x="${x}" aria-pressed="${activo}"><span><b>${titulo}</b><span class="tenue chico">${frase}</span></span><i class="marca">${icono('listo')}</i></button>`;
const interruptor = (k, titulo, ayuda) => `<label class="interruptor"><span>${titulo}<small>${ayuda}</small></span><input type="checkbox" data-c="ajInterruptor" data-opcion="${k}" ${S.ajustes[k] ? 'checked' : ''}><i></i></label>`;
// Agrega o quita un valor. Devuelve false si la lista ya tiene el máximo
const alternar = (lista, valor, tope = Infinity) => { const i = lista.indexOf(valor); if (i >= 0) lista.splice(i, 1); else if (lista.length < tope) lista.push(valor); else return false; return true; };
// Cualquier cambio del plan se guarda y avisa que el plan se rehízo
const cambiarPlan = (cambio) => { if (cambio() === false) return; guardar(); pintar(); avisar(AVISO_PLAN); };
// El equipo del plan es el del lugar principal; si cambia el principal, se copia
const sincronizar = () => { S.perfil.equipo = [...S.perfil.lugares[S.perfil.lugar]]; };
const resumenPlan = () => `${OBJETIVOS[p().objetivo]?.[0] || 'Sin objetivo'}, ${plural(p().dias || 0, 'día', 'días')} por semana${p().duracion ? `, ${p().duracion} minutos` : ', sin límite de tiempo'}`;

// Los días y la hora del entreno sirven para las notificaciones y para el calendario; no pasan al perfil
const rec = () => A.preferencias().entreno;

// Abre el selector de archivos del teléfono. Tiene que venir de un toque
function elegirArchivo(tipo, cuando) {
  const i = Object.assign(document.createElement('input'), { type: 'file', accept: tipo });
  i.addEventListener('change', () => { if (i.files[0]) cuando(i.files[0]); });
  i.click();
}

/* ---------- Grupos ---------- */
function datos() {
  const pf = p();
  return `<label class="campo" for="aj-nombre">Nombre<input class="texto" id="aj-nombre" name="nombre" value="${esc(pf.nombre)}" maxlength="30" autocomplete="given-name" data-c="ajNombre"><small>Te saludo con él. Se queda en tu teléfono.</small></label>
    <div class="campo" role="group" aria-labelledby="aj-sexo-t"><span id="aj-sexo-t">Sexo</span><div class="opciones">${ficha('ajSexo', 'h', 'Hombre', pf.sexo !== 'm')}${ficha('ajSexo', 'm', 'Mujer', pf.sexo === 'm')}</div><small>Los puntajes y el gasto de energía en reposo lo usan.</small></div>
    <label class="campo" for="aj-nacimiento">Año de nacimiento<input class="texto" id="aj-nacimiento" name="nacimiento" inputmode="numeric" maxlength="4" value="${pf.nacimiento || ''}" data-c="ajNacimiento"><small>Sirve para el gasto de energía en reposo. El coach lo usa solo si compartes tus medidas.</small></label>
    <label class="campo" for="aj-altura">Estatura en centímetros<input class="texto" id="aj-altura" name="altura" inputmode="decimal" maxlength="5" value="${pf.altura ? num(pf.altura) : ''}" data-c="ajAltura"><small>Sirve para el gasto de energía en reposo y para la grasa con cinta.</small></label>`;
}

function plan() {
  const pf = p(), gym = pf.modo === 'gym', lugar = gym ? 'gimnasio' : ui.ajLugar || pf.lugar, claves = Object.keys(LUGARES), equipo = pf.lugares?.[lugar] || [], molestias = pf.molestias || [], prioridad = pf.prioridad || [], metas = pf.metas || [];
  const meta = (f) => {
    const F = FAMILIAS[f], elegida = metas.includes(f), base = BASE[f], falta = base && (S.niveles[base[0]] ?? 0) < base[1];
    const texto = falta ? `Entra al plan cuando llegues a ${EJ[FAMILIAS[base[0]].pasos[base[1]][0]].nombre}.` : 'Entra al plan con tu paso actual.';
    return `<li><button type="button" class="item toca" data-a="ajMeta" data-x="${f}" aria-pressed="${elegida}" ${!elegida && metas.length >= MAXIMO ? 'disabled' : ''}>${figuraEj(EJ[F.pasos.at(-1)[0]])}<span class="cuerpo-item"><b>${F.nombre}</b><span class="tenue chico">${texto}</span></span>${icono(elegida ? 'listo' : 'mas')}</button></li>`;
  };
  return `<h3>Modo</h3><div class="segmentos" style="--n:2;--i:${pf.modo === 'gym' ? 1 : 0}" role="group" aria-label="Modo de entreno">${Object.entries(MODOS).map(([k, t]) => `<button type="button" data-a="ajModo" data-x="${k}" aria-pressed="${pf.modo === k}">${t}</button>`).join('')}</div>
    <h3>Objetivo</h3><div class="pila" role="group" aria-label="Objetivo">${Object.entries(OBJETIVOS).map(([k, [t, f]]) => eleccion('ajObjetivo', k, t, f, pf.objetivo === k)).join('')}</div>
    <h3>Plan de la semana</h3><div class="pila" role="group" aria-label="Plan de la semana">${Object.entries(PLANES).map(([k, [t, f]]) => eleccion('ajEnfoque', k, t, f, (pf.enfoque || 'fuerza') === k)).join('')}</div>
    <h3>Días por semana</h3><div class="segmentos" style="--n:5;--i:${(pf.dias || 3) - 2}" role="group" aria-label="Días por semana">${[2, 3, 4, 5, 6].map((n) => `<button type="button" data-a="ajDias" data-x="${n}" aria-pressed="${pf.dias === n}">${n}</button>`).join('')}</div>
    <h3>Duración</h3><div class="segmentos" style="--n:4;--i:${Math.max(0, DURACIONES.findIndex(([m]) => m === pf.duracion))}" role="group" aria-label="Duración del entreno">${DURACIONES.map(([m, t]) => `<button type="button" data-a="ajDuracion" data-x="${m}" aria-pressed="${pf.duracion === m}">${t}</button>`).join('')}</div>
    <h3>Experiencia</h3><div class="segmentos" style="--n:4;--i:${pf.experiencia || 0}" role="group" aria-label="Experiencia">${EXPERIENCIA.map((t, i) => `<button type="button" data-a="ajExperiencia" data-x="${i}" aria-pressed="${pf.experiencia === i}">${t}</button>`).join('')}</div>
    <p class="tenue chico">${pf.experiencia === 0 ? 'Empiezas con 3 series por ejercicio y subes con calma.' : 'El plan usa las series de tu objetivo.'}</p>
    <h3>${gym ? 'Qué hay en tu gimnasio' : 'Lugares y equipo'}</h3>${gym ? '' : `<div class="segmentos" style="--n:3;--i:${claves.indexOf(lugar)}" role="group" aria-label="Lugar que editas">${claves.map((k) => `<button type="button" data-a="ajLugarVer" data-x="${k}" aria-pressed="${k === lugar}">${LUGARES[k]}</button>`).join('')}</div>`}
    <div class="opciones" role="group" aria-label="Equipo en ${LUGARES[lugar].toLowerCase()}">${Object.entries(EQUIPO).map(([k, t]) => ficha('ajEquipo', k, t, equipo.includes(k))).join('')}</div>
    ${gym ? '' : ficha('ajPrincipal', lugar, pf.lugar === lugar ? 'Es donde más entreno' : 'Marcar como donde más entreno', pf.lugar === lugar)}
    <h3>Molestias</h3><p class="tenue chico">Quito del entreno los ejercicios que cargan la zona marcada.</p>
    <div class="opciones" role="group" aria-label="Zonas con molestia">${Object.entries(ZONAS).map(([k, t]) => ficha('ajZona', k, t, molestias.includes(k))).join('')}</div>
    <h3>Músculos que priorizas</h3><p class="tenue chico">${prioridad.length} de ${MAXIMO} elegidos.</p>
    <div class="opciones" role="group" aria-label="Músculos con prioridad">${Object.entries(MUSCULOS).map(([k, t]) => ficha('ajMusculo', k, t, prioridad.includes(k), !prioridad.includes(k) && prioridad.length >= MAXIMO ? 'disabled' : '')).join('')}</div>
    <h3>Habilidades meta</h3><p class="tenue chico">${metas.length} de ${MAXIMO} elegidas.</p><ul class="lista">${HABILIDADES.map(meta).join('')}</ul>`;
}

function entreno() {
  return `<div class="pila">${interruptor('sonido', 'Sonido', 'Pitidos durante el entreno.')}${interruptor('voz', 'Voz', 'La app dice en voz alta los avisos del entreno.')}${interruptor('rpe', 'Esfuerzo', 'Pregunta cuánto te costó cada serie.')}${interruptor('puntajes', 'Mostrar puntajes', 'Puntos de fuerza de 0 a 100 en Niveles y Cuerpo.')}</div>`;
}

function movimiento() {
  const suave = S.ajustes.movimiento === 'suave';
  return `<p>Completo tiene giros 3D al cambiar de pantalla y al abrir hojas. Suave los quita y deja fundidos cortos.</p>
    <div class="segmentos" style="--n:2;--i:${suave ? 1 : 0}" role="group" aria-label="Movimiento">
      <button type="button" data-a="ajMovimiento" data-x="completo" aria-pressed="${!suave}">Completo</button>
      <button type="button" data-a="ajMovimiento" data-x="suave" aria-pressed="${suave}">Suave</button></div>
    <p class="tenue chico">Si tu teléfono ya pide menos movimiento, la app lo respeta aunque elijas Completo.</p>`;
}

const TEMAS = { auto: 'Auto', claro: 'Claro', oscuro: 'Oscuro', negro: 'Dark plus' };
function tema() {
  const t = window.palancaTema.leer(), ks = Object.keys(TEMAS);
  return `<p>Auto sigue el modo de tu iPhone. Dark plus es negro puro con detalles morados.</p>
    <div class="segmentos" style="--n:4;--i:${ks.indexOf(t)}" role="group" aria-label="Apariencia">${ks.map((k) => `<button type="button" data-a="ajTema" data-x="${k}" aria-pressed="${k === t}">${TEMAS[k]}</button>`).join('')}</div>`;
}

function coach() {
  let bloque;
  if (ui.ajCoachOcupado) bloque = '<p class="nota" role="status">Comprobando el código.</p>';
  else if (!S.codigo && hayIA()) bloque = '<p class="nota" role="status">El coach responde con tu cuenta de Google.</p>';
  else if (S.codigo) bloque = '<p class="nota" role="status">El coach responde en este teléfono.</p><button type="button" class="enlace rojo" data-a="ajCoachQuitar" data-seguro="Toca otra vez para quitar el código">Quitar el código</button>';
  else bloque = `${avisoIA()}<details class="pila"><summary>Ya tengo un código de acceso</summary><form class="pila" data-f="ajCoach"><label class="campo" for="aj-codigo">Código de acceso<input class="texto" id="aj-codigo" name="codigo" type="password" autocomplete="off" autocapitalize="none" spellcheck="false"><small>Se guarda en este teléfono.</small></label><button class="boton claro">Activar coach</button></form></details>`;
  return `${bloque}<h3>Compartir</h3><div class="pila">${interruptor('compartir', 'El coach puede ver mis medidas y mi comida', 'Estatura, edad, peso, cintura y último escaneo.')}</div>`;
}

const avisoSwitch = (k, titulo, ayuda, activo) => `<label class="interruptor"><span>${titulo}<small>${ayuda}</small></span><input type="checkbox" data-c="ajAviso" data-opcion="${k}" ${activo ? 'checked' : ''}><i></i></label>`;
const nota = (t, rol = 'status') => `<p class="nota" role="${rol}">${t}</p>`;
const INSISTENCIA = {
  tranquilo: ['Tranquilo', 'Como mucho un aviso de entreno al día.'],
  firme: ['Firme', 'Hasta dos al día.'],
  sin: ['Sin excusas', 'Hasta cuatro: a tu hora, 2 horas después y, si ese día pierdes la racha, a las 20:00 y a las 21:30.'],
};
const ejemplo = (v) => (v ? `<p class="nota"><span class="tenue chico">Así te va a llegar:</span><br><b>${esc(v.titulo)}</b><br>${esc(v.cuerpo)}</p>` : '');

// El estado de las notificaciones en este teléfono y lo que se puede hacer desde él
function estadoNotificaciones() {
  const av = ui.ajAv || {}, falta = A.impedimento();
  if (falta === 'instalar') return nota('En iPhone las notificaciones solo funcionan con la app instalada. En Safari toca Compartir, luego «Agregar a inicio», y abre Palanca desde ese icono.');
  if (falta === 'soporte') return nota('Este navegador no permite notificaciones. En iPhone hace falta iOS 16.4 o más reciente.');
  if (falta === 'codigo') return `${nota('Para enviarlas hace falta el código del coach.')}<button type="button" class="boton" data-a="ajGrupo" data-x="coach">Escribir el código</button>`;
  if (falta === 'cuenta') return `${nota('Para enviarlas hace falta que entres con Google.')}<button type="button" class="boton" data-a="ajGrupo" data-x="cuenta">Entrar con Google</button>`;
  if (falta === 'negado') return nota('El permiso está apagado. En tu iPhone abre Ajustes, Notificaciones, Palanca, y activa «Permitir notificaciones». Luego vuelve aquí.', 'alert');
  if (av.error) return `${nota(esc(av.error), 'alert')}<button type="button" class="boton" data-a="ajAvisosReintentar">Intentar otra vez</button>${A.activas() ? '<button type="button" class="enlace rojo" data-a="ajAvisosQuitar">Desactivar</button>' : ''}`;
  if (!av.listo || av.ocupado) return nota(av.ocupado || 'Revisando las notificaciones.');
  if (!A.activas()) return `<p class="tenue">Te avisan del entreno, de la racha en riesgo y, si quieres, de anotar la comida.</p>${ejemplo(av.vista)}<button type="button" class="boton" data-a="ajAvisosActivar">Activar notificaciones</button>`;
  const pr = A.preferencias();
  const n = Object.keys(INSISTENCIA);
  return `${nota('Notificaciones activas en este teléfono.')}
    ${ejemplo(av.vista)}
    <h3>Insistencia</h3><div class="segmentos" style="--n:3;--i:${n.indexOf(pr.nivel)}" role="group" aria-label="Insistencia">${n.map((k) => `<button type="button" data-a="ajNivel" data-x="${k}" aria-pressed="${pr.nivel === k}">${INSISTENCIA[k][0]}</button>`).join('')}</div>
    <p class="tenue chico">${INSISTENCIA[pr.nivel][1]} Entre las 22:00 y las 7:00 no llega nada.</p>
    <div class="pila">${avisoSwitch('entreno', 'Entreno', 'Los días y la hora de abajo, si aún no has entrenado.', pr.entreno.on)}${avisoSwitch('racha', 'Racha', 'El último día antes de perderla, tus hitos y un aviso si se rompe.', pr.racha.on)}${avisoSwitch('comida', 'Comida', 'Solo si no has registrado nada ese día.', pr.comida.on)}</div>
    ${pr.comida.on ? `<label class="campo" for="aj-hora-comida">Hora del aviso de comida<input class="texto" id="aj-hora-comida" type="time" value="${pr.comida.hora}" data-c="ajHoraComida"></label>` : ''}
    <button type="button" class="boton claro" data-a="ajAvisosProbar">Enviar una de prueba</button>
    <button type="button" class="enlace rojo" data-a="ajAvisosQuitar">Desactivar</button>`;
}

function notificaciones() {
  const r = rec();
  return `${estadoNotificaciones()}
    <h3 id="aj-dias-rec">Días y hora del entreno</h3>
    <div class="aj-dias" role="group" aria-labelledby="aj-dias-rec">${NOMBRES_DIA.map((n, i) => `<button type="button" class="ficha" data-a="ajDiaRec" data-x="${i}" aria-pressed="${r.dias.includes(i)}" aria-label="${n}">${LETRAS[i]}</button>`).join('')}</div>
    <label class="campo" for="aj-hora">Hora<input class="texto" id="aj-hora" type="time" value="${r.hora}" data-c="ajHora"></label>
    <h3>Calendario</h3><p class="tenue">Otra opción: descarga un calendario con esos días y esa hora. Se repite cada semana.</p>
    <button type="button" class="boton claro" data-a="ajRecordatorio">Descargar recordatorio</button>
    <p class="tenue chico">Ábrelo en tu teléfono para agregarlo al calendario.</p>`;
}

// Pide la clave antes de que toques «Activar»: en iPhone el permiso no admite esperas después del toque
async function prepararAvisos() {
  ui.ajAv = {};
  if (A.impedimento()) return pintar();
  try { ui.ajAv = { ...(await A.preparar()), listo: true }; A.sincronizar(); } catch (e) { ui.ajAv = { error: e.message }; }
  pintar();
}

// Una acción de las notificaciones: muestra qué está haciendo y deja el error a la vista
async function conAvisos(ocupado, hacer) {
  const av = ui.ajAv;
  if (!av || av.ocupado) return;
  av.ocupado = ocupado; pintar();
  try { await hacer(av); } catch (e) { avisar(e.message || 'No pude con las notificaciones. Intenta otra vez.'); }
  av.ocupado = ''; pintar();
}

function copia() {
  const n = S.sesiones.length;
  return `<h3>Guardar</h3><p class="tenue">Copia tus entrenos, pesos, medidas, notas y fotos a un archivo. Guárdalo fuera del teléfono.</p>
    <button type="button" class="boton" data-a="ajCopiar">Descargar copia</button>
    <h3>Restaurar</h3><p class="tenue">Elige una copia que descargaste antes. Lo que hay ahora en el teléfono se reemplaza, después de que confirmes.</p>
    <button type="button" class="boton claro" data-a="ajElegirCopia">Restaurar una copia</button>
    <p class="tenue chico">La copia no lleva el código del coach.</p>
    <h3>Entrenos de Hevy o Strong</h3><p class="tenue">Elige el CSV que exporta la otra app. Antes de guardar verás qué entra.</p>
    <button type="button" class="boton claro" data-a="ajImportar">Importar un CSV</button>
    <h3>Comidas y peso de MyFitnessPal</h3><p class="tenue">Elige el archivo que te manda al correo. Antes de guardar verás qué entra.</p>
    <button type="button" class="boton claro" data-a="ajMFP">Traer de MyFitnessPal</button>
    <h3>Exportar entrenos</h3><p class="tenue">${n ? `${plural(n, 'entreno', 'entrenos')} listos para un CSV con una fila por serie.` : 'Todavía no hay entrenos para exportar.'}</p>
    <button type="button" class="boton claro" data-a="ajCsv">Exportar CSV</button>
    <h3>Borrar todo</h3><p class="tenue">Borra entrenos, perfil, pesos, medidas, notas y fotos de este teléfono. No hay vuelta atrás.</p>
    <button type="button" class="boton rojo" data-a="ajBorrar" data-seguro="Toca otra vez para borrar todo">Borrar todo</button>`;
}

function privacidad() {
  return `<h3>Se queda en este teléfono</h3><p>Tu perfil, entrenos, pesos, medidas, notas y fotos. Sin internet la app sigue funcionando.</p>
    <h3>Sale del teléfono</h3><p>Solo lo que preguntas al coach y las fotos que eliges analizar. Pasa por el servidor de Palanca y llega a la IA que tenga configurada: Gemini (Google), Claude (Anthropic) o NVIDIA. Las fotos del escaneo salen con la cara tapada.</p>
    <h3>Notificaciones</h3><p>Si las activas, el servidor de Palanca guarda los días y horas que eliges, tu zona horaria, la fecha de tu última actividad y de tu última comida, los días de racha y las fechas de pausa. Nada de nombre, medidas ni fotos.</p>
    ${C.cuenta().disponible ? '<h3>Copia en la nube</h3><p>Si entras con Google, el servidor de Palanca guarda tu correo y las últimas 5 copias de tu perfil, entrenos, pesos, medidas, comidas, notas y chat. Las fotos y el código no viajan. Cada cuenta ve solo lo suyo; quien administra el servidor podría acceder a lo guardado. La borras desde Cuenta.</p>' : ''}
    <p class="nota">Sin código de coach ni sesión, nada sale del teléfono hacia la IA.</p>
    <h3>Nivel gratuito de Gemini</h3><p>Google puede usar lo que se envía para mejorar sus productos, y puede haber revisión humana. No envíes datos sensibles ni personales.</p>
    <p class="legales tenue chico"><a href="privacidad.html">Política de privacidad</a><a href="terminos.html">Términos de uso</a></p>`;
}

function acerca() {
  return `<h3>Palanca 2.0.0</h3><p>Entrenador de calistenia y gym para iPhone, en español. Todo corre en el teléfono y el servidor solo sirve para la IA.</p>
    <a class="boton claro" href="https://github.com/dajaramilc/palanca" target="_blank" rel="noopener">Código en GitHub</a>
    <h3>Créditos y licencias</h3><p class="chico">Código con licencia MIT. Tipografía Archivo, con licencia SIL Open Font License 1.1. Puntos del cuerpo con MediaPipe y el modelo BlazePose, con licencia Apache 2.0. Detalles en THIRD_PARTY.md.</p>`;
}

// Cuenta de Google: solo aparece si esta copia la tiene configurada
function grupoCuenta() {
  const c = C.cuenta();
  if (!c.sesion) return `<p class="tenue">Entra con Google y tus datos se copian solos. Sin cuenta, la app funciona igual.</p><div class="pila">${C.bloqueEntrar()}</div>`;
  if (c.ajena) return C.bloqueAjena();
  const v = ui.ajVersiones;
  return `<p class="nota" role="status">Entraste como <b>${esc(c.correo)}</b>.</p>
    <p class="tenue">${C.ultimaCopia()} Las fotos y el código no se copian.</p>
    <button type="button" class="boton" data-a="cuentaCopiar">Copiar ahora</button>
    <h3>Versiones anteriores</h3>${!v ? '<p class="tenue" role="status">Buscando las versiones.</p>' : v.error ? `<p class="nota" role="alert">${esc(v.error)}</p>` : v.lista.length ? `<ul class="lista">${v.lista.map(C.filaVersion).join('')}</ul>` : '<p class="tenue">Todavía no hay ninguna.</p>'}
    ${C.hayAnterior() ? '<button type="button" class="boton claro" data-a="cuentaDeshacer">Deshacer la última descarga</button>' : ''}
    <button type="button" class="enlace" data-a="cuentaSalir">Cerrar sesión</button>
    <button type="button" class="enlace rojo" data-a="cuentaBorrarNube" data-seguro="Toca otra vez para borrar la copia">Borrar la copia de la nube</button>
    <button type="button" class="enlace rojo" data-a="cuentaEliminar" data-seguro="Toca otra vez para eliminarla">Eliminar mi cuenta</button>
    <p class="tenue chico">Eliminarla borra del servidor tu correo, tus copias y tus notificaciones. Lo de este teléfono se queda.</p>`;
}

async function prepararCuenta() {
  ui.ajVersiones = null;
  if (C.cuenta().sesion) {
    try { ui.ajVersiones = { lista: await C.versiones() }; } catch (e) { ui.ajVersiones = { error: e.message }; }
  }
  pintar();
}

const GRUPOS = {
  datos: ['Datos personales', () => `${p().nombre || 'Sin nombre'}, ${p().sexo === 'm' ? 'mujer' : 'hombre'}`, datos],
  plan: ['Plan', resumenPlan, plan],
  entreno: ['Entreno', () => 'Sonido, voz, esfuerzo y puntajes', entreno],
  tema: ['Apariencia', () => TEMAS[window.palancaTema.leer()], tema],
  movimiento: ['Movimiento', () => (S.ajustes.movimiento === 'suave' ? 'Suave, sin giros' : 'Completo'), movimiento],
  coach: ['Coach', () => (hayIA() ? 'Activo en este teléfono' : 'Sin activar'), coach],
  cuenta: ['Cuenta', () => (C.cuenta().sesion ? C.cuenta().correo || 'Sesión abierta' : 'Sin entrar'), grupoCuenta],
  avisos: ['Notificaciones', () => (A.activas() ? 'Activas en este teléfono' : 'Sin activar'), notificaciones],
  copia: ['Tus datos', () => plural(S.sesiones.length, 'entreno guardado', 'entrenos guardados'), copia],
  privacidad: ['Privacidad', () => 'Qué se queda aquí y qué sale', privacidad],
  acerca: ['Acerca de', () => 'Versión 2.0.0', acerca],
};
const fila = (k) => `<li><button type="button" class="item toca" data-a="ajGrupo" data-x="${k}"><span class="cuerpo-item"><b>${GRUPOS[k][0]}</b><span class="tenue chico">${esc(GRUPOS[k][1]())}</span></span>${icono('sigue')}</button></li>`;
const bloque = (titulo, claves, k) => `<section class="placa" data-k="${k}"><h2>${titulo}</h2><ul class="lista">${claves.map(fila).join('')}</ul></section>`;

/* ---------- Copias ---------- */
// La copia no lleva el código del coach: es una contraseña y viaja en un archivo que la persona puede compartir
async function descargarCopia() {
  try {
    const datos = { ...S };
    delete datos.codigo;
    datos.fotos = (await window.palancaFotos?.exportar?.()) ?? [];
    const archivo = new File([JSON.stringify(datos)], `palanca-copia-${clave(Date.now())}.json`, { type: 'application/json' });
    await entregar(archivo, 'Copia de Palanca');
  } catch { avisar('No pude preparar la copia. Intenta otra vez.'); }
}

// Lee la copia y pide confirmación con lo que trae. Nada cambia antes de confirmar
async function leerCopia(archivo) {
  let c = null;
  try { c = JSON.parse(await archivo.text()); } catch { /* lo cubre la revisión de abajo */ }
  if (!c || typeof c !== 'object' || Array.isArray(c) || !Array.isArray(c.sesiones) || (c.perfil && typeof c.perfil !== 'object')) return avisar(ERROR_COPIA);
  ui.ajCopia = c;
  abrir('Restaurar copia', copiaHoja, { clase: 'aj-hoja' });
}

function copiaHoja() {
  const c = ui.ajCopia;
  if (!c) return '';
  const fotos = Array.isArray(c.fotos) ? c.fotos.length : 0;
  return `<p>Esta copia trae ${plural(c.sesiones.length, 'entreno', 'entrenos')}${fotos ? ` y ${plural(fotos, 'foto', 'fotos')}` : ''}${c.perfil?.nombre ? `, de ${esc(c.perfil.nombre)}` : ''}.</p>
    <p class="nota">Lo que hay ahora en este teléfono se reemplaza. Tu código del coach se conserva.</p>
    <button type="button" class="boton rojo" data-a="ajRestaurar">Restaurar copia</button>
    <button type="button" class="enlace" data-a="cerrar">Cancelar</button>`;
}

async function restaurar() {
  const c = ui.ajCopia;
  if (!c) return;
  const datos = { ...c };
  delete datos.fotos; delete datos.codigo;
  poner({ ...datos, codigo: S.codigo });
  ui.ajCopia = null; ui.alta = null; ui.ajImport = null;
  let falla = '';
  // Una copia sin fotos no borra las que ya están en el teléfono
  if (Array.isArray(c.fotos) && window.palancaFotos) {
    try { await window.palancaFotos.borrarFotos(); await window.palancaFotos.importar(c.fotos); } catch (e) { falla = e.message; }
  }
  ir(S.perfil ? 'hoy' : 'inicio');
  if (falla) return avisar(`Restauré tus entrenos, pero no las fotos. ${falla}`);
  avisar(`Copia restaurada: ${plural(S.sesiones.length, 'entreno', 'entrenos')}.`);
}

/* ---------- Importar y exportar ---------- */
// Lee el CSV y deja lista la vista previa. Si el archivo no sirve, el mensaje va dentro de la hoja
function leerImport(texto, libras) {
  try { return { texto, libras, res: importar(texto, EJ, libras) }; } catch (e) { return { texto, libras, error: e.message }; }
}

function importarHoja() {
  const i = ui.ajImport, libras = `<label class="interruptor"><span>Mis pesos están en libras<small>Solo cambia el resultado con Strong, cuando el archivo no dice la unidad.</small></span><input type="checkbox" data-c="ajLibras" ${ui.ajLibras ? 'checked' : ''}><i></i></label>`;
  if (!i) return `<p class="tenue">Exporta tus entrenos como CSV desde Hevy o Strong y elige ese archivo. Antes de guardar verás qué entra.</p>${libras}<button type="button" class="boton" data-a="ajElegirCSV">Elegir archivo CSV</button>`;
  if (i.error) return `<p class="nota" role="alert">${esc(i.error)}</p>${libras}<button type="button" class="boton" data-a="ajElegirCSV">Elegir otro archivo</button>`;
  const { res } = i, origen = res.origen === 'hevy' ? 'Hevy' : 'Strong';
  if (!res.sesiones.length) return `<p class="nota" role="alert">El archivo es de ${origen}, pero no trae series con repeticiones ni segundos.</p>${libras}<button type="button" class="boton" data-a="ajElegirCSV">Elegir otro archivo</button>`;
  const nuevas = res.sesiones.filter((s) => !S.sesiones.some((x) => x.fecha === s.fecha)), series = res.sesiones.reduce((n, s) => n + s.items.reduce((m, it) => m + it.series.length, 0), 0);
  const hasta = (t) => fecha(t, { day: 'numeric', month: 'long', year: 'numeric' }), primero = res.sesiones[0], ultimo = res.sesiones.at(-1);
  const sin = res.sinReconocer;
  const ya = res.sesiones.length - nuevas.length;
  return `<p>Archivo de ${origen}: ${plural(res.sesiones.length, 'entreno', 'entrenos')} entre el ${hasta(primero.fecha)} y el ${hasta(ultimo.fecha)}, con ${plural(series, 'serie', 'series')}.</p>
    <p class="tenue">${ya ? `${plural(ya, 'entreno ya estaba', 'entrenos ya estaban')} en Palanca y no se repite. ` : ''}${plural(nuevas.length, 'entreno nuevo', 'entrenos nuevos')} para guardar.</p>
    ${libras}
    ${sin.length ? `<h3>Ejercicios sin reconocer</h3><p class="tenue">No están en Palanca, así que no entran. Si los creas como ejercicio propio con el mismo nombre, al importar otra vez sí entran.</p><ul class="lista">${sin.slice(0, 8).map((x) => `<li><div class="item"><span class="cuerpo-item"><b>${esc(x.nombre)}</b></span><span class="dato num">${plural(x.series, 'serie', 'series')}</span></div></li>`).join('')}</ul>${sin.length > 8 ? `<p class="tenue chico">Y ${sin.length - 8} más.</p>` : ''}` : ''}
    <button type="button" class="boton" data-a="ajConfirmarImport" ${nuevas.length ? '' : 'disabled'}>${nuevas.length ? `Guardar ${plural(nuevas.length, 'entreno nuevo', 'entrenos nuevos')}` : 'No hay entrenos nuevos'}</button>
    <button type="button" class="enlace" data-a="ajElegirCSV">Elegir otro archivo</button>`;
}

// Guarda solo los entrenos que no estaban (misma fecha exacta) y vuelve a la hoja de datos
function confirmarImport() {
  const i = ui.ajImport;
  if (!i?.res) return;
  const nuevas = i.res.sesiones.filter((s) => !S.sesiones.some((x) => x.fecha === s.fecha));
  S.sesiones = [...S.sesiones, ...nuevas].sort((a, b) => a.fecha - b.fecha);
  guardar(); ui.ajImport = null;
  volver(); pintar();
  avisar(`Listo. Entraron ${plural(nuevas.length, 'entreno', 'entrenos')}.`);
}

/* ---------- MyFitnessPal ---------- */
function leerParaMFP(textos, libras) {
  try { return { textos, res: leerMFP(textos, { libras }) }; } catch (e) { return { textos, error: e.message }; }
}
function mfpHoja() {
  const m = ui.ajMFP, elegir = (t, clase = 'boton') => `<button type="button" class="${clase}" data-a="ajElegirMFP">${t}</button>`;
  if (!m) return `<ol class="pila"><li>En MyFitnessPal, exporta tus datos. Ellos lo ofrecen con la suscripción Premium.</li><li>Te mandan un ZIP al correo. Guárdalo en tu teléfono.</li><li>Elígelo aquí. No hace falta abrirlo.</li></ol>
    <p class="tenue">Entran los totales de cada comida y tu peso, hasta dos años atrás. MyFitnessPal no incluye la lista de alimentos. El archivo se lee en tu teléfono.</p>${elegir('Elegir archivo')}`;
  if (m.error) return `<p class="nota" role="alert">${esc(m.error)}</p>${elegir('Elegir otro archivo')}`;
  const { res } = m, n = nuevoDeMFP(S, res), dias = new Set(n.comidas.map((r) => r.dia)).size, hay = n.comidas.length + n.pesos.length;
  const f = (t) => fecha(t, { day: 'numeric', month: 'long', year: 'numeric' }), todo = [...n.comidas, ...n.pesos].map((x) => x.t).sort((a, b) => a - b), kg = n.pesos.map((x) => x.kg);
  return `${hay ? `<p>Entre el ${f(todo[0])} y el ${f(todo.at(-1))}:</p><ul class="lista">
      ${n.comidas.length ? `<li><div class="item"><span class="cuerpo-item"><b>Comidas</b><span class="tenue">En ${plural(dias, 'día', 'días')}</span></span><span class="dato num">${n.comidas.length}</span></div></li>` : ''}
      ${kg.length ? `<li><div class="item"><span class="cuerpo-item"><b>Pesos</b><span class="tenue">De ${num(Math.min(...kg), 1)} a ${num(Math.max(...kg), 1)} kg</span></span><span class="dato num">${kg.length}</span></div></li>` : ''}</ul>` : '<p>No hay nada nuevo en este archivo.</p>'}
    ${res.pesos.length ? `<label class="interruptor"><span>Mi peso está en libras<small>El archivo no dice la unidad. Revisa que los kilos de arriba sean los tuyos.</small></span><input type="checkbox" data-c="ajMFPLibras" ${ui.ajMFPLibras ? 'checked' : ''}><i></i></label>` : ''}
    ${n.diasAnotados ? `<p class="tenue">${plural(n.diasAnotados, 'día ya tenía', 'días ya tenían')} comidas anotadas en Palanca. Se quedan como están, para no sumar dos veces.</p>` : ''}
    ${res.viejas ? '<p class="tenue">Lo que tiene más de dos años no entra.</p>' : ''}
    <button type="button" class="boton" data-a="ajConfirmarMFP" ${hay ? '' : 'disabled'}>${hay ? 'Guardar en Palanca' : 'No hay datos nuevos'}</button>${elegir('Elegir otro archivo', 'enlace')}`;
}
function confirmarMFP() {
  const n = ui.ajMFP?.res && nuevoDeMFP(S, ui.ajMFP.res);
  if (!n) return;
  const comidas = new Set(n.comidas.map((r) => r.id)), pesos = new Set(n.pesos.map((p) => p.t)), porT = (a, b) => a.t - b.t;
  S.comidas = [...(S.comidas || []), ...n.comidas].sort(porT); S.peso = [...S.peso, ...n.pesos].sort(porT);
  guardar(); ui.ajMFP = null; volver(); pintar();
  avisar(`Listo. Entraron ${plural(n.comidas.length, 'comida', 'comidas')} y ${plural(n.pesos.length, 'peso', 'pesos')}.`, { boton: 'Deshacer', al: () => {
    S.comidas = S.comidas.filter((r) => !comidas.has(r.id)); S.peso = S.peso.filter((p) => !pesos.has(p.t)); guardar(); pintar();
  } });
}

// Borra todo solo si también se pudieron borrar las fotos; si no, nada cambia
async function borrarTodo() {
  try { await window.palancaFotos?.borrarFotos?.(); } catch { return avisar('No pude borrar las fotos. No borré nada más. Intenta otra vez.'); }
  if (C.cuenta().sesion) {
    try { await C.salir(); } catch { return avisar('No pude cerrar tu sesión de Google, así que no borré tus datos: la copia volvería. Intenta con internet.'); }
  }
  await A.desactivar();
  localStorage.removeItem('palanca.avisos');
  C.olvidar(); // aunque la sesión ya hubiera vencido: lo sincronizado antes no vale para los datos nuevos
  poner(estadoInicial());
  ui.alta = null; ui.ajImport = null; ui.ajCopia = null; ui.ajAv = null; ui.ajCoachOcupado = false;
  ir('inicio');
  avisar('Borré todo. Empecemos de nuevo.');
}

async function activarCoach(codigo) {
  ui.ajCoachOcupado = true; S.codigo = codigo; guardar(); pintar();
  try { await api('estado'); avisar('Coach activado. Ya puedes preguntarle.'); }
  catch (e) { S.codigo = ''; avisar(e.message); }
  finally { ui.ajCoachOcupado = false; guardar(); pintar(); }
  if (S.codigo && ui.ajAv) prepararAvisos(); // se llegó desde Notificaciones: ya se pueden activar
}

registrar({
  vistas: {
    ajustes: {
      html: () => {
        if (!S.perfil) return `${cabeceraAjustes('Perfil y ajustes', '', 'hoy')}<section class="placa" data-k="sin-perfil"><h2>Todavía no tienes plan</h2><p class="tenue">Completa el primer uso para crear tu perfil y tu plan.</p><button type="button" class="boton" data-a="ir" data-x="inicio">Crear mi plan</button></section>`;
        return `${cabeceraAjustes('Perfil y ajustes', 'Tus datos, tu plan y lo que guarda este teléfono.', 'hoy')}
          <section class="placa morada" data-k="yo"><h2>${esc(p().nombre || 'Sin nombre todavía')}</h2><p>${esc(resumenPlan())}</p></section>
          ${bloque('Perfil y plan', ['datos', 'plan', ...(C.cuenta().disponible ? ['cuenta'] : [])], 'b1')}${bloque('Uso de la app', ['entreno', 'tema', 'movimiento', 'coach', 'avisos'], 'b2')}${bloque('Información', ['copia', 'privacidad', 'acerca'], 'b3')}`;
      },
    },
  },
  acciones: {
    ajGrupo: (k) => { abrir(GRUPOS[k][0], () => GRUPOS[k][2](), { clase: 'aj-hoja' }); if (k === 'avisos') prepararAvisos(); if (k === 'cuenta') prepararCuenta(); },
    ajSexo: (v) => { S.perfil.sexo = v; guardar(); pintar(); },
    ajModo: (m) => cambiarPlan(() => { if (m === S.perfil.modo) return false; ponerModo(S.perfil, m); S.hoy = null; }),
    ajObjetivo: (v) => cambiarPlan(() => { S.perfil.objetivo = v; }),
    ajEnfoque: (k) => cambiarPlan(() => { if (k === (S.perfil.enfoque || 'fuerza')) return false; ponerPlan(S, k); }),
    ajDias: (n) => cambiarPlan(() => { S.perfil.dias = Number(n); }),
    ajDuracion: (m) => cambiarPlan(() => { S.perfil.duracion = Number(m); }),
    ajExperiencia: (i) => cambiarPlan(() => { S.perfil.experiencia = Number(i); }),
    ajLugarVer: (k) => { ui.ajLugar = k; pintar(); },
    ajEquipo: (k) => cambiarPlan(() => { alternar(S.perfil.lugares[S.perfil.modo === 'gym' ? 'gimnasio' : ui.ajLugar || S.perfil.lugar], k); sincronizar(); }),
    ajPrincipal: (k) => cambiarPlan(() => { S.perfil.lugar = k; sincronizar(); }),
    ajZona: (z) => cambiarPlan(() => alternar(S.perfil.molestias, z)),
    ajMusculo: (m) => cambiarPlan(() => alternar(S.perfil.prioridad, m, MAXIMO)),
    ajMeta: (f) => cambiarPlan(() => alternar(S.perfil.metas, f, MAXIMO)),
    ajTema: (t) => { window.palancaTema.poner(t); pintar(); },
    ajMovimiento: (v) => { S.ajustes.movimiento = v; document.documentElement.dataset.movimiento = v; guardar(); pintar(); },
    ajCoachQuitar: async () => {
      const habia = A.activas() && !C.cuenta().sesion;
      if (habia) await A.desactivar(); // sin código ya no se podrían poner al día
      S.codigo = ''; guardar(); avisar(habia ? 'Quité el código. El coach y las notificaciones quedan apagados.' : 'Quité el código. El coach queda apagado en este teléfono.'); pintar();
    },
    ajNivel: (k) => { A.cambiarPreferencias((pr) => { pr.nivel = k; }); pintar(); },
    ajDiaRec: (i) => {
      const { dias } = rec(), n = Number(i);
      if (dias.includes(n) && dias.length === 1) return avisar('Deja al menos un día.');
      A.cambiarPreferencias((pr) => { pr.entreno.dias = dias.includes(n) ? dias.filter((d) => d !== n) : [...dias, n]; });
      pintar();
    },
    // El permiso se pide aquí mismo, en el toque, antes de cualquier espera
    ajAvisosActivar: () => {
      const av = ui.ajAv;
      if (!av?.listo || av.ocupado) return;
      const hecho = A.activar(av);
      conAvisos('Activando las notificaciones.', async () => { if (await hecho) avisar('Notificaciones activadas.'); });
    },
    ajAvisosProbar: () => conAvisos('Enviando la prueba.', async () => { await A.probar(); avisar('Enviada. Debe llegarte en unos segundos.'); }),
    ajAvisosQuitar: () => conAvisos('Desactivando.', async () => { await A.desactivar(); avisar('Notificaciones desactivadas.'); }),
    ajAvisosReintentar: () => prepararAvisos(),
    ajRecordatorio: async () => {
      try {
        const r = rec(), ics = crearICS({ dias: r.dias, hora: r.hora, descripcion: 'Abre Palanca y mira qué toca hoy.' });
        await entregar(new File([ics], 'palanca-recordatorio.ics', { type: 'text/calendar' }), 'Recordatorio de Palanca');
      } catch (e) { avisar(e.message); }
    },
    ajCopiar: () => descargarCopia(),
    ajElegirCopia: () => elegirArchivo('.json,application/json', leerCopia),
    ajRestaurar: () => restaurar(),
    ajImportar: () => { ui.ajImport = null; abrir('Importar entrenos', importarHoja, { clase: 'aj-hoja' }); },
    ajElegirCSV: () => elegirArchivo('.csv,text/csv', async (f) => { ui.ajImport = leerImport(await f.text(), !!ui.ajLibras); pintar(); }),
    ajConfirmarImport: () => confirmarImport(),
    ajMFP: () => { ui.ajMFP = null; ui.ajMFPLibras = false; abrir('Traer de MyFitnessPal', mfpHoja, { clase: 'aj-hoja' }); },
    ajElegirMFP: () => elegirArchivo('.zip,.csv,application/zip,text/csv', async (f) => {
      try { ui.ajMFP = leerParaMFP(await textosDe(f), !!ui.ajMFPLibras); } catch { ui.ajMFP = { error: 'No pude abrir ese archivo. Descárgalo otra vez, o abre el ZIP y elige el CSV.' }; }
      pintar();
    }),
    ajConfirmarMFP: () => confirmarMFP(),
    ajCsv: async () => {
      if (!S.sesiones.length) return avisar('Todavía no hay entrenos para exportar. Haz uno y vuelve aquí.');
      try {
        // El BOM hace que Excel lea bien las tildes
        const texto = exportarCSV(S.sesiones, EJ);
        await entregar(new File(['\ufeff' + texto], `palanca-entrenos-${clave(Date.now())}.csv`, { type: 'text/csv' }), 'Entrenos de Palanca');
      } catch { avisar('No pude preparar el CSV. Intenta otra vez.'); }
    },
    ajBorrar: () => borrarTodo(),
  },
  formularios: {
    ajCoach: (d) => {
      const codigo = String(d.get('codigo') || '').trim();
      if (!codigo) return avisar('Escribe el código de acceso.');
      if (!ui.ajCoachOcupado) activarCoach(codigo);
    },
  },
  cambios: {
    ajNombre: (v) => { S.perfil.nombre = v.trim(); guardar(); pintar(); },
    ajNacimiento: (v) => {
      const t = v.trim(), y = Number(t);
      if (t && (!/^\d{4}$/.test(t) || y < 1920 || y > ANIO)) { avisar(`Escribe un año de cuatro cifras entre 1920 y ${ANIO}.`); return pintar(); }
      if (t && ANIO - y < EDAD_MINIMA) { avisar('Palanca es para personas de 14 años o más. Si escribiste mal el año, corrígelo.'); return pintar(); }
      if (t) S.perfil.nacimiento = y; else delete S.perfil.nacimiento;
      guardar(); pintar();
    },
    ajAltura: (v) => {
      const t = v.trim().replace(',', '.'), cm = Number(t);
      if (t && !(cm >= 100 && cm <= 230)) { avisar('Escribe tu estatura en centímetros, entre 100 y 230.'); return pintar(); }
      if (t) S.perfil.altura = cm; else delete S.perfil.altura;
      guardar(); pintar();
    },
    ajInterruptor: (v, el) => { S.ajustes[el.dataset.opcion] = v; guardar(); pintar(); },
    ajLibras: (v) => { ui.ajLibras = v; if (ui.ajImport?.texto) ui.ajImport = leerImport(ui.ajImport.texto, v); pintar(); },
    ajMFPLibras: (v) => { ui.ajMFPLibras = v; if (ui.ajMFP?.textos) ui.ajMFP = leerParaMFP(ui.ajMFP.textos, v); pintar(); },
    ajHora: (v) => { if (v) A.cambiarPreferencias((pr) => { pr.entreno.hora = v; }); pintar(); },
    ajHoraComida: (v) => { if (v) A.cambiarPreferencias((pr) => { pr.comida.hora = v; }); pintar(); },
    ajAviso: (v, el) => { A.cambiarPreferencias((pr) => { pr[el.dataset.opcion].on = v; }); pintar(); },
  },
});
