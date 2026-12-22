// Progreso: calendario del mes, racha y pausas, semana contra semana, volumen por músculo, un ejercicio en el tiempo, récords, logros, tu año, historial y otras actividades.
import { S, $, ui, esc, num, uni, plural, fecha, registrar, cabecera, pintar, guardar, abrir, cerrar, avisar, accion } from '../nucleo/nucleo.js';
import { voltear, contar, quieto } from '../nucleo/movimiento.js';
import { icono, monigote, insignia, grafica, tono } from '../nucleo/dibujos.js';
import { cuerpo, lados } from '../nucleo/mapa.js';
import { EJ, MUSCULOS } from '../datos/datos.js';
import { clave, enLista, rachaDias, racha, enPausa, resumenAnual, vale } from '../logica/logica.js';
import { RANGOS } from '../logica/rangos.js';
import * as G from '../logica/logros.js';

// Lo que se elige en esta pantalla y no se guarda. Todo cuelga de una sola llave para no chocar con otras pantallas
const P = () => (ui.progreso ??= { mes: null, dias: 7, musculo: null, todos: false, ej: null, medida: 'serie', rango: '3m', logros: false, hist: 20, otras: 5, motivo: 'Viaje', tipo: 'Correr', dia: null, sesion: null, edita: null, logro: null });
const OTRAS = ['Correr', 'Bici', 'Nadar', 'Fútbol', 'Caminar', 'Yoga', 'Escalar', 'Otra'], MOTIVOS = ['Viaje', 'Enfermedad', 'Descanso'];
const corta = { day: 'numeric', month: 'short' }, larga = { weekday: 'long', day: 'numeric', month: 'long' }, conAnio = { day: 'numeric', month: 'long', year: 'numeric' };
const hoyClave = () => clave(Date.now());
const numero = (v) => Number(String(v ?? '').trim().replace(',', '.'));
const diaValido = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v || '');

// avisar() mete el aviso dentro de la hoja abierta y el núcleo lo borra al cambiar o cerrar la hoja: aquí se rescata, como en Biblioteca
const aviso = $('#aviso'), hoja = $('#hoja');
new MutationObserver(() => { if (!aviso.isConnected) (hoja.open ? hoja : document.body).append(aviso); }).observe(hoja, { childList: true });
const avisa = (texto, op) => { if (!aviso.isConnected) document.body.append(aviso); avisar(texto, op); };
// Los errores de un formulario salen dentro de la hoja, junto al botón: un aviso abajo taparía justo el botón que hay que volver a tocar
const fallo = (texto) => {
  const el = $('dialog[open] [data-fallo]');
  if (!el) return texto && avisa(texto);
  el.textContent = texto; if (texto) el.scrollIntoView({ block: 'nearest' });
};
const espacioFallo = '<p class="nota prog-fallo" role="status" data-fallo></p>';

// Si algo de una parte sale mal con datos raros, solo esa placa avisa y el resto de la pantalla sigue
const seccion = (k, titulo, f) => {
  try { return f(); } catch (e) {
    console.error(`Progreso, ${k}:`, e);
    return `<section class="placa" data-k="${k}"><h2>${titulo}</h2><p class="nota">No pude armar esta parte con tus datos. Siguen guardados. Cierra la app y ábrela de nuevo; si pasa otra vez, descarga una copia en Perfil y ajustes.</p></section>`;
  }
};

/* ---------- Calendario ---------- */
// Un disco por día: morado si entrenaste (más grande con más series), claro si hiciste otra actividad, raya si estabas en pausa y aro menta hoy
const celda = (c) => {
  if (!c) return '<td></td>';
  const hay = c.entrenos || c.otras, raya = c.pausa && !hay;
  const dicho = [fecha(G.deClave(c.clave), { day: 'numeric', month: 'long' }), c.hoy && 'hoy', c.entrenos && `${plural(c.entrenos, 'entreno', 'entrenos')}, ${plural(c.series, 'serie', 'series')}`, c.otras && plural(c.otras, 'otra actividad', 'otras actividades'), c.pausa && `pausa por ${c.pausa.toLowerCase()}`, c.futuro && 'todavía no llega'].filter(Boolean).join(', ');
  return `<td><button class="prog-dia ${c.entrenos ? 'entreno' : c.otras ? 'otra' : ''} ${c.entrenos && c.otras ? 'con-otra' : ''} ${raya ? 'pausa' : ''} ${c.hoy ? 'hoy' : ''}" data-a="progDia" data-x="${c.clave}" ${c.futuro ? 'disabled' : ''} ${c.hoy ? 'aria-current="date"' : ''} aria-label="${esc(dicho)}">${raya ? '<i class="prog-raya"></i>' : `<i class="prog-disco" ${c.tam ? `style="--e:${c.tam.toFixed(2)}"` : ''}></i>`}<span class="num">${c.dia}</span></button></td>`;
};
function calendario() {
  const t = Date.now(), lim = G.limitesCalendario(S, t), v = G.mesVecino(P().mes || lim.hasta, 0, lim), m = G.calendario(S, v.anio, v.mes, t), r = m.resumen;
  const idx = (x) => x.anio * 12 + x.mes, nombre = fecha(m.t, { month: 'long', year: 'numeric' });
  const partes = [r.entrenos && plural(r.entrenos, 'entreno', 'entrenos'), r.otras && plural(r.otras, 'otra actividad', 'otras actividades'), r.pausas && plural(r.pausas, 'día en pausa', 'días en pausa')].filter(Boolean);
  return `<section class="placa densa prog-cal" id="prog-mes" data-k="mes">
    <div class="fila prog-cab"><div><h2>${fecha(m.t, { month: 'long' })} <span class="tenue">${m.anio}</span></h2><p class="tenue" role="status"><span class="oculto">${nombre}: </span>${partes.length ? enLista(partes) : 'Sin registros este mes'}</p></div>
      <div class="prog-nav"><button class="redondo" data-a="progMes" data-x="-1" aria-label="Mes anterior" ${idx(v) > idx(lim.desde) ? '' : 'disabled'}>${icono('volver')}</button><button class="redondo" data-a="progMes" data-x="1" aria-label="Mes siguiente" ${idx(v) < idx(lim.hasta) ? '' : 'disabled'}>${icono('sigue')}</button></div></div>
    <div class="prog-desliza" data-desliza><table class="prog-tabla"><caption class="oculto">Calendario de ${nombre}</caption>
      <thead><tr>${['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'].map((d) => `<th scope="col"><span aria-hidden="true">${d === 'miércoles' ? 'X' : d[0].toUpperCase()}</span><span class="oculto">${d}</span></th>`).join('')}</tr></thead>
      <tbody>${m.semanas.map((s) => `<tr>${s.map(celda).join('')}</tr>`).join('')}</tbody></table></div>
    <ul class="prog-leyenda chico" aria-label="Qué significa cada marca"><li><i class="prog-mini entreno"></i>Entreno, más grande con más series</li><li><i class="prog-mini otra"></i>Otra actividad</li><li><i class="prog-mini raya"></i>Pausa</li><li><i class="prog-mini hoy"></i>Hoy</li></ul>
    ${idx(v) < idx(lim.hasta) ? '<button class="enlace" data-a="progMes" data-x="0">Volver a este mes</button>' : ''}</section>`;
}

/* ---------- Racha y pausa ---------- */
const rangoPausa = (p) => (!p.hasta ? `Desde el ${fecha(p.desde, corta)}, sin fecha final` : clave(p.desde) === clave(p.hasta) ? `El ${fecha(p.desde, corta)}` : `Del ${fecha(p.desde, corta)} al ${fecha(p.hasta, corta)}`);
function rachaPlaca() {
  const t = Date.now(), dias = rachaDias(S, t), meta = S.perfil?.dias || 3, semanas = racha(S.sesiones, meta, t), activa = enPausa(S.pausas, t);
  const otras = S.pausas.map((p, i) => ({ p, i })).filter(({ p }) => p !== activa).sort((a, b) => b.p.desde - a.p.desde).slice(0, 3);
  return `<section class="placa prog-racha" data-k="racha" id="prog-racha"><h2>Racha</h2>
    <div class="prog-cifras"><div><span class="fila prog-llama">${icono('fuego')}<b class="num" data-cuenta>${dias}</b></span><span>${dias === 1 ? 'día de racha' : 'días de racha'}</span></div><div><b class="num" data-cuenta>${semanas}</b><span>${semanas === 1 ? 'semana cumplida' : 'semanas cumplidas'}</span></div></div>
    <p class="tenue">${dias ? 'Aguanta hasta 2 días de descanso seguidos.' : 'Entrena hoy y empieza una racha.'} Una semana cumplida son ${meta} ${meta === 1 ? 'día' : 'días'} de entreno.</p>
    ${activa ? `<div class="nota"><p>En pausa por ${esc((activa.motivo || 'descanso').toLowerCase())} desde el ${fecha(activa.desde)}${activa.hasta ? `, hasta el ${fecha(activa.hasta)}` : ''}. Tu racha no suma ni se rompe.</p><button class="boton claro" data-a="progPausaFin">${icono('empezar')}Terminar pausa</button></div>`
    : `<button class="boton claro" data-a="progPausar">${icono('pausa')}Pausar racha</button>`}
    ${otras.length ? `<ul class="lista prog-pausas" aria-label="Pausas">${otras.map(({ p, i }) => `<li data-k="p${i}-${p.desde}"><div class="item"><span class="cuerpo-item"><b>${esc(p.motivo || 'Pausa')}</b><span class="tenue chico">${rangoPausa(p)}</span></span><button class="redondo" data-a="progPausaBorrar" data-x="${i}" aria-label="Borrar la pausa por ${esc((p.motivo || 'descanso').toLowerCase())} del ${fecha(p.desde, corta)}">${icono('borrar')}</button></div></li>`).join('')}</ul>` : ''}</section>`;
}
const contenidoPausa = () => `<form data-f="progPausa" class="pila"><p class="tenue">Mientras dure la pausa, tu racha ni suma ni se rompe. Sirve para un viaje, una enfermedad o un descanso largo.</p>
  <div class="pila"><b id="pausa-motivo">Motivo</b><div class="opciones" role="radiogroup" aria-labelledby="pausa-motivo">${MOTIVOS.map((m) => `<label><input type="radio" name="motivo" value="${m}" data-c="progMotivo" ${P().motivo === m ? 'checked' : ''}><span class="ficha">${m}</span></label>`).join('')}</div></div>
  <label class="campo">Desde<input class="texto" type="date" name="desde" value="${hoyClave()}" required></label>
  <label class="campo">Hasta<small>Si no sabes cuándo vuelves, déjalo vacío y termina la pausa cuando quieras.</small><input class="texto" type="date" name="hasta"></label>
  ${espacioFallo}<button class="boton">${icono('pausa')}Guardar pausa</button></form>`;

/* ---------- Esta semana y la pasada ---------- */
const UNIDAD = { entrenos: ['entreno', 'entrenos'], series: ['serie', 'series'], kilos: ['kilo', 'kilos'], minutos: ['minuto', 'minutos'] }, TITULO = { entrenos: 'Entrenos', series: 'Series', kilos: 'Kilos con peso extra', minutos: 'Minutos' };
function semanaPlaca() {
  const v = G.semanaVs(S, Date.now());
  if (v.vacia) return '<section class="placa" data-k="semana"><h2>Esta semana y la pasada</h2><p class="nota">Todavía no registras entrenos. Cuando hagas el primero, aquí lo comparo con la semana pasada.</p></section>';
  const palabras = (f) => {
    const [uno, varios] = UNIDAD[f.id];
    if (!f.esta && !f.misma) return f.id === 'kilos' && !f.pasada ? 'Sin peso extra en las dos semanas' : f.pasada ? 'A esta altura, nada en ninguna de las dos semanas' : 'Nada en las dos semanas todavía';
    return f.dif === 0 ? 'Vas igual que la semana pasada' : `Vas ${plural(Math.abs(f.dif), uno, varios)} ${f.dif > 0 ? 'más' : 'menos'} que la semana pasada`;
  };
  return `<section class="placa prog-semana" data-k="semana"><div><h2>Esta semana y la pasada</h2><p class="tenue">Comparo con la semana pasada hasta este mismo momento, para que sea justo.</p></div>
    <ul class="prog-clave chico" aria-hidden="true"><li><i class="prog-mini entreno"></i>Esta semana</li><li><i class="prog-mini acero"></i>La pasada, a esta altura</li></ul>
    <ul class="prog-vs">${v.filas.map((f) => `<li data-k="${f.id}"><h3>${TITULO[f.id]}</h3><p>${palabras(f)}</p>
      <div class="prog-tubos num" aria-label="Esta semana ${num(f.esta)}, la pasada a esta altura ${num(f.misma)}"><i class="tubo" style="--v:${f.vEsta.toFixed(3)}"></i><b>${num(f.esta)}</b><i class="tubo acero" style="--v:${f.vMisma.toFixed(3)}"></i><b>${num(f.misma)}</b></div>
      <p class="tenue chico num">La semana pasada entera: ${num(f.pasada)}</p></li>`).join('')}</ul></section>`;
}

/* ---------- Volumen por músculo ---------- */
const VEREDICTO = { falta: 'Te falta', bien: 'Vas bien', paso: 'Te pasaste' }, COLOR_TUBO = { falta: '', bien: 'menta', paso: 'hondo' };
function volumenPlaca() {
  const p = P(), v = G.volumenPorMusculo(S, p.dias, Date.now()), por = Object.fromEntries(v.musculos.map((x) => [x.m, x])), sel = p.musculo && por[p.musculo];
  const cuanto = (x) => (p.dias === 7 ? `${plural(x.series, 'serie', 'series')} en 7 días` : `${plural(x.semana, 'serie', 'series')} por semana`);
  const mapa = cuerpo('volumen', { titulo: 'Volumen por músculo', color: (m) => (por[m]?.semana > 0 ? tono(por[m].tono) : null), etiqueta: (m) => `${MUSCULOS[m]}: ${cuanto(por[m])}, ${VEREDICTO[por[m].estado].toLowerCase()}`, accion: 'progMusculo', elegido: p.musculo });
  const fila = (x) => `<li data-k="${x.m}"><button class="prog-m toca" data-a="progMusculo" data-x="${x.m}" aria-pressed="${p.musculo === x.m}" aria-label="${MUSCULOS[x.m]}: ${cuanto(x)}, ${VEREDICTO[x.estado].toLowerCase()}"><span class="prog-m-n">${MUSCULOS[x.m]}</span><b class="prog-m-e ${x.estado}">${VEREDICTO[x.estado]}</b>
    <span class="prog-m-t" aria-hidden="true"><i class="tubo ${COLOR_TUBO[x.estado]}" style="--v:${x.v.toFixed(3)}"></i><i class="prog-franja" style="--a:${v.franja[0].toFixed(3)};--b:${v.franja[1].toFixed(3)}"></i></span><span class="prog-m-s num" aria-hidden="true">${p.dias === 7 ? x.series : num(x.semana)}</span></button></li>`;
  const detalle = sel ? `<div class="nota" data-k="detalle"><p><b>${MUSCULOS[sel.m]}</b>: ${cuanto(sel)}. ${sel.estado === 'falta' ? `Te ${v.bajo - sel.semana === 1 ? 'falta 1 serie' : `faltan ${num(v.bajo - sel.semana)} series`} por semana para llegar a ${v.bajo}.` : sel.estado === 'bien' ? `Vas bien: tu meta es de ${v.bajo} a ${v.alto} por semana.` : `Pasaste las ${v.alto} series por semana que busca tu objetivo.`}</p><button class="enlace" data-a="musculo" data-x="${sel.m}">Ver ejercicios de ${MUSCULOS[sel.m].toLowerCase()}</button></div>`
    : '<p class="tenue chico" data-k="detalle">Toca un músculo del mapa o de la lista para ver su detalle.</p>';
  const visibles = p.todos ? v.musculos : v.musculos.slice(0, 6);
  return `<section class="placa prog-vol" data-k="volumen"><h2>Volumen por músculo</h2>
    <div class="segmentos" style="--n:2;--i:${p.dias === 7 ? 0 : 1}" role="group" aria-label="Periodo del volumen">${[7, 28].map((d) => `<button data-a="progVol" data-x="${d}" aria-pressed="${p.dias === d}">${d} días</button>`).join('')}</div>
    <div class="prog-vol-cuerpo"><div class="prog-vol-mapa">${mapa}${lados('volumen')}</div>
      <div class="prog-vol-datos"><p class="prog-gran"><b class="num" data-cuenta>${v.series}</b> series en ${p.dias} días</p><p class="tenue">Tu meta es de ${v.bajo} a ${v.alto} series por semana en cada músculo. Mientras más oscuro el morado, más series.</p>${detalle}</div></div>
    <p class="tenue chico">${p.dias === 7 ? 'Series de los últimos 7 días.' : 'Promedio de series por semana en los últimos 28 días.'} La franja blanca marca tu meta.</p>
    <ul class="prog-musc">${visibles.map(fila).join('')}</ul>
    <button class="enlace" data-a="progTodos" aria-expanded="${p.todos}">${p.todos ? 'Ver menos músculos' : `Ver los ${v.musculos.length} músculos`}</button></section>`;
}

/* ---------- Un ejercicio en el tiempo ---------- */
const PERIODOS = [['3m', '3 meses'], ['1a', '1 año'], ['todo', 'Todo']], MEDIDAS = [['serie', 'Mejor serie'], ['volumen', 'Volumen'], ['rm', 'Máximo estimado']];
function ejercicioPlaca() {
  const p = P(), hechos = G.ejerciciosHechos(S);
  if (!hechos.length) return '<section class="placa densa" data-k="ejercicio"><h2>Un ejercicio en el tiempo</h2><p class="nota">Cuando registres entrenos, aquí verás cómo cambia cada ejercicio: su mejor serie, su volumen y su máximo estimado.</p></section>';
  const id = hechos.some((h) => h.id === p.ej) ? p.ej : hechos[0].id, e = EJ[id], d = G.evolucion(S, id, p.medida, p.rango, Date.now()), pts = d.puntos;
  const kilos = d.unidad === ' kg', palabra = kilos ? 'kilos' : d.unidad === ' s' ? 'segundos' : 'repeticiones';
  const que = { serie: kilos ? 'kilos en tu mejor serie' : `${palabra} en tu mejor serie`, volumen: kilos ? 'kilos movidos en total' : `${palabra} en total`, rm: 'kilos de máximo estimado a una repetición' }[d.medida];
  const a = pts[0], z = pts.at(-1);
  const resumen = !pts.length ? `<p class="nota">No hay sesiones de ${esc(e.nombre.toLowerCase())} en este periodo. Tienes ${plural(d.sesiones, 'sesión', 'sesiones')} en total: prueba con un periodo más largo.</p>`
    : pts.length === 1 ? `<p class="nota">Una sola sesión en este periodo: ${num(z.v)} ${que}. Con la segunda ya se ve el cambio.</p>`
    : `<p>${z.v === a.v ? `Sigues en ${num(z.v)} ${palabra}` : `Pasaste de ${num(a.v)} a ${num(z.v)} ${palabra}`}${d.medida === 'volumen' ? ' en total por sesión' : ''} entre el ${fecha(a.t, corta)} y el ${fecha(z.t, corta)}, en ${plural(pts.length, 'sesión', 'sesiones')}.</p>${d.medida === 'rm' ? '<p class="tenue chico">Es una estimación: sale de tus repeticiones y tus kilos.</p>' : ''}`;
  const llave = `g-${id}-${d.medida}-${p.rango}-${pts.length}-${z?.t}-${z?.v}`, i = (lista, k) => lista.findIndex((x) => x[0] === k);
  return `<section class="placa densa prog-ej" data-k="ejercicio"><h2>Un ejercicio en el tiempo</h2>
    <label class="campo">Ejercicio<select class="texto" data-c="progEj">${hechos.map((h) => `<option value="${h.id}" ${h.id === id ? 'selected' : ''}>${esc(EJ[h.id].nombre)}, ${plural(h.veces, 'vez', 'veces')}</option>`).join('')}</select></label>
    <div class="segmentos" style="--n:3;--i:${i(PERIODOS, p.rango)}" role="group" aria-label="Periodo de la gráfica">${PERIODOS.map(([k, t]) => `<button data-a="progRango" data-x="${k}" aria-pressed="${p.rango === k}">${t}</button>`).join('')}</div>
    <div class="segmentos" style="--n:3;--i:${i(MEDIDAS, d.medida)}" role="group" aria-label="Qué medir">${MEDIDAS.map(([k, t]) => `<button data-a="progMedida" data-x="${k}" aria-pressed="${d.medida === k}" ${k === 'rm' && !d.hayRm ? 'disabled' : ''}>${t}</button>`).join('')}</div>
    ${d.hayRm ? '' : '<p class="tenue chico">El máximo estimado solo existe en ejercicios con peso.</p>'}
    <div id="prog-graf" class="pila" data-k="${llave}" data-fijo>${pts.length > 1 ? grafica(pts, d.unidad, { etiqueta: `${e.nombre}, ${que}` }) : ''}${resumen}</div></section>`;
}

/* ---------- Récords ---------- */
function recordsPlaca() {
  const r = G.recordsDe(S);
  return `<section class="placa prog-records" data-k="records"><h2>Récords</h2>${r.length ? `<ul class="lista">${r.map((x) => `<li data-k="${x.ej}-${x.fecha}"><button class="item toca" data-a="ejercicio" data-x="${x.ej}">${monigote(EJ[x.ej].pose)}<span class="cuerpo-item"><b>${esc(EJ[x.ej].nombre)}</b><span class="tenue chico">${x.tipo}: ${x.texto}${x.antes ? `. Antes: ${x.antes}` : ''}</span></span><span class="dato num">${fecha(x.fecha, corta)}</span></button></li>`).join('')}</ul>`
    : '<p class="nota">Todavía no hay récords. Cada vez que superes tu mejor serie de un ejercicio, aparece aquí con su fecha. La primera vez que haces un ejercicio no cuenta como récord.</p>'}</section>`;
}

/* ---------- Logros ---------- */
const ICONO = { 'primer-entreno': 'hoy', 'entrenos-10': 'hoy', 'entrenos-100': 'hoy', 'semana-1': 'calendario', 'semanas-4': 'calendario', 'semanas-12': 'calendario', 'racha-7': 'fuego', 'racha-30': 'fuego', 'un-anio': 'calendario', 'dominada-1': 'subir', 'dominadas-10': 'subir', 'fondos-10': 'bajar', 'flexiones-100': 'bajar', 'pino-30': 'niveles', 'front-1': 'niveles', 'muscleup-1': 'niveles', 'lsit-1': 'niveles', 'pistol-1': 'niveles', 'colgado-60': 'reloj', 'habilidad-completa': 'meta', 'toneladas-10': 'peso', 'series-1000': 'peso', 'todos-musculos': 'cuerpo', 'actividad-1': 'persona', 'volver-pausa': 'pausa' };
const oscuro = (hex) => { const n = parseInt(hex.slice(1), 16); return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) < 150; };
// El disco de un logro. Hecho: metal grabado con su icono. Por hacer: disco hueco con un aro menta que se llena con el avance. Los rangos usan el material de su rango
function placaLogro(l, tam = 72) {
  const rango = l.id.startsWith('rango-') && RANGOS.find(([n]) => `rango-${n.toLowerCase()}` === l.id), m = rango ? rango[2] : '#6b2fd9';
  return `<span class="prog-fondo ${l.hecho ? 'hecha' : ''}" style="--t:${tam}px;--m:${m};--g:${oscuro(m) ? '#fff' : '#1b1636'}" aria-hidden="true">${l.hecho ? '' : `<svg class="prog-anillo" viewBox="0 0 72 72"><circle cx="36" cy="36" r="33" class="surco"/><circle cx="36" cy="36" r="33" class="vuelta" pathLength="1" style="stroke-dashoffset:${(1 - l.avance).toFixed(3)}"/></svg>`}<span class="prog-placa">${icono(ICONO[l.id] || 'meta')}</span></span>`;
}
function logrosPlaca() {
  const p = P(), todos = G.logrosDe(S, Date.now()), hechos = todos.filter((l) => l.hecho).sort((a, b) => b.fecha - a.fecha), faltan = todos.filter((l) => !l.hecho).sort((a, b) => b.avance - a.avance);
  const arriba = Math.min(hechos.length, 6), visibles = p.logros ? [...hechos, ...faltan] : [...hechos.slice(0, arriba), ...faltan.slice(0, 9 - arriba)];
  const celdaLogro = (l) => `<li data-k="${l.id}"><button class="prog-logro toca ${l.hecho ? 'hecho' : ''}" data-a="progLogro" data-x="${l.id}" aria-label="${esc(l.nombre)}. ${l.hecho ? `Conseguido el ${fecha(l.fecha, conAnio)}` : esc(l.falta)}">${placaLogro(l)}<b>${esc(l.nombre)}</b><span class="chico ${l.hecho ? 'num' : ''}">${l.hecho ? fecha(l.fecha, corta) : esc(l.falta)}</span></button></li>`;
  return `<section class="placa tinta prog-logros" data-k="logros"><div class="fila"><h2>Logros</h2><b class="num prog-cuentalogros">${hechos.length} de ${todos.length}</b></div>
    <i class="tubo menta" style="--v:${(hechos.length / todos.length).toFixed(3)}" aria-hidden="true"></i>
    <ul class="prog-discos">${visibles.map(celdaLogro).join('')}</ul>
    <button class="boton claro" data-a="progLogros" aria-expanded="${p.logros}">${p.logros ? 'Ver menos' : `Ver los ${todos.length} logros`}</button></section>`;
}
function contenidoLogro() {
  const l = G.logrosDe(S, Date.now()).find((x) => x.id === P().logro);
  if (!l) return '<p class="nota">Este logro ya no existe.</p>';
  return `<div class="prog-logro-grande">${placaLogro(l, 112)}</div><p class="centro">${esc(l.detalle)}</p>
    ${l.hecho ? `<p class="nota centro">Conseguido el ${fecha(l.fecha, conAnio)}.</p>` : `<div class="nota pila"><p>${esc(l.falta)}.</p><i class="tubo menta" style="--v:${l.avance.toFixed(3)}"></i><p class="tenue chico num">Llevas ${Math.round(l.avance * 100)} %</p></div>`}`;
}

/* ---------- Tu año ---------- */
function anioPlaca() {
  const a = G.anioDeResumen(S, Date.now());
  if (!a) return '<section class="placa morada prog-anio-hero" data-k="anio"><h2>Tu año</h2><p>Aparece cuando registres tu primer entreno. Ahí verás tus días, tus series y tu rango.</p></section>';
  return `<section class="placa morada prog-anio-hero" data-k="anio"><p class="fuerte">${a.anio === new Date().getFullYear() ? 'Tu año hasta hoy' : 'Tu año'}</p><h2 class="prog-anio-num">${a.anio}</h2><p>Entrenaste ${plural(a.dias, 'día', 'días')}${a.anio === new Date().getFullYear() ? ' este año' : ''}. Míralo lámina por lámina.</p>
    <button class="boton claro" data-a="progAnio">${icono('empezar')}Ver mi año</button></section>`;
}
// Cada lámina es una cara del cubo. El número de cada una cuenta desde cero cuando llega
function laminas(r) {
  const h = r.min >= 90 ? `${num(r.min / 60)} horas` : plural(r.min, 'minuto', 'minutos'), fav = EJ[r.favorito.ej], parcial = r.anio === new Date().getFullYear();
  const cuenta = (n) => `<b class="prog-cuenta num" data-final="${num(n)}">${num(n)}</b>`;
  const sube = r.ahora && r.antes ? r.ahora.orden - r.antes.orden : 0;
  const rangos = r.ahora ? `<div class="prog-rangos">${r.antes ? `<div>${insignia(r.antes, 88)}<span>${r.antes.texto}</span><span class="chico">Al empezar</span></div>` : ''}<div>${insignia(r.ahora, 88)}<span>${r.ahora.texto}</span><span class="chico">${parcial ? 'Hoy' : 'Al cerrar'}</span></div></div>
    <p>${!r.antes ? `Empezaste el año sin rango y ${parcial ? 'hoy estás en' : 'lo cerraste en'} ${r.ahora.texto}.` : sube > 0 ? `Subiste ${plural(sube, 'muesca', 'muescas')} de rango este año.` : `Sigues en ${r.ahora.texto}. Mantener el rango también cuenta.`}</p>`
    : '<p>Todavía no tienes rango. Se calcula cuando registras ejercicios de al menos 4 grupos de músculos.</p>';
  const caras = [
    `<p class="prog-pre">${parcial ? 'Tu año hasta hoy' : 'Tu año'}</p><h3 class="prog-gigante">${r.anio}</h3><p class="prog-grande">${cuenta(r.dias)} ${r.dias === 1 ? 'día' : 'días'} con entreno</p><p>${plural(r.entrenos, 'entreno', 'entrenos')} en total.</p>`,
    `<p class="prog-pre">Tu trabajo</p><h3 class="prog-gigante">${cuenta(r.series)}</h3><p class="prog-grande">series</p><ul class="prog-datos"><li>${plural(r.reps, 'repetición', 'repeticiones')}</li>${r.segundos >= 60 ? `<li>${plural(Math.round(r.segundos / 60), 'minuto', 'minutos')} en posiciones sostenidas</li>` : ''}${r.kg ? `<li>${num(Math.round(r.kg))} kilos movidos con peso extra</li>` : ''}<li>${h} de entrenamiento</li></ul>`,
    `<p class="prog-pre">Tu ejercicio del año</p>${fav ? `<div class="prog-mono" aria-hidden="true">${monigote(fav.pose, !quieto())}</div><h3 class="prog-grande">${esc(fav.nombre)}</h3><p>Lo hiciste en ${cuenta(r.favorito.veces)} ${r.favorito.veces === 1 ? 'entreno' : 'entrenos'}.</p>` : '<h3 class="prog-grande">Sin favorito todavía</h3>'}`,
    `<p class="prog-pre">Cuándo entrenaste</p><h3 class="prog-gigante prog-mes">${fecha(new Date(r.anio, r.mes, 1), { month: 'long' })}</h3><p class="prog-grande">fue tu mes con más entrenos</p><ul class="prog-datos"><li>Tu día favorito: ${['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'][r.diaSemana]}.</li>${r.larga?.min > 0 ? `<li>Tu entreno más largo: ${plural(r.larga.min, 'minuto', 'minutos')}, el ${fecha(r.larga.fecha)}.</li>` : ''}</ul>`,
    `<p class="prog-pre">Tu rango</p>${rangos}`,
    `<p class="prog-pre">Eso fue todo</p><h3 class="prog-grande">Tu ${r.anio} en Palanca</h3><p>Puedes compartirlo con quien quieras.</p><button class="boton" data-a="compartir" data-x="anio:${r.anio}">${icono('compartir')}Compartir mi año</button><button class="boton claro" data-a="cerrar">Cerrar</button>`,
  ], tonos = ['a', 'b', 'c', 'a', 'b', 'd'];
  return `<div class="prog-anio"><ol class="prog-avance" aria-label="Láminas de tu año">${caras.map((_, i) => `<li><button data-a="progLamina" data-x="${i}" aria-label="Lámina ${i + 1} de ${caras.length}"></button></li>`).join('')}</ol>
    <div class="prog-escena"><div class="prog-cubo">${caras.map((c, i) => `<section class="prog-lamina ${tonos[i]}" aria-roledescription="lámina" aria-label="${i + 1} de ${caras.length}">${c}</section>`).join('')}</div></div>
    <div class="prog-pasos"><button class="redondo" data-a="progLamina" data-x="ant" aria-label="Lámina anterior">${icono('volver')}</button><span class="num fuerte" role="status" id="prog-donde"></span><button class="redondo" data-a="progLamina" data-x="sig" aria-label="Lámina siguiente">${icono('sigue')}</button></div></div>`;
}
// El cubo: pos va de 0 a n - 1 y puede tener decimales mientras el dedo arrastra. Cada cara gira alrededor del eje que pasa por el centro
const cubo = { i: 0, pos: 0, reloj: 0, vistas: new Set() };
const caras = () => [...document.querySelectorAll('.prog-lamina')];
function colocar(pos) {
  const escena = $('.prog-escena'), w = escena?.clientWidth;
  if (!w) return;
  cubo.pos = pos; $('.prog-cubo').style.setProperty('--w', `${w}px`);
  caras().forEach((c, k) => { const d = k - pos; c.style.visibility = Math.abs(d) < 1 ? 'visible' : 'hidden'; c.style.transform = `rotateY(${(d * 90).toFixed(2)}deg) translateZ(${w / 2}px)`; });
}
function marcar(i) {
  const n = caras().length;
  document.querySelectorAll('.prog-avance button').forEach((b, k) => { b.classList.toggle('hecha', k <= i); if (k === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
  const [ant, sig] = document.querySelectorAll('.prog-pasos .redondo'); if (ant) { ant.disabled = i === 0; sig.disabled = i === n - 1; }
  const donde = $('#prog-donde'); if (donde) donde.textContent = `${i + 1} de ${n}`;
}
// Los números de una lámina cuentan desde cero la primera vez que llega
function llegada(i) {
  if (cubo.vistas.has(i)) return; cubo.vistas.add(i);
  caras()[i]?.querySelectorAll('.prog-cuenta').forEach((el) => contar(el, '0', el.dataset.final));
}
function irLamina(destino) {
  const n = caras().length, i = Math.max(0, Math.min(n - 1, Math.round(destino))), desde = cubo.pos;
  cancelAnimationFrame(cubo.reloj); cubo.i = i; marcar(i);
  if (quieto() || desde === i) { colocar(i); llegada(i); return; }
  const t0 = performance.now(), paso = (t) => {
    const k = Math.min(1, (t - t0) / 520);
    colocar(desde + (i - desde) * (1 - (1 - k) ** 3));
    if (k < 1) cubo.reloj = requestAnimationFrame(paso); else llegada(i);
  };
  cubo.reloj = requestAnimationFrame(paso);
}
function abrirAnio() {
  const a = G.anioDeResumen(S, Date.now()), r = a && resumenAnual(S, a.anio);
  if (!r) return avisa('Todavía no hay entrenos para armar tu año.');
  cubo.i = 0; cubo.pos = 0; cubo.vistas = new Set();
  abrir(`Tu año ${r.anio}`, laminas(r), { clase: 'prog-anio-hoja', alCerrar: () => cancelAnimationFrame(cubo.reloj) });
  const listo = (n = 0) => { if ($('.prog-escena')) { colocar(0); marcar(0); llegada(0); } else if (n < 40) requestAnimationFrame(() => listo(n + 1)); };
  listo();
}
// Arrastrar con el dedo gira el cubo; un toque pasa a la siguiente (o a la anterior si tocas el borde izquierdo)
let arrastre = null;
addEventListener('pointerdown', (e) => {
  const escena = e.target.closest?.('.prog-escena');
  if (!escena || e.target.closest('button, a')) return;
  cancelAnimationFrame(cubo.reloj);
  arrastre = { x: e.clientX, t: e.timeStamp, base: cubo.pos, ancho: escena.clientWidth, movido: false, id: e.pointerId };
});
addEventListener('pointermove', (e) => {
  if (!arrastre || e.pointerId !== arrastre.id) return;
  const dx = e.clientX - arrastre.x;
  if (!arrastre.movido && Math.abs(dx) < 8) return;
  arrastre.movido = true; colocar(Math.max(0, Math.min(caras().length - 1, arrastre.base - dx / arrastre.ancho)));
});
const soltar = (e) => {
  if (!arrastre || e.pointerId !== arrastre.id) return;
  const a = arrastre, dx = e.clientX - a.x, rapido = Math.abs(dx) / Math.max(1, e.timeStamp - a.t) > 0.45; arrastre = null;
  if (e.type === 'pointercancel') return irLamina(a.base);
  if (!a.movido) { const escena = $('.prog-escena'); if (!escena) return; const r = escena.getBoundingClientRect(); return irLamina(a.base + (e.clientX - r.left < r.width * 0.28 ? -1 : 1)); }
  irLamina(a.base + (Math.abs(dx) > a.ancho * 0.18 || rapido ? (dx < 0 ? 1 : -1) : 0));
};
addEventListener('pointerup', soltar); addEventListener('pointercancel', soltar);
addEventListener('keydown', (e) => { if ($('.prog-escena') && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) irLamina(cubo.i + (e.key === 'ArrowRight' ? 1 : -1)); });
addEventListener('resize', () => { if ($('.prog-escena')) colocar(cubo.pos); });
// Deslizar el calendario cambia de mes
let toque = null;
addEventListener('pointerdown', (e) => { toque = e.target.closest?.('[data-desliza]') ? { x: e.clientX, y: e.clientY } : null; }, { passive: true });
addEventListener('pointerup', (e) => {
  if (!toque) return;
  const dx = e.clientX - toque.x, dy = e.clientY - toque.y; toque = null;
  if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.6) accion('progMes', dx < 0 ? 1 : -1);
});
addEventListener('pointercancel', () => { toque = null; });

/* ---------- Historial ---------- */
const hora = (t) => new Date(t).toLocaleTimeString('es', { hour: 'numeric', minute: '2-digit' });
function historialPlaca() {
  const h = G.historialPorMes(S, P().hist);
  if (!h.total) return '<section class="placa densa" data-k="historial"><h2>Historial</h2><p class="nota">Todavía no hay entrenos guardados. Cuando termines uno, aparece aquí y podrás revisarlo, repetirlo o compartirlo.</p><button class="boton" data-a="ir" data-x="hoy">Ir al entreno de hoy</button></section>';
  return `<section class="placa densa prog-hist" data-k="historial"><div class="fila"><h2>Historial</h2><span class="tenue num">${plural(h.total, 'entreno', 'entrenos')}</span></div>
    ${h.meses.map((m) => `<div data-k="m${m.clave}"><h3 class="prog-mes-t">${fecha(m.t, { month: 'long', year: 'numeric' })} <span class="tenue chico num">${plural(m.total, 'entreno', 'entrenos')}</span></h3><ul class="lista">${m.sesiones.map(filaSesion).join('')}</ul></div>`).join('')}
    ${h.quedan ? `<button class="boton claro" data-a="progMas">Ver ${Math.min(20, h.quedan)} más</button>` : ''}</section>`;
}
function filaSesion(s) {
  const r = G.resumenSesion(s), d = new Date(s.fecha);
  return `<li data-k="s${s.fecha}"><button class="item toca" data-a="sesion" data-x="${s.fecha}"><span class="prog-fecha"><b class="num">${d.getDate()}</b><span>${fecha(s.fecha, { weekday: 'short' }).replace('.', '')}</span></span><span class="cuerpo-item"><b>${esc(s.nombre || 'Entreno')}</b><span class="tenue chico">${plural(r.ejercicios, 'ejercicio', 'ejercicios')}, ${plural(r.series, 'serie', 'series')}${r.min ? `, ${r.min} min` : ''}</span></span>${icono('sigue')}</button></li>`;
}

/* ---------- Otras actividades ---------- */
const filaOtra = (o, i) => `<li data-k="o${o.fecha}-${i}"><div class="item"><span class="cuerpo-item"><b>${esc(o.tipo)}, ${num(o.min)} min</b><span class="tenue chico">${fecha(o.fecha, corta)}${o.nota ? `. ${esc(o.nota)}` : ''}</span></span><button class="redondo" data-a="progOtraBorrar" data-x="${i}" aria-label="Borrar ${esc(o.tipo)} del ${fecha(o.fecha, corta)}">${icono('borrar')}</button></div></li>`;
function otrasPlaca() {
  const todas = S.otras.map((o, i) => ({ o, i })).sort((a, b) => b.o.fecha - a.o.fecha), p = P();
  return `<section class="placa prog-otras" data-k="otras"><h2>Otras actividades</h2>
    ${todas.length ? `<ul class="lista">${todas.slice(0, p.otras).map(({ o, i }) => filaOtra(o, i)).join('')}</ul>${todas.length > p.otras ? `<button class="enlace" data-a="progOtrasMas">Ver ${Math.min(10, todas.length - p.otras)} más</button>` : ''}`
    : '<p class="nota">Aquí van el correr, la bici, el fútbol o lo que hagas además de entrenar. Cuentan para tu racha y se ven en el calendario.</p>'}
    <button class="boton claro" data-a="progActividad">${icono('mas')}Añadir actividad</button></section>`;
}
const contenidoDia = () => {
  const k = P().dia, d = G.delDia(S, k), hay = d.sesiones.length || d.otras.length;
  return `${d.sesiones.length ? `<div class="pila"><h3>${d.sesiones.length === 1 ? 'Entreno' : 'Entrenos'}</h3><ul class="lista">${d.sesiones.map(filaSesion).join('')}</ul></div>` : ''}
    ${d.otras.length ? `<div class="pila"><h3>${d.otras.length === 1 ? 'Otra actividad' : 'Otras actividades'}</h3><ul class="lista">${d.otras.map((o) => filaOtra(o, o.i)).join('')}</ul></div>` : ''}
    <form data-f="progActividad" class="pila"><h3>${hay ? 'Añadir otra actividad' : 'Añadir una actividad'}</h3>
      <div class="opciones" role="radiogroup" aria-label="Tipo de actividad">${OTRAS.map((t) => `<label><input type="radio" name="tipo" value="${t}" data-c="progTipo" ${P().tipo === t ? 'checked' : ''}><span class="ficha">${t}</span></label>`).join('')}</div>
      <label class="campo">Minutos<input class="texto num" name="min" inputmode="numeric" autocomplete="off" placeholder="30" required></label>
      <label class="campo">Día<input class="texto" type="date" name="dia" value="${k}" max="${hoyClave()}" required></label>
      <label class="campo">Nota, si quieres<input class="texto" name="nota" maxlength="80" autocomplete="off" placeholder="Con quién, por dónde, cómo te fue"></label>
      ${espacioFallo}<button class="boton">${icono('listo')}Guardar actividad</button></form>`;
};

/* ---------- Un entreno ---------- */
const sesionAbierta = () => S.sesiones.find((s) => s.fecha === P().sesion);
function contenidoSesion() {
  const s = sesionAbierta();
  if (!s) return '<p class="nota">Este entreno ya no existe.</p>';
  const r = G.resumenSesion(s), marcas = G.marcasDelDia(S, s), edita = P().edita;
  const chip = (e, x, n, j) => {
    const texto = `${x.kg ? `${num(x.kg)} kg × ` : ''}${x.r}${uni(e)}`, tipo = x.t === 'c' ? 'calentamiento' : x.t === 'd' ? 'descendente' : x.t === 'f' ? 'al fallo' : !x.ok ? 'sin hacer' : '';
    return `<button class="ficha prog-serie ${vale(x) ? '' : 'sin-cuenta'}" data-a="progSerie" data-x="${n},${j}" aria-pressed="${edita?.n === n && edita?.j === j}" aria-label="Serie ${j + 1}: ${texto.replace('×', 'por')}${tipo ? `, ${tipo}` : ''}. Toca para corregirla">${texto}</button>`;
  };
  const editor = (e, x) => `<form data-f="progSerie" class="prog-editor pila" data-k="editor"><div class="prog-campos"><label class="campo">${e.unidad === 's' ? 'Segundos' : 'Repeticiones'}<input class="texto num" name="r" inputmode="numeric" autocomplete="off" value="${x.r}" required></label>
    ${e.peso || e.lastre || x.kg ? `<label class="campo">${e.peso ? 'Kilos' : 'Kilos extra'}<input class="texto num" name="kg" inputmode="decimal" autocomplete="off" value="${x.kg ? num(x.kg, 2) : ''}" placeholder="0"></label>` : ''}</div>
      ${espacioFallo}<button class="boton">Guardar serie</button><div class="fila"><button type="button" class="enlace rojo" data-a="progQuitarSerie">${icono('borrar')}Quitar esta serie</button><button type="button" class="enlace" data-a="progSerie" data-x="${edita?.n},${edita?.j}">Cancelar</button></div></form>`;
  const bloque = (it, n) => {
    const e = EJ[it.ej];
    if (!e) return `<div class="prog-bloque" data-k="i${n}"><p class="tenue">Un ejercicio que ya no existe, con ${plural(it.series.length, 'serie', 'series')} guardadas.</p></div>`;
    return `<div class="prog-bloque" data-k="i${n}"><button class="item toca" data-a="ejercicio" data-x="${e.id}">${monigote(e.pose)}<span class="cuerpo-item"><b>${esc(e.nombre)}</b><span class="tenue chico">${plural(it.series.length, 'serie', 'series')}${e.unidad === 's' ? ', en segundos' : ''}</span></span>${icono('sigue')}</button>
      <div class="opciones">${it.series.map((x, j) => chip(e, x, n, j)).join('')}</div>${edita?.n === n && it.series[edita.j] ? editor(e, it.series[edita.j]) : ''}</div>`;
  };
  return `<p class="tenue">${fecha(s.fecha, larga)}, ${hora(s.fecha)}</p>
    <dl class="prog-tres num"><div><dt>series</dt><dd>${r.series}</dd></div><div><dt>minutos</dt><dd>${r.min || '-'}</dd></div><div><dt>kilos con peso extra</dt><dd>${num(r.kg)}</dd></div></dl>
    ${marcas.length ? `<div class="nota" data-k="marcas"><h3>Marcas de este día</h3><ul class="prog-marcas">${marcas.map((m) => `<li><b>${esc(EJ[m.ej].nombre)}</b>. ${m.tipo}: ${m.texto}${m.antes ? `. Antes: ${m.antes}` : ''}</li>`).join('')}</ul></div>` : ''}
    <div class="pila"><h3>Ejercicios</h3>${s.items.length ? '<p class="tenue chico">Toca una serie para corregirla. Las que se ven apagadas no cuentan: son de calentamiento o quedaron sin hacer.</p>' : '<p class="nota">Este entreno quedó sin ejercicios.</p>'}${s.items.map(bloque).join('')}</div>
    <label class="campo">Nota de este entreno<textarea class="texto" rows="2" data-c="progNota" placeholder="Cómo te sentiste, qué cambiarías">${esc(s.nota || '')}</textarea></label>
    <button class="boton" data-a="empezarCon" data-x="sesion:${s.fecha}">${icono('empezar')}Repetir este entreno</button>
    <button class="boton claro" data-a="compartir" data-x="sesion:${s.fecha}">${icono('compartir')}Compartir</button>
    <div class="fila prog-pie"><button class="enlace" data-a="progActividad" data-x="${clave(s.fecha)}">${icono('mas')}Añadir otra actividad</button><button class="enlace rojo" data-a="progBorrarSesion" data-x="${s.fecha}">${icono('borrar')}Borrar entreno</button></div>`;
}

registrar({
  vistas: { progreso: { html: () => cabecera('Progreso', S.sesiones.length ? `${plural(S.sesiones.length, 'entreno', 'entrenos')} en total` : 'Aquí verás cómo avanzas')
    + seccion('mes', 'Calendario', calendario) + seccion('racha', 'Racha', rachaPlaca) + seccion('semana', 'Esta semana y la pasada', semanaPlaca) + seccion('volumen', 'Volumen por músculo', volumenPlaca)
    + seccion('ejercicio', 'Un ejercicio en el tiempo', ejercicioPlaca) + seccion('records', 'Récords', recordsPlaca) + seccion('logros', 'Logros', logrosPlaca) + seccion('anio', 'Tu año', anioPlaca)
    + seccion('historial', 'Historial', historialPlaca) + seccion('otras', 'Otras actividades', otrasPlaca) } },
  acciones: {
    // Calendario: la hoja se da vuelta al cambiar de mes
    progMes: (x) => {
      const paso = Number(x), l = G.limitesCalendario(S, Date.now()), ahora = G.mesVecino(P().mes || l.hasta, 0, l), nuevo = paso === 0 ? l.hasta : G.mesVecino(ahora, paso, l);
      if (nuevo.anio === ahora.anio && nuevo.mes === ahora.mes) return;
      voltear('#prog-mes', () => { const lim = G.limitesCalendario(S, Date.now()); P().mes = paso === 0 ? lim.hasta : G.mesVecino(P().mes || lim.hasta, paso, lim); pintar(); }, 'X', paso < 0 ? -1 : 1);
    },
    // Un día con un solo entreno abre ese entreno; los demás abren el día para ver o añadir una actividad
    progDia: (k) => {
      const d = G.delDia(S, k);
      if (d.sesiones.length === 1 && !d.otras.length) return accion('sesion', d.sesiones[0].fecha);
      P().dia = k; abrir(k === hoyClave() ? 'Hoy' : fecha(G.deClave(k), larga), contenidoDia, { clase: 'prog-hoja' });
    },
    progActividad: (k) => { P().dia = k || hoyClave(); abrir(k ? fecha(G.deClave(k), larga) : 'Añadir actividad', contenidoDia, { clase: 'prog-hoja' }); },
    progOtraBorrar: (i) => {
      const n = Number(i), [o] = S.otras.splice(n, 1);
      if (!o) return;
      guardar(); pintar();
      avisa(`Borré ${o.tipo.toLowerCase()} del ${fecha(o.fecha)}.`, { boton: 'Deshacer', al: () => { S.otras.splice(Math.min(n, S.otras.length), 0, o); guardar(); pintar(); } });
    },
    progOtrasMas: () => { P().otras += 10; pintar(); },
    // Pausa
    progPausar: () => abrir('Pausar racha', contenidoPausa),
    // Terminar la pausa es volver a contar desde hoy: el último día de pausa pasa a ser ayer (y si empezó hoy, no llegó a existir)
    progPausaFin: () => {
      const t = Date.now(), d = new Date(t); d.setDate(d.getDate() - 1);
      const ayer = G.deClave(clave(d)), activas = S.pausas.map((p, i) => ({ p, i, antes: p.hasta })).filter(({ p }) => enPausa([p], t));
      voltear('#prog-racha', () => {
        for (const a of [...activas].reverse()) { if (clave(a.p.desde) > clave(ayer)) S.pausas.splice(S.pausas.indexOf(a.p), 1); else a.p.hasta = ayer; }
        guardar(); pintar();
      }, 'Y');
      avisa('Terminé la pausa. Hoy tu racha vuelve a contar.', { boton: 'Deshacer', al: () => {
        for (const a of activas) { if (!S.pausas.includes(a.p)) S.pausas.splice(Math.min(a.i, S.pausas.length), 0, a.p); a.p.hasta = a.antes; }
        guardar(); pintar();
      } });
    },
    progPausaBorrar: (i) => {
      const n = Number(i), [p] = S.pausas.splice(n, 1);
      if (!p) return;
      guardar(); pintar();
      avisa('Borré la pausa.', { boton: 'Deshacer', al: () => { S.pausas.splice(Math.min(n, S.pausas.length), 0, p); guardar(); pintar(); } });
    },
    // Volumen
    progVol: (x) => { P().dias = Number(x); pintar(); },
    progMusculo: (m) => { P().musculo = P().musculo === m ? null : m; pintar(); },
    progTodos: () => { P().todos = !P().todos; pintar(); },
    // Un ejercicio
    progRango: (k) => { const orden = PERIODOS.map((x) => x[0]); voltear('#prog-graf', () => { P().rango = k; pintar(); }, 'Y', orden.indexOf(k) >= orden.indexOf(P().rango) ? 1 : -1); },
    progMedida: (k) => { const orden = MEDIDAS.map((x) => x[0]); voltear('#prog-graf', () => { P().medida = k; pintar(); }, 'Y', orden.indexOf(k) >= orden.indexOf(P().medida) ? 1 : -1); },
    // Logros y año
    progLogros: () => { P().logros = !P().logros; pintar(); },
    progLogro: (id) => { P().logro = id; abrir(G.logrosDe(S, Date.now()).find((l) => l.id === id)?.nombre || 'Logro', contenidoLogro, { clase: 'prog-hoja' }); },
    progAnio: abrirAnio,
    progLamina: (x) => irLamina(x === 'sig' ? cubo.i + 1 : x === 'ant' ? cubo.i - 1 : Number(x)),
    // Historial
    progMas: () => { P().hist += 20; pintar(); },
    sesion: (f) => {
      const s = S.sesiones.find((x) => x.fecha === Number(f));
      if (!s) return avisa('No encontré ese entreno.');
      P().sesion = s.fecha; P().edita = null;
      abrir(s.nombre || 'Entreno', contenidoSesion, { clase: 'prog-hoja prog-sesion', alCerrar: () => { P().edita = null; } });
    },
    progSerie: (x) => {
      const [n, j] = x.split(',').map(Number), a = P().edita;
      P().edita = a?.n === n && a?.j === j ? null : { n, j }; pintar();
      if (P().edita) setTimeout(() => $('.prog-editor input')?.focus());
    },
    progQuitarSerie: () => {
      const s = sesionAbierta(), { n, j } = P().edita || {}, it = s?.items[n];
      if (!it?.series[j]) return;
      const [x] = it.series.splice(j, 1), item = it.series.length ? null : s.items.splice(n, 1)[0];
      guardar(); P().edita = null; pintar();
      avisa('Quité la serie.', { boton: 'Deshacer', al: () => { if (item) s.items.splice(n, 0, item); it.series.splice(j, 0, x); guardar(); pintar(); } });
    },
    progBorrarSesion: async (x) => {
      const i = S.sesiones.findIndex((s) => s.fecha === Number(x)), [s] = i < 0 ? [] : S.sesiones.splice(i, 1);
      if (!s) return;
      guardar(); await cerrar(); pintar();
      avisa(`Borré el entreno del ${fecha(s.fecha)}.`, { boton: 'Deshacer', al: () => { S.sesiones.splice(Math.min(i, S.sesiones.length), 0, s); guardar(); pintar(); } });
    },
  },
  formularios: {
    progPausa: async (d) => {
      const desde = d.get('desde'), hasta = d.get('hasta');
      fallo('');
      if (!diaValido(desde)) return fallo('Elige desde qué día empieza la pausa.');
      if (hasta && (!diaValido(hasta) || hasta < desde)) return fallo('La pausa no puede terminar antes de empezar. Revisa la fecha de «Hasta».');
      S.pausas.push({ desde: G.deClave(desde), hasta: hasta ? G.deClave(hasta) : null, motivo: MOTIVOS.includes(d.get('motivo')) ? d.get('motivo') : 'Descanso' });
      guardar(); await cerrar(); voltear('#prog-racha', pintar, 'Y');
      avisa(hasta ? 'Pausa guardada.' : 'Pausa guardada. Termínala cuando vuelvas.');
    },
    progActividad: async (d) => {
      const tipo = OTRAS.includes(d.get('tipo')) ? d.get('tipo') : 'Otra', min = Math.round(numero(d.get('min'))), dia = d.get('dia');
      fallo('');
      if (!(min > 0 && min <= 1440)) return fallo('Escribe cuántos minutos duró, por ejemplo 30.');
      if (!diaValido(dia) || dia > hoyClave()) return fallo('Elige un día de hoy o de antes.');
      S.otras.push({ fecha: dia === hoyClave() ? Date.now() : G.deClave(dia), tipo, min, nota: (d.get('nota') || '').trim().slice(0, 80) });
      guardar(); await cerrar(); pintar();
      avisa(`Guardé ${tipo.toLowerCase()}, ${plural(min, 'minuto', 'minutos')}.`);
    },
    progSerie: (d) => {
      const s = sesionAbierta(), a = P().edita, it = s?.items[a?.n], x = it?.series[a?.j], e = it && EJ[it.ej];
      if (!x || !e) return;
      const r = Math.round(numero(d.get('r'))), kg = d.has('kg') ? numero(d.get('kg') || 0) : null;
      fallo('');
      if (!(r > 0 && r <= 9999)) return fallo(`Escribe ${e.unidad === 's' ? 'los segundos' : 'las repeticiones'}, un número mayor que cero.`);
      if (kg !== null && !(kg >= 0 && kg <= 999)) return fallo('Los kilos son un número, por ejemplo 12,5.');
      x.r = r;
      if (kg !== null) { if (kg > 0) x.kg = Math.round(kg * 100) / 100; else delete x.kg; }
      guardar(); P().edita = null; pintar(); avisa('Serie corregida.');
    },
  },
  cambios: {
    progEj: (id) => voltear('#prog-graf', () => { P().ej = id; pintar(); }, 'Y'),
    progMotivo: (v) => { P().motivo = v; },
    progTipo: (v) => { P().tipo = v; },
    progNota: (v) => { const s = sesionAbierta(); if (!s) return; if (v.trim()) s.nota = v.trim(); else delete s.nota; guardar(); },
  },
});
