// Ficha de un ejercicio: técnica, marcas, nivel, evolución y cambios. Se abre desde cualquier pantalla con data-a="ejercicio" data-x="id".
import { S, $, ui, hoy, fuerza, esc, num, uni, fecha, registrar, abrir, pintar, guardar, avisar } from '../nucleo/nucleo.js';
import { quieto } from '../nucleo/movimiento.js';
import { icono, insignia, grafica, figuraEj } from '../nucleo/dibujos.js';
import { EJ, EQUIPO, MUSCULOS, TIPOS, ZONAS, necesita } from '../datos/datos.js';
import { historial, marcas, clave, enLista, sugerir } from '../logica/logica.js';
import { alternativas } from '../logica/plan.js';
import { rangoDe, siguiente } from '../logica/rangos.js';
import { soloHoy } from './hoy.js';

const equipoDe = (e) => enLista((necesita(e) || []).map((x) => EQUIPO[x].toLowerCase())).replace(/ y ([^ ]+)$/, ' o $1');
const video = (e) => `https://www.youtube.com/results?search_query=${encodeURIComponent(`${(e.en || e.nombre).split('|')[0]} exercise form`)}`;

function tecnica(e) {
  const duele = e.carga.filter((z) => S.perfil?.molestias.includes(z)).map((z) => ZONAS[z].toLowerCase());
  return `${duele.length ? `<p class="nota">Este ejercicio carga ${enLista(duele)}, que marcaste con molestia. Si duele, cámbialo.</p>` : ''}
    <div><h3>Cómo se hace</h3><p>${esc(e.tecnica)}</p></div>${e.error ? `<div><h3>Error común</h3><p>${esc(e.error)}</p></div>` : ''}
    <div><h3>Qué trabaja</h3><div class="reparto num">${Object.entries(e.musculos).sort((a, b) => b[1] - a[1]).map(([m, p]) => `<span>${MUSCULOS[m]}</span><i class="tubo" style="--v:${p}"></i><span>${Math.round(p * 100)} %</span>`).join('')}</div></div>
    <a class="boton claro" href="${video(e)}" target="_blank" rel="noopener">${icono('video')}Buscar en YouTube</a>`;
}

function tuyas(e) {
  const h = historial(S.sesiones, e.id), m = marcas(S, e.id), f = fuerza().ej[e.id], r = f && rangoDe(f.puntos), s = siguiente(S, e.id, fuerza());
  if (!h.length) return `<p class="nota">Todavía no registras este ejercicio. Cuando lo hagas verás aquí tus marcas, tu rango y cómo avanzas. Para empezar: ${num(sugerir(S, e.id).r)}${e.unidad === 's' ? ' segundos' : ' repeticiones'} por serie.</p>`;
  const puntos = h.slice(0, 40).reverse().map((x) => ({ t: x.fecha, v: Math.max(...x.series.map((y) => (e.peso && y.kg ? y.kg : y.r))) }));
  return `${r ? `<div class="fila tu-rango">${insignia(r, 64)}<div style="flex:1"><h3>${r.texto}</h3>${s ? `<p class="tenue">Para ${s.rango}: ${s.texto}</p>` : '<p class="tenue">Es el rango más alto.</p>'}</div></div>` : ''}
    <div><h3>${e.peso ? 'Peso máximo por sesión' : e.unidad === 's' ? 'Mejor tiempo por sesión' : 'Más repeticiones por sesión'}</h3>${grafica(puntos, e.peso ? ' kg' : e.unidad === 's' ? ' s' : '', { etiqueta: e.nombre })}</div>
    <ul class="lista">${[['Mejor serie', m.serie], ['Más en una sesión', m.sesion], ['Máximo estimado a una repetición', m.rm]].filter((x) => x[1]).map(([t, x]) => `<li class="fila item"><span>${t}</span><span class="cuerpo-dato"><b class="num">${x.texto}</b><span class="tenue chico">${fecha(x.fecha)}</span></span></li>`).join('')}</ul>
    <div><h3>Últimas sesiones</h3><ul class="lista">${h.slice(0, 5).map((x) => `<li class="fila item" style="min-height:48px"><span class="tenue">${fecha(x.fecha, { weekday: 'short', day: 'numeric', month: 'short' })}</span><b class="num">${x.series.map((y) => `${y.kg ? `${num(y.kg)} kg × ` : ''}${y.r}${uni(e)}`).join(', ')}</b></li>`).join('')}</ul></div>`;
}

function cambiar(e) {
  const enCurso = S.activa?.items.some((i) => i.ej === e.id), enHoy = !enCurso && hoy().items.find((i) => i.ej === e.id);
  const de = enCurso ? e.id : enHoy && (enHoy.antes || enHoy.ej), l = alternativas(S, e.id, fuerza()).filter((id) => !enCurso || !S.activa.items.some((i) => i.ej === id)).map((id) => EJ[id]);
  if (!l.length) return '<p class="nota">Con tu equipo y tus molestias no hay otro que trabaje lo mismo. Prueba cambiando de lugar en Hoy.</p>';
  return `<p class="tenue">${enCurso ? 'Toca uno para cambiarlo en el entreno en curso. Conservas las series hechas.' : enHoy ? 'Toca uno para usarlo solo en el entreno de hoy.' : 'Trabajan casi lo mismo y puedes hacerlos donde entrenas.'}</p><ul class="lista">${l.map((a) => `<li><button class="item toca" data-a="${enCurso ? 'cambiarActiva' : enHoy ? 'cambiarHoy' : 'ejercicio'}" data-x="${de ? `${de},` : ''}${a.id}">${figuraEj(a)}<span class="cuerpo-item"><b>${esc(a.nombre)}</b><span class="tenue chico">${esc(equipoDe(a)) || 'Sin equipo'}</span></span>${icono(de ? 'cambiar' : 'sigue')}</button></li>`).join('')}</ul>`;
}

const PARTES = { tecnica: ['Técnica', tecnica], tuyas: ['Tus marcas', tuyas], cambiar: ['Cambiar', cambiar] };
export function ficha(id, parte = 'tecnica') {
  const e = EJ[id];
  ui.ficha = parte;
  abrir(e.nombre, () => {
    const claves = Object.keys(PARTES), fav = S.favoritos.includes(id);
    return `<div class="tarima"><button class="escenario" data-a="moverFicha" data-x="${id}" aria-label="Pausar o seguir la animación" data-fijo>${figuraEj(e, !quieto(), true)}</button>
      <button class="redondo" data-a="favorito" data-x="${id}" aria-pressed="${fav}" aria-label="${fav ? 'Quitar de favoritos' : 'Guardar en favoritos'}">${icono('favorito')}</button></div>
      <p class="tenue">${[TIPOS[e.tipo], equipoDe(e) ? `Necesita ${equipoDe(e)}` : 'Sin equipo', e.unidad === 's' ? `${e.min} a ${e.max} segundos` : `${e.min} a ${e.max} repeticiones`].map(esc).join('. ')}.</p>
      <div class="segmentos" style="--n:3;--i:${claves.indexOf(ui.ficha)}" role="group" aria-label="Partes de la ficha">${claves.map((k) => `<button data-a="parteFicha" data-x="${k}" aria-pressed="${ui.ficha === k}">${PARTES[k][0]}</button>`).join('')}</div>
      <div class="pila" data-k="${ui.ficha}">${PARTES[ui.ficha][1](e)}</div>
      <label class="campo">Tu nota<textarea class="texto" rows="2" data-c="notaEj" data-ej="${id}" placeholder="Agarre, altura de la banda, lo que quieras recordar">${esc(S.notas[id] || '')}</textarea></label>`;
  }, { clase: 'ficha-ej' });
}

registrar({
  acciones: {
    ejercicio: (id) => ficha(id),
    parteFicha: (k) => { ui.ficha = k; pintar(); },
    // Con «reducir movimiento» el dibujo llega quieto y se anima solo si lo tocan
    moverFicha: (id, b) => { const m = $('.maniqui', b); if (m) return m.classList.toggle('quieto'); const s = $('svg', b); if (!$('animate', s)) b.innerHTML = figuraEj(EJ[id], true, true); else if (s.animationsPaused()) s.unpauseAnimations(); else s.pauseAnimations(); },
    favorito: (id) => { const i = S.favoritos.indexOf(id); if (i < 0) S.favoritos.push(id); else S.favoritos.splice(i, 1); guardar(); pintar(); },
    cambiarHoy: (x) => { const [de, a] = x.split(','), dia = clave(Date.now()); soloHoy({ cambios: { ...(S.hoy?.dia === dia ? S.hoy.cambios : {}), [de]: a } }); ficha(a, 'cambiar'); pintar(); avisar(`Hoy haces ${EJ[a].nombre.toLowerCase()} en lugar de ${EJ[de].nombre.toLowerCase()}.`); },
  },
  cambios: { notaEj: (v, el) => { if (v.trim()) S.notas[el.dataset.ej] = v.trim(); else delete S.notas[el.dataset.ej]; guardar(); } },
});
