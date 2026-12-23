// Hoy: saludo, semana, entreno del día y por qué toca.
import { S, hoy, hayIA, ui, esc, num, uni, plural, fecha, registrar, cabecera, pintar, guardar, abrir, cerrar, avisar, api, ir, accion } from '../nucleo/nucleo.js';
import { voltear } from '../nucleo/movimiento.js';
import { icono, palanca, figuraEj } from '../nucleo/dibujos.js';
import { EJ, LUGARES, MUSCULOS } from '../datos/datos.js';
import { RETOS } from '../datos/programas.js';
import * as L from '../logica/logica.js';
import * as P from '../logica/plan.js';

export const saludo = () => `${S.perfil.sexo === 'm' ? 'Bienvenida' : 'Bienvenido'}${S.perfil.nombre ? `, ${esc(S.perfil.nombre)}` : ''}`;
// Lo elegido solo para hoy; mañana se empieza de cero
export function soloHoy(cambio) {
  const dia = L.clave(Date.now());
  S.hoy = { ...(S.hoy?.dia === dia ? S.hoy : { dia }), ...cambio }; guardar();
}

// La racha se ve siempre, también en cero. Mañana sin entrenar da 0: hoy es el último día para salvarla.
function lineaRacha(n) {
  const hecho = [...S.sesiones, ...S.otras].some((s) => L.clave(s.fecha) === L.clave(Date.now()));
  const nota = !n ? 'Entrena hoy y empieza a contar.' : hecho ? 'Hoy ya cuenta.' : L.rachaDias(S, Date.now() + L.DIA) ? 'Puedes descansar hoy sin perderla.' : 'Entrena hoy para no perderla.';
  return `<p class="racha-hoy ${n ? '' : 'cero'}">${icono('fuego')}<span><b class="num">${plural(n, 'día', 'días')} de racha</b><small>${nota}</small></span></p>`;
}

function semana() {
  const ini = L.inicioSemana(Date.now()), dia = (t) => (new Date(t).getDay() + 6) % 7, deHoy = dia(Date.now());
  const fuertes = new Set(S.sesiones.filter((s) => s.fecha >= ini).map((s) => dia(s.fecha))), otras = new Set(S.otras.filter((s) => s.fecha >= ini).map((s) => dia(s.fecha)));
  const n = fuertes.size, meta = S.perfil.dias, racha = L.rachaDias(S);
  return `<section class="placa semana-palanca" data-k="semana"><div class="fila"><h2>${n >= meta ? 'Semana cumplida' : `${n} de ${meta} entrenos`}</h2></div>
    ${lineaRacha(racha)}
    ${palanca(meta, Math.min(n, meta) || (n ? 0 : 0), Math.min(1, n / meta))}
    <ul class="dias" aria-label="Días entrenados esta semana">${['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d, i) => `<li class="${fuertes.has(i) ? 'si' : otras.has(i) ? 'otra' : ''} ${i === deHoy ? 'hoy' : ''}"><i></i><span aria-hidden="true">${d}</span><span class="oculto">${fuertes.has(i) ? 'entrenado' : otras.has(i) ? 'otra actividad' : 'sin entreno'}</span></li>`).join('')}</ul></section>`;
}

const fila = (i) => {
  const e = EJ[i.ej], s = L.sugerir(S, i.ej, i);
  return `<li data-k="${i.ej}"><button class="item toca" data-a="ejercicio" data-x="${i.ej}">${figuraEj(e)}<span class="cuerpo-item"><b>${esc(e.nombre)}</b><span class="tenue chico">${s.motivo}</span></span><span class="dato num">${L.enMinutos(e) ? `${L.aMinutos(s.r)} min` : `${i.series} × ${s.r}${uni(e)}`}</span></button></li>`;
};

const eleccion = (acc, x, titulo, frase, activo) => `<button type="button" class="eleccion toca" data-a="${acc}" data-x="${x}" aria-pressed="${activo}"><span><b>${titulo}</b><span class="tenue chico">${frase}</span></span><i class="marca">${icono('listo')}</i></button>`;
const lugares = Object.keys(LUGARES), modos = Object.keys(P.MODOS), tipos = Object.keys(P.TIPOS);
// Calistenia o gym: se ve al abrir la app y cambia el plan completo
const modo = () => `<section class="placa modo-hoy" data-k="modo"><div class="segmentos" style="--n:2;--i:${modos.indexOf(S.perfil.modo)}" role="group" aria-label="Modo de entreno">${modos.map((m) => `<button data-a="modo" data-x="${m}" aria-pressed="${m === S.perfil.modo}">${P.MODOS[m]}</button>`).join('')}</div></section>`;
function entreno() {
  const t = hoy(), hechoHoy = S.sesiones.some((s) => L.clave(s.fecha) === L.clave(Date.now()));
  return `<section class="placa densa" id="entreno-hoy" data-k="entreno">
    <div><h2 class="titulo-entreno">${esc(t.nombre)}</h2><p class="tenue">${hechoHoy ? 'Ya entrenaste hoy. Esto es lo que sigue: ' : ''}${plural(t.items.length, 'ejercicio', 'ejercicios')}, unos <span class="num">${P.minutos(t.items)}</span> minutos${t.programa ? `. ${esc(t.programa.nombre)}, semana ${t.programa.semana} de ${t.programa.semanas}` : ''}</p></div>
    <div class="segmentos tipo-hoy" style="--n:4;--i:${tipos.indexOf(t.tipo)}" role="group" aria-label="Tipo de entreno de hoy">${tipos.map((x) => `<button data-a="tipoHoy" data-x="${x}" aria-pressed="${x === t.tipo}">${P.TIPOS[x]}</button>`).join('')}</div>
    ${t.programa ? '' : `<button class="enlace" data-a="hojaPlan">Plan de la semana: ${P.PLANES[S.perfil.enfoque || 'fuerza'][0]}</button>`}
    ${S.perfil.modo === 'gym' ? '' : `<div class="segmentos" style="--n:3;--i:${lugares.indexOf(S.perfil.lugar)}" role="group" aria-label="Dónde entrenas hoy">${lugares.map((l) => `<button data-a="lugar" data-x="${l}" aria-pressed="${l === S.perfil.lugar}">${LUGARES[l]}</button>`).join('')}</div>`}
    ${t.motivo ? `<div class="nota"><p>${esc(t.motivo)}</p><button class="enlace" data-a="quitarAjuste">Volver al plan original</button></div>` : ''}
    ${t.items.length ? `<ul class="lista">${t.items.map(fila).join('')}</ul><button class="boton" data-a="empezar">${icono('empezar')}${S.activa ? 'Seguir el entreno' : 'Empezar entreno'}</button>
    <div class="opciones"><button class="ficha" data-a="hojaTiempo">${icono('reloj')}${t.limite ? `${t.limite} min` : 'Tiempo'}</button><button class="ficha" data-a="energia" aria-pressed="${t.energia === 'baja'}">Con poca energía</button><button class="ficha" data-a="hojaAjustar">${icono('coach')}Pedir un cambio</button><button class="ficha" data-a="intervalos">${icono('reloj')}Intervalos</button></div>`
    : '<p class="nota">Con este lugar y estas molestias no queda nada para hoy. Cambia el lugar aquí arriba o revisa tus molestias en el perfil.</p>'}</section>`;
}

function razones() {
  const t = hoy(), partes = P.reparto(t.items).slice(0, 5);
  if (!t.items.length) return '';
  return `<section class="placa" data-k="razones"><h2>Por qué este entreno</h2><ul class="motivos">${P.porQue(S, t).map((m) => `<li>${esc(m)}</li>`).join('')}</ul>
    <div class="reparto num">${partes.map(([m, v]) => `<span>${MUSCULOS[m]}</span><i class="tubo" style="--v:${(v / partes[0][1]).toFixed(2)}"></i><span>${v} %</span>`).join('')}</div></section>`;
}

function plan() {
  const p = P.programaDe(S), r = Object.entries(S.retos).map(([id, x]) => [RETOS.find((y) => y.id === id), x]).filter(([y, x]) => y && x.dias.length < y.metas.length)[0], m = S.plan.motivos;
  return `${m.length ? `<section class="placa" data-k="revision"><h2>Lo que cambió esta semana</h2><ul class="motivos">${m.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>` : ''}
  ${r ? `<section class="placa" data-k="reto"><div class="fila"><h2>${esc(r[0].nombre)}</h2><span class="num fuerte">Día ${r[1].dias.length + 1} de ${r[0].metas.length}</span></div><p>Hoy: <b class="num">${num(r[0].metas[r[1].dias.length])}${r[0].unidad === 's' ? ' segundos' : ' repeticiones'}</b> de ${esc(EJ[r[0].ej].nombre.toLowerCase())}, en las series que quieras.</p>${r[1].dias.at(-1) === L.clave(Date.now()) ? '<p class="tenue">Hecho por hoy. Mañana sigue.</p>' : `<button class="boton claro" data-a="retoHecho" data-x="${r[0].id}">${icono('listo')}Marcar el día</button>`}</section>` : ''}
  <section class="placa" data-k="programa">${p ? `<div class="fila"><h2>${esc(p.nombre)}</h2><span class="num fuerte">${p.hechas} de ${p.total}</span></div><i class="tubo menta" style="--v:${(p.hechas / p.total).toFixed(3)}"></i>${p.fin ? '<p>Terminaste el programa. Tu plan vuelve a la rotación normal.</p>' : ''}<button class="enlace" data-a="programa" data-x="${p.id}">Ver el programa</button>`
    : `<h2>Seguir un programa</h2><p class="tenue">Tu plan rota solo. Si buscas una meta concreta, elige un programa de semanas.</p><button class="boton claro" data-a="programas">Ver programas</button>`}</section>`;
}

registrar({
  vistas: { hoy: { html: () => cabecera(saludo(), fecha(Date.now(), { weekday: 'long', day: 'numeric', month: 'long' })) + modo() + semana() + entreno() + razones() + plan() } },
  acciones: {
    programas: () => { ui.biblio = 'prog'; ir('biblioteca'); },
    modo: (m) => {
      if (m === S.perfil.modo) return;
      voltear('#entreno-hoy', () => { P.ponerModo(S.perfil, m); S.hoy = null; guardar(); pintar(); }, 'Y', m === 'gym' ? 1 : -1);
      const p = P.programaDe(S);
      if (p && !p.fin) avisar(`Sigues en «${p.nombre}». El modo se nota cuando lo termines o lo dejes.`);
    },
    hojaPlan: () => abrir('Plan de la semana', () => `<p class="tenue">Se aplica a todos tus entrenos. Arriba, en Hoy, puedes cambiar un día suelto.</p><div class="pila" role="group" aria-label="Plan de la semana">${Object.entries(P.PLANES).map(([k, [n, texto]]) => eleccion('planSemana', k, n, `${texto} ${k === 'fuerza' ? '' : `Tu semana: ${L.enLista(P.tiposDe({ ...S.perfil, enfoque: k }).map((x) => P.TIPOS[x].toLowerCase()))}.`}`, (S.perfil.enfoque || 'fuerza') === k)).join('')}</div>`),
    planSemana: async (k) => { await cerrar(); if (k !== (S.perfil.enfoque || 'fuerza')) voltear('#entreno-hoy', () => { P.ponerPlan(S, k); guardar(); pintar(); }, 'Y'); },
    tipoHoy: (x) => { const de = hoy().tipo; if (x === de) return; voltear('#entreno-hoy', () => { soloHoy({ tipo: x, ajuste: null, cambios: {} }); pintar(); }, 'Y', tipos.indexOf(x) > tipos.indexOf(de) ? 1 : -1); },
    lugar: (l) => { if (l === S.perfil.lugar) return; voltear('#entreno-hoy', () => { S.perfil.lugar = l; S.perfil.antes = null; S.perfil.equipo = S.perfil.lugares[l]; if (S.hoy) S.hoy.ajuste = null; guardar(); pintar(); }, 'Y', lugares.indexOf(l) > lugares.indexOf(S.perfil.lugar) ? 1 : -1); },
    energia: () => { soloHoy({ energia: hoy().energia === 'baja' ? null : 'baja' }); pintar(); },
    hojaTiempo: () => abrir('Cuánto tiempo tienes', () => `<p class="tenue">Quito series, y al final ejercicios, hasta que quepa. Solo vale para hoy.</p><div class="opciones">${[20, 30, 45, 60, 0].map((m) => `<button class="ficha" data-a="tiempo" data-x="${m}" aria-pressed="${hoy().limite === m}">${m ? `${m} minutos` : 'Sin límite'}</button>`).join('')}</div>`),
    tiempo: (m) => { cerrar(); soloHoy({ minutos: Number(m) }); voltear('#entreno-hoy', pintar, 'X'); },
    quitarAjuste: () => { soloHoy({ ajuste: null }); voltear('#entreno-hoy', pintar, 'Y', -1); },
    hojaAjustar: () => {
      if (!hayIA()) { ir('coach'); return avisar('Activa el coach para pedir cambios.'); }
      abrir('Pedir un cambio', () => (ui.ajustando ? '<p role="status">Rehaciendo tu entreno. Tarda unos segundos.</p>' : `<form data-f="ajustar" class="pila"><label class="campo">¿Qué cambió hoy?<textarea class="texto" name="pedido" rows="3" placeholder="Tengo 20 minutos y no hay barra" required></textarea></label><button class="boton">Rehacer el entreno</button></form><div class="opciones">${['Solo tengo 25 minutos', 'Hoy no tengo barra', 'Quiero algo más suave'].map((x) => `<button class="ficha" data-a="pedirAjuste" data-x="${x}">${x}</button>`).join('')}</div>`));
    },
    pedirAjuste: async (pedido) => {
      ui.ajustando = true; pintar();
      try {
        const items = hoy().items, r = await api('ajustar', { pedido, items, disponibles: P.disponibles(S, items), contexto: L.contextoCoach(S, hoy()) });
        soloHoy({ ajuste: r, minutos: 0, cambios: {}, energia: null }); cerrar(); voltear('#entreno-hoy', pintar);
      } catch (e) { avisar(e.message); } finally { ui.ajustando = false; pintar(); }
    },
    retoHecho: (id) => { S.retos[id].dias.push(L.clave(Date.now())); guardar(); voltear('[data-k=reto]', pintar, 'X'); },
  },
  formularios: { ajustar: (d) => accion('pedirAjuste', d.get('pedido')) },
});
