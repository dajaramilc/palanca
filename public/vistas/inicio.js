// Primer uso: una pantalla por paso, según el modo (gym no pregunta las palancas). Lo elegido vive en ui.alta hasta el final, cuando se guarda el perfil y los niveles.
import { S, ui, $, registrar, completar, pintar, poner, ir, esc, plural, uni, accion } from '../nucleo/nucleo.js';
import { cuenta, bloqueEntrar, comprobando } from '../nucleo/cuenta.js';
import { voltear, quieto } from '../nucleo/movimiento.js';
import { icono, palanca, figuraEj } from '../nucleo/dibujos.js';
import { FAMILIAS, EJ, EQUIPO, EQUIPO_DE, LUGARES, MUSCULOS, ZONAS } from '../datos/datos.js';
import { aMinutos, enLista, enMinutos, inicioSemana, sugerir } from '../logica/logica.js';
import { BASE, MODOS, PLANES, TIPOS, tiposDe, entrenoDe, hoyDe, minutos, semana } from '../logica/plan.js';

const ANIO = new Date().getFullYear(), EDAD_MINIMA = 14, MAXIMO = 3;
// Las palancas que se preguntan. Las habilidades no: entran solas cuando llega su base (BASE en plan.js)
const BASICAS = ['flexion', 'dominada', 'fondo', 'pino', 'pierna', 'core', 'remo'];
const HABILIDADES = Object.keys(FAMILIAS).filter((f) => FAMILIAS[f].habilidad);
const OBJETIVOS = {
  fuerza: ['Fuerza', '4 series y 2 min 30 s de descanso. Subes de escalón cuando completas el rango.'],
  musculo: ['Músculo', '4 series y 90 s de descanso. En el gimnasio suma hasta 3 complementos.'],
  habilidades: ['Habilidades', 'Tus habilidades meta con 5 series. El resto del entreno, con 3.'],
};
const EXPERIENCIA = ['Empiezo', 'Unos meses', 'Más de un año', 'Más de tres años'];
const DURACIONES = [[0, 'Sin límite'], [30, '30 min'], [45, '45 min'], [60, '60 min']];

const primera = (t) => t[0].toUpperCase() + t.slice(1);
const leer = (texto) => Number(String(texto).trim().replace(',', '.'));
const equipoTexto = (equipo) => (equipo.length ? primera(enLista(equipo.map((k) => EQUIPO[k].toLowerCase()))) : 'Sin equipo');
const ficha = (acc, x, texto, activo, extra = '') => `<button type="button" class="ficha" data-a="${acc}" data-x="${x}" aria-pressed="${activo}" ${extra}>${texto}</button>`;
const eleccion = (acc, x, titulo, frase, activo) => `<button type="button" class="eleccion toca" data-a="${acc}" data-x="${x}" aria-pressed="${activo}"><span><b>${titulo}</b><span class="tenue chico">${frase}</span></span><i class="marca">${icono('listo')}</i></button>`;
// Agrega o quita un valor. Devuelve false si la lista ya tiene el máximo
const alternar = (lista, valor, tope = Infinity) => { const i = lista.indexOf(valor); if (i >= 0) lista.splice(i, 1); else if (lista.length < tope) lista.push(valor); else return false; return true; };

// Lo que la persona va eligiendo. structuredClone evita tocar EQUIPO_DE al editar los lugares
const nuevaAlta = () => ({
  modo: '', paso: 0, fam: 0, nombre: '', sexo: 'h', nacimiento: '', altura: '', peso: '', tocado: {},
  objetivo: '', enfoque: 'fuerza', ed: 'casa', lugar: 'casa', lugares: structuredClone(EQUIPO_DE), dias: 3, duracion: 45, experiencia: 0,
  niveles: {}, molestias: [], prioridad: [], metas: [],
});
const alta = () => (ui.alta ??= nuevaAlta());

// Niveles del perfil. Las palancas sin tocar quedan en el primer paso; cada habilidad entra cuando llega su base (la regla de plan.js)
function nivelesDe(a) {
  const n = { ...a.niveles };
  for (const f of BASICAS) n[f] ??= 0;
  for (const [h, [base, paso]] of Object.entries(BASE)) if ((n[base] ?? 0) >= paso) n[h] = 0;
  return n;
}

// Perfil y niveles con lo elegido hasta ahora: sirve para el resumen y para guardar al final
function estadoDe(a) {
  const perfil = {
    modo: a.modo || 'calistenia', nombre: a.nombre.trim(), sexo: a.sexo, dias: a.dias, objetivo: a.objetivo || 'fuerza', enfoque: a.enfoque, duracion: a.duracion, experiencia: a.experiencia,
    lugar: a.lugar, lugares: structuredClone(a.lugares), equipo: [...a.lugares[a.lugar]], molestias: [...a.molestias], prioridad: [...a.prioridad], metas: [...a.metas],
    ...(a.altura.trim() && { altura: leer(a.altura) }), ...(a.nacimiento.trim() && { nacimiento: leer(a.nacimiento) }),
  };
  return completar({ perfil, niveles: nivelesDe(a), peso: a.peso.trim() ? [{ t: Date.now(), kg: leer(a.peso) }] : [] });
}

// Errores de los datos opcionales. Vacío vale: son opcionales
function revisar(a) {
  const r = {}, anio = a.nacimiento.trim(), altura = leer(a.altura), peso = leer(a.peso);
  if (anio) {
    const y = leer(anio);
    if (!/^\d{4}$/.test(anio) || y < 1920 || y > ANIO) r.nacimiento = `Escribe un año de cuatro cifras entre 1920 y ${ANIO}.`;
    else if (ANIO - y < EDAD_MINIMA) r.menor = true;
  }
  if (a.altura.trim() && !(altura >= 100 && altura <= 230)) r.altura = 'Escribe tu estatura en centímetros, entre 100 y 230.';
  if (a.peso.trim() && !(peso >= 30 && peso <= 300)) r.peso = 'Escribe tu peso en kilos, entre 30 y 300.';
  return r;
}

// Texto del botón principal y si se puede pulsar
function principal(a, r) {
  if (clavePaso(a) === 'modo' && !a.modo) return ['Elige cómo entrenas', false];
  if (clavePaso(a) === 'datos' && (r.menor || r.nacimiento || r.altura || r.peso)) return [r.menor ? 'Todavía no puedes seguir' : 'Revisa tus datos', false];
  if (clavePaso(a) === 'objetivo' && !a.objetivo) return ['Elige un objetivo', false];
  if (clavePaso(a) === 'nivel' && a.fam < BASICAS.length - 1) return [`Ahora, ${FAMILIAS[BASICAS[a.fam + 1]].nombre.toLowerCase()}`, true];
  return [clavePaso(a) === 'resumen' ? 'Empezar con mi plan' : PASOS[pasosDe(a)[a.paso + 1]][2], true];
}

/* ---------- Pasos ---------- */
function pasoModo(a) {
  const carta = (k, ej, frase) => `<button type="button" class="alta-modo toca" data-a="altaModo" data-x="${k}" aria-pressed="${a.modo === k}">${figuraEj(EJ[ej], false, true)}<b>${MODOS[k]}</b><span>${frase}</span></button>`;
  return `<section class="placa densa" data-k="modo"><p class="tenue">Tu plan se arma con esto. Lo cambias cuando quieras desde Hoy.</p>
    <div class="alta-modos" role="group" aria-label="Modo de entreno">${carta('calistenia', 'dom', 'Barras, paralelas y tu propio peso.')}${carta('gym', 'banca', 'Máquinas, poleas, barra y mancuernas.')}</div></section>`;
}

function pasoDatos(a, r) {
  const error = (campo) => (r[campo] && a.tocado[campo] ? `<small class="alta-error" role="alert">${r[campo]}</small>` : '');
  const numero = (campo, titulo, ayuda, modo, largo) => `<label class="campo" for="alta-${campo}">${titulo}<input class="texto" id="alta-${campo}" name="${campo}" inputmode="${modo}" maxlength="${largo}" autocomplete="off" value="${esc(a[campo])}" data-e="altaDato" data-c="altaTocado" ${r[campo] ? 'aria-invalid="true"' : ''}><small>${ayuda}</small>${error(campo)}</label>`;
  return `<form class="pila" data-f="altaForm">
    <section class="placa morada" data-k="nombre"><label class="campo" for="alta-nombre"><span class="alta-pregunta">¿Cómo te llamas?</span><input class="texto" id="alta-nombre" name="nombre" maxlength="30" autocomplete="given-name" enterkeyhint="next" placeholder="Tu nombre" value="${esc(a.nombre)}" data-e="altaDato"><small>Solo sirve para saludarte. Se queda en tu teléfono.</small></label></section>
    <section class="placa densa" data-k="sexo"><div class="campo" role="group" aria-labelledby="alta-sexo-t"><span id="alta-sexo-t">Sexo</span><div class="opciones">${ficha('altaSexo', 'h', 'Hombre', a.sexo === 'h')}${ficha('altaSexo', 'm', 'Mujer', a.sexo === 'm')}</div><small>Los puntajes y el gasto de energía en reposo lo usan.</small></div></section>
    <section class="placa" data-k="opcionales"><h2>Tres datos opcionales</h2><p class="tenue">Puedes dejarlos vacíos. Los cambias luego en tu perfil.</p>
      <div class="pila">${numero('nacimiento', 'Año de nacimiento', 'Sirve para el gasto de energía en reposo. El coach lo usa solo si compartes tus medidas.', 'numeric', 4)}
      ${r.menor ? '<div class="nota" role="status"><h3>Todavía no puedes seguir</h3><p>Palanca arma planes de fuerza para personas de 14 años o más. A tu edad lo mejor es entrenar con alguien que te acompañe. Cuando cumplas 14 años puedes volver. Si escribiste mal el año, corrígelo aquí.</p></div>' : ''}
      ${numero('altura', 'Estatura en centímetros', 'Sirve para el gasto de energía en reposo y para la grasa con cinta.', 'decimal', 5)}
      ${numero('peso', 'Peso en kilos', 'Con él calculo tu fuerza frente a tu cuerpo y empieza tu gráfica de peso.', 'decimal', 5)}</div></section>
    <button type="submit" class="oculto" tabindex="-1">Seguir</button>
  </form>
  <section class="placa tinta" data-k="copia"><h2>¿Ya usabas Palanca?</h2><p>Restaura tu copia y sigues donde ibas, sin repetir estos pasos.</p><button type="button" class="boton claro" data-a="altaCopia">Ya tengo una copia</button></section>`;
}

function pasoObjetivo(a) {
  return `<section class="placa densa" data-k="objetivos"><p class="tenue">Elige uno. Cambia cuántas series haces y cuánto descansas. Lo puedes cambiar luego en tu perfil.</p>
    <div class="pila" role="group" aria-label="Objetivo">${Object.entries(OBJETIVOS).filter(([k]) => a.modo !== 'gym' || k !== 'habilidades').map(([k, [t, f]]) => eleccion('altaObjetivo', k, t, f, a.objetivo === k)).join('')}</div></section>`;
}

function pasoLugares(a) {
  if (a.modo === 'gym') return `<section class="placa densa" data-k="editar"><h2>Qué hay en tu gimnasio</h2>
    <div class="opciones" role="group" aria-label="Equipo del gimnasio">${Object.entries(EQUIPO).map(([k, t]) => ficha('altaEquipo', k, t, a.lugares.gimnasio.includes(k))).join('')}</div></section>`;
  const claves = Object.keys(LUGARES), equipo = a.lugares[a.ed], nombre = a.ed === 'casa' ? 'casa' : `el ${LUGARES[a.ed].toLowerCase()}`;
  return `<section class="placa densa" data-k="editar"><div class="segmentos" style="--n:3;--i:${claves.indexOf(a.ed)}" role="group" aria-label="Lugar que configuras">${claves.map((k) => `<button type="button" data-a="altaEditar" data-x="${k}" aria-pressed="${k === a.ed}">${LUGARES[k]}</button>`).join('')}</div>
    <div id="alta-lugar" class="pila"><h2>Qué tienes en ${nombre}</h2>
      <div class="opciones" role="group" aria-label="Equipo en ${nombre}">${Object.entries(EQUIPO).map(([k, t]) => ficha('altaEquipo', k, t, equipo.includes(k))).join('')}</div>
      ${equipo.length ? '' : '<p class="nota">Sin equipo también hay plan: flexiones, sentadillas y abdomen.</p>'}
      ${ficha('altaPrincipal', a.ed, a.lugar === a.ed ? 'Es donde más entreno' : 'Marcar como donde más entreno', a.lugar === a.ed)}</div></section>
    <section class="placa" data-k="resumen-lugares"><h2>Tus tres lugares</h2><ul class="lista">${claves.map((k) => `<li><div class="item"><span class="cuerpo-item"><b>${LUGARES[k]}</b><span class="tenue chico">${equipoTexto(a.lugares[k])}</span></span>${a.lugar === k ? '<span class="alta-principal">Principal</span>' : ''}</div></li>`).join('')}</ul></section>`;
}

function pasoSemana(a) {
  const estado = estadoDe(a), nombres = a.enfoque === 'fuerza' ? semana(estado.perfil).map((d) => entrenoDe(estado, d).nombre) : tiposDe(estado.perfil).map((t) => TIPOS[t].toLowerCase());
  return `<section class="placa morada alta-dias" data-k="dias"><div class="alta-contador">
      <button type="button" class="redondo toca" data-a="altaDias" data-x="-1" aria-label="Un día menos" ${a.dias <= 2 ? 'disabled' : ''}>${icono('menos')}</button>
      <div class="centro"><b class="alta-gigante num" data-cuenta>${a.dias}</b><span class="alta-unidad">días por semana</span></div>
      <button type="button" class="redondo toca" data-a="altaDias" data-x="1" aria-label="Un día más" ${a.dias >= 6 ? 'disabled' : ''}>${icono('mas')}</button></div>
    <p>Tu rotación: ${esc(enLista(nombres))}. Cuando termina, vuelve a empezar.</p></section>
    <section class="placa densa" data-k="enfoque"><h2>Qué tipo de plan quieres</h2><div class="pila" role="group" aria-label="Tipo de plan">${Object.entries(PLANES).map(([k, [t, f]]) => eleccion('altaEnfoque', k, t, f, a.enfoque === k)).join('')}</div></section>
    <section class="placa" data-k="duracion"><h2>Cuánto tiempo tienes</h2><div class="segmentos" style="--n:4;--i:${DURACIONES.findIndex(([m]) => m === a.duracion)}" role="group" aria-label="Duración del entreno">${DURACIONES.map(([m, t]) => `<button type="button" data-a="altaDuracion" data-x="${m}" aria-pressed="${a.duracion === m}">${t}</button>`).join('')}</div>
      <p class="tenue">Si no cabe, quito series y luego ejercicios del final.</p></section>
    <section class="placa densa" data-k="experiencia"><h2>Cuánto llevas entrenando</h2><div class="segmentos" style="--n:4;--i:${a.experiencia}" role="group" aria-label="Experiencia">${EXPERIENCIA.map((t, i) => `<button type="button" data-a="altaExperiencia" data-x="${i}" aria-pressed="${a.experiencia === i}">${t}</button>`).join('')}</div>
      <p class="tenue">${a.experiencia === 0 ? 'Empiezas con 3 series por ejercicio y subes con calma.' : 'El plan usa las series de tu objetivo.'}</p></section>`;
}

// Una palanca a la vez. El riel es un deslizador transparente encima del dibujo: lo que se ve es el disco rodando
function pasoNivel(a) {
  const fam = BASICAS[a.fam], F = FAMILIAS[fam], total = F.pasos.length, k = a.niveles[fam] ?? 0, e = EJ[F.pasos[k][0]];
  return `<section class="placa densa" data-k="palanca"><div id="alta-palanca" class="pila">
      <div class="fila"><h2>${F.nombre}</h2><span class="tenue chico num">Palanca ${a.fam + 1} de ${BASICAS.length}</span></div>
      <div class="escenario">${figuraEj(e, !quieto(), true)}</div>
      <div class="alta-riel">${palanca(total - 1, k, k / (total - 1))}<input type="range" min="0" max="${total - 1}" step="1" value="${k}" data-e="altaNivel" aria-label="Tu paso en ${F.nombre.toLowerCase()}" aria-valuetext="Paso ${k + 1} de ${total}: ${esc(e.nombre)}"></div>
      <div class="fila chico tenue" aria-hidden="true"><span>${esc(EJ[F.pasos[0][0]].nombre)}</span><span>${esc(EJ[F.pasos[total - 1][0]].nombre)}</span></div>
      <div><h3>Paso ${k + 1} de ${total}: ${esc(e.nombre)}</h3><p>${esc(e.tecnica)}</p></div>
      <p class="tenue">Desliza hasta el paso más difícil que haces con buena técnica.</p>
      <button type="button" class="enlace" data-a="altaNoPuedo" data-x="${fam}">Todavía no puedo</button>
    </div></section>
    <section class="placa" data-k="palancas"><h2>Otras palancas</h2><div class="opciones" role="group" aria-label="Ir a otra palanca">${BASICAS.map((f, i) => ficha('altaFam', i, FAMILIAS[f].nombre, i === a.fam)).join('')}</div></section>`;
}

// Habilidad meta: entra al plan cuando llega a su base y tiene el equipo del lugar
const meta = (f, niveles, elegida, llena) => {
  const F = FAMILIAS[f], base = BASE[f], falta = base && (niveles[base[0]] ?? 0) < base[1];
  const texto = falta ? `Entra al plan cuando llegues a ${EJ[FAMILIAS[base[0]].pasos[base[1]][0]].nombre}.` : 'Entra al plan con tu paso actual.';
  return `<li><button type="button" class="item toca" data-a="altaMeta" data-x="${f}" aria-pressed="${elegida}" ${!elegida && llena ? 'disabled' : ''}>${figuraEj(EJ[F.pasos.at(-1)[0]])}<span class="cuerpo-item"><b>${F.nombre}</b><span class="tenue chico">${texto}</span></span>${icono(elegida ? 'listo' : 'mas')}</button></li>`;
};

function pasoCuidados(a) {
  const niveles = nivelesDe(a), llena = a.prioridad.length >= MAXIMO, metas = a.metas.length >= MAXIMO;
  return `<section class="placa" data-k="molestias"><h2>Molestias</h2><p class="tenue">Marca lo que te duele hoy. Quito de tu entreno los ejercicios que cargan esa zona.</p>
      <div class="opciones" role="group" aria-label="Zonas con molestia">${Object.entries(ZONAS).map(([k, t]) => ficha('altaZona', k, t, a.molestias.includes(k))).join('')}</div>
      ${a.molestias.length ? '' : '<p class="tenue chico">Si no marcas nada, entrenas con todo.</p>'}</section>
    <section class="placa densa" data-k="prioridad"><div class="fila"><h2>Músculos que priorizas</h2><span class="num fuerte">${a.prioridad.length} de ${MAXIMO}</span></div>
      <p class="tenue">Suma una serie a sus ejercicios y, si cabe, un accesorio.</p>
      <div class="opciones" role="group" aria-label="Músculos con prioridad">${Object.entries(MUSCULOS).map(([k, t]) => ficha('altaMusculo', k, t, a.prioridad.includes(k), !a.prioridad.includes(k) && llena ? 'disabled' : '')).join('')}</div></section>
    ${a.modo === 'gym' ? '' : `<section class="placa" data-k="metas"><div class="fila"><h2>Habilidades meta</h2><span class="num fuerte">${a.metas.length} de ${MAXIMO}</span></div>
      <p class="tenue">Las que persigues entran al plan cuando llegas a su base.</p>
      <ul class="lista">${HABILIDADES.map((f) => meta(f, niveles, a.metas.includes(f), metas)).join('')}</ul></section>`}`;
}

function pasoResumen(a) {
  const estado = estadoDe(a), t = hoyDe(estado), p = estado.perfil, lista = (l, texto) => (l.length ? esc(enLista(l.map(texto))) : 'Ninguna');
  const fila = (i) => {
    const e = EJ[i.ej], s = sugerir(estado, i.ej, i);
    return `<li><div class="item">${figuraEj(e)}<span class="cuerpo-item"><b>${esc(e.nombre)}</b><span class="tenue chico">${esc(s.motivo)}</span></span><span class="dato num">${enMinutos(e) ? `${aMinutos(s.r)} min` : `${i.series} × ${s.r}${uni(e)}`}</span></div></li>`;
  };
  const pendientes = p.metas.filter((f) => BASE[f] && (estado.niveles[BASE[f][0]] ?? 0) < BASE[f][1]).map((f) => FAMILIAS[f].nombre);
  return `<section class="placa densa" data-k="primero"><h2>${esc(t.nombre)}</h2>
      <p class="tenue">${t.items.length ? `${plural(t.items.length, 'ejercicio', 'ejercicios')}, unos <span class="num">${minutos(t.items)}</span> minutos.` : 'Hoy no queda ningún ejercicio con tu equipo y tus molestias.'}</p>
      ${t.items.length ? `<ul class="lista">${t.items.map(fila).join('')}</ul>` : '<p class="nota" role="status">Vuelve atrás y suma equipo o quita una molestia para ver tu primer entreno.</p>'}
      ${pendientes.length ? `<p class="nota">${esc(enLista(pendientes))} ${pendientes.length > 1 ? 'entran' : 'entra'} cuando llegues a su base.</p>` : ''}</section>
    <section class="placa tinta" data-k="plan"><h2>Tu plan</h2><dl class="alta-datos">
      <dt>Modo</dt><dd>${MODOS[p.modo]}</dd>
      <dt>Objetivo</dt><dd>${OBJETIVOS[p.objetivo][0]}</dd>
      <dt>Plan</dt><dd>${PLANES[p.enfoque][0]}</dd>
      <dt>Semana</dt><dd>${plural(p.dias, 'día', 'días')}, ${p.duracion ? `${p.duracion} min` : 'sin límite'}</dd>
      <dt>Principal</dt><dd>${LUGARES[p.lugar]}. ${esc(equipoTexto(p.equipo))}</dd>
      <dt>Experiencia</dt><dd>${EXPERIENCIA[p.experiencia]}</dd>
      <dt>Molestias</dt><dd>${lista(p.molestias, (z) => ZONAS[z].toLowerCase())}</dd>
      <dt>Prioridad</dt><dd>${lista(p.prioridad, (m) => MUSCULOS[m].toLowerCase())}</dd>
      ${p.modo === 'gym' ? '' : `<dt>Metas</dt><dd>${lista(p.metas, (f) => FAMILIAS[f].nombre)}</dd>`}</dl></section>`;
}

// Cada paso: [título, rótulo, cómo lo anuncia el botón del anterior, pantalla]
const PASOS = {
  modo: ['Cómo entrenas', 'Modo', '', pasoModo], datos: ['Empecemos por ti', 'Tus datos', 'Ahora, tus datos', pasoDatos], objetivo: ['Qué quieres lograr', 'Objetivo', 'Ahora, tu objetivo', pasoObjetivo],
  lugares: ['Dónde entrenas', 'Equipo', 'Ahora, dónde entrenas', pasoLugares], semana: ['Cómo es tu semana', 'Semana', 'Ahora, tu semana', pasoSemana], nivel: ['Dónde estás hoy', 'Tu nivel', 'Ahora, dónde estás', pasoNivel],
  cuidados: ['Molestias y metas', 'Cuidados', 'Ahora, tus molestias y metas', pasoCuidados], resumen: ['Tu primer entreno', 'Resumen', 'Ver mi primer entreno', pasoResumen],
};
const pasosDe = (a) => Object.keys(PASOS).filter((k) => k !== 'nivel' || a.modo !== 'gym');
const clavePaso = (a) => pasosDe(a)[a.paso];

/* ---------- Movimiento entre pasos ---------- */
// Cambia de paso con giro. Entre palancas gira solo la tarjeta de la palanca. ui.altaOcupada evita dos giros a la vez
async function mover(sentido) {
  const a = alta();
  if (ui.altaOcupada) return;
  ui.altaOcupada = true;
  try {
    if (clavePaso(a) === 'nivel' && (sentido > 0 ? a.fam < BASICAS.length - 1 : a.fam > 0)) {
      await voltear('#alta-palanca', () => { a.fam += sentido; pintar(); }, 'X', sentido);
    } else {
      await voltear('#paso', () => {
        a.paso += sentido;
        if (clavePaso(a) === 'nivel') a.fam = sentido > 0 ? 0 : BASICAS.length - 1;
        ui.altaFoco = true; scrollTo(0, 0); pintar();
      }, 'Y', sentido);
    }
  } finally { ui.altaOcupada = false; }
}

// Guarda el perfil y los niveles, y abre Hoy
function terminar() {
  const a = alta(), estado = estadoDe(a);
  poner({ ...S, perfil: estado.perfil, niveles: estado.niveles, peso: [...S.peso, ...estado.peso], plan: { ...S.plan, semana: inicioSemana(Date.now()) } });
  ui.alta = null;
  ir('hoy', null, 'cuelga');
}

// Lo primero que se ve en un teléfono nuevo: entrar con Google. Al volver con la sesión, cuenta.js trae la copia y sigue
function entrada() {
  const c = cuenta(), espera = c.sesion ? 'Buscando tu copia.' : !c.disponible && comprobando() ? 'Un momento.' : '';
  return `<header class="cabecera"><div><h1>Palanca</h1><p>Tu entrenador de calistenia y gym</p></div></header>
    <section class="placa densa" data-k="cuenta"><p>Planea tus entrenos, sube de nivel en cada ejercicio y lleva tus medidas y tu nutrición.</p>
      <h2>Guarda tu progreso</h2>
      <p>Tus entrenos, medidas y comidas se copian solos y vuelven si cambias de teléfono. Las fotos se quedan en este.</p>
      ${espera ? `<p class="nota" role="status">${espera}</p><button type="button" class="enlace" data-a="cuentaSin">Seguir sin esperar</button>` : `<div class="pila">${bloqueEntrar(true)}</div>`}
      <p class="tenue chico">Al continuar aceptas los términos de uso y la política de privacidad.</p>
    <p class="legales tenue chico"><a href="privacidad.html">Política de privacidad</a><a href="terminos.html">Términos de uso</a></p></section>`;
}

registrar({
  vistas: {
    entrada: { menu: false, lugar: 'inicio', html: entrada },
    inicio: {
      menu: false, lugar: 'inicio',
      html: () => {
        const a = alta();
        return `<header class="cabecera alta-cabecera"><div><h1>${PASOS[clavePaso(a)][0]}</h1></div></header>
          <section class="placa alta-avance" data-k="avance"><div class="fila"><span class="tenue chico num">Paso ${a.paso + 1} de ${pasosDe(a).length}</span><b>${PASOS[clavePaso(a)][1]}</b></div>${palanca(pasosDe(a).length - 1, a.paso, a.paso / (pasosDe(a).length - 1))}</section>
          <div id="paso" class="pila">${PASOS[clavePaso(a)][3](a, revisar(a))}</div>`;
      },
      pie: () => {
        const a = alta(), [texto, listo] = principal(a, revisar(a));
        return `<div class="pie-alta" data-k="pie"><div class="pie-caja">${a.paso || a.fam ? '<button type="button" class="boton claro" data-a="altaAtras">Atrás</button>' : ''}<button type="button" class="boton${clavePaso(a) === 'resumen' ? ' menta' : ''}" data-a="altaSigue" ${listo ? '' : 'disabled'}>${texto}</button></div></div>`;
      },
      // Al cambiar de paso el foco pasa al título, para que el lector de pantalla lo anuncie
      al: () => {
        if (!ui.altaFoco) return;
        ui.altaFoco = false;
        const h = $('h1'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
      },
    },
  },
  acciones: {
    altaSigue: () => { const a = alta(); if (!principal(a, revisar(a))[1]) return; if (clavePaso(a) === 'resumen') return terminar(); mover(1); },
    altaAtras: () => { const a = alta(); if (a.paso || a.fam) mover(-1); },
    altaModo: (k) => {
      const a = alta();
      if (a.modo === k) return;
      a.modo = k; a.fam = 0; a.lugar = a.ed = k === 'gym' ? 'gimnasio' : 'casa';
      if (k === 'gym') { a.metas = []; if (a.objetivo === 'habilidades') a.objetivo = ''; }
      pintar();
    },
    altaCopia: () => accion('ajElegirCopia'),
    altaSexo: (v) => { alta().sexo = v; pintar(); },
    altaObjetivo: (v) => { alta().objetivo = v; pintar(); },
    altaEditar: (k) => {
      const a = alta(), ks = Object.keys(LUGARES);
      if (k !== a.ed) voltear('#alta-lugar', () => { a.ed = k; pintar(); }, 'Y', ks.indexOf(k) > ks.indexOf(a.ed) ? 1 : -1);
    },
    altaEquipo: (k) => { alternar(alta().lugares[alta().ed], k); pintar(); },
    altaPrincipal: (k) => { alta().lugar = k; pintar(); },
    altaEnfoque: (k) => { alta().enfoque = k; pintar(); },
    altaDias: (x) => { const a = alta(); a.dias = Math.min(6, Math.max(2, a.dias + Number(x))); pintar(); },
    altaDuracion: (m) => { alta().duracion = Number(m); pintar(); },
    altaExperiencia: (i) => { alta().experiencia = Number(i); pintar(); },
    altaFam: (i) => {
      const a = alta(), n = Number(i);
      if (n === a.fam || ui.altaOcupada) return;
      ui.altaOcupada = true;
      voltear('#alta-palanca', () => { a.fam = n; pintar(); }, 'X', n > a.fam ? 1 : -1).finally(() => { ui.altaOcupada = false; });
    },
    altaNoPuedo: (f) => { alta().niveles[f] = 0; pintar(); },
    altaZona: (z) => { alternar(alta().molestias, z); pintar(); },
    altaMusculo: (m) => { alternar(alta().prioridad, m, MAXIMO); pintar(); },
    altaMeta: (f) => { alternar(alta().metas, f, MAXIMO); pintar(); },
  },
  formularios: { altaForm: () => accion('altaSigue') },
  entradas: {
    altaDato: (v, el) => {
      const a = alta();
      if (el.name === 'nombre') { a.nombre = v.slice(0, 30); return; }
      // Solo cifras, coma o punto: el teclado numérico no deja letras pasar
      const limpio = el.name === 'nacimiento' ? v.replace(/\D/g, '').slice(0, 4) : v.replace(/[^\d.,]/g, '').slice(0, 5);
      if (limpio !== v) el.value = limpio;
      a[el.name] = limpio; pintar();
    },
    altaNivel: (v) => { const a = alta(); a.niveles[BASICAS[a.fam]] = Number(v); pintar(); },
  },
  cambios: { altaTocado: (v, el) => { alta().tocado[el.name] = true; pintar(); } },
});
