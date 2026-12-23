// Biblioteca: buscar ejercicios y crear los tuyos, elegir programas y retos, y armar rutinas propias.
import { S, $, $$, ui, fuerza, esc, num, plural, registrar, cabecera, pintar, guardar, abrir, cerrar, avisar } from '../nucleo/nucleo.js';
import { voltear, quieto, LLEGA } from '../nucleo/movimiento.js';
import { icono, insignia, figuraEj, arte } from '../nucleo/dibujos.js';
import { EJ, FAMILIAS, TIPOS, EQUIPO, MUSCULOS, sumarPropios, necesita } from '../datos/datos.js';
import { PROGRAMAS, RETOS } from '../datos/programas.js';
import { clave } from '../logica/logica.js';
import { rangoDe } from '../logica/rangos.js';
import { programaDe, ejercicioDe, puede, minutos } from '../logica/plan.js';
import * as R from '../logica/rutinas.js';

const PARTES = { ej: 'Ejercicios', prog: 'Programas', rut: 'Rutinas' };
const todos = () => Object.values(EJ).filter((e) => !e.borrado);
const equipoDe = (e) => (necesita(e) || []).map((x) => EQUIPO[x]).join(' o ') || 'Sin equipo';
const nuevoId = (p) => `${p}-${Date.now().toString(36)}`;
const medida = (e) => (e.unidad === 's' ? 'segundos' : 'repeticiones');
const opciones = (lista, elegido) => Object.entries(lista).map(([k, v]) => `<option value="${k}" ${k === elegido ? 'selected' : ''}>${v}</option>`).join('');

// pintar() falla mientras una hoja se está cerrando (ya no tiene contenido): se espera a que termine
function repintar() { const d = $('#hoja'); if (d.open && d.dataset.sale !== undefined) setTimeout(repintar, 60); else pintar(); }

// avisar() mete el aviso en la hoja abierta y, al cambiar o cerrar la hoja, el núcleo lo borra: aquí se rescata
const aviso = $('#aviso'), hoja = $('#hoja');
new MutationObserver(() => { if (!aviso.isConnected) (hoja.open ? hoja : document.body).append(aviso); }).observe(hoja, { childList: true });

/* ---------- Ejercicios ---------- */
const POR_TANDA = 40;
const filtros = () => (ui.filtros ??= {});
const contexto = () => ({ perfil: S.perfil, favoritos: S.favoritos });
const encontrados = () => R.buscar(todos(), ui.q, filtros(), contexto());
const NOMBRE_FILTRO = { musculo: (v) => MUSCULOS[v], tipo: (v) => TIPOS[v], equipo: (v) => (v === 'nada' ? 'Sin equipo' : EQUIPO[v]), aqui: () => 'Lo que puedo hacer aquí', favoritos: () => 'Favoritos' };

function filaEjercicio(e) {
  const f = fuerza().ej[e.id];
  return `<li class="fila-ej" data-k="${e.id}"><button class="item toca" data-a="ejercicio" data-x="${e.id}">${figuraEj(e)}<span class="cuerpo-item"><b>${esc(e.nombre)}</b><span class="tenue chico">${equipoDe(e)}${e.propio ? '. Creado por ti' : ''}</span></span>${f ? insignia(rangoDe(f.puntos), 34) : ''}</button>${e.propio ? `<button class="redondo" data-a="editarPropio" data-x="${e.id}" aria-label="Editar ${esc(e.nombre)}">${icono('editar')}</button>` : ''}</li>`;
}

function sinResultados() {
  const q = (ui.q || '').trim(), quitar = R.queQuitar(todos(), ui.q, filtros(), contexto());
  return `<p>${filtros().favoritos && !S.favoritos.length ? 'Todavía no tienes favoritos. Márcalos desde la ficha de cada ejercicio.' : 'Ningún ejercicio coincide con lo que pides.'}</p>
    ${quitar.length ? `<div class="opciones">${quitar.map((x) => `<button class="ficha" data-a="quitarFiltro" data-x="${x.clave}">${x.clave === 'q' ? 'Borrar la búsqueda' : `Quitar ${esc(NOMBRE_FILTRO[x.clave](filtros()[x.clave]))}`}: salen ${num(x.n)}</button>`).join('')}</div>` : ''}
    <button class="boton claro" data-a="nuevoPropio">${icono('mas')}${q ? `Crear «${esc(q)}»` : 'Crear un ejercicio'}</button>`;
}

function ejercicios() {
  const lista = encontrados(), ver = ui.ver || POR_TANDA, activos = Object.entries(filtros()).filter(([, v]) => v);
  return `<section class="placa densa buscador" data-k="buscador">
      <label class="campo">Buscar ejercicio<input class="texto" type="search" enterkeyhint="search" autocomplete="off" data-e="buscarEj" value="${esc(ui.q || '')}" placeholder="Nombre o músculo"></label>
      <div class="opciones"><button class="ficha" data-a="hojaFiltros">${icono('filtro')}Filtros${activos.length ? ` (${activos.length})` : ''}</button><button class="ficha" data-a="nuevoPropio">${icono('mas')}Crear ejercicio</button></div>
      ${activos.length ? `<div class="opciones activos" data-k="activos">${activos.map(([k, v]) => `<button class="ficha" data-k="${k}" data-a="quitarFiltro" data-x="${k}" aria-label="Quitar filtro ${esc(NOMBRE_FILTRO[k](v))}">${esc(NOMBRE_FILTRO[k](v))}${icono('cerrar')}</button>`).join('')}</div>` : ''}
    </section>
    <section class="placa resultados" data-k="resultados"><h2 role="status">${lista.length ? plural(lista.length, 'ejercicio', 'ejercicios') : 'Sin resultados'}</h2>
      ${lista.length ? `<ul class="lista">${lista.slice(0, ver).map(filaEjercicio).join('')}</ul>${lista.length > ver ? `<button class="boton claro" data-a="verMas">Ver ${Math.min(POR_TANDA, lista.length - ver)} más</button>` : ''}` : sinResultados()}</section>`;
}

function hojaFiltros() {
  const f = filtros(), n = encontrados().length;
  const grupo = (k, titulo, lista) => `<fieldset><h3>${titulo}</h3><div class="opciones">${Object.entries(lista).map(([v, t]) => `<button class="ficha" data-a="filtrar" data-x="${k}:${v}" aria-pressed="${f[k] === v}">${t}</button>`).join('')}</div></fieldset>`;
  const llave = (k, t) => `<label class="interruptor"><span>${t}</span><input type="checkbox" data-c="filtroSi" data-k2="${k}" ${f[k] ? 'checked' : ''}><i></i></label>`;
  return `${llave('aqui', 'Solo lo que puedo hacer aquí')}${llave('favoritos', 'Solo mis favoritos')}
    ${grupo('musculo', 'Músculo', MUSCULOS)}${grupo('tipo', 'Tipo', TIPOS)}${grupo('equipo', 'Equipo', { nada: 'Sin equipo', ...EQUIPO })}
    <div class="pie-hoja"><button class="boton" data-a="cerrar">${n ? `Ver ${plural(n, 'ejercicio', 'ejercicios')}` : 'Cerrar, no sale ninguno'}</button></div>`;
}
const cambiarFiltro = (k, v) => { filtros()[k] = v; ui.ver = 0; pintar(); };

/* ---------- Ejercicios propios ---------- */
function formPropio(e, nombre = '') {
  const [principal, ...otros] = e ? Object.entries(e.musculos).sort((a, b) => b[1] - a[1]).map((x) => x[0]) : [''];
  const marca = (tipo, name, v, t, si) => `<label><input type="${tipo}" name="${name}" value="${v}" ${si ? 'checked' : ''}><span class="ficha">${t}</span></label>`;
  const en = e ? R.rutinasCon(S.rutinas, e.id) : [];
  return `<form class="pila" data-f="propio" data-id="${e?.id || ''}" novalidate>
    <label class="campo">Nombre<input class="texto" name="nombre" maxlength="60" autocomplete="off" value="${esc(e?.nombre || nombre)}"></label>
    <label class="campo">Tipo<select class="texto" name="tipo">${opciones(TIPOS, e?.tipo || 'empuje')}</select></label>
    <label class="campo">Músculo principal<select class="texto" name="principal">${opciones({ '': 'Elige uno', ...MUSCULOS }, principal)}</select></label>
    <fieldset class="campo"><legend class="rotulo">Músculos secundarios</legend><div class="opciones">${Object.entries(MUSCULOS).map(([k, t]) => marca('checkbox', 'secundarios', k, t, otros.includes(k))).join('')}</div></fieldset>
    <fieldset class="campo"><legend class="rotulo">Cada serie se mide en</legend><div class="opciones">${marca('radio', 'unidad', 'r', 'Repeticiones', e?.unidad !== 's')}${marca('radio', 'unidad', 's', 'Segundos', e?.unidad === 's')}</div></fieldset>
    <div class="dos"><label class="campo">Mínimo<input class="texto" name="min" inputmode="numeric" value="${e?.min ?? 8}"></label><label class="campo">Máximo<input class="texto" name="max" inputmode="numeric" value="${e?.max ?? 12}"></label></div>
    <label class="campo">Equipo<select class="texto" name="equipo">${opciones({ '': 'Ninguno', ...EQUIPO }, e?.equipo || '')}</select></label>
    <label class="interruptor"><span>Lleva peso (anotas kilos)</span><input type="checkbox" name="peso" ${e?.peso ? 'checked' : ''}><i></i></label>
    <label class="campo">Nota de técnica<textarea class="texto" name="tecnica" rows="3" maxlength="400" placeholder="Cómo se hace y qué cuidar">${esc(e?.tecnica || '')}</textarea></label>
    <button class="boton">Guardar ejercicio</button></form>
    ${e ? `${en.length ? `<p class="nota">Está en ${en.map((r) => `«${esc(r.nombre)}»`).join(', ')}. Si lo borras, sale de ${en.length === 1 ? 'esa rutina' : 'esas rutinas'}.</p>` : ''}<button class="enlace rojo" data-a="borrarPropio" data-x="${e.id}" data-seguro="Toca otra vez para borrar">${icono('borrar')}Borrar ejercicio</button>` : ''}`;
}
const ponerPropios = (lista) => { S.propios = lista; sumarPropios(lista); };

/* ---------- Programas ---------- */
const META = { fuerza: 'Fuerza', musculo: 'Músculo', habilidades: 'Habilidad', salud: 'Salud' };
const NIVEL = ['Principiante', 'Intermedio', 'Avanzado'];
const PORTADA = { 'desde-cero': 'flex', 'primeras-barras': 'remo-aus', 'primera-dominada': 'dom', 'musculo-peso': 'fondo', 'fuerza-lastre': 'dom-lastre', 'primer-muscleup': 'mu', 'front-lever': 'front-full', planche: 'planche-full', 'pino-libre': 'pino-libre', 'pistol-squat': 'pistol', anillas: 'soporte-anillas', 'torso-pierna': 'banca', 'empuje-tiron-pierna': 'militar', 'mancuernas-casa': 'curl-mancuerna', 'cuarto-hotel': 'pica', 'abdomen-hierro': 'lsit', 'movilidad-diaria': 'mariposa', 'volver-pausa': 'sent' };
const listaEquipo = (p) => p.equipo.map((x) => EQUIPO[x]).join(', ') || 'Sin equipo';
const falta = (p) => p.equipo.filter((x) => !S.perfil?.equipo.includes(x)).map((x) => EQUIPO[x].toLowerCase());
const filtrados = () => PROGRAMAS.filter((p) => !ui.meta || p.meta === ui.meta || p.nivel === ui.meta);

const tarjeta = (p) => `<li><button class="prog prog-${p.meta} toca" data-a="programa" data-x="${p.id}">
  <span class="prog-meta">${META[p.meta]}, ${p.nivel.toLowerCase()}${S.programa?.id === p.id ? '<b>Lo sigues</b>' : ''}</span>
  <span class="prog-nombre">${p.nombre}</span>${arte(EJ[PORTADA[p.id]])}
  <span class="prog-cifras num"><span><b>${p.semanas}</b> semanas</span><span><b>${p.dias}</b> días</span></span>
  <span class="prog-equipo">${listaEquipo(p)}</span></button></li>`;

function programas() {
  const lista = filtrados(), i = Math.min(ui.prog ?? Math.max(0, lista.findIndex((p) => p.id === S.programa?.id)), lista.length - 1);
  return `<div class="tira" data-k="metas" role="group" aria-label="Filtrar programas por meta o nivel">${['', ...Object.keys(META), ...NIVEL].map((m) => `<button class="ficha" data-a="filtroProg" data-x="${m}" aria-pressed="${(ui.meta || '') === m}">${META[m] || m || 'Todos'}</button>`).join('')}</div>
    <div id="bib-carrusel" data-k="carrusel"><ul class="carrusel" data-fijo data-k="c-${ui.meta || ''}-${S.programa?.id || ''}" data-entra>${lista.map(tarjeta).join('')}</ul></div>
    <div class="pasar" data-k="pasar"><button class="redondo vidrio" data-a="correrProg" data-x="-1" aria-label="Programa anterior">${icono('volver')}</button><p class="vidrio num"><span id="cual" data-fijo>${i + 1}</span> de ${lista.length}</p><button class="redondo vidrio" data-a="correrProg" data-x="1" aria-label="Programa siguiente">${icono('sigue')}</button></div>
    ${retos()}`;
}

// El giro de cada tarjeta sale de qué tan lejos está del centro
function girar(c) {
  const medio = c.scrollLeft + c.clientWidth / 2;
  let cerca = 0, menor = Infinity;
  [...c.children].forEach((li, i) => {
    const d = (li.offsetLeft + li.offsetWidth / 2 - medio) / li.offsetWidth, a = Math.abs(d);
    if (a < menor) { menor = a; cerca = i; }
    li.style.setProperty('--d', Math.max(-1.4, Math.min(1.4, d)).toFixed(3)); li.style.setProperty('--a', Math.min(1.4, a).toFixed(3));
  });
  return cerca;
}
const centrar = (c, i, behavior = 'auto') => { const li = c.children[i]; if (li) c.scrollTo({ left: li.offsetLeft + li.offsetWidth / 2 - c.clientWidth / 2, behavior }); };
function montarCarrusel() {
  const c = $('.carrusel');
  if (!c || c._listo) return;
  c._listo = true;
  centrar(c, Number($('#cual').textContent) - 1); girar(c);
  c.addEventListener('scroll', () => { ui.prog = girar(c); const n = $('#cual'); if (n) n.textContent = ui.prog + 1; }, { passive: true });
}

/* ---------- Ficha de programa ---------- */
function filaSesion([id, series, min, max, descanso]) {
  const fam = id[0] === '@' ? id.slice(1) : null, e = fam ? ejercicioDe(S, fam) : EJ[id];
  if (!e) return `<li class="item"><span class="cuerpo-item"><b>${FAMILIAS[fam].nombre}</b><span class="tenue chico">Se cambia por otro que sí puedas hacer</span></span></li>`;
  const cambia = !fam && S.perfil && !puede(S.perfil, e);
  return `<li><button class="item toca" data-a="ejercicio" data-x="${e.id}">${figuraEj(e)}<span class="cuerpo-item"><b>${esc(e.nombre)}</b><span class="tenue chico">${series} ${series === 1 ? 'serie' : 'series'} de ${min ?? e.min} a ${max ?? e.max} ${medida(e)}, descanso ${descanso} s${fam ? `. Tu escalón de ${FAMILIAS[fam].nombre.toLowerCase()}` : ''}${cambia ? '. Aquí no puedes: se cambia solo' : ''}</span></span></button></li>`;
}

function fichaPrograma(id) {
  const p = PROGRAMAS.find((x) => x.id === id), actual = programaDe(S), mio = actual?.id === id ? actual : null, sin = falta(p);
  const semana = (w) => Array.from({ length: p.dias }, (_, d) => {
    const n = w * p.dias + d, s = p.sesiones[n % p.sesiones.length], estado = mio && n < mio.hechas ? 'Hecha' : mio && n === mio.hechas ? 'Sigue esta' : '';
    return `<details data-k="s${n}"><summary><span>Día ${d + 1}. ${s.nombre}</span>${estado ? `<b class="${estado === 'Hecha' ? '' : 'toca-ya'}">${estado}</b>` : ''}</summary><ul class="lista">${s.items.map(filaSesion).join('')}</ul></details>`;
  }).join('');
  return `<p class="tenue">${META[p.meta]}, nivel ${p.nivel.toLowerCase()}.</p>
    <dl class="cifras num"><div><dt>semanas</dt><dd>${p.semanas}</dd></div><div><dt>días por semana</dt><dd>${p.dias}</dd></div><div><dt>minutos, cerca de</dt><dd>${p.minutos}</dd></div></dl>
    <div><h3>Para quién es</h3><p>${p.para}</p></div><div><h3>Cómo avanzas</h3><p>${p.como}</p></div><div><h3>Qué necesitas</h3><p>${listaEquipo(p)}.</p></div>
    ${sin.length ? `<p class="nota">Donde entrenas ahora no tienes ${sin.join(' ni ')}. Puedes seguirlo, y lo que no puedas hacer se cambia por algo parecido.</p>` : ''}
    <div class="pila seguir" data-k="seguir">${mio ? `<p class="fila"><span>${mio.fin ? 'Terminaste el programa.' : `Vas en la semana ${mio.semana}.`}</span><b class="num">${mio.hechas} de ${mio.total}</b></p><i class="tubo menta" style="--v:${Math.min(1, mio.hechas / mio.total).toFixed(3)}"></i>
      ${mio.fin ? `<button class="boton" data-a="seguirPrograma" data-x="${id}">Empezar de nuevo</button>` : ''}<button class="boton claro" data-a="dejarPrograma" data-seguro="Toca otra vez para dejarlo">Dejar el programa</button>`
    : `${actual && !actual.fin ? `<p class="tenue">Sigues «${actual.nombre}». Si eliges este, ese avance se pierde.</p>` : ''}<button class="boton" data-a="seguirPrograma" data-x="${id}" ${actual?.hechas && !actual.fin ? 'data-seguro="Toca otra vez para cambiar"' : ''}>Seguir este programa</button>`}</div>
    <div class="semanas"><h3>Semanas y sesiones</h3>${Array.from({ length: p.semanas }, (_, w) => `<details class="semana" data-k="w${w}"><summary><span>Semana ${w + 1}</span>${mio && !mio.fin && mio.semana === w + 1 ? '<b class="toca-ya">Vas aquí</b>' : ''}</summary>${semana(w)}</details>`).join('')}</div>`;
}
// Cambiar de programa borra lo ajustado para hoy, que era del plan anterior
function ponerPrograma(p) {
  S.programa = p;
  if (S.hoy) Object.assign(S.hoy, { ajuste: null, cambios: {} });
  guardar(); voltear('.seguir', pintar, 'X');
}

/* ---------- Retos ---------- */
function retoActivo(r, x) {
  const hecho = x.dias.length, fin = hecho >= r.metas.length, hoyYa = x.dias.at(-1) === clave(Date.now()), u = r.unidad === 's' ? 'segundos' : 'repeticiones';
  return `<section class="placa reto ${fin ? 'completo' : 'tinta'}" data-k="${r.id}"><div class="fila"><h3>${r.nombre}</h3><b class="num">${fin ? 'Completo' : `${hecho} de ${r.metas.length}`}</b></div>
    <ol class="discos" aria-label="${hecho} de ${r.metas.length} días hechos">${R.discos(r, x.dias).map((d) => `<li class="${d.estado}"></li>`).join('')}</ol>
    ${fin ? `<p>Hiciste los ${r.metas.length} días.</p><button class="boton claro" data-a="retoEmpezar" data-x="${r.id}">Empezar otra vez</button>`
    : `<p>${hoyYa ? 'Hecho por hoy. Mañana:' : 'Hoy:'} <b class="num">${num(r.metas[hecho])} ${u}</b> de ${EJ[r.ej].nombre.toLowerCase()}, en las series que quieras.</p>${hoyYa ? '' : `<button class="boton menta" data-a="retoDia" data-x="${r.id}">${icono('listo')}Marcar el día</button>`}`}
    <button class="enlace" data-a="retoDejar" data-x="${r.id}" data-seguro="Toca otra vez para dejarlo">${fin ? 'Quitar el reto' : 'Dejar el reto'}</button></section>`;
}
function retos() {
  const libres = RETOS.filter((r) => !S.retos[r.id]);
  return `${RETOS.filter((r) => S.retos[r.id]).map((r) => retoActivo(r, S.retos[r.id])).join('')}
    ${libres.length ? `<section class="placa" data-k="retos"><h2>Retos de 21 días</h2><ul class="lista">${libres.map((r) => `<li class="item" data-k="${r.id}"><span class="cuerpo-item"><b>${r.nombre}</b><span class="tenue chico">${r.para}${S.perfil && !puede(S.perfil, EJ[r.ej]) ? ` Pide ${equipoDe(EJ[r.ej]).toLowerCase()} o molesta una zona que marcaste.` : ''}</span></span><button class="ficha" data-a="retoEmpezar" data-x="${r.id}" aria-label="Empezar ${r.nombre}">Empezar</button></li>`).join('')}</ul></section>` : ''}`;
}

/* ---------- Rutinas ---------- */
const itemsDe = (r) => r.items.filter((i) => EJ[i.ej]);
const rutina = (id) => S.rutinas.find((r) => r.id === id);
const resumen = (items) => (items.length ? `${plural(items.length, 'ejercicio', 'ejercicios')}, unos ${minutos(items)} minutos` : 'Todavía sin ejercicios');
const rango = (i) => `${i.min ?? EJ[i.ej].min} a ${i.max ?? EJ[i.ej].max} ${medida(EJ[i.ej])}`;

function placaRutina(r, primera) {
  const items = itemsDe(r);
  const cuerpo = primera ? `<ul class="lista">${items.map((i) => `<li data-k="${i.ej}"><button class="item toca" data-a="ejercicio" data-x="${i.ej}">${figuraEj(EJ[i.ej])}<span class="cuerpo-item"><b>${esc(EJ[i.ej].nombre)}</b><span class="tenue chico">${rango(i)}</span></span><span class="dato num">${plural(i.series, 'serie', 'series')}</span></button></li>`).join('')}</ul>`
    : `<div class="monos" aria-hidden="true">${items.slice(0, 6).map((i) => figuraEj(EJ[i.ej])).join('')}${items.length > 6 ? `<span class="num">+${items.length - 6}</span>` : ''}</div>`;
  return `<section class="placa rutina ${primera ? 'densa primera' : ''}" data-k="${r.id}"><div><h2>${esc(r.nombre)}</h2><p class="tenue">${resumen(items)}</p></div>
    ${items.length ? `${cuerpo}<button class="boton ${primera ? '' : 'claro'}" data-a="empezarCon" data-x="rutina:${r.id}">${icono('empezar')}Empezar esta rutina</button>` : `<button class="boton claro" data-a="editarRutina" data-x="${r.id}">${icono('mas')}Añadir ejercicios</button>`}
    <div class="acciones"><button class="enlace" data-a="editarRutina" data-x="${r.id}">${icono('editar')}Editar</button><button class="enlace" data-a="duplicarRutina" data-x="${r.id}">${icono('copiar')}Duplicar</button><button class="enlace rojo" data-a="borrarRutina" data-x="${r.id}">${icono('borrar')}Borrar</button></div></section>`;
}
function rutinas() {
  if (!S.rutinas.length) return `<section class="placa densa vacia" data-k="sin-rutinas">${figuraEj(EJ.dom, !quieto(), true)}<h2>Aún no tienes rutinas</h2><p class="tenue">Arma la tuya con los ejercicios que quieras, en el orden que quieras, y empiézala cuando te sirva.</p><button class="boton" data-a="nuevaRutina">${icono('mas')}Crear mi primera rutina</button></section>`;
  return `${S.rutinas.map((r, i) => placaRutina(r, !i)).join('')}<button class="boton claro" data-k="nueva" data-a="nuevaRutina">${icono('mas')}Nueva rutina</button>`;
}

const paso = (i, campo, n, titulo, valor, salto) => `<div class="paso"><span>${titulo}</span><div><button class="redondo" data-a="ajustarItem" data-x="${n}:${campo}:${-salto}" aria-label="Menos ${titulo.toLowerCase()} en ${esc(EJ[i.ej].nombre)}">${icono('menos')}</button><b class="num" data-cuenta>${valor}</b><button class="redondo" data-a="ajustarItem" data-x="${n}:${campo}:${salto}" aria-label="Más ${titulo.toLowerCase()} en ${esc(EJ[i.ej].nombre)}">${icono('mas')}</button></div></div>`;

function editor(id) {
  const r = rutina(id);
  if (!r) return '<p class="nota">Esta rutina ya no existe.</p>';
  const items = itemsDe(r);
  return `<label class="campo">Nombre<input class="texto" data-e="nombreRutina" maxlength="40" autocomplete="off" value="${esc(r.nombre)}"></label>
    <p class="tenue" data-k="resumen" role="status">${resumen(items)}${items.length ? '. Es una estimación.' : ''}</p>
    <ol class="editor" data-k="items">${items.map((i, n) => `<li data-k="${i.ej}">
      <div class="cabeza"><button class="redondo asa" data-arrastra aria-label="Arrastrar ${esc(EJ[i.ej].nombre)} para cambiar el orden">${icono('mover')}</button><span class="cuerpo-item"><b>${esc(EJ[i.ej].nombre)}</b><span class="tenue chico">${rango(i)}</span></span></div>
      <div class="pasos">${paso(i, 'series', n, 'Series', i.series, 1)}${paso(i, 'descanso', n, 'Descanso en segundos', i.descanso, 15)}</div>
      <div class="orden"><button class="redondo arriba" data-a="subirItem" data-x="${n}" ${n ? '' : 'disabled'} aria-label="Subir ${esc(EJ[i.ej].nombre)}">${icono('abajo')}</button><button class="redondo" data-a="bajarItem" data-x="${n}" ${n < items.length - 1 ? '' : 'disabled'} aria-label="Bajar ${esc(EJ[i.ej].nombre)}">${icono('abajo')}</button><button class="enlace rojo" data-a="quitarItem" data-x="${n}">Quitar</button></div></li>`).join('')}</ol>
    <button class="boton claro" data-a="hojaAnadir">${icono('mas')}Añadir ejercicios</button><button class="boton" data-a="guardarRutina">Guardar rutina</button>`;
}
function abrirEditor(id, nueva) {
  ui.rut = id;
  const inicial = rutina(id).nombre;
  abrir(nueva ? 'Nueva rutina' : 'Editar rutina', () => editor(id), {
    clase: 'hoja-rutina',
    // Una nueva que se cierra sin tocar no se queda; ninguna queda sin nombre
    alCerrar: () => {
      const r = rutina(id);
      if (!r) return;
      if (nueva && !r.items.length && r.nombre === inicial) S.rutinas = S.rutinas.filter((x) => x !== r);
      else if (!r.nombre.trim()) r.nombre = R.nombreLibre(S.rutinas.filter((x) => x !== r));
      guardar(); setTimeout(repintar);
    },
  });
}

function anadir() {
  const r = rutina(ui.rut), dentro = new Set(r.items.map((i) => i.ej)), lista = R.buscar(todos(), ui.qa);
  return `<label class="campo">Buscar<input class="texto" type="search" enterkeyhint="search" autocomplete="off" data-e="buscarAnadir" value="${esc(ui.qa || '')}" placeholder="Nombre o músculo"></label>
    ${lista.length ? `<ul class="lista">${lista.slice(0, 30).map((e) => `<li data-k="${e.id}"><button class="item toca" data-a="ponerItem" data-x="${e.id}" aria-pressed="${dentro.has(e.id)}">${figuraEj(e)}<span class="cuerpo-item"><b>${esc(e.nombre)}</b><span class="tenue chico">${dentro.has(e.id) ? 'En la rutina. Toca para quitarlo' : equipoDe(e)}</span></span><i class="marca">${icono(dentro.has(e.id) ? 'listo' : 'mas')}</i></button></li>`).join('')}</ul>${lista.length > 30 ? `<p class="tenue chico">Hay ${num(lista.length - 30)} más. Escribe para afinar.</p>` : ''}`
    : '<p class="nota">No hay ejercicios con ese nombre. Puedes crearlo en la pestaña Ejercicios.</p>'}
    <div class="pie-hoja"><button class="boton" data-a="volver">Listo, ${plural(dentro.size, 'ejercicio', 'ejercicios')}</button></div>`;
}

// Cambia el orden y lleva cada fila desde donde estaba
function recolocar(cambio) {
  const antes = new Map($$('.editor > li').map((li) => [li.dataset.k, li.getBoundingClientRect().top]));
  cambio(); guardar(); pintar();
  if (quieto()) return;
  for (const li of $$('.editor > li')) {
    const d = antes.get(li.dataset.k) - li.getBoundingClientRect().top, t = (y, x) => `perspective(800px) translateY(${y}px) rotateX(${x}deg)`;
    if (d) li.animate([{ transform: t(d, 0) }, { transform: t(d / 2, d > 0 ? -16 : 16), offset: 0.4 }, { transform: t(0, 0) }], { duration: 420, easing: LLEGA });
  }
}

/* ---------- Arrastrar para ordenar ---------- */
let mano = null;
document.addEventListener('pointerdown', (e) => {
  const asa = e.target.closest?.('[data-arrastra]');
  if (!asa || mano) return;
  const li = asa.closest('li'), filas = [...li.parentElement.children], caja = li.closest('.contenido'), de = filas.indexOf(li);
  mano = { li, filas, caja, de, a: de, y: e.clientY, rueda: caja.scrollTop, centros: filas.map((f) => f.offsetTop + f.offsetHeight / 2), alto: li.offsetHeight };
  asa.setPointerCapture(e.pointerId); li.parentElement.classList.add('arrastrando'); li.classList.add('en-mano');
});
document.addEventListener('pointermove', (e) => {
  if (!mano) return;
  const { li, filas, caja, de, centros, alto } = mano, borde = caja.getBoundingClientRect();
  if (e.clientY < borde.top + 60) caja.scrollTop -= 10; else if (e.clientY > borde.bottom - 60) caja.scrollTop += 10;
  const dy = e.clientY - mano.y + caja.scrollTop - mano.rueda, a = (mano.a = centros.filter((c, i) => i !== de && c < centros[de] + dy).length);
  li.style.transform = quieto() ? `translateY(${dy}px)` : `perspective(800px) translate3d(0, ${dy}px, 30px) rotateX(${Math.max(-10, Math.min(10, -dy / 14))}deg)`;
  filas.forEach((f, i) => { if (f !== li) f.style.transform = i > de && i <= a ? `translateY(${-alto}px)` : i < de && i >= a ? `translateY(${alto}px)` : ''; });
});
function soltar() {
  if (!mano) return;
  const { li, filas, de, a } = mano; mano = null;
  li.parentElement.classList.remove('arrastrando'); li.classList.remove('en-mano');
  filas.forEach((f) => (f.style.transform = ''));
  const r = rutina(ui.rut);
  if (a !== de && r) { r.items = R.mover(itemsDe(r), de, a); guardar(); pintar(); }
}
document.addEventListener('pointerup', soltar);
document.addEventListener('pointercancel', soltar);

/* ---------- Pantalla ---------- */
const CUERPOS = { ej: ejercicios, prog: programas, rut: rutinas };
function html() {
  const parte = (ui.biblio ??= 'ej'), claves = Object.keys(PARTES);
  return `${cabecera('Biblioteca', `${num(todos().length)} ejercicios y ${PROGRAMAS.length} programas`, 'hoy')}
    <div class="segmentos" data-k="partes" style="--n:3;--i:${claves.indexOf(parte)}" role="group" aria-label="Qué ver">${claves.map((k) => `<button data-a="biblio" data-x="${k}" aria-pressed="${k === parte}">${PARTES[k]}</button>`).join('')}</div>
    <div id="bib-cuerpo" data-k="cuerpo"><div class="bib-parte" data-k="p-${parte}">${CUERPOS[parte]()}</div></div>`;
}

registrar({
  vistas: { biblioteca: { html, al: montarCarrusel } },
  acciones: {
    biblio: (k) => { if (k === ui.biblio) return; const orden = Object.keys(PARTES); voltear('#bib-cuerpo', () => { ui.biblio = k; pintar(); }, 'Y', orden.indexOf(k) > orden.indexOf(ui.biblio) ? 1 : -1); },

    hojaFiltros: () => abrir('Filtrar', hojaFiltros),
    filtrar: (x) => { const [k, v] = x.split(':'); cambiarFiltro(k, filtros()[k] === v ? null : v); },
    quitarFiltro: (k) => voltear('.resultados', () => { if (k === 'q') { ui.q = ''; ui.ver = 0; const c = $('[data-e=buscarEj]'); if (c) c.value = ''; pintar(); } else cambiarFiltro(k, null); }, 'X'),
    verMas: () => { ui.ver = (ui.ver || POR_TANDA) + POR_TANDA; pintar(); },

    nuevoPropio: () => abrir('Crear ejercicio', formPropio(null, (ui.q || '').trim())),
    editarPropio: (id) => abrir('Editar ejercicio', formPropio(EJ[id])),
    borrarPropio: (id) => {
      const antes = { propios: S.propios, rutinas: S.rutinas, favoritos: S.favoritos };
      // Con entrenos registrados se esconde en vez de quitarse, para que el historial conserve su nombre
      const usado = [...S.sesiones, ...(S.activa ? [S.activa] : [])].some((s) => s.items?.some((i) => i.ej === id));
      ponerPropios(usado ? S.propios.map((e) => (e.id === id ? { ...e, borrado: true } : e)) : S.propios.filter((e) => e.id !== id));
      S.rutinas = R.quitarDeRutinas(S.rutinas, id); S.favoritos = S.favoritos.filter((x) => x !== id);
      guardar(); cerrar(); repintar();
      avisar('Ejercicio borrado.', { boton: 'Deshacer', al: () => { Object.assign(S, antes); sumarPropios(S.propios); guardar(); repintar(); } });
    },

    filtroProg: (m) => { if (m === (ui.meta || '')) return; voltear('#bib-carrusel', () => { ui.meta = m; ui.prog = undefined; pintar(); }); },
    correrProg: (n) => { const c = $('.carrusel'); centrar(c, Math.max(0, Math.min(c.children.length - 1, (ui.prog ?? Number($('#cual').textContent) - 1) + Number(n))), quieto() ? 'auto' : 'smooth'); },
    programa: (id) => { const p = PROGRAMAS.find((x) => x.id === id); if (p) abrir(p.nombre, () => fichaPrograma(id), { clase: 'hoja-prog' }); },
    seguirPrograma: (id) => { ponerPrograma({ id, inicio: Date.now(), hechas: 0 }); avisar('Programa elegido. Tu entreno de hoy sale de él.'); },
    dejarPrograma: () => { const antes = S.programa; ponerPrograma(null); avisar('Dejaste el programa.', { boton: 'Deshacer', al: () => ponerPrograma(antes) }); },

    retoEmpezar: (id) => { S.retos[id] = { inicio: Date.now(), dias: [] }; guardar(); voltear('[data-k=retos]', pintar, 'X'); avisar('Reto empezado. Marca cada día cuando lo cumplas.'); },
    retoDia: (id) => { const d = S.retos[id].dias; if (d.at(-1) === clave(Date.now())) return; d.push(clave(Date.now())); guardar(); voltear(`[data-k="${id}"]`, pintar, 'X'); },
    retoDejar: (id) => { const antes = S.retos[id]; delete S.retos[id]; guardar(); voltear(`[data-k="${id}"]`, pintar, 'X'); avisar('Reto quitado.', { boton: 'Deshacer', al: () => { S.retos[id] = antes; guardar(); pintar(); } }); },

    nuevaRutina: () => { const r = R.crear(nuevoId('r'), R.nombreLibre(S.rutinas)); S.rutinas.push(r); guardar(); pintar(); abrirEditor(r.id, true); },
    editarRutina: (id) => abrirEditor(id),
    duplicarRutina: (id) => { S.rutinas = R.duplicar(S.rutinas, id, nuevoId('r')); guardar(); pintar(); avisar('Rutina duplicada.'); },
    borrarRutina: (id) => {
      const antes = S.rutinas;
      S.rutinas = S.rutinas.filter((r) => r.id !== id); guardar(); voltear(`[data-k="${id}"]`, pintar, 'X');
      avisar('Rutina borrada.', { boton: 'Deshacer', al: () => { S.rutinas = antes; guardar(); pintar(); } });
    },
    guardarRutina: () => {
      const r = rutina(ui.rut), error = R.validar({ ...r, items: itemsDe(r) });
      if (error) return avisar(error);
      cerrar(); avisar('Rutina guardada.');
    },
    hojaAnadir: () => { ui.qa = ''; abrir('Añadir ejercicios', anadir); },
    ponerItem: (id) => { const r = rutina(ui.rut); r.items = r.items.some((i) => i.ej === id) ? r.items.filter((i) => i.ej !== id) : [...r.items, R.itemDe(EJ[id])]; guardar(); pintar(); },
    ajustarItem: (x) => { const [n, campo, salto] = x.split(':'), r = rutina(ui.rut); r.items = itemsDe(r); r.items[n] = R.ajustar(r.items[n], campo, Number(salto)); guardar(); pintar(); },
    subirItem: (n) => recolocar(() => { const r = rutina(ui.rut); r.items = R.mover(itemsDe(r), Number(n), Number(n) - 1); }),
    bajarItem: (n) => recolocar(() => { const r = rutina(ui.rut); r.items = R.mover(itemsDe(r), Number(n), Number(n) + 1); }),
    quitarItem: (n) => {
      const id = ui.rut, antes = itemsDe(rutina(id));
      voltear(`.editor > [data-k="${antes[n].ej}"]`, () => { rutina(id).items = antes.filter((_, i) => i !== Number(n)); guardar(); pintar(); }, 'X');
      avisar('Ejercicio quitado.', { boton: 'Deshacer', al: () => { const r = rutina(id); if (r) { r.items = antes; guardar(); pintar(); } } });
    },
  },
  formularios: {
    propio: (d, form) => {
      const id = form.dataset.id || nuevoId('propio');
      const { ejercicio, error } = R.armarPropio({ ...Object.fromEntries(d), secundarios: d.getAll('secundarios') }, id, Object.values(EJ));
      if (error) return avisar(error);
      ponerPropios(form.dataset.id ? S.propios.map((e) => (e.id === id ? ejercicio : e)) : [...S.propios, ejercicio]);
      // Lo guardado queda a la vista, aunque la búsqueda o los filtros fueran otros
      Object.assign(ui, { q: !form.dataset.id || ui.q ? ejercicio.nombre : '', filtros: {}, ver: 0 });
      guardar(); cerrar(); repintar();
      avisar('Ejercicio guardado.');
    },
  },
  cambios: { filtroSi: (v, el) => cambiarFiltro(el.dataset.k2, v) },
  entradas: {
    buscarEj: (v) => { ui.q = v; ui.ver = 0; pintar(); },
    buscarAnadir: (v) => { ui.qa = v; pintar(); },
    nombreRutina: (v) => { rutina(ui.rut).nombre = v; guardar(); },
  },
});
