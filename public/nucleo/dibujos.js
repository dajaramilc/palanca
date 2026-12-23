// Dibujos propios en SVG: iconos, palanca, insignias de rango y gráficas. Los degradados viven en index.html.
import { emblema } from './emblemas.js';
import { monigote } from '../datos/poses.js';
import { CUADROS } from '../datos/maniqui.js';
export { monigote };

// El ejercicio en imagen. En listas, una miniatura; en grande, los cuadros del maniquí que se funden entre sí.
// Los ejercicios que crea la persona no tienen fotos: usan el dibujo de su pose.
const foto = (n, extra = '') => `<img src="maniqui/${n}.webp" alt="" width="640" height="640" decoding="async" ${extra}>`;
export const arte = (e) => { const c = CUADROS[e.id]; return c ? `<img class="monigote arte" src="maniqui/${c.at(-1)}.webp" alt="" width="640" height="640" loading="lazy" decoding="async">` : monigote(e.pose); };
export function figuraEj(e, animado = false, grande = false) {
  const c = Object.hasOwn(CUADROS, e.id) ? CUADROS[e.id] : null;
  if (!c) return monigote(e.pose, animado);
  if (!grande) return `<img class="monigote mini" src="maniqui/mini/${e.id}.webp" alt="" width="128" height="128" loading="lazy" decoding="async">`;
  return `<span class="maniqui n${c.length} ${animado ? '' : 'quieto'}">${c.map((n) => foto(n)).join('')}</span>`;
}

// Iconos trazados a mano sobre una cuadrícula de 24, con el mismo grosor
const ICONOS = {
  hoy: 'M3 12h18M6.500 7.500v9M17.500 7.500v9M3.500 10v4M20.500 10v4', niveles: 'M3 12.500L21 7M8 11l-3.500 9h7z', cuerpo: 'M12 5.200a2.200 2.200 0 1 0-.01 0M5.500 9.500L12 8.500l6.500 1M12 8.500V14M9 21l3-7 3 7',
  comida: 'M12 18.500a6.500 6.500 0 1 0-.01 0M12 15a3 3 0 1 0-.01 0M2.500 5v4M2.500 9v10M21.500 5c-1.600 1.500-1.600 5 0 6.500V19', agua: 'M12 3.500c3.500 4.200 5.500 7 5.500 10a5.500 5.500 0 0 1-11 0c0-3 2-5.800 5.500-10z', codigo: 'M4 5.500v13M7.500 5.500v13M10.500 5.500v13M14.500 5.500v13M17 5.500v13M20.500 5.500v13', voz: 'M12 14.500a3 3 0 0 0 3-3v-5a3 3 0 0 0-6 0v5a3 3 0 0 0 3 3M6 11a6 6 0 0 0 12 0M12 17v3.500M9 20.500h6', favorito: 'M12 20S4 15 4 9.200A4.200 4.200 0 0 1 12 7a4.200 4.200 0 0 1 8 2.200C20 15 12 20 12 20z', copiar: 'M8.500 8.500h11v11h-11zM15.500 8.500v-4h-11v11h4', info: 'M12 20.500a8.500 8.500 0 1 0-.01 0M12 11v5.500M12 7.500v.2', candadoAbierto: 'M6 11h12v9.500H6zM8.500 11V7.500a3.500 3.500 0 0 1 6.800-1', lista: 'M9 6.500h11M9 12h11M9 17.500h11M4.500 6.500h.01M4.500 12h.01M4.500 17.500h.01',
  progreso: 'M4 4v16h16M8 15l4-5 3 2.500L20 6', biblioteca: 'M5 4v16M9.500 4v16M14 5l5 14.500M3 20h18', coach: 'M4 5h16v11.500H10.500L6 20.500v-4H4z', perfil: 'M12 11.500a4 4 0 1 0-.01 0M4.500 20.500c.8-4 3.700-6 7.500-6s6.700 2 7.500 6',
  cerrar: 'M6 6l12 12M18 6L6 18', volver: 'M14.500 5L8 12l6.500 7', sigue: 'M9.500 5l6.500 7-6.500 7', abajo: 'M5 9l7 7 7-7', listo: 'M4 12.500l5.500 5.500L20 6.500', mas: 'M12 5v14M5 12h14', menos: 'M5 12h14',
  buscar: 'M10.500 17a6.500 6.500 0 1 0-.01 0M15.500 15.500L20.500 20.500', guardar: 'M6.500 4h11v16.500L12 16l-5.500 4.500z', cambiar: 'M4 9h14l-4-4.500M20 15H6l4 4.500', reloj: 'M12 21a8 8 0 1 0-.01 0M12 9v4.500l3 2M9.500 2.500h5', nota: 'M5 4h14v11l-5 5H5zM14 20v-5h5M8.500 8.500h7M8.500 12h4',
  camara: 'M3.500 7.500h4L9 5h6l1.500 2.500h4v11.500h-17zM12 16.500a3.500 3.500 0 1 0-.01 0', foto: 'M4 5h16v14H4zM4 16l4.500-4.500 3.500 3.500 3-2.500 5 4.500M15.500 9.500h.01', girar: 'M5 12a7 7 0 0 1 12-5l2.500 2.500M19.500 4.500v5h-5M19 12a7 7 0 0 1-12 5l-2.500-2.500M4.500 19.500v-5h5',
  compartir: 'M12 15V3.500M8 7l4-3.500L16 7M6 11H4.500v9.500h15V11H18', bajar: 'M12 4v11M7.500 11l4.500 4.500 4.500-4.500M4.500 20h15', subir: 'M12 16V5M7.500 9L12 4.500 16.500 9M4.500 20h15', editar: 'M4.500 19.500l1-4.500L16 4.500 19.500 8 9 18.500z', borrar: 'M4.500 6.500h15M9 6.500V4h6v2.500M6.500 6.500l1 14h9l1-14M10.500 10.500v6M13.500 10.500v6',
  video: 'M3.500 5.500h17v13h-17zM10.500 9.500v5l4.500-2.500z', sonido: 'M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4.500 4.500 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11', empezar: 'M7.500 4.500v15l12-7.500z', pausa: 'M8 5v14M16 5v14', mover: 'M8 4v16M4.500 7.500L8 4l3.500 3.500M16 20V4M12.500 16.500L16 20l3.500-3.500',
  calendario: 'M4 6h16v14H4zM4 10.500h16M8.500 3.500v4M15.500 3.500v4', filtro: 'M4 6.500h16M7 12h10M10 17.500h4', ajustes: 'M4 7h9M17 7h3M15 9.500a2.500 2.500 0 1 0-.01 0M4 17h3M11 17h9M9 19.500a2.500 2.500 0 1 0-.01 0', meta: 'M5.500 21V4h12l-2.500 4 2.500 4H5.500', regla: 'M3.500 15.500l12-12 5 5-12 12zM7.500 11.500l2 2M10.500 8.500l3 3M13.500 5.500l2 2', peso: 'M5 9h14l1.500 11.500h-17zM8.500 9a3.500 3.500 0 1 1 7 0', fuego: 'M12 21c-4 0-6.500-2.600-6.500-6 0-4.500 4-6 4.500-11 4 2 5 4.500 4.800 7 .9-.4 1.500-1.200 1.700-2 1.400 1.600 2 3.700 2 6 0 3.400-2.500 6-6.500 6z', candado: 'M6 11h12v9.500H6zM8.500 11V7.500a3.500 3.500 0 0 1 7 0V11', ojo: 'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12zM12 15a3 3 0 1 0-.01 0', persona: 'M12 7a2.500 2.500 0 1 0-.01 0M8 21v-6l-1.500-5h11L16 15v6', importar: 'M4.500 4.500h15v7M12 9v11M8 16l4 4 4-4',
};
export const icono = (n, clase = '') => `<svg class="icono ${clase}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONOS[n]}"/></svg>`;

// La palanca: cuelga cuando empiezas y llega a la horizontal cuando dominas el último paso
export function palanca(pasos, n, av) {
  const largo = 292, x = (i) => (largo * i) / pasos, en = Math.max(0, Math.min(1, av));
  const muescas = Array.from({ length: pasos }, (_, i) => `<circle cx="${14 + x(i + 1)}" cy="16" r="3" class="muesca" style="opacity:${i < n ? 0 : 1}"/>`).join('');
  return `<svg class="palanca" viewBox="0 0 330 62" aria-hidden="true"><path d="M14 16L4 46h20z" class="pivote"/><g class="brazo" style="transform:rotate(${((1 - en) * 6).toFixed(2)}deg)"><path d="M14 16H306" class="riel"/><path d="M14 16H306" class="hecho" pathLength="1" style="stroke-dashoffset:${n < 0 ? 1 : (1 - en).toFixed(3)}"/>${muescas}<g class="pesa" style="transform:translateX(${n < 0 ? 0 : x(en * pasos).toFixed(1)}px);opacity:${n < 0 ? 0 : 1}"><circle cx="14" cy="16" r="12" class="disco-c"/><circle cx="14" cy="16" r="7.500" class="disco-a"/><circle cx="14" cy="16" r="2.800" class="disco-e"/></g></g></svg>`;
}

// Emblema del rango. rango: lo que devuelve rangoDe() o null. Desde 64 px las alas se abren al aparecer
export const insignia = (rango, tam = 44) => `<span class="insignia ${rango ? '' : 'vacia'} ${tam >= 64 ? 'grande' : ''}" style="--t:${tam}px" role="img" aria-label="${rango ? `Rango ${rango.texto}` : 'Sin rango todavía'}">${emblema(rango ? rango.i : null, rango?.muesca || 0)}</span>`;

// Azul de menos a más para mapas: v de 0 a 1
export const tono = (v) => { const t = Math.max(0, Math.min(1, v)) * 4, i = Math.min(3, Math.floor(t)); return `color-mix(in oklab, var(--r${i}), var(--r${i + 1}) ${Math.round((t - i) * 100)}%)`; };

// Anillos de avance, de fuera hacia dentro. partes: [[valor de 0 a 1 o más, color CSS], ...]. Lo que pasa de 1 se marca encima en tinta
export const anillo = (partes, tam = 132, dentro = '', etiqueta = '') => `<div class="anillo" style="--t:${tam}px" role="img" aria-label="${etiqueta}"><svg viewBox="0 0 120 120" aria-hidden="true">${partes.map(([v, c], i) => { const r = 53 - i * 13; return `<circle cx="60" cy="60" r="${r}" class="surco"/><circle cx="60" cy="60" r="${r}" class="vuelta" pathLength="1" style="stroke:${c};stroke-dashoffset:${(1 - Math.min(1, Math.max(0, v))).toFixed(3)}"/><circle cx="60" cy="60" r="${r}" class="vuelta pasa" pathLength="1" style="stroke-dashoffset:${(1 - Math.min(1, Math.max(0, v - 1))).toFixed(3)}"/>`; }).join('')}</svg><div class="dentro">${dentro}</div></div>`;

let serie = 0;
// Línea en el tiempo. puntos: [{t, v}] de la más antigua a la más reciente. op: { meta, etiqueta }
export function grafica(puntos, unidad = '', op = {}) {
  if (!puntos.length) return '';
  const w = 330, h = 150, vs = puntos.map((p) => p.v).concat(op.meta ?? []), max = Math.max(...vs), min = Math.min(...vs);
  const base = op.meta === undefined ? Math.max(0, min - Math.max(1, (max - min) * 0.25)) : min - (max - min) * 0.2, alto = max - base || 1;
  const t0 = puntos[0].t, dt = puntos.at(-1).t - t0, x = (p) => (dt ? 14 + ((p.t - t0) * (w - 34)) / dt : w / 2), y = (v) => (max === min ? h / 2 : 26 + (1 - (v - base) / alto) * (h - 56));
  const f = (t) => new Date(t).toLocaleDateString('es', { day: 'numeric', month: 'short' }), n = (v) => v.toLocaleString('es-CO', { maximumFractionDigits: 1 });
  const d = puntos.map((p, i) => `${i ? 'L' : 'M'}${x(p).toFixed(1)} ${y(p.v).toFixed(1)}`).join(''), u = puntos.at(-1), id = `corte${++serie}`;
  // La cifra va por encima de los puntos que quedan debajo de ella, para no pisar la línea
  const techo = Math.min(...puntos.filter((p) => p === puntos.at(-1) || x(p) > w - 110).map((p) => y(p.v)));
  return `<svg class="grafica" viewBox="0 0 ${w} ${h}" role="img" aria-label="${(op.etiqueta || 'Evolución').replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)}: de ${n(puntos[0].v)} a ${n(u.v)}${unidad}">
    ${puntos.length > 1 ? `<path d="${d}V${h - 24}H${x(puntos[0]).toFixed(1)}Z" class="area"/>` : ''}<path d="M8 ${h - 24}H${w - 8}" class="eje"/>
    ${op.meta === undefined ? '' : `<path d="M8 ${y(op.meta).toFixed(1)}H${w - 8}" class="meta"/><text x="10" y="${(y(op.meta) - 6).toFixed(1)}">Meta ${n(op.meta)}${unidad}</text>`}
    <path d="${d}" class="traza" pathLength="1" id="${id}"/>${puntos.length < 26 ? puntos.map((p) => `<circle cx="${x(p).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="2.800"><title>${f(p.t)}: ${n(p.v)}${unidad}</title></circle>`).join('') : ''}
    <circle cx="${x(u).toFixed(1)}" cy="${y(u.v).toFixed(1)}" r="6" class="ultimo"/><text x="${Math.min(w - 8, x(u) + 6).toFixed(1)}" y="${Math.max(14, techo - 13).toFixed(1)}" text-anchor="${puntos.length === 1 ? 'middle' : 'end'}" class="dato">${n(u.v)}${unidad}</text>
    <text x="8" y="${h - 6}">${f(t0)}</text>${dt ? `<text x="${w - 8}" y="${h - 6}" text-anchor="end">${f(u.t)}</text>` : ''}</svg>`;
}

// El nombre se ensancha con el nivel: v de 0 a 1
export const ancho = (v) => `font-stretch:${Math.round(66 + 59 * Math.max(0, Math.min(1, v)))}%`;
