// Tiempo: latido de la app, sonido, voz y pantalla encendida.
import { S } from './nucleo.js';

export const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

const oidos = new Set();
// Llama a fn cinco veces por segundo. Devuelve cómo dejar de hacerlo
export function cadaLatido(fn) { oidos.add(fn); fn(); return () => oidos.delete(fn); }
setInterval(() => oidos.forEach((f) => f()), 200);

let audio;
// iOS solo deja sonar si el audio se prepara dentro de un toque
export function prepararSonido() {
  if (!S.ajustes.sonido) return;
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'transient'; // no corta tu música
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state !== 'running') audio.resume();
  } catch { /* sin sonido la app sigue igual */ }
}
export function sonar(veces = 1, tono = 880, largo = 0.2) {
  if (!audio || !S.ajustes.sonido) return;
  for (let i = 0; i < veces; i++) {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * (largo + 0.06);
    o.type = 'triangle'; o.frequency.value = tono; o.connect(g).connect(audio.destination);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.4, t + 0.012); g.gain.exponentialRampToValueAtTime(0.001, t + largo);
    o.start(t); o.stop(t + largo);
  }
}
export function hablar(texto, siempre = false) {
  if (!(S.ajustes.voz || siempre) || !window.speechSynthesis) return;
  const u = new SpeechSynthesisUtterance(texto), voces = speechSynthesis.getVoices();
  u.lang = 'es-CO'; u.voice = voces.find((v) => /^es-(CO|MX|US|419)/.test(v.lang)) || voces.find((v) => v.lang.startsWith('es')) || null; u.rate = 1.05;
  speechSynthesis.cancel(); speechSynthesis.speak(u);
}

let candado, quiere = false;
// Mantiene la pantalla encendida mientras haga falta, también al volver a la app
export async function despierta(si) {
  quiere = si;
  if (!si) { candado?.release?.().catch(() => {}); candado = null; return; }
  try { if (document.visibilityState === 'visible') candado = await navigator.wakeLock?.request('screen'); } catch { /* no todos los teléfonos lo permiten */ }
}
document.addEventListener('visibilitychange', () => { if (quiere) despierta(true); oidos.forEach((f) => f()); });
