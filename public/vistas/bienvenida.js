// Saludo al abrir la app o al volver después de un rato: una placa de vidrio que cuelga de la barra.
import { S, $, mirar, vista, hoy, esc } from '../nucleo/nucleo.js';
import { quieto, entrar, LLEGA } from '../nucleo/movimiento.js';
import { rachaDias } from '../logica/logica.js';
import { saludo } from './hoy.js';

const RATO = 20 * 60e3; // minutos fuera para volver a saludar
let salio = 0, abierta = null;

export function saludar() {
  if (!S.perfil || S.activa || abierta || document.querySelector('dialog[open]')) return;
  const racha = rachaDias(S), [hola, nombre] = saludo().split(', '), t = hoy();
  const caja = Object.assign(document.createElement('div'), { className: 'bienvenida', innerHTML: `<div class="vidrio"><i class="cuerda"></i><i class="cuerda"></i><h1>${hola}${nombre ? `, <b>${nombre}</b>` : ''}</h1><p>${racha > 1 ? `Llevas ${racha} días de racha. ` : ''}${t.items.length ? `Hoy toca ${esc(t.nombre)}.` : ''}</p></div>` });
  caja.setAttribute('role', 'status'); document.body.append(caja); document.body.classList.add('saluda');
  mirar('centro'); abierta = caja;
  const placa = caja.firstElementChild, g = (y, x) => `perspective(1000px) translateY(${y}vh) rotateX(${x}deg)`;
  if (!quieto()) placa.animate([{ transform: g(-90, 46) }, { transform: g(0, -24), offset: 0.42 }, { transform: g(0, 12), offset: 0.64 }, { transform: g(0, -5), offset: 0.83 }, { transform: g(0, 0) }], { duration: 1250, easing: 'ease-in-out' });
  const salir = async () => {
    if (abierta !== caja) return;
    abierta = null; clearTimeout(reloj);
    mirar(vista === 'hoy' ? 'hoy' : vista);
    if (!quieto()) await placa.animate([{ transform: g(0, 0), opacity: 1 }, { transform: g(-85, 58), opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.6, 0, .9, .4)', fill: 'forwards' }).finished.catch(() => {});
    document.body.classList.remove('saluda'); caja.remove();
    if (!quieto()) entrar($('#vista > .pagina'), 'cuelga');
  };
  caja.addEventListener('pointerdown', salir, { once: true });
  const reloj = setTimeout(salir, quieto() ? 1300 : 2300);
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') salio = Date.now(); else if (salio && Date.now() - salio > RATO) saludar();
});
