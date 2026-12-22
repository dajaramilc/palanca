// Niveles: tu rango total, por músculo y por palanca, con calculadora y comparación contigo mismo.
import { S, ui, fuerza, esc, num, plural, fecha, registrar, cabecera, pintar, guardar, abrir, avisar } from '../nucleo/nucleo.js';
import { voltear } from '../nucleo/movimiento.js';
import { icono, monigote, insignia, palanca, ancho } from '../nucleo/dibujos.js';
import { cuerpo, lados } from '../nucleo/mapa.js';
import { EJ, FAMILIAS, MUSCULOS, TIPOS } from '../datos/datos.js';
import { GRUPOS, grupoDe, rangoDe } from '../logica/rangos.js';
import { avance, pasoActual, seriesPorMusculo, recuperacion, enLista } from '../logica/logica.js';
import { META_SERIES } from '../logica/plan.js';
import * as N from '../logica/niveles.js';

const OBJETIVOS = { fuerza: 'fuerza', musculo: 'músculo', habilidades: 'habilidades' };
const ESTADOS = { dominado: 'Dominado', aqui: 'Estás aquí', sigue: 'Sigue', despues: 'Más adelante' };
const TOTAL_GRUPOS = Object.keys(GRUPOS).length;
const puntajes = () => S.ajustes.puntajes !== false;
const unidades = (e) => (e.unidad === 's' ? 'segundos' : 'repeticiones');
const nombreGrupo = (g) => GRUPOS[g][0];
const semanasActuales = () => (N.SEMANAS.includes(ui.nivelesSemanas) ? ui.nivelesSemanas : 4);
const calculo = () => (ui.nivelesCalc ? N.rangoCalculadora(S, ui.nivelesCalc.ej, ui.nivelesCalc.r, ui.nivelesCalc.kg) : null);

// Si una sección falla, las demás siguen. Esta dice qué pasó y deja reintentar
function fallo(titulo, clave, error) {
  console.error(`Niveles, ${titulo}:`, error);
  return `<section class="placa niv-fallo" data-k="fallo-${clave}" role="alert"><h2>No pude mostrar ${titulo}</h2><p>Tus datos siguen guardados. Intenta otra vez.</p><button class="boton claro" data-a="nivReintentar">${icono('girar')}Intentar otra vez</button></section>`;
}
function seccion(titulo, clave, dibujar) {
  try { return dibujar(); } catch (error) { return fallo(titulo, clave, error); }
}
// Dentro de una hoja, lo mismo: una nota en lugar de una hoja rota
const seguro = (dibujar) => () => {
  try { return dibujar(); } catch (error) {
    console.error('Niveles, hoja:', error);
    return '<p class="nota" role="alert">No pude mostrar esto. Tus datos siguen guardados. Cierra la hoja e intenta otra vez.</p>';
  }
};

/* ---------- 1. Rango total ---------- */
function totalVacio(f) {
  const sinMarcas = f.faltan.length === TOTAL_GRUPOS;
  const titulo = sinMarcas ? 'Haz tu primer entreno y aquí aparece tu rango' : 'Te faltan marcas para tu rango total';
  const detalle = sinMarcas
    ? 'Cada serie que registres mide tu fuerza. Con marcas de 4 de los 6 grupos sale tu rango total.'
    : `Tienes marcas en ${TOTAL_GRUPOS - f.faltan.length} de ${TOTAL_GRUPOS} grupos y el rango total sale con 4. Aún faltan ${enLista(f.faltan.map((g) => nombreGrupo(g).toLowerCase()))}.`;
  return `<section class="placa tinta niv-total" data-k="total"><div class="niv-cima"><span class="niv-sello">${insignia(null, 120)}</span><div class="niv-cifra"><p class="chico">Rango total</p><b class="niv-muesca">Sin rango</b></div></div>
    <h2 class="niv-titulo-vacio">${titulo}</h2><p class="tenue">${detalle}</p>
    <button class="boton menta" data-a="empezar">${icono('empezar')}Empezar entreno</button></section>`;
}

function frase(f, rango, siguiente) {
  const atras = N.extremos(f.grupos).atras[0];
  const cola = !atras ? '' : f.grupos[atras] === null ? ` Aún no tienes marcas de ${nombreGrupo(atras).toLowerCase()}.` : ` ${nombreGrupo(atras)} va más atrás.`;
  if (!siguiente) return `Estás en el rango más alto. Ahora toca mantenerlo.${cola}`;
  if (!puntajes()) {
    const cerca = rango.avance > 0.66 ? 'Estás muy cerca de' : rango.avance > 0.33 ? 'Vas a mitad de camino hacia' : 'Vas empezando el camino hacia';
    return `${cerca} ${siguiente.texto}.${cola}`;
  }
  const falta = Math.ceil(rango.meta - f.total);
  return `Te ${falta === 1 ? 'falta' : 'faltan'} ${falta} ${falta === 1 ? 'punto' : 'puntos'} para ${siguiente.texto}.${cola}`;
}

function rangoTotal(f) {
  const rango = rangoDe(f.total);
  if (!rango) return totalVacio(f);
  const siguiente = rango.meta >= 100 ? null : rangoDe(rango.meta + 0.001);
  const cifra = puntajes() ? `<b class="num" data-cuenta>${num(f.total)}</b><span class="chico">de 100 puntos</span>` : `<b class="niv-muesca">${rango.muesca ? `Muesca ${rango.muesca} de 3` : 'Rango máximo'}</b>`;
  return `<section class="placa tinta niv-total" data-k="total"><div class="niv-cima"><span class="niv-sello">${insignia(rango, 120)}</span><div class="niv-cifra"><p class="chico">Rango total</p>${cifra}</div></div>
    <h2 class="niv-nombre" style="${ancho(f.total / 100)}">${rango.nombre}</h2>
    <div class="niv-camino"><i class="tubo menta" style="--v:${rango.avance.toFixed(3)}"></i><div class="fila chico num"><span>${rango.texto}</span><span>${siguiente ? siguiente.texto : 'Lo más alto'}</span></div></div>
    <p class="niv-frase">${frase(f, rango, siguiente)}</p></section>`;
}

/* ---------- 2. El cuerpo ---------- */
const rangoMusculo = (f, m) => (f.musculos[m] ? rangoDe(f.musculos[m].puntos) : null);
// Un poco más oscuro que el material: el blanco y el beige se pierden sobre la figura clara
const colorMusculo = (r) => `color-mix(in oklab, ${r.color} 88%, #1b1636)`;
function cuerpoPlaca(f) {
  const rangos = Object.keys(MUSCULOS).map((m) => rangoMusculo(f, m)), medidos = rangos.filter(Boolean);
  // Una clave por cada rango que aparece en el mapa, de menor a mayor
  const distintos = [...new Map(medidos.sort((a, b) => a.orden - b.orden).map((r) => [r.i, r])).values()];
  const claves = distintos.map((r) => `<li>${insignia({ ...r, muesca: 0 }, 26)}<span>${r.nombre}</span></li>`).join('')
    + (rangos.length > medidos.length ? `<li>${insignia(null, 26)}<span>Sin marcas</span></li>` : '');
  return `<section class="placa niv-cuerpo" data-k="cuerpo"><div><h2>El cuerpo</h2><p class="tenue">${medidos.length ? 'Cada músculo toma el color de su rango. Toca uno para ver de dónde sale.' : 'El mapa se pinta cuando registres tu primer entreno. Toca un músculo para ver con qué ejercicios empezar.'}</p></div>
    ${lados('niveles')}
    ${cuerpo('niveles', { titulo: 'Rango por músculo', accion: 'musculo', color: (m) => (rangoMusculo(f, m) ? colorMusculo(rangoMusculo(f, m)) : null), etiqueta: (m) => `${MUSCULOS[m]}, ${rangoMusculo(f, m)?.texto || 'sin rango'}` })}
    <ul class="niv-claves" aria-label="Colores del mapa">${claves}</ul></section>`;
}

/* ---------- 3. Los seis grupos ---------- */
function filaGrupo(f, g, marcas) {
  const nombre = nombreGrupo(g), puntos = f.grupos[g], rango = rangoDe(puntos), adelante = marcas.adelante.includes(g);
  const marca = adelante ? '<span class="niv-adelante">Va más adelante</span>'
    : marcas.atras.includes(g) ? `<span class="fuerte">${puntos === null ? 'Sin marcas, va más atrás' : 'Va más atrás'}</span>`
      : puntos === null ? '<span>Sin marcas todavía</span>' : '';
  return `<li data-k="${g}" class="niv-grupo">${insignia(rango, 46)}<div class="niv-grupo-texto">
    <div class="fila"><b>${nombre}</b><span class="num fuerte">${rango ? rango.texto : 'Sin rango'}</span></div>
    <i class="tubo ${adelante ? 'menta' : ''}" style="--v:${rango ? rango.avance.toFixed(3) : 0}"></i>
    <div class="fila chico tenue">${marca}${puntos !== null && puntajes() ? `<span class="num">${num(puntos)} puntos</span>` : ''}</div></div></li>`;
}
function gruposPlaca(f) {
  const marcas = N.extremos(f.grupos), medidos = TOTAL_GRUPOS - f.faltan.length;
  return `<section class="placa densa" data-k="grupos"><div><h2>Los seis grupos</h2><p class="tenue">${medidos >= 2 ? 'El tubo muestra el camino hacia la siguiente muesca de cada grupo.' : 'Con marcas de dos grupos o más te digo cuál va más atrás y cuál más adelante.'}</p></div>
    <ul class="lista">${Object.keys(GRUPOS).map((g) => filaGrupo(f, g, marcas)).join('')}</ul></section>`;
}

/* ---------- 4. Las palancas ---------- */
const pasoDe = (familia) => Math.min(pasoActual(S, familia), FAMILIAS[familia].pasos.length - 1);
const requisito = (falta) => `el paso ${falta.paso + 1} de ${FAMILIAS[falta.fam].nombre.toLowerCase()} (${FAMILIAS[falta.fam].pasos[falta.paso][1]})`;

function filaPalanca(familia) {
  const f = FAMILIAS[familia], total = f.pasos.length, n = pasoDe(familia), falta = N.queFalta(S, familia);
  const linea = n >= 0 ? `Paso ${n + 1} de ${total}: ${f.pasos[n][1]}` : `Sin empezar. ${falta ? `Antes necesitas ${requisito(falta)}.` : `Empieza por ${f.pasos[0][1]}.`}`;
  const meta = (S.perfil?.metas || []).includes(familia);
  return `<li data-k="${familia}"><button class="item toca niv-fila-palanca" data-a="palancaDe" data-x="${familia}"><span class="cuerpo-item"><b>${f.nombre}</b><span class="tenue chico">${linea}</span>${meta ? '<span class="niv-meta">Es tu meta</span>' : ''}</span><span class="niv-mini">${palanca(total, n, n >= 0 ? avance(S, familia) : 0)}</span></button></li>`;
}
function palancasPlacas() {
  const claves = Object.keys(FAMILIAS), base = claves.filter((k) => !FAMILIAS[k].habilidad), habilidades = claves.filter((k) => FAMILIAS[k].habilidad);
  const metas = (S.perfil?.metas || []).filter((m) => FAMILIAS[m]);
  const textoMetas = metas.length ? `Tus metas: ${enLista(metas.map((m) => FAMILIAS[m].nombre.toLowerCase()))}.` : `Aún no tienes metas. Abre una habilidad y ponla como meta, hasta ${N.MAX_METAS}.`;
  return `<section class="placa" data-k="base"><div><h2>Fuerza base</h2><p class="tenue">${plural(base.length, 'escalera', 'escaleras')}. Toca una para ver todos sus pasos.</p></div><ul class="lista">${base.map(filaPalanca).join('')}</ul></section>
    <section class="placa densa" data-k="habilidades"><div><h2>Habilidades</h2><p class="tenue">${esc(textoMetas)}</p></div><ul class="lista">${habilidades.map(filaPalanca).join('')}</ul></section>`;
}

/* ---------- 5. Calculadora ---------- */
function resultadoCalculo(res, e, c, f) {
  const sello = (rango) => `<span class="niv-sello" id="sello-calc">${insignia(rango, 84)}</span>`;
  if (!res) {
    const faltan = (e.peso || e.lastre?.ayuda) && !N.leerNumero(c.kg);
    const texto = !faltan ? `Con esos números no sale un rango. Revisa las ${unidades(e)}.` : e.peso ? 'Escribe los kilos para ver el rango.' : 'Escribe los kilos de ayuda para ver el rango.';
    return `${sello(null)}<div><b class="niv-rango-calc">Sin rango</b><p class="chico">${texto}</p></div>`;
  }
  const marca = f.ej[e.id], tuya = marca ? rangoDe(marca.puntos) : null;
  const compara = !tuya ? 'Todavía no registras este ejercicio.'
    : res.rango.orden > tuya.orden ? `Es un rango más alto que tu marca de ${tuya.texto}.`
      : res.rango.orden < tuya.orden ? `Está por debajo de tu marca de ${tuya.texto}.` : `Igual que tu marca de ${tuya.texto}.`;
  return `${sello(res.rango)}<div><b class="niv-rango-calc">${res.rango.texto}</b>${puntajes() ? `<span class="num chico fuerte">${num(res.puntos)} puntos</span>` : ''}<p class="chico">${compara}</p></div>`;
}
function calculadoraPlaca(f) {
  const lista = N.ejerciciosConRango(S);
  if (!lista.length) return '<section class="placa morada" data-k="calc"><h2>Calculadora</h2><p>Con tus datos no hay ejercicios que midan fuerza.</p></section>';
  const ids = lista.flatMap(([, l]) => l.map((e) => e.id));
  if (!ui.nivelesCalc || !ids.includes(ui.nivelesCalc.ej)) ui.nivelesCalc = N.inicialesCalculadora(S, ids.includes('dom') ? 'dom' : ids[0]);
  const c = ui.nivelesCalc, e = EJ[c.ej];
  const opciones = lista.map(([tipo, ejs]) => `<optgroup label="${TIPOS[tipo]}">${ejs.map((x) => `<option value="${x.id}" ${x.id === c.ej ? 'selected' : ''}>${esc(x.nombre)}</option>`).join('')}</optgroup>`).join('');
  const sugerencia = e.peso || e.lastre?.ayuda ? '' : ' placeholder="Opcional"';
  const etiquetaKilos = e.peso ? 'Kilos' : e.lastre?.ayuda ? 'Kilos de ayuda' : 'Kilos extra';
  return `<section class="placa morada niv-calc" data-k="calc"><div><h2>Calculadora</h2><p>Prueba una marca y mira el rango que daría. No se guarda.</p></div>
    <div data-fijo><label class="campo">Ejercicio<select class="texto" data-c="nivCalcEj">${opciones}</select></label></div>
    <div class="niv-campos"><label class="campo">${e.unidad === 's' ? 'Segundos' : 'Repeticiones'}<input class="texto" inputmode="numeric" autocomplete="off" data-e="nivCalcR" value="${esc(c.r)}"></label>
      ${N.usaKilos(e) ? `<label class="campo">${etiquetaKilos}<input class="texto" inputmode="decimal" autocomplete="off"${sugerencia} data-e="nivCalcKg" value="${esc(c.kg)}"></label>` : ''}</div>
    <div class="niv-pozo" role="status">${resultadoCalculo(calculo(), e, c, f)}</div>
    <p class="chico">Calculado con tu peso de ${num(N.pesoActual(S))} kg.</p></section>`;
}

/* ---------- 6. Tú contra ti ---------- */
const frasesCambio = {
  sube: (c) => `Subiste de ${c.de.texto} a ${c.a.texto}.`,
  baja: (c) => `Bajaste de ${c.de.texto} a ${c.a.texto}. Suele pasar cuando llevas semanas sin repetir esas marcas.`,
  mejora: (c) => `Mejoraste dentro de ${c.a.texto}.`,
  afloja: (c) => `Aflojaste un poco dentro de ${c.a.texto}.`,
  igual: (c) => `Sin cambio. Sigues en ${c.a.texto}.`,
  nuevo: (c, semanas) => `Hace ${semanas} semanas no tenías marcas de este grupo. Hoy estás en ${c.a.texto}.`,
  perdido: (c) => `Hoy no tienes marcas vigentes de este grupo. Antes estabas en ${c.de.texto}.`,
  sin: () => 'Sin marcas todavía.',
};
function filaComparacion(nombre, clave, { antes, ahora, cambio }, semanas) {
  const delta = cambio.delta !== undefined && puntajes() ? `<span class="num chico fuerte">${cambio.delta > 0 ? '+' : ''}${num(cambio.delta)} puntos</span>` : '';
  const pos = (v) => ((v ?? 0) / 100).toFixed(3);
  const etiqueta = `${nombre}: antes ${antes === null ? 'sin rango' : rangoDe(antes).texto}, hoy ${ahora === null ? 'sin rango' : rangoDe(ahora).texto}`;
  return `<li data-k="${clave}" class="niv-vs"><div class="fila"><b>${nombre}</b>${delta}</div>
    <div class="niv-doble ${antes === null ? 'sin-antes' : ''} ${ahora === null ? 'sin-ahora' : ''}" style="--antes:${pos(antes)};--ahora:${pos(ahora)}" role="img" aria-label="${etiqueta}"><i class="tubo" style="--v:${pos(ahora)}"></i><b class="niv-marca antes"></b><b class="niv-marca ahora"></b></div>
    <p class="chico">${frasesCambio[cambio.tipo](cambio, semanas)}</p></li>`;
}
function sinAntes(c) {
  if (c.primera === null) return 'Todavía no registras entrenos. Cuando lo hagas, aquí verás cuánto avanzas contra ti mismo.';
  if (c.primera > c.hasta) return `No hay entrenos de hace ${c.semanas} semanas: tu primer registro es del ${fecha(c.primera)}. Prueba otro plazo.`;
  return `Hace ${c.semanas} semanas no había marcas que midan tus grupos. Prueba otro plazo o vuelve más adelante.`;
}
function compararPlaca() {
  const semanas = semanasActuales(), c = N.comparar(S, semanas);
  const segmentos = `<div class="segmentos" style="--n:${N.SEMANAS.length};--i:${N.SEMANAS.indexOf(semanas)}" role="group" aria-label="Contra cuándo comparar">${N.SEMANAS.map((s) => `<button data-a="nivSemanas" data-x="${s}" aria-pressed="${s === semanas}">${s} semanas</button>`).join('')}</div>`;
  const contenido = c.hayAntes
    ? `<ul class="niv-claves niv-leyenda"><li><i class="niv-clave antes"></i>Hace ${semanas} semanas</li><li><i class="niv-clave ahora"></i>Hoy</li></ul>
       <ul class="lista">${filaComparacion('Rango total', 'total', c.total, semanas)}${c.grupos.map((g) => filaComparacion(nombreGrupo(g.grupo), g.grupo, g, semanas)).join('')}</ul>`
    : `<p class="nota">${sinAntes(c)}</p>`;
  return `<section class="placa densa" id="comparar" data-k="comparar"><div><h2>Tú contra ti</h2><p class="tenue">Tu rango de hoy contra el de hace unas semanas. Solo cuentan las marcas registradas.</p></div>${segmentos}${contenido}</section>`;
}

const notaFinal = () => '<section class="placa niv-nota" data-k="nota"><p class="chico">La escala es propia y aproximada. Usa repeticiones y pesos de tablas públicas de fuerza, y sirve para compararte contigo, no con otras personas.</p></section>';

/* ---------- Pantalla ---------- */
function html() {
  const encabezado = cabecera('Niveles', 'Tu fuerza por músculo y por palanca');
  let f;
  try { f = fuerza(); } catch (error) { return encabezado + fallo('tu fuerza', 'general', error) + notaFinal(); }
  return encabezado + [
    ['tu rango total', 'total', () => rangoTotal(f)], ['el cuerpo', 'cuerpo', () => cuerpoPlaca(f)], ['los grupos', 'grupos', () => gruposPlaca(f)],
    ['las palancas', 'palancas', palancasPlacas], ['la calculadora', 'calc', () => calculadoraPlaca(f)], ['la comparación', 'comparar', compararPlaca],
  ].map(([titulo, clave, dibujar]) => seccion(titulo, clave, dibujar)).join('') + notaFinal();
}
// Color del disco 3D: el material del rango total. Si falla, se queda el morado de siempre
const material = () => { try { return rangoDe(fuerza().total)?.color; } catch { return undefined; } };

/* ---------- Hoja de un músculo ---------- */
// Fila de un ejercicio: abre su ficha. dato va a la derecha
const filaEjercicio = (e, detalle, dato = '') => `<li data-k="${e.id}"><button class="item toca" data-a="ejercicio" data-x="${e.id}">${monigote(e.pose)}<span class="cuerpo-item"><b>${esc(e.nombre)}</b><span class="tenue chico">${detalle}</span></span>${dato ? `<span class="dato num">${esc(dato)}</span>` : ''}</button></li>`;
// Un ejercicio o paso que da el rango del músculo, con el rango que tiene él solo
function filaFuente(fuente, f) {
  const e = EJ[fuente.ej], marca = f.ej[fuente.ej], rango = rangoDe(marca ? marca.puntos : fuente.puntos);
  return filaEjercicio(e, fuente.estimado ? 'Estimado con el paso que marcaste' : 'Con tus marcas', rango ? rango.texto : '');
}
function bloqueSiguiente(f, dato, rango) {
  if (rango.meta >= 100) return '<div><h3>Siguiente muesca</h3><p>Estás en el rango más alto de este músculo.</p></div>';
  const cercana = N.muescaCercana(S, dato, f);
  return `<div><h3>Siguiente muesca</h3>${cercana
    ? `<p>Lo más cerca es ${esc(EJ[cercana.ej].nombre.toLowerCase())}. Para llegar a ${esc(cercana.rango)}, haz <b class="num">${esc(cercana.texto)}</b>.</p>`
    : '<p class="tenue">Registra un ejercicio de este músculo y aquí verás cuánto falta para la siguiente muesca.</p>'}</div>`;
}
function contenidoMusculo(m) {
  const f = fuerza(), dato = f.musculos[m], rango = dato ? rangoDe(dato.puntos) : null, grupo = grupoDe(m);
  const objetivo = META_SERIES[S.perfil?.objetivo] ? S.perfil.objetivo : 'fuerza', [bajo, alto] = META_SERIES[objetivo];
  const series = seriesPorMusculo(S.sesiones)[m], reposo = recuperacion(S)[m], porcentaje = Math.round(reposo * 100);
  const prioridad = (S.perfil?.prioridad || []).includes(m);
  const estadoSeries = series < bajo ? `Te ${Math.ceil(bajo - series) === 1 ? 'falta 1 serie' : `faltan ${Math.ceil(bajo - series)} series`} para el mínimo de la semana.`
    : series <= alto ? 'Vas dentro de la meta de la semana.' : 'Ya pasaste el tope de la semana. Descansa este músculo antes de sumar más.';
  const estadoReposo = reposo >= 0.85 ? 'Listo para entrenar.' : reposo >= 0.5 ? 'Se está recuperando.' : 'Todavía está cargado.';
  const sugeridos = dato ? [] : N.paraEmpezar(S, m);
  return `<div class="niv-hoja-cima">${insignia(rango, 96)}<div><p class="niv-rango-hoja" style="${ancho((dato?.puntos || 0) / 100)}">${rango ? rango.texto : 'Sin rango'}</p>
      <p class="tenue chico">${grupo ? `Parte de ${nombreGrupo(grupo).toLowerCase()}. ` : ''}${dato && puntajes() ? `${num(dato.puntos)} puntos de 100.` : ''}</p></div></div>
    ${dato?.estimado ? '<p class="nota">Este rango es estimado: sale del paso que marcaste en la palanca, no de series registradas. Registra un ejercicio para medirlo de verdad.</p>' : ''}
    ${dato ? '' : `<p class="nota">Todavía no hay marcas que midan ${MUSCULOS[m].toLowerCase()}. Haz alguno de estos y el rango aparece aquí.</p><ul class="lista">${sugeridos.map((e) => filaEjercicio(e, `${e.min} a ${e.max} ${unidades(e)}`)).join('')}</ul>`}
    <div><h3>Series de los últimos 7 días</h3><div class="fila"><b class="num niv-cifra-hoja">${num(series)}</b><span class="tenue chico">Meta de ${bajo} a ${alto}</span></div>
      <i class="tubo ${series >= bajo && series <= alto ? 'menta' : ''}" style="--v:${Math.min(1, series / alto).toFixed(3)}"></i><p class="chico">${estadoSeries} Tu objetivo es ${OBJETIVOS[objetivo]}.</p></div>
    <div><h3>Recuperación</h3><div class="fila"><b class="num niv-cifra-hoja"><span data-cuenta>${porcentaje}</span> %</b><span class="tenue chico">${estadoReposo}</span></div>
      <i class="tubo menta" style="--v:${reposo.toFixed(3)}"></i><p class="chico tenue">Es un estimado con tus series y las horas que han pasado.</p></div>
    ${dato ? `<div><h3>De dónde sale el rango</h3><ul class="lista">${dato.fuentes.map((x) => filaFuente(x, f)).join('')}</ul></div>` : ''}
    ${dato ? bloqueSiguiente(f, dato, rango) : ''}
    <button class="boton ${prioridad ? 'claro' : ''}" data-a="nivPrioridad" data-x="${m}" aria-pressed="${prioridad}">${icono(prioridad ? 'menos' : 'meta')}${prioridad ? 'Quitar prioridad' : 'Darle prioridad en mi plan'}</button>`;
}
function abrirMusculo(m) {
  if (!MUSCULOS[m]) return avisar('Ese músculo no está en la lista. Elige otro del mapa.');
  abrir(MUSCULOS[m], seguro(() => contenidoMusculo(m)), { clase: 'niv-hoja' });
}

/* ---------- Hoja de una palanca ---------- */
function filaPaso(familia, indice, actual) {
  const p = FAMILIAS[familia].pasos[indice], e = EJ[p[0]], estado = N.estadoDePaso(actual, indice);
  return `<li data-k="${p[0]}" class="niv-paso ${estado}" ${estado === 'aqui' ? 'aria-current="step"' : ''}>${monigote(e.pose)}
    <div class="niv-paso-texto"><b>${p[1]}</b><span class="tenue chico num">${p[3]} a ${p[4]} ${unidades(e)}</span><span class="niv-estado">${estado === 'dominado' ? icono('listo') : ''}${ESTADOS[estado]}</span></div>
    ${estado === 'aqui' ? '' : `<button class="enlace" data-a="nivPaso" data-x="${familia},${indice}" aria-label="Estoy en el paso ${indice + 1}, ${esc(p[1])}">Estoy en este paso</button>`}</li>`;
}
function contenidoPalanca(familia) {
  const f = FAMILIAS[familia], total = f.pasos.length, actual = pasoDe(familia), datos = fuerza().fam[familia];
  const rango = datos ? rangoDe(datos.puntos) : null, falta = N.queFalta(S, familia), meta = (S.perfil?.metas || []).includes(familia);
  const origen = !datos ? 'Cuando registres un paso de esta palanca, aquí aparece su rango.'
    : datos.estimado ? 'Estimado con el paso que marcaste, no con series registradas.' : `Sale de ${EJ[datos.ej].nombre.toLowerCase()}.`;
  return `<div class="niv-hoja-cima">${insignia(rango, 64)}<div><h3>${rango ? rango.texto : 'Sin rango todavía'}</h3><p class="tenue chico">${esc(origen)}</p></div></div>
    <div class="niv-palanca-grande">${palanca(total, actual, actual >= 0 ? avance(S, familia) : 0)}</div>
    <p>${actual >= 0 ? `Estás en el paso ${actual + 1} de ${total}.` : 'Todavía no empiezas esta palanca.'} Toca «Estoy en este paso» si tu nivel real es otro.</p>
    ${falta ? `<p class="nota">Tu plan no la incluye todavía. Antes necesitas ${requisito(falta)}.</p>` : ''}
    <ul class="lista niv-pasos" id="pasos-palanca">${f.pasos.map((_, i) => filaPaso(familia, i, actual)).join('')}</ul>
    ${f.habilidad ? `<button class="boton ${meta ? 'claro' : ''}" data-a="nivMeta" data-x="${familia}" aria-pressed="${meta}">${icono('meta')}${meta ? 'Quitar de mis metas' : 'Ponerla como meta'}</button>` : ''}`;
}
function abrirPalanca(familia) {
  if (!FAMILIAS[familia]) return avisar('Esa palanca no está en la lista. Elige otra.');
  abrir(FAMILIAS[familia].nombre, seguro(() => contenidoPalanca(familia)), { clase: 'niv-hoja' });
}

/* ---------- Acciones ---------- */
// Cambia la calculadora. Si cambia de rango, la insignia da la vuelta
function cambiarCalculo(cambio) {
  const antes = calculo();
  ui.nivelesCalc = { ...ui.nivelesCalc, ...cambio };
  const a = antes?.rango.orden ?? -1, d = calculo()?.rango.orden ?? -1;
  if (a === d) return pintar();
  voltear('#sello-calc', pintar, 'Y', d > a ? 1 : -1);
}

// Pone o quita un músculo o una palanca en una lista del perfil, con tope y deshacer
function alternarEnPerfil(campo, clave, maximo, nombres, textos) {
  const perfil = S.perfil;
  if (!perfil) return avisar('Primero crea tu perfil para elegir esto.');
  const anterior = [...(perfil[campo] || [])], { lista, hecho } = N.alternarEnLista(anterior, clave, maximo);
  if (hecho === 'lleno') return avisar(`Ya tienes ${maximo}: ${enLista(anterior.map((x) => nombres[x]))}. Quita una para elegir ${nombres[clave].toLowerCase()}.`);
  perfil[campo] = lista; guardar(); pintar();
  avisar(textos[hecho], { boton: 'Deshacer', al: () => { perfil[campo] = anterior; guardar(); pintar(); } });
}

const nombresFamilias = Object.fromEntries(Object.entries(FAMILIAS).map(([k, f]) => [k, f.nombre]));
registrar({
  vistas: { niveles: { html, material } },
  acciones: {
    musculo: abrirMusculo,
    palancaDe: abrirPalanca,
    nivReintentar: () => pintar(),
    nivSemanas: (x) => {
      const semanas = Number(x), actual = semanasActuales();
      if (semanas === actual || !N.SEMANAS.includes(semanas)) return;
      voltear('#comparar', () => { ui.nivelesSemanas = semanas; pintar(); }, 'Y', semanas > actual ? 1 : -1);
    },
    nivPaso: (x) => {
      const [familia, texto] = x.split(','), indice = Number(texto), antes = S.niveles[familia];
      const cambiar = () => {
        try { N.ponerPaso(S, familia, indice); } catch { return avisar('Ese paso no existe en esta palanca. Elige otro.'); }
        guardar(); pintar();
        avisar(`Marcaste ${FAMILIAS[familia].pasos[indice][1].toLowerCase()} como tu paso en ${FAMILIAS[familia].nombre.toLowerCase()}.`, { boton: 'Deshacer', al: () => { N.restaurarPaso(S, familia, antes); guardar(); pintar(); } });
      };
      voltear('#pasos-palanca', cambiar, 'X', indice > (antes ?? -1) ? 1 : -1);
    },
    nivMeta: (familia) => alternarEnPerfil('metas', familia, N.MAX_METAS, nombresFamilias, { puso: `${nombresFamilias[familia]} es una de tus metas. Tu plan la tendrá en cuenta.`, quito: `${nombresFamilias[familia]} ya no es una meta.` }),
    nivPrioridad: (m) => alternarEnPerfil('prioridad', m, N.MAX_PRIORIDAD, MUSCULOS, { puso: `${MUSCULOS[m]} es prioridad. Tu plan le suma series.`, quito: `${MUSCULOS[m]} ya no es prioridad.` }),
  },
  cambios: { nivCalcEj: (id) => cambiarCalculo(N.inicialesCalculadora(S, id)) },
  entradas: { nivCalcR: (texto) => cambiarCalculo({ r: texto }), nivCalcKg: (texto) => cambiarCalculo({ kg: texto }) },
});
