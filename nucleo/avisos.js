// Web Push en el teléfono: suscribirse, mandar el resumen al servidor y abrir Hoy al tocar un aviso.
import { S, ir, vista, api, hayAcceso, leerCuenta } from './nucleo.js';
import { estadoAvisos, preferenciasIniciales } from '../logica/avisos.js';
import { instalada, esIphone } from './instalar.js';

const CLAVE = 'palanca.avisos'; // fuera de la copia: es de este teléfono
const leer = () => { try { return JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch { return {}; } };
const anotar = (cambio) => { try { localStorage.setItem(CLAVE, JSON.stringify({ ...leer(), ...cambio })); } catch { /* sin espacio: se vuelve a mandar la próxima vez */ } };

export const activas = () => Boolean(leer().on);
export const preferencias = () => ({ ...preferenciasIniciales(S.perfil?.dias), ...leer().preferencias });
export function cambiarPreferencias(cambio) {
  const p = preferencias();
  cambio(p);
  anotar({ preferencias: p });
  sincronizar();
}

// Qué impide activarlas, o null si se puede
export function impedimento() {
  if (esIphone && !instalada) return 'instalar';
  if (!('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window)) return 'soporte';
  if (leerCuenta().disponible ? !leerCuenta().sesion : !hayAcceso()) return leerCuenta().disponible ? 'cuenta' : 'codigo';
  if (Notification.permission === 'denied') return 'negado';
  return null;
}

const bytes = (t) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const mismaClave = (sub, clave) => String(new Uint8Array(sub.options.applicationServerKey || [])) === String(bytes(clave));
const suscripcion = async () => (await navigator.serviceWorker?.getRegistration())?.pushManager?.getSubscription();

// Se llama antes del toque: en iPhone, entre el toque y el permiso no puede haber esperas de red
export async function preparar() {
  const registro = await navigator.serviceWorker.getRegistration();
  if (!registro?.active) throw new Error('La app todavía se está guardando. Ciérrala, ábrela de nuevo y vuelve aquí.');
  const { clave } = await api('avisos', undefined, 15000);
  const sub = await registro.pushManager.getSubscription();
  anotar({ on: activas() && Notification.permission === 'granted' && Boolean(sub) && mismaClave(sub, clave) });
  // La vista previa es un adorno: si falla, no estorba
  const vista = await api('avisos-vista', resumen(), 15000).catch(() => null);
  return { registro, clave, vista };
}

const resumen = () => ({ zona: Intl.DateTimeFormat().resolvedOptions().timeZone, estado: estadoAvisos(S) });

async function enviar(sub, soloSiCambio = false) {
  const cuerpo = { suscripcion: sub.toJSON(), preferencias: preferencias(), ...resumen() };
  const huella = JSON.stringify(cuerpo);
  if (soloSiCambio && leer().enviado === huella) return;
  await api('avisos', cuerpo, 15000);
  anotar({ enviado: huella });
}

// Solo desde un toque. Devuelve false si Diego no dio permiso
export async function activar({ registro, clave }) {
  if ((await Notification.requestPermission()) !== 'granted') return false;
  let sub = await registro.pushManager.getSubscription();
  if (sub && !mismaClave(sub, clave)) { await sub.unsubscribe(); sub = null; }
  sub ??= await registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(clave) });
  await enviar(sub);
  anotar({ on: true });
  return true;
}

export async function probar() {
  const sub = await suscripcion();
  if (!sub) throw new Error('Este teléfono no está suscrito. Desactiva y vuelve a activar.');
  await enviar(sub);
  await api('avisos-prueba', { endpoint: sub.endpoint }, 20000);
}

// Se apagan aquí aunque no haya internet: el servidor borra la suscripción cuando el envío falle
export async function desactivar() {
  anotar({ on: false, enviado: '' });
  const sub = await suscripcion().catch(() => null);
  if (!sub) return;
  if (hayAcceso()) await api('avisos-quitar', { endpoint: sub.endpoint }, 10000).catch(() => {});
  await sub.unsubscribe().catch(() => {});
}

// Manda el resumen si algo cambió (siempre, al abrir). Sin internet no molesta: se reintenta después
export async function sincronizar(siempre = false) {
  const c = leerCuenta();
  if (!activas() || !hayAcceso() || (c.disponible && !c.sesion) || c.ajena || Notification?.permission !== 'granted') return;
  try {
    const sub = await suscripcion();
    if (sub) await enviar(sub, !siempre);
  } catch (e) { console.warn('No se pudo actualizar las notificaciones:', e.message); }
}

export function iniciarAvisos(despuesDe) {
  if (!('serviceWorker' in navigator)) return;
  let reloj;
  const luego = () => { clearTimeout(reloj); reloj = setTimeout(sincronizar, 1500); };
  // Cada cambio guardado (un entreno, una comida, una pausa) y al volver o salir de la app
  document.addEventListener('palanca:guardado', luego);
  window.addEventListener('online', luego);
  // Al salir se manda ya: el iPhone puede congelar la app antes de que venza la espera
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { clearTimeout(reloj); sincronizar(); } else luego(); });
  navigator.serviceWorker.addEventListener('message', (e) => { if (e.data === 'ir-hoy' && S.perfil && vista !== 'entreno') ir('hoy'); });
  navigator.serviceWorker.startMessages?.();
  // La primera vez, después de que la copia traiga lo del otro teléfono; sin red no se queda esperando
  Promise.race([despuesDe, new Promise((r) => setTimeout(r, 12000))]).catch(() => {}).then(() => sincronizar(true));
}
