// Mapa del cuerpo, dibujado a mano: media figura que se repite en espejo. Cada músculo se pinta y se puede tocar.
import { registrar, ui, pintar } from './nucleo.js';
import { voltear } from './movimiento.js';
import { MUSCULOS } from '../datos/datos.js';

const SILUETA = 'M100.600 10C88 10 81 19 81 33C81 43 85 52 90 57L90 65C88 71 78 75 66 78C52 81 44 90 43 104C42 114 41 122 38 132C35 142 31 151 29 161C26 174 22 190 19 206C18 212 16 217 14 223C11 230 10 240 12 247C14 253 20 253 23 248C26 242 28 233 29 225C32 214 38 200 43 186C47 175 50 165 52 155C55 146 58 137 60 128C62 140 67 150 69 160C70 170 66 182 64 194C61 212 61 232 65 252C68 268 72 282 74 296C74 306 71 318 71 330C71 348 76 366 79 384C80 392 77 399 72 404C71 409 76 411 82 411C89 411 94 409 94 403C94 396 92 390 92 383C93 365 97 348 97 330C97 318 95 308 95 298C96 280 99 250 99.500 216L100.600 213Z';
const ANTEBRAZO = 'M34 160C40 164 47 161 51 155C50 168 46 180 41 192C37 202 33 211 30 220C27 220 23 218 21 215C23 202 25 190 28 178C30 171 32 165 34 160Z';
const LADOS = {
  frente: {
    trapecio: ['M91 63C89 71 79 76 68 79C76 82 86 82 94 80L94 68Z'],
    hombro: ['M65 80C53 82 45 91 44 104C43 112 43 117 42 121C49 120 55 114 58 106C61 98 64 90 70 84C70 81 68 80 65 80Z'],
    pecho: ['M98.500 86C90 83 80 82 73 86C66 91 62 100 60 109C61 119 68 126 78 127C87 128 95 125 98.500 120Z'],
    biceps: ['M42 124C49 123 55 118 58 111C60 120 59 132 55 142C52 151 47 157 41 158C36 156 35 149 37 141C39 135 41 129 42 124Z'],
    antebrazo: [ANTEBRAZO],
    abdomen: ['M98.500 131V144L85 142C84 137 85 133 88 130Z', 'M98.500 147V161L84 159C83 154 84 149 85 145Z', 'M98.500 164V179L83.500 176C82 171 83 166 84 162Z', 'M98.500 182V209C92 206 86 196 83.500 179Z', 'M64 134C69 137 76 138 82 137C80 150 79 165 80.500 178C82 186 86 194 91 201C83 199 74 193 67 186C70 175 71 165 70 156C69 148 66 141 64 134Z'],
    cuadriceps: ['M66 198C62 214 62 234 66 252C68 266 72 278 75.500 288C78 280 78 268 76 254C74 236 72 218 71.500 200C70 197 68 196 66 198Z', 'M75 201C83 205 89 214 91 226C92 244 90 264 86 281C84 287 80 287 79.500 282C81 262 79 240 76 222C75 214 74 207 75 201Z', 'M94 240C97 258 96 276 94 291C91 297 88 296 87.500 289C90 276 92 258 92.500 240Z'],
    pantorrilla: ['M74 316C72 330 74 348 79 364C82 352 82 334 80 319C78 313 75 312 74 316Z', 'M94 314C96 328 95 344 91 359C88 346 88 330 90 318C91 313 93 311 94 314Z'],
  },
  espalda: {
    trapecio: ['M98.500 60V141C94 128 88 112 82 101C78 93 73 87 67 82C77 78 87 74 92 65Z'],
    hombro: ['M64 81C53 83 45 91 44 104C43 112 43 117 42 121C50 117 57 110 62 103C66 98 71 95 76 94C73 88 69 84 64 81Z'],
    dorsal: ['M61 108C66 101 73 98 80 101C87 114 93 128 98.500 145V167C90 165 82 159 76 151C68 141 62 126 61 108Z'],
    triceps: ['M42 124C48 121 53 117 56 112C55 126 51 142 43 157C37 156 35 149 37 141C39 135 41 129 42 124Z', 'M59 109C61 120 60 132 56 142C54 149 51 154 47 156C53 143 57 127 59 109Z'],
    antebrazo: [ANTEBRAZO],
    lumbar: ['M98.500 171V199C90 194 82 192 72 193C74 181 74 168 73 153C81 163 89 169 98.500 171Z'],
    gluteo: ['M98.500 203C88 196 74 195 67 202C62 212 63 226 70 234C80 239 92 235 98.500 226Z'],
    isquio: ['M66 236C70 241 76 243 81 242C84 258 84 276 80.500 292C79 298 76 298 75 293C71 276 66 256 66 236Z', 'M84.500 242C90 241 95 238 98 233C98 254 96 276 93 294C91 299 88 298 87 293C87 276 87 258 84.500 242Z'],
    pantorrilla: ['M75 306C71 320 71 338 75 352C78 360 82 360 83 352C84 336 83 320 81 308C79 303 77 302 75 306Z', 'M93 306C97 320 97 338 93 354C90 362 86 361 86 352C85 336 86 320 88 308C90 303 92 302 93 306Z'],
  },
};
const LINEAS = {
  frente: 'M75 302C80 298 90 298 94 302M82 210C88 214 94 220 98 228',
  espalda: 'M100 60V200M75 300C80 303 89 303 94 300',
};
export const caraDe = (m) => (m in LADOS.frente ? 'frente' : 'espalda');

// op: { color(m): color CSS o null, etiqueta(m): lo que lee VoiceOver, accion: nombre de la acción al tocar, elegido: músculo resaltado }
export function mapa(lado, op) {
  const partes = Object.entries(LADOS[lado]).map(([m, ds]) => {
    const media = ds.map((d) => `<path d="${d}"/>`).join(''), dos = `${media}<g transform="matrix(-1 0 0 1 200 0)">${media}</g>`;
    return `<g class="musculo ${op.color(m) ? '' : 'nada'}" style="--c:${op.color(m) || 'transparent'}" ${op.accion ? `role="button" tabindex="0" data-a="${op.accion}" data-x="${m}" aria-label="${op.etiqueta?.(m) || MUSCULOS[m]}" ${op.elegido === m ? 'aria-pressed="true"' : ''}` : ''}>${dos}<g class="brillo">${dos}</g></g>`;
  }).join('');
  return `<svg class="mapa" viewBox="4 4 192 412" ${op.accion ? 'role="group"' : 'role="img"'} aria-label="${op.titulo || 'Mapa del cuerpo'}, ${lado === 'frente' ? 'de frente' : 'de espalda'}"><g class="silueta"><path d="${SILUETA}"/><path d="${SILUETA}" transform="matrix(-1 0 0 1 200 0)"/></g><g class="linea"><path d="${LINEAS[lado]}"/><path d="${LINEAS[lado]}" transform="matrix(-1 0 0 1 200 0)"/></g>${partes}</svg>`;
}

// Mapa con vuelta entre frente y espalda. id distinto por pantalla
export const cuerpo = (id, op) => `<div class="cuerpo-gira" id="mapa-${id}">${mapa(ui.lado || 'frente', op)}</div>`;
export const lados = (id) => `<div class="segmentos" style="--n:2;--i:${ui.lado === 'espalda' ? 1 : 0}" role="group" aria-label="Lado del cuerpo">${[['frente', 'Frente'], ['espalda', 'Espalda']].map(([k, t]) => `<button data-a="lado" data-x="${k},${id}" aria-pressed="${(ui.lado || 'frente') === k}">${t}</button>`).join('')}</div>`;
export function verLado(lado, id) {
  if ((ui.lado || 'frente') === lado) return;
  voltear(`#mapa-${id}`, () => { ui.lado = lado; pintar(); }, 'Y', lado === 'espalda' ? 1 : -1);
}
registrar({ acciones: { lado: (x) => verLado(...x.split(',')) } });
