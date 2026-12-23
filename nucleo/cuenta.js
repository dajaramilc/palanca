// Entrar con Google y copia automática. Los datos siguen viviendo en el teléfono: esto solo los copia y los trae.
import { S, $, vista, registrar, api, poner, pintar, ir, abrir, volver, cerrar, avisar, esc, fecha, plural, leerCuenta, anotarCuenta } from './nucleo.js';
import { paraCopia, vacio, huella, indice, estable, unir, decidir } from '../logica/copia.js';
import { estadoInicial } from '../logica/logica.js';
import { desactivar } from './avisos.js';

const ANTES = 'palanca.antes'; // lo que había antes de traer algo de la nube
const INDICE = 'palanca.indice'; // huellas de lo último sincronizado: con eso se sabe qué lado cambió
const CANJE = 'palanca.canje'; // secreto para confirmar el número de Google; va aparte del estado y vence
const TITULO_CANJE = 'Confirma que eres tú';
const ESPERA = 5000;
const RESULTADOS = {
  entraste: 'Entraste con Google.',
  vencido: 'El inicio de sesión venció. Intenta otra vez.',
  cancelado: 'No entraste con Google.',
  token: 'Google no confirmó tu cuenta. Intenta otra vez.',
};

export const cuenta = leerCuenta;
export const hayAnterior = () => Boolean(localStorage.getItem(ANTES));

const canje = () => { try { const c = JSON.parse(localStorage.getItem(CANJE)); return c?.vence > Date.now() ? c.canje : ''; } catch { return ''; } };
const esperaNumero = () => !leerCuenta().sesion && Boolean(canje());
const formaNumero = () => `<form class="pila" data-f="cuentaCanjear"><label class="campo">Número de 6 dígitos<input class="texto num" name="numero" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required><small>Es el que te mostró la página al volver de Google. Si no viste ninguno, toca Cancelar.</small></label><button class="boton">Confirmar</button><button type="button" class="enlace" data-a="cuentaCancelar">Cancelar</button></form>`;

export function bloqueEntrar(sinCuenta = false) {
  if (esperaNumero()) return formaNumero();
  return `<button type="button" class="boton" data-a="cuentaEntrar">Continuar con Google</button>
    ${sinCuenta ? '<button type="button" class="enlace" data-a="cuentaSin">Seguir sin cuenta</button>' : ''}`;
}

let preguntando = true; // hasta que el servidor diga si hay Google
export const comprobando = () => preguntando;
// La cuenta se pide al abrir hasta que entres o elijas seguir sin ella. Con datos ya guardados, solo si se sabe que hay Google
export const pedirCuenta = () => { const c = leerCuenta(); return !c.sesion && !c.sinCuenta && !S.activa && (c.disponible ?? !S.perfil); };
// Sale de la pantalla de entrada cuando ya no hay nada que pedir
function pasarEntrada() { if (vista === 'entrada' && !pedirCuenta()) ir(S.perfil ? 'hoy' : 'inicio', null, 'cuelga'); }

const redibujar = () => { if (vista) pintar(); };
// Al volver de Google con la app instalada: el campo del número a la vista, en la pantalla o en su hoja
function mostrarNumero() {
  if (!esperaNumero()) return;
  redibujar();
  if (!$('[data-f="cuentaCanjear"]')) abrir(TITULO_CANJE, formaNumero);
}

// Pregunta al servidor si hay Google y si la sesión sigue. Sin internet se queda lo último que se supo
export async function consultar() {
  try {
    const r = await fetch(new URL('api/cuenta', document.baseURI), { signal: AbortSignal.timeout(10000) });
    const j = await r.json();
    if (!r.ok || typeof j.disponible !== 'boolean') return;
    // de: a qué cuenta pertenecen los datos de este teléfono. Si entra otra, no se mezclan
    const { de } = leerCuenta(), otra = Boolean(j.sesion && de && de !== j.correo), ajena = otra && !vacio(S);
    if (otra) olvidar();
    anotarCuenta({ disponible: j.disponible, sesion: Boolean(j.sesion), ia: Boolean(j.ia), correo: j.correo || '', ajena, ...(j.sesion && !ajena && { de: j.correo }) });
    if (j.sesion) localStorage.removeItem(CANJE);
    redibujar();
  } catch { /* sin conexión o sin servidor */ }
}

const TITULO_AJENA = 'Estos datos son de otra cuenta';
export const bloqueAjena = () => { const c = leerCuenta(); return `<p>Entraste como <b>${esc(c.correo)}</b>, pero lo guardado en este teléfono es de <b>${esc(c.de)}</b>. Para no mezclarlos, la copia y las notificaciones están en pausa.</p>
  <button type="button" class="boton rojo" data-a="cuentaCambiar" data-seguro="Toca otra vez para borrar">Borrar este teléfono y usar mi cuenta</button>
  <p class="tenue chico">Borra de aquí los entrenos, medidas y fotos de ${esc(c.de)}. Lo que ya copió a su cuenta sigue allá.</p>
  <button type="button" class="enlace" data-a="cuentaSalir">Cerrar sesión</button>`; };
function mostrarAjena() { if (leerCuenta().ajena) abrir(TITULO_AJENA, bloqueAjena); }

// Cambia los datos del teléfono por otros, guardando antes los de ahora para poder deshacer
function aplicar(datos) {
  if (vacio(datos)) throw new Error('Esa copia está vacía. No cambié nada.');
  const antes = paraCopia(S);
  if (!vacio(antes)) {
    try { localStorage.setItem(ANTES, JSON.stringify(antes)); } catch { throw new Error('No hay espacio para guardar lo de ahora antes de traer la copia. No cambié nada.'); }
  }
  poner({ ...paraCopia(datos), codigo: S.codigo, activa: S.activa, intervalo: S.intervalo });
  if (vista === 'inicio' && S.perfil) ir('hoy'); else redibujar();
}

const leerIndice = () => { try { return JSON.parse(localStorage.getItem(INDICE)) || undefined; } catch { return undefined; } };
// Una foto suelta de los datos: lo que se anote mientras se sube no la cambia
const foto = () => JSON.parse(JSON.stringify(paraCopia(S)));
// Lo que quedó igual en el teléfono y en la nube
function alDia(rev, datos, ultima) {
  try { localStorage.setItem(INDICE, JSON.stringify(indice(datos))); } catch { localStorage.removeItem(INDICE); }
  anotarCuenta({ rev, huella: huella(datos), vista: huella(datos), ultima, explicita: false, directo: false });
}
// explicita: la pidió Diego, así que también llena una nube que se había borrado
async function subir(base, datos, modificado, explicita) {
  const r = await api('copia', { base, datos, modificado, explicita }, 30000, 'PUT');
  return [r.rev, datos, r.fecha];
}

async function unaVez() {
  const c = leerCuenta();
  if (!c.sesion || c.pausada || c.ajena || S.activa) return; // con un entreno en marcha no se mueve nada
  const meta = await api('copia?meta=1', undefined, 15000), { rev, borrada } = meta;
  const explicita = Boolean(c.explicita || c.directo);
  // La nube se borró desde otro teléfono: este no la vuelve a llenar solo
  if (!explicita && borrada && (!meta.versiones.length || c.rev < borrada)) return anotarCuenta({ pausada: true });
  if (!c.directo && rev === c.rev && huella(paraCopia(S)) === c.huella) return c.explicita && anotarCuenta({ explicita: false });
  // Si nadie más cambió la nube y aquí hay datos, no hace falta bajarla. Restaurar y deshacer suben tal cual, sin unir
  const remoto = c.directo || (rev === c.rev && !vacio(S)) ? null : await api('copia', undefined, 30000);
  if (S.activa) return;
  // El reloj del teléfono puede ir adelantado o atrasado: se compara con la hora del servidor
  const ahora = meta.ahora || Date.now(), modificado = c.modificado ? Math.min(ahora, c.modificado + ahora - Date.now()) : 0;
  const datos = foto();
  const d = remoto ? decidir({ local: { datos, modificado }, remoto, base: { ...c, indice: leerIndice() }, rev: remoto.rev }) : { accion: 'subir', datos };
  if (d.accion === 'subir') alDia(...(await subir(remoto?.rev ?? rev, d.datos, modificado || ahora, explicita)));
  else if (d.accion === 'nada') alDia(remoto.rev, datos, remoto.fecha);
  else if (d.accion === 'bajar') { aplicar(d.datos); alDia(remoto.rev, foto(), remoto.fecha); }
  else {
    // Primero sube: si choca o falla, el teléfono no se ha tocado y el reintento parte de lo mismo
    const subido = await subir(remoto.rev, d.datos, ahora, explicita);
    if (S.activa) return;
    const hoy = foto(); // lo que se haya anotado mientras subía se vuelve a unir encima
    aplicar(estable(hoy) === estable(datos) ? d.datos : unir(hoy, d.datos, indice(datos)));
    alDia(...subido);
  }
}

let corriendo = null, otraVez = false;
// Una sola a la vez; lo que llegue mientras tanto se hace al terminar. Si la nube cambió en medio (409), se repite
function enFila() {
  if (corriendo) { otraVez = true; return corriendo; }
  corriendo = (async () => {
    let choques = 0;
    do {
      otraVez = false;
      try { await unaVez(); } catch (e) { if (e.estado !== 409 || ++choques > 2) throw e; otraVez = true; }
    } while (otraVez);
  })().finally(() => { corriendo = null; });
  return corriendo;
}
// Espera a que no haya ninguna copia en camino
async function libre() { while (corriendo) await corriendo.catch(() => {}); }
// Sin internet no molesta: se reintenta con el próximo cambio o al volver la red
export const sincronizar = () => enFila().then(redibujar, (e) => console.warn('No se pudo copiar a la nube:', e.message));

// Anota cuándo cambió algo por última vez, para saber qué lado es más nuevo si chocan
function marcar() {
  const c = leerCuenta();
  if (!c.sesion || c.ajena) return;
  const ahora = huella(paraCopia(S)), previa = c.vista || c.huella;
  if (ahora !== previa) anotarCuenta({ vista: ahora, ...(previa && { modificado: Date.now() }) });
}

export function iniciarCuenta() {
  const url = new URL(location.href), resultado = url.searchParams.get('cuenta');
  if (resultado) {
    localStorage.removeItem(CANJE); // Google volvió a este mismo navegador: no hay número que pedir
    url.searchParams.delete('cuenta');
    history.replaceState(null, '', url.pathname + url.search);
    if (RESULTADOS[resultado]) setTimeout(() => avisar(RESULTADOS[resultado]), 600);
  }
  let reloj;
  const ya = () => { clearTimeout(reloj); marcar(); sincronizar(); };
  const luego = () => { clearTimeout(reloj); reloj = setTimeout(ya, ESPERA); };
  document.addEventListener('palanca:guardado', luego);
  window.addEventListener('online', () => consultar().then(sincronizar));
  document.addEventListener('visibilitychange', () => { if (leerCuenta().disponible) ya(); });
  const volvio = () => { if (document.visibilityState !== 'hidden') mostrarNumero(); };
  document.addEventListener('visibilitychange', volvio);
  window.addEventListener('pageshow', volvio);
  window.addEventListener('focus', volvio);
  // La primera pasada: las notificaciones la esperan para no mandar datos más viejos que los de la nube
  return consultar().then(() => {
    preguntando = false;
    if (leerCuenta().disponible === undefined && vista === 'entrada') ir(S.perfil ? 'hoy' : 'inicio', null, 'cuelga'); // sin internet: se pide la próxima vez
    redibujar();
  }).then(sincronizar).then(() => { pasarEntrada(); mostrarNumero(); mostrarAjena(); });
}

export async function canjear(numero) {
  const limpio = String(numero).replace(/\D/g, '');
  if (limpio.length !== 6) return avisar('Escribe los 6 dígitos.');
  try { await api('cuenta/canjear', { canje: canje(), numero: limpio }, 15000); } catch (e) {
    if (e.estado === 410) localStorage.removeItem(CANJE);
    throw e;
  }
  localStorage.removeItem(CANJE);
  anotarCuenta({ sinCuenta: false });
  cerrar();
  await consultar();
  avisar(RESULTADOS.entraste);
  await sincronizar();
  pasarEntrada();
  mostrarAjena();
}

// Olvida todo lo de la copia en este teléfono
export function olvidar() {
  anotarCuenta({ sesion: false, correo: '', rev: undefined, huella: undefined, vista: undefined, modificado: undefined, ultima: undefined, pausada: false, explicita: false, directo: false, ajena: false, ia: false });
  for (const k of [ANTES, INDICE, CANJE]) localStorage.removeItem(k);
}

export async function versiones() { return (await api('copia?meta=1', undefined, 15000)).versiones; }

export const filaVersion = (v) => `<li><button type="button" class="item toca" data-a="cuentaRestaurar" data-x="${v.rev}" data-seguro="Toca otra vez para restaurar esta versión"><span class="cuerpo-item"><b>${fecha(v.fecha, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}</b><span class="tenue chico">${plural(v.sesiones, 'entreno', 'entrenos')}</span></span></button></li>`;
export const ultimaCopia = () => {
  const c = leerCuenta();
  if (c.pausada) return 'La copia automática está en pausa hasta que toques «Copiar ahora».';
  return c.ultima ? `Última copia: ${esc(fecha(c.ultima, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }))}.` : 'Todavía no hay copia.';
};

// Cierra la sesión aquí y en el servidor. Las notificaciones son de la cuenta, así que también se apagan
export async function salir() {
  await desactivar();
  await libre();
  await api('cuenta/salir', {}, 15000);
  olvidar();
  anotarCuenta({ sinCuenta: true }); // salió a propósito: no se le vuelve a pedir al abrir
}

// Una acción con su error a la vista
const hacer = async (accion) => { try { await accion(); } catch (e) { avisar(e.message || 'No pude hacerlo. Intenta otra vez.'); } redibujar(); };

let entrando = false;
registrar({
  formularios: {
    cuentaCanjear: (d) => hacer(async () => {
      if (entrando) return;
      entrando = true;
      try { await canjear(d.get('numero')); } finally { entrando = false; }
    }),
  },
  acciones: {
    cuentaEntrar: () => hacer(async () => {
      if (entrando) return;
      entrando = true;
      try {
        const r = await api('cuenta/entrar', {}, 15000);
        localStorage.setItem(CANJE, JSON.stringify({ canje: r.canje, vence: Date.now() + 10 * 60e3 }));
        location.assign(r.url);
        setTimeout(mostrarNumero, 3000); // con la app instalada Google se abre encima y esta pantalla sigue aquí
      } finally { entrando = false; }
    }),
    cuentaCancelar: () => {
      localStorage.removeItem(CANJE);
      if ($('#hoja h2')?.textContent === TITULO_CANJE) volver();
      redibujar();
    },
    cuentaSin: () => { if (!leerCuenta().sesion) anotarCuenta({ sinCuenta: true }); pasarEntrada(); redibujar(); },
    cuentaCopiar: () => hacer(async () => {
      await libre();
      anotarCuenta({ pausada: false, explicita: true });
      await enFila();
      avisar(S.activa ? 'Termina el entreno y se copia solo.' : 'Copia al día.');
    }),
    cuentaRestaurar: (rev) => hacer(async () => {
      const r = await api(`copia?rev=${encodeURIComponent(rev)}`, undefined, 30000);
      await libre();
      aplicar(r.datos);
      anotarCuenta({ pausada: false, directo: true, modificado: Date.now() }); // sube tal cual, ahora o cuando haya red
      sincronizar();
      avisar('Restauré esa versión. Puedes deshacerlo aquí mismo.');
    }),
    cuentaDeshacer: () => hacer(async () => {
      await libre();
      const antes = JSON.parse(localStorage.getItem(ANTES) || 'null');
      if (!antes) return;
      poner({ ...antes, codigo: S.codigo, activa: S.activa, intervalo: S.intervalo });
      localStorage.removeItem(ANTES);
      anotarCuenta({ pausada: false, directo: true, modificado: Date.now() });
      sincronizar();
      avisar('Volví a lo que tenías antes.');
    }),
    cuentaSalir: () => hacer(async () => { const hoja = leerCuenta().ajena; await salir(); if (hoja) cerrar(); avisar('Cerraste la sesión. Tus datos siguen en este teléfono.'); }),
    cuentaCambiar: () => hacer(async () => {
      await libre();
      await window.palancaFotos?.borrarFotos?.();
      await desactivar();
      localStorage.removeItem('palanca.avisos');
      olvidar();
      poner(estadoInicial());
      cerrar();
      ir('inicio');
      await consultar();
      await sincronizar();
      avisar('Listo. Este teléfono ya usa tu cuenta.');
    }),
    cuentaEliminar: () => hacer(async () => {
      await libre();
      await desactivar();
      await api('cuenta', {}, 20000, 'DELETE');
      olvidar();
      anotarCuenta({ sinCuenta: true, de: undefined });
      avisar('Eliminé tu cuenta del servidor. Tus datos siguen en este teléfono.');
    }),
    cuentaBorrarNube: () => hacer(async () => {
      await libre();
      const r = await api('copia', {}, 30000, 'DELETE');
      anotarCuenta({ pausada: true, rev: r.rev, huella: '', ultima: undefined, explicita: false, directo: false });
      localStorage.removeItem(INDICE);
      avisar('Borré la copia de la nube. Tus datos siguen en este teléfono.');
    }),
  },
});
