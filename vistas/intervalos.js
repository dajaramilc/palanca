// Circuitos independientes del entreno de fuerza.
import { S, ui, $, vista, registrar, ir, abrir, guardar, pintar, plural } from '../nucleo/nucleo.js';
import { voltear, quieto } from '../nucleo/movimiento.js';
import { cadaLatido, mmss, hablar, prepararSonido, sonar, despierta } from '../nucleo/tiempo.js';
import { icono } from '../nucleo/dibujos.js';
import { intervalo, duracion, minutosCircuito, LISTOS } from '../logica/entreno.js';

const modos = {
  emom: ['Cada minuto', 'EMOM', ['cada', 'rondas']],
  amrap: ['Todo lo que puedas', 'AMRAP', ['minutos']],
  tabata: ['Tabata', 'Tabata', ['trabajo', 'pausa', 'rondas']],
};
const campos = { cada: 'Segundos por ronda', rondas: 'Rondas', minutos: 'Minutos', trabajo: 'Segundos de trabajo', pausa: 'Segundos de descanso' };
const fases = { listos: 'Prepárate', trabajo: 'Trabajo', descanso: 'Descanso', fin: 'Circuito completo' };
const valido = (c) => modos[c.tipo][2].every((k) => Number.isInteger(c[k]) && c[k] >= 1 && c[k] <= 999);
const total = (c) => valido(c) ? `Duración total ${mmss(duracion(c))}, más ${LISTOS} segundos para prepararte.` : 'Escribe números enteros de 1 a 999.';

function elegir() {
  const c = ui.circuito;
  return `<div class="pila modos-reloj">${Object.entries(modos).map(([k, [nombre, sigla]]) => `<button class="ficha toca" data-a="tipoIntervalo" data-x="${k}" aria-pressed="${c.tipo === k}">${nombre}${nombre !== sigla ? ' (' + sigla + ')' : ''}</button>`).join('')}</div>
    <form data-f="circuito" class="pila" data-k="${c.tipo}">${modos[c.tipo][2].map((k) => `<label class="campo">${campos[k]}<input class="texto" name="${k}" value="${c[k] || ''}" required inputmode="numeric" data-e="campoCircuito"></label>`).join('')}
    <p class="nota" role="status">${total(c)}</p><button class="boton" ${valido(c) ? '' : 'disabled'}>${icono('empezar')}Empezar circuito</button></form>`;
}

const leer = (c) => intervalo(c, ((c.detenido || Date.now()) - c.inicio) / 1000);
function pantalla() {
  const c = S.intervalo, r = leer(c), libre = c.tipo === 'amrap', fin = r.fase === 'fin';
  const hechas = libre ? c.hechas : r.ronda - Number(r.fase === 'trabajo' || r.fase === 'listos');
  return `<header class="fila titulo-fin"><h1>${modos[c.tipo][1]}</h1><button class="redondo toca" data-a="salirCircuito" aria-label="Salir del circuito" ${fin ? '' : 'data-seguro="Salir"'}>${icono('cerrar')}</button></header>
    <section id="circuito" class="placa centro ${r.fase === 'trabajo' ? 'morada' : 'densa'} ${r.fase}">
      <h2 role="status">${c.detenido ? 'En pausa' : fases[r.fase]}</h2>
      <div class="esfera" data-fijo data-k="${r.fase}-${r.ronda}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" pathLength="1"/></svg>
        <b class="num">${mmss(Math.ceil(r.resta))}</b><span>${fin ? 'Tiempo total' : libre ? modos[c.tipo][0] : 'Ronda ' + r.ronda + ' de ' + c.rondas}</span></div>
      <p class="fuerte">${plural(hechas, 'ronda hecha', 'rondas hechas')}</p>
      ${libre && r.fase !== 'listos' ? `<div class="fila"><button class="redondo toca" data-a="restarRonda" aria-label="Restar ronda" ${hechas ? '' : 'disabled'}>${icono('menos')}</button><button class="boton menta" data-a="sumarRonda">${icono('mas')}Anotar ronda</button></div>` : ''}
      ${fin ? '<button class="enlace" data-a="salirCircuito">Salir sin guardar</button>' : '<i class="tubo menta" data-fijo></i>'}</section>`;
}
function pie() {
  const c = S.intervalo, fin = leer(c).fase === 'fin';
  return `<button class="boton pie-entreno" data-a="${fin ? 'guardarCircuito' : 'pausarCircuito'}">${icono(fin ? 'guardar' : c.detenido ? 'empezar' : 'pausa')}${fin ? 'Guardar como actividad' : c.detenido ? 'Seguir' : 'Pausar'}</button>`;
}

let anterior, aviso;
function latido() {
  if (vista !== 'intervalos' || !S.intervalo) return;
  const c = S.intervalo, r = leer(c), fase = r.fase + r.ronda, fin = r.fase === 'fin';
  const esfera = $('#vista #circuito .esfera'), segundos = Math.ceil(r.resta);
  if (anterior !== fase) {
    const primera = !anterior; anterior = fase; aviso = null;
    if (!c.detenido) {
      sonar(fin ? 3 : 1, r.fase === 'descanso' ? 520 : 1040);
      hablar(fases[r.fase] + (r.fase === 'trabajo' && c.tipo !== 'amrap' ? ', ronda ' + r.ronda : ''));
    }
    if (!primera) { voltear('#vista #circuito', () => { if (vista === 'intervalos') pintar(); }, 'X'); return; }
  }
  const cifra = $('b', esfera), tiempo = mmss(fin ? duracion(c) : segundos);
  if (cifra.textContent !== tiempo) cifra.textContent = tiempo;
  cifra.toggleAttribute('data-largo', tiempo.length > 5);
  if (aviso !== segundos && segundos > 0 && segundos <= 3 && !c.detenido) sonar(1, 660, .12);
  aviso = segundos;
  $('circle', esfera).style.strokeDashoffset = r.avance;
  if (!quieto()) $('svg', esfera).style.transform = `rotateX(10deg) rotateZ(${360 * r.avance - 90}deg)`;
  $('#circuito .tubo')?.style.setProperty('--v', r.global);
}
cadaLatido(latido);
function salir() {
  delete S.intervalo; anterior = null; guardar();
  if (!S.activa) despierta(false);
  ir(S.activa ? 'entreno' : 'hoy');
}
function entrar() {
  anterior = null; despierta(true); ir('intervalos');
}
document.addEventListener('DOMContentLoaded', () => { if (S.perfil && S.intervalo) entrar(); });

registrar({
  vistas: { intervalos: { menu: false, lugar: 'centro', html: pantalla, pie, al: latido } },
  acciones: {
    intervalos: () => {
      ui.circuito = { tipo: 'emom', rondas: 8, cada: 60, minutos: 10, trabajo: 20, pausa: 10 };
      abrir('Intervalos', elegir);
    },
    tipoIntervalo: (tipo) => { ui.circuito.tipo = tipo; pintar(); },
    pausarCircuito: () => {
      prepararSonido();
      const c = S.intervalo;
      if (leer(c).fase === 'fin') return;
      if (c.detenido) { c.inicio += Date.now() - c.detenido; delete c.detenido; }
      else c.detenido = Date.now();
      guardar(); pintar();
    },
    sumarRonda: () => { S.intervalo.hechas++; guardar(); pintar(); },
    restarRonda: () => { if (S.intervalo.hechas) S.intervalo.hechas--; guardar(); pintar(); },
    salirCircuito: salir,
    guardarCircuito: () => {
      const c = S.intervalo;
      if (leer(c).fase !== 'fin') return;
      S.otras.push({ fecha: c.fecha, tipo: 'Circuito', min: minutosCircuito(c), nota: modos[c.tipo][1] + ', ' + plural(c.tipo === 'amrap' ? c.hechas : c.rondas, 'ronda', 'rondas') });
      salir();
    },
  },
  entradas: {
    campoCircuito: (v, el) => {
      const c = ui.circuito;
      c[el.name] = /^\d+$/.test(v) ? Number(v) : 0;
      $('p', el.form).textContent = total(c); $('button', el.form).disabled = !valido(c);
    },
  },
  formularios: {
    circuito: () => {
      if (!valido(ui.circuito)) return;
      prepararSonido();
      S.intervalo = { ...ui.circuito, inicio: Date.now(), fecha: Date.now(), hechas: 0 };
      guardar(); entrar();
    },
  },
});
