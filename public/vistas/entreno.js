// Entreno en curso y resumen de la sesión.
import { S, ui, $, $$, vista, hoy, esc, num, plural, fecha, registrar, guardar, pintar, abrir, cerrar, avisar, ir } from '../nucleo/nucleo.js';
import { voltear, quieto, contar } from '../nucleo/movimiento.js';
import { icono, insignia, tono, figuraEj } from '../nucleo/dibujos.js';
import { cuerpo, lados } from '../nucleo/mapa.js';
import { mmss, cadaLatido, prepararSonido, sonar, hablar, despierta } from '../nucleo/tiempo.js';
import { EJ, FAMILIAS, MUSCULOS } from '../datos/datos.js';
import { sugerir, historial, seriesPorMusculo, vale, enMinutos, aMinutos } from '../logica/logica.js';
import { minutos } from '../logica/plan.js';
import * as E from '../logica/entreno.js';
import { ficha } from './ejercicio.js';

const tipos = {
  normal: ['Normal', 'Cuenta para tus metas.'],
  c: ['Calentamiento', 'Prepara el movimiento. No cuenta para las marcas.'],
  d: ['Descendente', 'Baja el peso y sigue sin descansar.'],
  f: ['Al fallo', 'Termina cuando no puedas hacer otra con buena técnica.'],
};
const actual = () => S.activa.items[S.activa.i];
const serie = () => actual().series[E.pendiente(actual())];
const tiempo = (e) => e.unidad === 's';
const medida = (e, r) => enMinutos(e) ? plural(aMinutos(r), 'minuto', 'minutos') : tiempo(e) ? plural(r, 'segundo', 'segundos') : plural(r, 'repetición', 'repeticiones');
const carga = (e) => e.lastre?.ayuda ? 'Ayuda' : e.peso ? 'Peso' : 'Lastre';
const cual = (it, j) => { const x = E.lugarDe(it, j); return `${x.c ? 'calentamiento' : 'serie'} ${x.n}`; };
const valor = (v) => String(v || 0).replace('.', ',');
const cambio = () => { guardar(); pintar(); };
const principal = (accion, texto, signo, clase = '') => `<button class="boton pie-entreno ${clase}" data-a="${accion}">${icono(signo)}${texto}</button>`;

// Guarda al tocar, incluso si se cierra la app a mitad de la vuelta.
let girando = false;
function girar(eje = 'X', sentido = 1) {
  guardar();
  if (vista !== 'entreno') return pintar();
  scrollTo(0, 0);
  girando = true;
  $('#vista #cara').inert = true;
  voltear('#vista #cara', () => {
    girando = false;
    const saliendo = $('#hoja[data-sale]');
    if (saliendo) saliendo.addEventListener('close', pintar, { once: true });
    else pintar();
  }, eje, sentido);
}

function cabecera(a) {
  return `<header class="fila reloj-entreno" data-entra><button class="redondo toca" data-a="opcionesEntreno" aria-label="Opciones del entreno">${icono('ajustes')}</button>
    <time class="num" data-fijo aria-label="Tiempo del entreno">${mmss((Date.now() - a.inicio) / 1000)}</time>
    <button class="enlace" data-a="cerrarEntreno">Terminar</button></header>
    <nav class="cargada" data-entra aria-label="Ejercicios del entreno"><div>${a.items.map((it, i) => {
      const n = E.hechas(it), total = it.series.length;
      return `<button data-k="${esc(it.ej)}" class="toca ${E.juntos(a, i - 1) ? 'unido-izq' : ''} ${E.juntos(a, i) ? 'unido-der' : ''}" data-a="irDisco" data-x="${i}" ${a.i === i ? 'aria-current="step"' : ''} aria-label="${esc(EJ[it.ej].nombre)}, ${n} de ${total} series${it.g ? ', superserie ' + it.g : ''}"><i style="--v:${n / (total || 1)}"></i></button>`;
    }).join('')}</div></nav>`;
}

function calentar(a) {
  return `<h1>Calentamiento</h1><p class="tenue">${esc(a.nombre)}</p>
    <ul class="lista">${a.calienta.map(({ ej, r, ok }, j) => `<li data-k="${ej}"><button class="item toca" data-a="calentar" data-x="${j}" aria-pressed="${ok}">${figuraEj(EJ[ej])}<span class="cuerpo-item"><b>${esc(EJ[ej].nombre)}</b><span class="chico">${medida(EJ[ej], r)}</span></span>${icono(ok ? 'listo' : 'mas')}</button></li>`).join('')}</ul>
    <button class="enlace" data-a="aTrabajar">Saltar el calentamiento</button>`;
}

function contador(k, titulo, n) {
  const boton = (paso, ico, verbo) => `<button class="redondo toca" data-a="ajustarCifra" data-x="${k},${paso}" aria-label="${verbo} ${titulo.toLowerCase()}">${icono(ico)}</button>`;
  return `<div class="cifra-entreno ${k}">${boton(-1, 'menos', 'Quitar')}
    <label>${titulo}<input inputmode="${k === 'kg' ? 'decimal' : 'numeric'}" class="num" data-c="cifraEntreno" name="${k}" value="${valor(n)}" data-digitos="${valor(n).length}"></label>
    ${boton(1, 'mas', 'Sumar')}</div>`;
}

function trabajo(a, it) {
  const e = EJ[it.ej], j = E.pendiente(it), s = it.series[j], sig = E.siguiente(a);
  const titulo = `<div class="titulo-serie"><button class="escenario toca" data-a="ejercicio" data-x="${esc(e.id)}" aria-label="Ver técnica de ${esc(e.nombre)}" data-k="${esc(e.id)}" data-fijo>${figuraEj(e, !quieto(), true)}</button>
    <div><h1>${esc(e.nombre)}</h1><p class="fuerte" role="status">${s ? `${E.lugarDe(it, j).c ? 'Calentamiento' : 'Serie'} ${E.lugarDe(it, j).n} de ${E.lugarDe(it, j).de}${s.t && s.t !== 'c' ? ', ' + tipos[s.t][0].toLowerCase() : ''}` : 'Sin series pendientes'}</p></div></div>`;
  if (!s) {
    const { hechas } = E.cuenta(a);
    return titulo + `<div class="centro cierre-series"><b class="num">${sig ? E.hechas(it) : hechas}</b><p>${sig ? 'Series hechas de este ejercicio' : 'Series hechas en el entreno'}</p></div>
      <p class="nota">${sig ? 'Sigue ' + esc(EJ[a.items[sig.i].ej].nombre) : hechas ? 'Ya puedes guardar el entreno.' : 'Agrega una serie para empezar.'}</p>`;
  }
  if (a.crono) return titulo + `<div data-fijo data-k="cuenta" class="esfera crono"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" pathLength="1"/></svg><span role="status">Prepárate</span><b class="num">3</b><span>Meta de ${medida(e, s.r)}</span></div><button class="enlace" data-a="cancelarCuenta">Cancelar cuenta</button>`;
  const ultima = historial(S.sesiones, e.id)[0], motivo = sugerir(S, it.ej, it).motivo;
  const lastre = e.peso || e.lastre?.ayuda || s.kg || ui.lastre === it.ej;
  return titulo + (enMinutos(e) ? contador('min', 'Minutos', aMinutos(s.r)) : contador('r', tiempo(e) ? 'Segundos' : 'Repeticiones', s.r)) +
    (lastre ? contador('kg', carga(e) + ' en kg', s.kg) : e.lastre ? '<button class="enlace" data-a="abrirLastre" aria-expanded="false">Añadir lastre</button>' : '') +
    (E.conBarra(e) ? `<button class="enlace" data-a="verDiscos">${icono('hoy')}Discos por lado</button>` : '') +
    (s.t === 'c' ? `<div class="pista anterior"><p>Sube de a poco hasta ${num(it.series.find((x) => x.t !== 'c')?.kg || 0, 2)} kg. No cuenta para tus marcas.</p></div><button class="enlace" data-a="saltarAproximacion">Saltar estas series</button>` : `<div class="pista anterior">${ultima && !motivo.startsWith('Última vez') ? `<p>La última vez ${ultima.series.map((x) => enMinutos(e) ? aMinutos(x.r) : x.r).join(', ')}${enMinutos(e) ? ' min' : tiempo(e) ? ' s' : ''}</p>` : ''}<p>${esc(motivo.replace(/^Última vez/, 'La última vez'))}</p></div>`);
}

function descansar(a, it) {
  const [i, j] = a.pausa.de, hecho = a.items[i], s = hecho.series[j], t = tiempo(EJ[hecho.ej]), e = EJ[it.ej];
  const opciones = t ? ['Mucho', 'Bastante', 'Algo', 'Poco', 'Nada'] : ['4 o más', '3', '2', '1', 'Ninguna'];
  return `<h1>Descanso</h1>
    <div class="esfera reposo" data-k="pausa" data-fijo><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" pathLength="1"/></svg><b class="num"></b><span>segundos</span></div>
    <div class="ajuste-pausa"><button class="ficha toca" data-a="estirar" data-x="-15" aria-label="Quitar 15 segundos">−15</button><button class="ficha toca" data-a="estirar" data-x="15" aria-label="Sumar 15 segundos">+15</button></div>
    <p role="status">Sigue: <b>${esc(e.nombre)}</b>, ${cual(it, E.pendiente(it))}, ${medida(e, serie().r)}${serie().kg ? ' con ' + num(serie().kg, 2) + ' kg' : ''}</p>
    ${S.ajustes.rpe && s.t !== 'c' && EJ[hecho.ej].tipo !== 'movilidad' ? `<fieldset class="esfuerzo"><legend>${t ? '¿Cuánto más aguantabas?' : '¿Cuántas más podías hacer?'}</legend><div class="opciones">${opciones.map((o, k) => `<button class="ficha toca" data-a="esfuerzoSerie" data-x="${6 + k}" aria-pressed="${s.rpe === 6 + k}">${o}</button>`).join('')}</div></fieldset>` : ''}`;
}

function lista(a, it) {
  const e = EJ[it.ej];
  return `<section class="placa lista-series" data-k="series-${esc(e.id)}"><h2>Series de ${esc(e.nombre.toLowerCase())}</h2>
    <ol class="lista">${it.series.map((s, j) => {
      const ahora = j === E.pendiente(it);
      return `<li data-k="s${j}"><button class="item toca" data-a="editarSerie" data-x="${j}" ${ahora ? 'aria-current="step"' : ''} ${a.crono ? 'disabled' : ''}><span class="num">${s.t === 'c' ? 'C' : E.lugarDe(it, j).n}</span><span class="cuerpo-item"><b>${medida(e, s.r)}${s.kg ? `, ${num(s.kg, 2)} kg${e.lastre?.ayuda ? ' de ayuda' : ''}` : ''}</b><span class="chico tenue">${[s.t && tipos[s.t][0], s.rpe && 'Esfuerzo ' + s.rpe].filter(Boolean).join(', ')}</span></span>
        <span class="estado-serie ${s.ok ? 'hecha' : ''}">${icono(s.ok ? 'listo' : ahora ? 'empezar' : 'reloj')}${s.ok ? 'Hecha' : ahora ? 'Ahora' : 'Pendiente'}</span></button></li>`;
    }).join('')}</ol>
    <button class="enlace" data-a="otraSerie">${icono('mas')}Agregar serie</button>
    <label class="campo">Descanso entre series<select class="texto" data-c="ritmoSerie">${[...new Set([...E.RITMOS, it.descanso])].map((n) => `<option value="${n}" ${n === it.descanso ? 'selected' : ''}>${n} segundos</option>`).join('')}</select></label>
    <label class="campo">Nota del ejercicio<textarea rows="2" class="texto" data-c="notaEj" data-ej="${esc(it.ej)}">${esc(S.notas[it.ej])}</textarea></label></section>`;
}

function entreno() {
  const a = S.activa, it = a && actual();
  if (!a) return '<section class="placa"><h1>Sin entreno en curso</h1><p>Empieza uno desde Hoy.</p></section>';
  if (!it) return cabecera(a) + '<section class="placa" id="cara"><h1>Sin ejercicios</h1><p>Agrega un ejercicio o descarta el entreno desde las opciones.</p></section>';
  return cabecera(a) + `<section id="cara" class="placa ${a.pausa ? 'morada centro' : 'densa'}">${a.calienta ? calentar(a) : a.pausa ? descansar(a, it) : trabajo(a, it)}</section>` + (a.calienta ? '' : lista(a, it));
}

function pie() {
  const a = S.activa;
  if (!a) return volverHoy();
  if (!actual()) return principal('buscarEnEntreno', 'Agregar ejercicio', 'mas');
  if (a.calienta) return principal('aTrabajar', 'Empezar las series', 'empezar');
  if (a.pausa) return principal('aTrabajar', E.lugarDe(actual(), E.pendiente(actual())).c ? 'Seguir calentando' : 'Empezar la ' + cual(actual(), E.pendiente(actual())), 'empezar', 'menta');
  if (a.crono) return principal('anotarSerie', 'Parar y anotar', 'pausa');
  if (E.completo(a)) return principal('cerrarEntreno', 'Terminar entreno', 'listo', 'menta');
  if (!serie()) return principal('irSiguiente', 'Siguiente ejercicio', 'sigue');
  return tiempo(EJ[actual().ej]) ? principal('contarSerie', 'Empezar a contar', 'reloj') : principal('anotarSerie', 'Anotar serie', 'listo');
}
const volverHoy = () => '<button class="boton pie-entreno" data-a="ir" data-x="hoy">Volver a Hoy</button>';

/* Relojes. El tiempo sale de las fechas guardadas, también después de recargar. */
let ultimo, despierto = false;
function latido() {
  const a = S.activa, dentro = vista === 'entreno' && !!a;
  if (dentro !== despierto) { despierto = dentro; if (vista !== 'intervalos') despierta(dentro); }
  if (!dentro || girando) return;
  const ahora = Date.now(), reloj = $('#vista .reloj-entreno time'), p = a.pausa;
  const t = mmss((ahora - a.inicio) / 1000);
  if (reloj && reloj.textContent !== t) reloj.textContent = t;
  const esfera = $('#vista .esfera');
  if (!esfera) return;
  const cifra = $('b', esfera), aro = $('circle', esfera);
  if (p) {
    const falta = Math.ceil((p.fin - ahora) / 1000), ms = p.fin - p.ini;
    if (falta <= 0) {
      if (!p.sono) sonar(2, 1120, .3);
      p.sono = true; a.pausa = null; girar(); return;
    }
    if (cifra.textContent !== String(falta)) {
      cifra.toggleAttribute('data-largo', falta > 999);
      cifra.textContent = falta;
      if (falta === 10) hablar('En 10 segundos, ' + EJ[actual().ej].nombre.toLowerCase());
      if (falta <= 3) sonar(1, 660, .14);
    }
    if (quieto()) aro.style.strokeDashoffset = (ahora - p.ini) / ms;
    else {
      if (esfera.fin !== p.fin) {
        esfera.fin = p.fin;
        esfera.giros?.forEach((g) => g.cancel());
        esfera.giros = [aro.animate([{ strokeDashoffset: 0 }, { strokeDashoffset: 1 }], ms),
          $('svg', esfera).animate([{ transform: 'rotateX(12deg) rotateZ(-90deg)' }, { transform: 'rotateX(0deg) rotateZ(270deg)' }], ms)];
      }
      for (const g of esfera.giros) if (Math.abs(g.currentTime - (ahora - p.ini)) > 300 || g.currentTime === 0) g.currentTime = ahora - p.ini;
    }
  } else if (a.crono) {
    const r = E.cronometro(a.crono, serie().r, ahora);
    if (ultimo === r.segundos - r.prepara) return;
    ultimo = r.segundos - r.prepara;
    if (r.prepara) sonar(1, 660, .14);
    else if (!r.segundos) sonar();
    else if (r.meta && !a.avisoMeta) { sonar(2, 1120, .3); a.avisoMeta = true; guardar(); }
    cifra.toggleAttribute('data-largo', r.segundos > 999);
    const largo = enMinutos(EJ[actual().ej]);
    if (largo && !r.prepara) cifra.toggleAttribute('data-largo', true);
    cifra.textContent = r.prepara || (largo ? mmss(r.segundos) : r.segundos);
    $('span', esfera).textContent = r.prepara ? 'Prepárate' : r.meta ? 'Meta cumplida' : largo ? 'Minutos' : 'Segundos';
    aro.style.strokeDashoffset = Math.max(0, 1 - r.segundos / serie().r);
  }
}
cadaLatido(latido);

function alEntrar() {
  const cara = $('#vista #cara'), disco = $('#vista .cargada [aria-current]');
  if (disco && !disco.visto) {
    $$('#vista .cargada button').forEach((b) => { b.visto = b === disco; });
    const nav = disco.closest('nav');
    nav.scrollTo({ left: disco.offsetLeft - (nav.clientWidth - disco.clientWidth) / 2, behavior: quieto() ? 'instant' : 'smooth' });
  }
  if (cara) {
    cara.onpointerdown = (e) => {
      if (!e.isPrimary || e.target.closest('input') || S.activa.crono || S.activa.calienta) return;
      prepararSonido();
      cara.onpointerup = (fin) => {
        const dx = fin.clientX - e.clientX;
        if (Math.abs(dx) > Math.max(55, Math.abs(fin.clientY - e.clientY) * 1.6)) {
          cara.addEventListener('click', (c) => c.stopPropagation(), { capture: true, once: true, signal: AbortSignal.timeout(250) });
          irDisco(S.activa.i - Math.sign(dx));
        }
        cara.onpointerup = null;
      };
    };
    cara.onpointercancel = () => { cara.onpointerup = null; };
  }
  latido();
}

function irDisco(n) {
  const a = S.activa, i = Number(n);
  if (girando || !a.items[i]) return;
  if (a.crono) return avisar('Para la cuenta antes de cambiar de ejercicio.');
  const sentido = i < a.i ? -1 : 1;
  a.i = i; a.pausa = null; a.calienta = null;
  girar('Y', sentido);
}

function anotar() {
  if (girando) return;
  prepararSonido();
  const a = S.activa, i = a.i;
  if (a.crono) {
    const { segundos } = E.cronometro(a.crono, serie().r);
    if (!segundos) return avisar('Aguanta al menos un segundo o cancela la cuenta.');
    serie().r = segundos; delete a.crono; delete a.avisoMeta;
  }
  E.marcar(a, i, E.pendiente(actual()));
  girar(a.pausa || i === a.i ? 'X' : 'Y', a.i < i ? -1 : 1);
}

/* Hojas */
function discos() {
  const kg = serie().kg || 0, b = ui.barra || 20, { lado, falta, minimo } = E.discos(kg, b);
  const pesos = [...new Set(lado)], placa = (d) => `<i style="--d:${d}"></i>`;
  return `<h3 class="centro">Peso total de ${num(kg, 2)} kg</h3>
    <div class="barra-pesos" aria-hidden="true">${lado.slice(0, 8).reverse().map(placa).join('')}<span></span>${lado.slice(0, 8).map(placa).join('')}</div>
    <div class="segmentos" role="group" aria-label="Peso de la barra" style="--n:3;--i:${[20, 15, 10].indexOf(b)}">${[20, 15, 10].map((v) => `<button data-a="barraKg" data-x="${v}" aria-pressed="${v === b}">Barra de ${v} kg</button>`).join('')}</div>
    <p class="nota" role="status">${minimo ? 'La barra sola pesa más de lo que anotaste. Elige otra barra o revisa el peso.' : pesos.length ? 'Por lado: ' + pesos.map((d) => lado.filter((x) => d === x).length + ' × ' + num(d, 2) + ' kg').join(', ') + '.' : 'Solo la barra.'} ${falta ? `Faltan ${num(falta, 2)} kg para el total.` : ''}</p>`;
}

function editar(j) {
  const it = actual(), e = EJ[it.ej], s = it.series[j];
  abrir(cual(it, j).replace(/^./, (x) => x.toUpperCase()), `<form class="pila" data-f="corregirSerie" data-j="${j}">
    <div class="fila"><label class="campo">${tiempo(e) ? 'Segundos' : 'Repeticiones'}<input class="texto" name="r" inputmode="numeric" required value="${s.r}"></label>
    ${e.peso || e.lastre ? `<label class="campo">${carga(e)} en kg<input class="texto" inputmode="decimal" name="kg" value="${valor(s.kg)}"></label>` : ''}</div>
    <label class="campo">Esfuerzo<select class="texto" name="rpe"><option value="">Sin anotar</option>${[6, 7, 8, 9, 10].map((n) => `<option ${n === s.rpe ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <fieldset><legend>Tipo de serie</legend>${Object.entries(tipos).map(([k, [nombre, texto]]) => `<label class="item tipo-serie"><input type="radio" name="tipo" value="${k}" ${(s.t || 'normal') === k ? 'checked' : ''}><span><b>${nombre}</b><span class="chico tenue">${texto}</span></span></label>`).join('')}</fieldset>
    <p role="alert" hidden></p><button class="boton">Guardar serie</button></form>
    ${s.ok ? `<button class="boton claro" data-a="desmarcarSerie" data-x="${j}">Desmarcar serie</button>` : ''}
    <button class="enlace rojo" data-a="borrarSerie" data-x="${j}" data-seguro="Toca otra vez para borrar">Borrar serie</button>`);
}
function corregir(d, f) {
  const r = E.cantidad('r', d.get('r')), kg = E.cantidad('kg', d.get('kg')), s = actual().series[f.dataset.j];
  if (r === null || kg === null) {
    const p = $('p', f); p.hidden = false; p.textContent = 'Usa una cifra entera de 1 a 9999 y un peso de 0 a 9999 con hasta dos decimales.'; return;
  }
  s.r = r; s.kg = kg || null;
  if (d.get('tipo') === 'normal') delete s.t; else s.t = d.get('tipo');
  if (d.get('rpe')) s.rpe = Number(d.get('rpe')); else delete s.rpe;
  cambio(); cerrar();
}
const nota = () => `<label class="campo">Nota del entreno<textarea class="texto" data-e="notaEntreno" rows="2">${esc(S.activa.nota)}</textarea></label>`;

function opciones() {
  const a = S.activa;
  return `<h3>${esc(a.nombre)}</h3>
    <ol class="lista orden-entreno">${a.items.map((it, i) => {
      const e = EJ[it.ej], ultimo = i === a.items.length - 1;
      const boton = (accion, texto, ico, desactiva) => `<button class="redondo toca" data-a="${accion}" data-x="${i}" aria-label="${texto} ${esc(e.nombre)}" ${desactiva ? 'disabled' : ''}>${icono(ico)}</button>`;
      return `<li data-k="${esc(it.ej)}"><div class="item">${figuraEj(e)}<span class="cuerpo-item"><b>${esc(e.nombre)}</b><span class="chico">${E.hechas(it)} de ${it.series.length} series${it.g ? ', superserie ' + it.g : ''}</span></span></div>
        <div class="fila">${boton('subirEntreno', 'Subir', 'subir', !i)}${boton('bajarEntreno', 'Bajar', 'bajar', ultimo)}${boton('sustituirEntreno', 'Cambiar', 'cambiar')}${boton('quitarEntreno', 'Quitar', 'borrar')}</div>
        ${ultimo ? '' : `<button class="enlace" data-a="unirEntreno" data-x="${i}" aria-pressed="${E.juntos(a, i)}">${E.juntos(a, i) ? 'Separar del siguiente' : 'Unir con el siguiente en superserie'}</button>`}</li>`;
    }).join('')}</ol>
    ${ui.quitado ? '<button class="boton" data-a="deshacerQuitar">Deshacer</button>' : ''}
    <button class="boton claro" data-a="buscarEnEntreno">${icono('mas')}Agregar ejercicio</button>
    ${nota()}<button class="boton claro" data-a="intervalos">${icono('reloj')}Cronómetro de intervalos</button>
    <button class="enlace rojo" data-a="descartarEntreno" data-seguro="Toca otra vez para descartar">Descartar entreno</button>`;
}

function buscar() {
  const l = E.buscarEjercicio(S, ui.buscaActiva, S.activa.items.map((i) => i.ej));
  return `<label class="campo">Buscar ejercicio<input type="search" class="texto" data-e="buscarActiva" value="${esc(ui.buscaActiva)}"></label>
    ${l.length ? `<ul class="lista">${l.map(({ id, sirve }) => `<li data-k="${esc(id)}"><button class="item toca" data-a="sumarEjercicio" data-x="${esc(id)}">${figuraEj(EJ[id])}<span class="cuerpo-item"><b>${esc(EJ[id].nombre)}</b>${sirve ? '' : '<span class="chico tenue">Revisa el equipo y tus molestias</span>'}</span>${icono('mas')}</button></li>`).join('')}</ul>` : '<p class="nota" role="status">No hay coincidencias fuera del entreno. Prueba otro nombre.</p>'}`;
}

function terminar() {
  const a = S.activa, { hechas, faltan } = E.cuenta(a), puede = a.items.some((i) => i.series.some(vale));
  abrir('Terminar entreno', `<h3>${esc(a.nombre)}</h3><p>${plural(hechas, 'serie hecha', 'series hechas')}, ${plural(faltan, 'pendiente', 'pendientes')}.</p>
    ${a.crono ? '<p class="nota">La cuenta en curso no se guardará. Para anotarla, vuelve al entreno.</p>' : ''}
    ${nota()}${puede ? '<button class="boton" data-a="guardarEntreno">Guardar entreno</button>' : '<p class="nota">Anota al menos una serie que no sea de calentamiento para guardar.</p>'}
    <button class="boton claro" data-a="cerrar">Seguir entrenando</button>`);
}

/* Cierre */
function fin({ sesion, marcas, subidas, rangos }) {
  const { t, medida, previa, antes } = E.balance(S.sesiones, sesion);
  const campos = [['min', 'Minutos'], ['series', 'Series'], [medida, { kg: 'Kg movidos', reps: 'Repeticiones', segundos: 'Segundos' }[medida]]];
  const musculos = seriesPorMusculo([sesion], sesion.fecha), max = Math.max(...Object.values(musculos));
  return `<header class="fila titulo-fin"><h1>Entreno completo</h1><button class="redondo toca" data-a="compartir" data-x="sesion:${sesion.fecha}" aria-label="Compartir entreno">${icono('compartir')}</button></header>
    <section class="placa densa balance-entreno" data-k="balance"><h2>${esc(sesion.nombre)}</h2><dl>${campos.map(([k, nombre]) => `<div><dt>${nombre}</dt><dd class="num" data-fijo>${num(t[k], 2)}</dd></div>`).join('')}</dl></section>
    ${marcas.map((m, i) => {
      let de = m.antes, a = m.texto;
      if (!de) {
        const v = E.trabajo(S.sesiones, sesion, m.ej), u = v.peso ? ' kg' : tiempo(EJ[m.ej]) ? ' s' : ' repeticiones';
        de = num(v.antes, 2) + u; a = num(v.ahora, 2) + u;
      }
      return `<section class="placa morada marca-fin" data-k="marca${i}"><h2>${m.tipo}</h2><p>${esc(EJ[m.ej].nombre)}</p><p>Antes ${esc(de)}<b>Ahora ${esc(a)}</b></p></section>`;
    }).join('')}
    ${subidas.map((s) => {
      const e = EJ[FAMILIAS[s.fam].pasos[s.a][0]];
      return `<section class="placa fila escalon-fin" data-k="${s.fam}">${figuraEj(e, !quieto(), true)}<div><h2>Subiste al escalón ${s.a + 1}</h2><p>${esc(e.nombre)}</p></div></section>`;
    }).join('')}
    ${rangos.length ? `<section class="placa" data-k="rangos"><h2>Rangos nuevos</h2><ul class="lista">${rangos.map((r) => `<li class="item" data-k="${r.m}"><div class="vuelta-rango" data-fijo>${insignia(r.de, 56)}${insignia(r.a, 56)}</div><div class="cuerpo-item"><b>${MUSCULOS[r.m]}</b><span class="chico">${r.de ? 'De ' + r.de.texto + ' a ' : 'Primer rango: '}${r.a.texto}</span></div></li>`).join('')}</ul></section>` : ''}
    ${max ? `<section class="placa densa" data-k="mapa"><h2>Lo que trabajaste</h2><p class="tenue">A más series, más intenso el morado.</p>${lados('fin')}${cuerpo('fin', { color: (m) => musculos[m] ? tono(musculos[m] / max) : null, titulo: Object.keys(musculos).filter((m) => musculos[m]).map((m) => MUSCULOS[m]).join(', ') })}</section>` : ''}
    <section class="placa" data-k="anterior"><h2>${previa ? 'Frente al ' + fecha(previa.fecha) : 'Tu primer registro'}</h2>
      ${previa ? `<ul class="lista">${campos.map(([k, nombre]) => `<li class="fila item"><b>${nombre}</b><span class="num">Antes ${num(antes[k], 2)}, ahora ${num(t[k], 2)}</span></li>`).join('')}</ul>` : '<p>Cuando repitas este entreno podrás comparar tus resultados.</p>'}</section>`;
}

function animarFin() {
  $$('.balance-entreno dd').forEach((el) => { if (!el.contado) { el.contado = true; contar(el, 0, el.textContent, 1100); } });
  $$('.vuelta-rango').forEach((el, i) => {
    if (el.giro) return;
    el.giro = true;
    const mostrar = () => { el.firstElementChild.hidden = true; el.lastElementChild.style.display = 'grid'; };
    if (quieto()) mostrar(); else setTimeout(() => voltear(el, mostrar), 650 + 160 * i);
  });
}

function iniciar(plan) {
  if (!plan?.items.length) return avisar('No hay ejercicios disponibles. Revisa la rutina o el equipo.');
  prepararSonido(); ui.lastre = null;
  S.activa = E.empezar(S, plan); guardar(); ir('entreno');
}
function empezarCon(x, confirmado = false) {
  const [tipo, id] = x.split(':'), rutina = tipo === 'rutina';
  const base = rutina ? S.rutinas.find((r) => String(r.id) === id) : S.sesiones.find((s) => s.fecha === Number(id));
  const plan = base && (rutina ? { nombre: base.nombre, items: base.items.filter((i) => EJ[i.ej]) } : E.desdeSesion(base));
  if (!plan?.items.length) return avisar('Este entreno ya no tiene ejercicios disponibles. Elige otro.');
  if (S.activa && !confirmado) return abrir('¿Reemplazar el entreno?', `<p>Si empiezas ${esc(plan.nombre)}, unos ${minutos(plan.items)} minutos, perderás lo que llevas de ${esc(S.activa.nombre)}.</p>
    <button class="boton rojo" data-a="reemplazarEntreno" data-x="${esc(x)}">Reemplazar entreno</button><button class="boton claro" data-a="empezar">Seguir con el actual</button>`);
  iniciar({ ...plan, rutina: rutina ? id : x });
}

registrar({
  vistas: {
    entreno: { menu: false, lugar: 'entreno', html: entreno, pie, al: alEntrar },
    fin: { menu: false, lugar: 'centro', html: fin, pie: volverHoy, al: animarFin },
  },
  acciones: {
    empezar: () => { prepararSonido(); if (S.activa) ir('entreno'); else iniciar(hoy()); },
    empezarCon: (x) => empezarCon(x), reemplazarEntreno: (x) => empezarCon(x, true),
    irDisco, irSiguiente: () => irDisco(E.siguiente(S.activa).i),
    calentar: (j) => { const c = S.activa.calienta[j]; c.ok = !c.ok; cambio(); },
    aTrabajar: () => { prepararSonido(); S.activa.calienta = null; S.activa.pausa = null; girar(); },
    saltarAproximacion: () => { E.saltarAproximacion(actual()); girar(); },
    abrirLastre: () => { ui.lastre = actual().ej; pintar(); },
    ajustarCifra: (x) => {
      const [k, p] = x.split(','), s = serie(), n = k === 'min' ? E.cantidad('r', aMinutos(s.r), Number(p)) : E.cantidad(k, s[k], Number(p));
      if (n === null) return avisar('Usa una cifra de hasta 9999.');
      if (k === 'min') s.r = Math.min(9999, n * 60); else s[k] = n;
      cambio();
    },
    verDiscos: () => abrir('Discos por lado', discos),
    barraKg: (n) => { ui.barra = Number(n); pintar(); },
    contarSerie: () => { if (girando) return; prepararSonido(); ultimo = null; S.activa.crono = Date.now() + 3000; cambio(); },
    cancelarCuenta: () => { delete S.activa.crono; delete S.activa.avisoMeta; cambio(); },
    anotarSerie: anotar,
    estirar: (n) => { prepararSonido(); E.estirar(S.activa, Number(n)); cambio(); },
    esfuerzoSerie: (n) => {
      const [i, j] = S.activa.pausa.de;
      S.activa.items[i].series[j].rpe = Number(n); cambio();
    },
    otraSerie: () => { E.agregarSerie(actual(), S); cambio(); },
    editarSerie: editar,
    desmarcarSerie: async (j) => { await cerrar(); E.desmarcar(S.activa, S.activa.i, +j); girar(); },
    borrarSerie: (j) => { E.borrarSerie(S.activa, +j); cambio(); cerrar(); },
    opcionesEntreno: () => {
      if (S.activa.crono) return avisar('Para la cuenta para cambiar el entreno.');
      ui.quitado = null; abrir('Opciones del entreno', opciones, { clase: 'ajustes-entreno' });
    },
    sustituirEntreno: (i) => ficha(S.activa.items[i].ej, 'cambiar'),
    cambiarActiva: async (x) => {
      const [de, a] = x.split(',');
      if (S.activa.crono) { await cerrar(); return avisar('Para la cuenta antes de cambiar el ejercicio.'); }
      await cerrar(); E.reemplazar(S, S.activa, de, a); girar('Y');
    },
    subirEntreno: (i) => { E.mover(S.activa, +i, -1); cambio(); },
    bajarEntreno: (i) => { E.mover(S.activa, +i, 1); cambio(); },
    unirEntreno: (i) => { E.unir(S.activa, +i); cambio(); },
    quitarEntreno: (i) => { ui.quitado = E.quitarConDeshacer(S.activa, +i); cambio(); },
    deshacerQuitar: () => { ui.quitado(); ui.quitado = null; cambio(); },
    buscarEnEntreno: () => { ui.buscaActiva = ''; abrir('Agregar ejercicio', buscar); },
    sumarEjercicio: async (ej) => { await cerrar(); E.agregar(S, S.activa, ej); irDisco(S.activa.items.length - 1); },
    descartarEntreno: () => { S.activa = null; guardar(); despierta(false); ir('hoy'); },
    cerrarEntreno: terminar,
    guardarEntreno: () => { const r = E.guardarSesion(S); if (r) { guardar(); despierta(false); ir('fin', r); } },
  },
  formularios: { corregirSerie: corregir },
  cambios: {
    ritmoSerie: (v) => { actual().descanso = Number(v); cambio(); },
    cifraEntreno: (v, el) => {
      const s = serie(), min = el.name === 'min', n = E.cantidad(min ? 'r' : el.name, v);
      if (n === null) avisar('Revisa la cifra. Usa hasta 9999 y solo decimales en kilos.');
      else if (min) s.r = Math.min(9999, n * 60);
      else s[el.name] = n;
      el.value = valor(min ? aMinutos(s.r) : s[el.name]); cambio();
    },
  },
  entradas: {
    buscarActiva: (texto) => { ui.buscaActiva = texto; pintar(); },
    notaEntreno: (v) => { S.activa.nota = v; guardar(); },
  },
});
