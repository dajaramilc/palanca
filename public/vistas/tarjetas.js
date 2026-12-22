// Hoja de tarjetas compartibles: dibuja en canvas con estética de Palanca y entrega PNG o JPEG.
import { S, $, ui, esc, registrar, abrir, pintar, avisar, entregar } from '../nucleo/nucleo.js';
import { emblemaEnLienzo } from '../nucleo/emblemas.js';
import { voltear } from '../nucleo/movimiento.js';
import { icono } from '../nucleo/dibujos.js';
import { POSES } from '../datos/poses.js';
import {
  FORMATOS, construirTarjeta, partirLineas, ajustarTamano, elegirFilas, formatearNumero,
} from '../logica/tarjetas.js';

const COLORES = {
  tinta: '#1b1636', tenue: '#464060', morado: '#6b2fd9', moradoTexto: '#5420b8',
  menta: '#17c3a0', mentaTexto: '#08664f', coral: '#f2647a', linea: 'rgba(27, 22, 54, 0.14)',
  r1: '#b79df1', blanco: '#ffffff',
};

let promesaFuentes = null;
let filtroSoportado = null;

/* ---------- Utilidades de lienzo y color ---------- */

function aRgb(hex) {
  const limpio = String(hex || '#6b2fd9').replace('#', '');
  const completo = limpio.length === 3 ? limpio.split('').map((c) => c + c).join('') : limpio;
  const n = parseInt(completo, 16);
  if (!Number.isFinite(n)) return [107, 47, 217];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// Mezcla dos colores hexadecimales para lograr sombras y brillos fieles en cualquier navegador
function mezclar(hexA, hexB, pesoA, alfa = 1) {
  const [r1, g1, b1] = aRgb(hexA), [r2, g2, b2] = aRgb(hexB);
  const p = Math.max(0, Math.min(1, pesoA));
  const r = Math.round(r1 * p + r2 * (1 - p));
  const g = Math.round(g1 * p + g2 * (1 - p));
  const b = Math.round(b1 * p + b2 * (1 - p));
  return alfa < 1 ? `rgba(${r}, ${g}, ${b}, ${alfa})` : `rgb(${r}, ${g}, ${b})`;
}

// Carga los pesos de Archivo antes de medir o dibujar texto en el canvas
async function cargarFuentes() {
  if (promesaFuentes) return promesaFuentes;
  promesaFuentes = (async () => {
    try {
      if (!document.fonts?.load) return;
      await Promise.allSettled([
        document.fonts.load('400 32px Archivo'),
        document.fonts.load('600 40px Archivo'),
        document.fonts.load('700 48px Archivo'),
        document.fonts.load('800 72px Archivo'),
        document.fonts.load('900 130px Archivo'),
        document.fonts.ready,
      ]);
    } catch {
      // Si falla la carga de fuentes, el lienzo continúa con la fuente del sistema
    }
  })();
  return promesaFuentes;
}

// Comprueba si ctx.filter aplica blur real (algunos Safari antiguos lo ignoran)
function soportaFiltroBlur() {
  if (filtroSoportado !== null) return filtroSoportado;
  try {
    const origen = document.createElement('canvas');
    origen.width = origen.height = 6;
    const co = origen.getContext('2d');
    co.fillStyle = '#000';
    co.fillRect(2, 2, 2, 2);

    const prueba = document.createElement('canvas');
    prueba.width = prueba.height = 6;
    const cp = prueba.getContext('2d');
    if (typeof cp.filter !== 'string') return (filtroSoportado = false);
    cp.filter = 'blur(2px)';
    cp.drawImage(origen, 0, 0);
    const alfaVecino = cp.getImageData(0, 2, 1, 1).data[3];
    filtroSoportado = alfaVecino > 0;
  } catch {
    filtroSoportado = false;
  }
  return filtroSoportado;
}

function ponerFuente(ctx, peso, tam, estirar = 'normal') {
  const prefijo = estirar && estirar !== 'normal' ? `${estirar} ` : '';
  ctx.font = `${prefijo}${peso} ${tam}px Archivo, system-ui, sans-serif`;
  if ('fontStretch' in ctx) {
    try { ctx.fontStretch = estirar || 'normal'; } catch { /* algunos motores solo aceptan la forma corta */ }
  }
}

function medirCon(ctx, peso, estirar = 'normal') {
  return (tam, texto) => {
    ponerFuente(ctx, peso, tam, estirar);
    return ctx.measureText(texto).width;
  };
}

function rutaRedondeada(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

/* ---------- Escena de Palanca en canvas (barra de acero y disco gigante) ---------- */

function dibujarBarraAcero(ctx, cx, cy, largo, grosor, angulo) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angulo);
  // Sombra suave debajo de la barra
  ctx.fillStyle = 'rgba(27, 22, 54, 0.14)';
  ctx.fillRect(-largo / 2, -grosor / 2 + 16, largo, grosor + 6);
  // Cilindro metálico igual a estilo/escena.css
  const g = ctx.createLinearGradient(0, -grosor / 2, 0, grosor / 2);
  g.addColorStop(0, '#a9afc2');
  g.addColorStop(0.16, '#fdfdff');
  g.addColorStop(0.34, '#dfe2ec');
  g.addColorStop(0.58, '#a2a8bd');
  g.addColorStop(0.82, '#6b7189');
  g.addColorStop(1, '#8f95ab');
  ctx.fillStyle = g;
  ctx.fillRect(-largo / 2, -grosor / 2, largo, grosor);
  ctx.restore();
}

function dibujarLetrasEnArco(ctx, texto, cx, cy, radio, angInicio, paso, color) {
  ctx.save();
  ponerFuente(ctx, 800, Math.round(radio * 0.2), 'expanded');
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const total = (texto.length - 1) * paso;
  for (let i = 0; i < texto.length; i++) {
    const ang = angInicio - total / 2 + i * paso;
    ctx.save();
    ctx.translate(cx + Math.cos(ang) * radio, cy + Math.sin(ang) * radio);
    ctx.rotate(ang + Math.PI / 2);
    ctx.fillText(texto[i], 0, 0);
    ctx.restore();
  }
  ctx.restore();
}

function dibujarDiscoGigante(ctx, cx, cy, radio, colorMaterial, modoPlato = false) {
  ctx.save();
  // Capas de canto en perspectiva para darle grosor real al disco
  for (let i = 7; i >= 1; i--) {
    ctx.beginPath();
    ctx.arc(cx - i * 8, cy + i * 5, radio, 0, Math.PI * 2);
    ctx.fillStyle = mezclar(colorMaterial, '#160638', i % 2 ? 0.72 : 0.84);
    ctx.fill();
  }

  // Cara principal del disco
  ctx.save();
  ctx.shadowColor = mezclar(colorMaterial, '#160638', 0.35, 0.36);
  ctx.shadowBlur = 46;
  ctx.shadowOffsetX = -16;
  ctx.shadowOffsetY = 22;
  ctx.beginPath();
  ctx.arc(cx, cy, radio, 0, Math.PI * 2);
  ctx.fillStyle = colorMaterial;
  ctx.fill();
  ctx.restore();

  // Aros grabados del disco igual que .cara en escena.css
  ctx.lineWidth = radio * 0.032;
  ctx.strokeStyle = mezclar(colorMaterial, '#ffffff', 0.65);
  ctx.beginPath();
  ctx.arc(cx, cy, radio * 0.86, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = radio * 0.022;
  ctx.strokeStyle = mezclar(colorMaterial, '#1d0a48', 0.75);
  ctx.beginPath();
  ctx.arc(cx, cy, radio * 0.89, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = radio * 0.018;
  ctx.strokeStyle = mezclar(colorMaterial, '#1d0a48', 0.78);
  ctx.beginPath();
  ctx.arc(cx, cy, radio * 0.52, 0, Math.PI * 2);
  ctx.stroke();

  // Palabra PALANCA grabada en dos arcos opuestos
  const colorLetra = mezclar(colorMaterial, '#12042f', 0.58);
  dibujarLetrasEnArco(ctx, 'PALANCA', cx, cy, radio * 0.7, -Math.PI * 0.72, 0.19, colorLetra);
  dibujarLetrasEnArco(ctx, 'PALANCA', cx, cy, radio * 0.7, Math.PI * 0.28, 0.19, colorLetra);

  // Reflejo diagonal de luz sobre la cara
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radio, 0, Math.PI * 2);
  ctx.clip();
  const luz = ctx.createLinearGradient(cx - radio, cy - radio, cx + radio, cy + radio);
  luz.addColorStop(0.05, 'rgba(255, 255, 255, 0.52)');
  luz.addColorStop(0.32, 'rgba(255, 255, 255, 0.14)');
  luz.addColorStop(0.48, 'rgba(255, 255, 255, 0)');
  luz.addColorStop(0.62, 'rgba(22, 6, 56, 0)');
  luz.addColorStop(0.96, 'rgba(22, 6, 56, 0.36)');
  ctx.fillStyle = luz;
  ctx.fillRect(cx - radio, cy - radio, radio * 2, radio * 2);
  ctx.restore();

  // Disco chico interior (en nutrición crece y toma aspecto de plato claro)
  const radioChico = radio * (modoPlato ? 0.64 : 0.44);
  const cxC = cx + radio * 0.06, cyC = cy - radio * 0.03;
  ctx.save();
  ctx.shadowColor = mezclar(colorMaterial, '#160638', 0.4, 0.4);
  ctx.shadowBlur = 32;
  ctx.shadowOffsetX = -10;
  ctx.shadowOffsetY = 14;
  ctx.beginPath();
  ctx.arc(cxC, cyC, radioChico, 0, Math.PI * 2);
  ctx.fillStyle = '#f1f0f7';
  ctx.fill();
  ctx.restore();

  ctx.lineWidth = Math.max(4, radioChico * 0.05);
  ctx.strokeStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cxC, cyC, radioChico * 0.84, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = Math.max(2, radioChico * 0.025);
  ctx.strokeStyle = '#c9c7da';
  ctx.beginPath();
  ctx.arc(cxC, cyC, radioChico * 0.89, 0, Math.PI * 2);
  ctx.stroke();

  if (!modoPlato) {
    // Tope oscuro en el centro del disco
    const rTope = radioChico * 0.34;
    const gTope = ctx.createRadialGradient(cxC - rTope * 0.2, cyC - rTope * 0.2, rTope * 0.1, cxC, cyC, rTope);
    gTope.addColorStop(0, '#c5cad9');
    gTope.addColorStop(0.28, '#100c22');
    gTope.addColorStop(0.65, '#372e63');
    gTope.addColorStop(1, '#1b1636');
    ctx.beginPath();
    ctx.arc(cxC, cyC, rTope, 0, Math.PI * 2);
    ctx.fillStyle = gTope;
    ctx.fill();
  }
  ctx.restore();
}

function crearFondoEscena(ancho, alto, tipo, colorDisco) {
  const fondo = document.createElement('canvas');
  fondo.width = ancho;
  fondo.height = alto;
  const ctx = fondo.getContext('2d');

  // Fondo concreto claro con resplandores lavanda y menta igual a escena.css
  const base = ctx.createLinearGradient(0, 0, 0, alto);
  base.addColorStop(0, '#f0eff7');
  base.addColorStop(0.42, '#e6e5f1');
  base.addColorStop(1, '#d6d5e6');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, ancho, alto);

  const lavanda = ctx.createRadialGradient(ancho * 1.02, alto * -0.04, 20, ancho * 1.02, alto * -0.04, ancho * 1.15);
  lavanda.addColorStop(0, 'rgba(226, 210, 255, 0.95)');
  lavanda.addColorStop(0.62, 'rgba(226, 210, 255, 0)');
  ctx.fillStyle = lavanda;
  ctx.fillRect(0, 0, ancho, alto);

  const menta = ctx.createRadialGradient(ancho * -0.15, alto * 1.04, 20, ancho * -0.15, alto * 1.04, ancho * 1.05);
  menta.addColorStop(0, 'rgba(179, 232, 221, 0.95)');
  menta.addColorStop(0.7, 'rgba(179, 232, 221, 0)');
  ctx.fillStyle = menta;
  ctx.fillRect(0, 0, ancho, alto);

  // Encuadre propio por tipo de tarjeta; deja siempre limpio el encabezado izquierdo y el pie
  const encuadres = {
    sesion: { dx: ancho * 1.04, dy: alto * 0.28, r: 410, ang: -0.17, bx: ancho * 0.5, by: alto * 0.34, lejosX: -40, lejosY: alto * 0.84 },
    rango: { dx: ancho * 1.04, dy: alto * 0.24, r: 420, ang: -0.12, bx: ancho * 0.5, by: alto * 0.3, lejosX: 40, lejosY: alto * 0.88 },
    anio: { dx: ancho * 1.02, dy: alto * 0.74, r: 430, ang: 0.14, bx: ancho * 0.5, by: alto * 0.68, lejosX: 60, lejosY: alto * 0.2 },
    marca: { dx: ancho * 1.04, dy: alto * 0.56, r: 420, ang: -0.2, bx: ancho * 0.5, by: alto * 0.62, lejosX: -30, lejosY: alto * 0.22 },
    escaneo: { dx: ancho * 1.04, dy: alto * 0.44, r: 410, ang: 0.14, bx: ancho * 0.5, by: alto * 0.5, lejosX: -30, lejosY: alto * 0.82 },
    dia: { dx: ancho * 1.04, dy: alto * 0.28, r: 400, ang: -0.14, bx: ancho * 0.5, by: alto * 0.34, lejosX: 20, lejosY: alto * 0.82 },
  };
  const cfg = encuadres[tipo] || encuadres.sesion;

  // Segunda barra lejana y suave para profundidad detrás de las placas
  ctx.save();
  ctx.globalAlpha = 0.26;
  dibujarBarraAcero(ctx, ancho * 0.5, cfg.lejosY, ancho * 1.5, 24, -cfg.ang * 0.7);
  ctx.beginPath();
  ctx.arc(cfg.lejosX, cfg.lejosY, 175, 0, Math.PI * 2);
  ctx.fillStyle = mezclar(colorDisco, '#6b2fd9', 0.6);
  ctx.fill();
  ctx.restore();

  // Barra principal de acero y disco gigante cortado por el borde
  dibujarBarraAcero(ctx, cfg.bx, cfg.by, ancho * 1.55, 42, cfg.ang);
  dibujarDiscoGigante(ctx, cfg.dx, cfg.dy, cfg.r, colorDisco, tipo === 'dia');
  return fondo;
}

/* ---------- Piezas reutilizables sobre el lienzo ---------- */

// Placa de vidrio con desenfoque real del fondo (o respaldo por reducción en Safari antiguo)
function placaVidrio(ctx, fondo, x, y, w, h, r = 40, variante = 'clara') {
  ctx.save();
  // Sombra exterior suave
  ctx.shadowColor = variante === 'morada' ? 'rgba(66, 21, 150, 0.36)' : 'rgba(27, 22, 54, 0.16)';
  ctx.shadowBlur = 46;
  ctx.shadowOffsetY = 20;
  rutaRedondeada(ctx, x, y, w, h, r);
  ctx.fillStyle = variante === 'morada' ? 'rgba(92, 37, 196, 0.45)' : variante === 'tinta' ? 'rgba(27, 22, 54, 0.5)' : 'rgba(255, 255, 255, 0.35)';
  ctx.fill();
  ctx.restore();

  // Recorte y desenfoque de la zona del fondo
  ctx.save();
  rutaRedondeada(ctx, x, y, w, h, r);
  ctx.clip();

  if (soportaFiltroBlur()) {
    const pad = 44;
    const sx = Math.max(0, Math.floor(x - pad)), sy = Math.max(0, Math.floor(y - pad));
    const sw = Math.min(fondo.width - sx, Math.ceil(w + pad * 2));
    const sh = Math.min(fondo.height - sy, Math.ceil(h + pad * 2));
    ctx.filter = 'blur(26px) saturate(165%)';
    ctx.drawImage(fondo, sx, sy, sw, sh, sx, sy, sw, sh);
    ctx.filter = 'none';
  } else {
    // Respaldo sin ctx.filter: reduce la zona y la vuelve a ampliar suavizada
    const paso = document.createElement('canvas');
    paso.width = Math.max(10, Math.round(w / 14));
    paso.height = Math.max(10, Math.round(h / 14));
    const cp = paso.getContext('2d');
    cp.imageSmoothingEnabled = true;
    cp.imageSmoothingQuality = 'high';
    cp.drawImage(fondo, x, y, w, h, 0, 0, paso.width, paso.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(paso, 0, 0, paso.width, paso.height, x, y, w, h);
  }

  // Capa traslúcida según variante de placa
  const velo = ctx.createLinearGradient(x, y, x + w * 0.25, y + h);
  if (variante === 'densa') {
    velo.addColorStop(0, 'rgba(255, 255, 255, 0.88)');
    velo.addColorStop(1, 'rgba(249, 248, 254, 0.78)');
  } else if (variante === 'morada') {
    velo.addColorStop(0, 'rgba(133, 82, 238, 0.92)');
    velo.addColorStop(1, 'rgba(84, 32, 184, 0.94)');
  } else if (variante === 'tinta') {
    velo.addColorStop(0, 'rgba(58, 47, 104, 0.89)');
    velo.addColorStop(1, 'rgba(27, 22, 54, 0.94)');
  } else {
    velo.addColorStop(0, 'rgba(255, 255, 255, 0.76)');
    velo.addColorStop(0.5, 'rgba(250, 250, 254, 0.56)');
    velo.addColorStop(1, 'rgba(238, 236, 250, 0.66)');
  }
  ctx.fillStyle = velo;
  ctx.fillRect(x, y, w, h);

  // Reflejo superior del vidrio
  const brillo = ctx.createLinearGradient(x, y, x, y + 60);
  brillo.addColorStop(0, variante === 'morada' || variante === 'tinta' ? 'rgba(255, 255, 255, 0.22)' : 'rgba(255, 255, 255, 0.72)');
  brillo.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = brillo;
  ctx.fillRect(x, y, w, 60);

  // Borde fino de vidrio
  rutaRedondeada(ctx, x + 1, y + 1, w - 2, h - 2, r - 1);
  ctx.lineWidth = 2;
  ctx.strokeStyle = variante === 'morada' || variante === 'tinta' ? 'rgba(255, 255, 255, 0.24)' : 'rgba(255, 255, 255, 0.78)';
  ctx.stroke();
  ctx.restore();
}

const dibujarInsignia = (ctx, rango, cx, cy, radio) => emblemaEnLienzo(ctx, rango ? rango.i : null, rango?.muesca || 0, cx, cy, radio);

// Palanca de avance igual a palanca() en dibujos.js
function dibujarPalanca(ctx, x, y, ancho, pasos, n, avance, oscuro = false) {
  ctx.save();
  const escala = ancho / 330;
  ctx.translate(x, y);
  ctx.scale(escala, escala);
  const largo = 292, en = Math.max(0, Math.min(1, avance));
  const posX = (i) => (largo * i) / Math.max(1, pasos);

  // Pivote triangular
  ctx.beginPath();
  ctx.moveTo(14, 16);
  ctx.lineTo(4, 46);
  ctx.lineTo(24, 46);
  ctx.closePath();
  ctx.fillStyle = oscuro ? '#ffffff' : COLORES.tinta;
  ctx.fill();

  // Brazo que se inclina hasta llegar a la horizontal
  ctx.translate(14, 16);
  ctx.rotate(((1 - en) * 6 * Math.PI) / 180);
  ctx.lineCap = 'round';
  ctx.lineWidth = 8;

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(largo, 0);
  ctx.strokeStyle = oscuro ? '#6d63a0' : '#aeb4c8';
  ctx.stroke();

  if (n >= 0 && en > 0) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(largo * en, 0);
    ctx.strokeStyle = oscuro ? COLORES.r1 : COLORES.morado;
    ctx.stroke();
  }

  // Muescas de los escalones restantes
  for (let i = 0; i < pasos; i++) {
    if (i < n) continue;
    ctx.beginPath();
    ctx.arc(posX(i + 1), 0, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = oscuro ? 'rgba(255,255,255,0.65)' : 'rgba(27,22,54,0.55)';
    ctx.fill();
  }

  // Disco en la posición actual
  if (n >= 0) {
    const px = posX(en * pasos);
    ctx.beginPath();
    ctx.arc(px, 0, 12.5, 0, Math.PI * 2);
    ctx.fillStyle = '#4a19a8';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, 0, 7.8, 0, Math.PI * 2);
    ctx.lineWidth = 7.5;
    ctx.strokeStyle = '#9b71f4';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(px, 0, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  }
  ctx.restore();
}

// Monigote de poses.js dibujado en canvas con Path2D (con respaldo directo)
function dibujarMonigote(ctx, pose, x, y, tam, colorCuerpo = COLORES.tinta, colorApoyo = COLORES.r1) {
  const def = Object.hasOwn(POSES, pose) ? POSES[pose] : POSES.sentadilla;
  const cuadro = def.cuadros[def.q];
  const trazarLista = (lista, color, grosor) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = grosor;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const puntos of lista) {
      if (!puntos.length) continue;
      if (typeof Path2D === 'function') {
        const d = puntos.map(([px, py], i) => `${i ? 'L' : 'M'}${px} ${py}`).join('');
        ctx.stroke(new Path2D(d));
      } else {
        ctx.beginPath();
        puntos.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
        ctx.stroke();
      }
    }
  };
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(tam / 100, tam / 100);
  trazarLista(cuadro.a, colorApoyo, 6);
  trazarLista(cuadro.t, colorCuerpo, 9.5);
  ctx.beginPath();
  ctx.arc(cuadro.c[0], cuadro.c[1], 8.5, 0, Math.PI * 2);
  ctx.fillStyle = colorCuerpo;
  ctx.fill();
  ctx.restore();
}

// Tubo de progreso igual a .tubo en base.css
function dibujarTubo(ctx, x, y, w, h, fraccion, tono = 'morado') {
  const v = Math.max(0, Math.min(1, Number(fraccion) || 0));
  const rad = h / 2;
  ctx.save();
  rutaRedondeada(ctx, x, y, w, h, rad);
  ctx.fillStyle = 'rgba(27, 22, 54, 0.13)';
  ctx.fill();

  if (v > 0.01) {
    const anchoLleno = Math.max(h, w * v);
    const paleta = tono === 'menta'
      ? ['#86ecd6', '#17c3a0', '#0fa387']
      : tono === 'coral'
        ? ['#ffa3b1', '#f2647a', '#d94a62']
        : ['#ae86f6', '#6b2fd9', '#5420b8'];
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, paleta[0]);
    g.addColorStop(0.5, paleta[1]);
    g.addColorStop(1, paleta[2]);
    rutaRedondeada(ctx, x, y, anchoLleno, h, rad);
    ctx.fillStyle = g;
    ctx.fill();
  }

  // Brillo superior fino del tubo
  rutaRedondeada(ctx, x + 6, y + 3, Math.max(0, w - 12), Math.max(3, h * 0.24), rad);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.fill();
  ctx.restore();
}

// Anillo de progreso igual a anillo() en dibujos.js
function dibujarAnillo(ctx, cx, cy, radio, grosor, fraccion, color = COLORES.morado) {
  const v = Math.max(0, Number(fraccion) || 0);
  ctx.save();
  ctx.lineWidth = grosor;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, radio, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(27, 22, 54, 0.11)';
  ctx.stroke();

  if (v > 0) {
    ctx.beginPath();
    ctx.arc(cx, cy, radio, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, v));
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  if (v > 1) {
    ctx.lineWidth = Math.max(6, grosor * 0.36);
    ctx.beginPath();
    ctx.arc(cx, cy, radio, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, v - 1));
    ctx.strokeStyle = COLORES.tinta;
    ctx.stroke();
  }
  ctx.restore();
}

/* ---------- Encabezado y firma comunes ---------- */

function dibujarCabecera(ctx, x, y, anchoMax, titulo, sub = '', tamTitulo = 84) {
  ctx.save();
  ctx.textBaseline = 'top';
  const ajuste = ajustarTamano(titulo, anchoMax, tamTitulo, 48, medirCon(ctx, 900, 'condensed'), 2, 4);
  ponerFuente(ctx, 900, ajuste.tam, 'condensed');
  ctx.fillStyle = COLORES.tinta;
  let cy = y + 12;
  for (const linea of ajuste.lineas) {
    ctx.fillText(linea, x, cy);
    cy += Math.round(ajuste.tam * 1.04);
  }
  if (sub) {
    ponerFuente(ctx, 600, 30, 'normal');
    ctx.fillStyle = COLORES.tenue;
    const subL = partirLineas(sub, anchoMax, (t) => ctx.measureText(t).width, 1)[0] || '';
    ctx.fillText(subL, x, cy + 8);
    cy += 46;
  }
  ctx.restore();
  return cy;
}

function dibujarPie(ctx, ancho, alto, autor, notaPie = '') {
  const m = 68, y = alto - 78;
  ctx.save();
  // Pequeño disco morado de marca
  ctx.beginPath();
  ctx.arc(m + 18, y + 18, 18, 0, Math.PI * 2);
  ctx.fillStyle = COLORES.morado;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(m + 18, y + 18, 5, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();

  ponerFuente(ctx, 800, 34, 'expanded');
  ctx.fillStyle = COLORES.tinta;
  ctx.textBaseline = 'middle';
  ctx.fillText('PALANCA', m + 48, y + 19);

  const derecha = autor || notaPie;
  if (derecha) {
    ponerFuente(ctx, 700, 28, 'normal');
    ctx.fillStyle = COLORES.tenue;
    ctx.textAlign = 'right';
    const texto = partirLineas(derecha, ancho * 0.48, (t) => ctx.measureText(t).width, 1)[0] || '';
    ctx.fillText(texto, ancho - m, y + 19);
  }
  ctx.restore();
}

/* ---------- Composiciones por tipo de tarjeta ---------- */

function componerSesion(ctx, fondo, modelo, W, H) {
  const d = modelo.datos, m = 68, aw = W - m * 2, esHistoria = H > 1500;
  let y = dibujarCabecera(ctx, m, esHistoria ? 94 : 68, aw - 190, d.nombre, d.fecha, esHistoria ? 84 : 70);
  y += esHistoria ? 34 : 22;

  // Placa protagonista con el volumen o repeticiones y 3 cifras de apoyo
  const altoHero = esHistoria ? 350 : 284;
  placaVidrio(ctx, fondo, m, y, aw, altoHero, 44, 'morada');
  ctx.save();
  ctx.textBaseline = 'top';
  ponerFuente(ctx, 600, 28, 'normal');
  ctx.fillStyle = '#e6dbff';
  ctx.fillText(d.protagonista.etiqueta, m + 44, y + 34);

  const ajHero = ajustarTamano(d.protagonista.valor, aw - 88, esHistoria ? 132 : 108, 64, medirCon(ctx, 900, 'expanded'), 1, 6);
  ponerFuente(ctx, 900, ajHero.tam, 'expanded');
  ctx.fillStyle = '#ffffff';
  ctx.fillText(ajHero.lineas[0], m + 44, y + (esHistoria ? 74 : 66));

  // Separador y fila de duración, series y repeticiones
  const yLinea = y + altoHero - (esHistoria ? 124 : 104);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(m + 44, yLinea);
  ctx.lineTo(m + aw - 44, yLinea);
  ctx.stroke();

  const colW = (aw - 88) / d.secundarios.length;
  d.secundarios.forEach((s, i) => {
    const cx = m + 44 + i * colW;
    ponerFuente(ctx, 800, esHistoria ? 42 : 36, 'condensed');
    ctx.fillStyle = '#ffffff';
    ctx.fillText(s.valor, cx, yLinea + 18);
    ponerFuente(ctx, 600, 24, 'normal');
    ctx.fillStyle = '#e6dbff';
    ctx.fillText(s.etiqueta, cx, yLinea + (esHistoria ? 68 : 60));
  });
  ctx.restore();
  y += altoHero + (esHistoria ? 28 : 20);

  // Banda de marcas del día (si hubo)
  if (d.marcas.length) {
    const mostrarMarcas = d.marcas.slice(0, esHistoria ? 2 : 1);
    const altoMarcas = 72 + mostrarMarcas.length * 46;
    placaVidrio(ctx, fondo, m, y, aw, altoMarcas, 34, 'clara');
    ctx.save();
    ctx.textBaseline = 'top';
    // Punto menta identificador
    ctx.beginPath();
    ctx.arc(m + 42, y + 36, 10, 0, Math.PI * 2);
    ctx.fillStyle = COLORES.menta;
    ctx.fill();
    ponerFuente(ctx, 800, 28, 'normal');
    ctx.fillStyle = COLORES.mentaTexto;
    const tituloMarca = d.marcas.length === 1 ? 'Marca nueva hoy' : `${formatearNumero(d.marcas.length, 0)} marcas nuevas hoy`;
    ctx.fillText(tituloMarca, m + 64, y + 22);

    let ym = y + 66;
    for (const mk of mostrarMarcas) {
      ponerFuente(ctx, 800, 28, 'condensed');
      ctx.fillStyle = COLORES.moradoTexto;
      ctx.textAlign = 'right';
      const wVal = ctx.measureText(mk.texto).width;
      ctx.fillText(mk.texto, m + aw - 36, ym);
      ctx.textAlign = 'left';
      ponerFuente(ctx, 700, 28, 'normal');
      ctx.fillStyle = COLORES.tinta;
      const nom = partirLineas(mk.nombre, aw - 90 - wVal, (t) => ctx.measureText(t).width, 1)[0] || '';
      ctx.fillText(nom, m + 36, ym);
      ym += 44;
    }
    ctx.restore();
    y += altoMarcas + (esHistoria ? 28 : 20);
  }

  // Lista de ejercicios con su mejor serie, acomodada al espacio libre
  const yFin = H - 118;
  const altoFila = esHistoria ? 82 : 68;
  const altoLista = Math.min(Math.max(180, yFin - y), 104 + d.ejercicios.length * altoFila + 12);
  placaVidrio(ctx, fondo, m, y, aw, altoLista, 40, 'densa');
  ctx.save();
  ctx.textBaseline = 'top';
  ponerFuente(ctx, 800, 30, 'normal');
  ctx.fillStyle = COLORES.tenue;
  ctx.fillText('Ejercicios y mejor serie', m + 40, y + 32);

  const zonaFilas = altoLista - 116;
  const { visibles, ocultas } = elegirFilas(d.ejercicios, zonaFilas, altoFila, 54);
  let yf = y + 84;
  visibles.forEach((ej, i) => {
    if (i > 0) {
      ctx.strokeStyle = COLORES.linea;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(m + 40, yf - 12);
      ctx.lineTo(m + aw - 40, yf - 12);
      ctx.stroke();
    }
    ponerFuente(ctx, 800, esHistoria ? 34 : 30, 'condensed');
    ctx.fillStyle = COLORES.moradoTexto;
    ctx.textAlign = 'right';
    const wDato = ctx.measureText(ej.mejor).width;
    ctx.fillText(ej.mejor, m + aw - 40, yf + 8);

    ctx.textAlign = 'left';
    ponerFuente(ctx, 700, esHistoria ? 33 : 29, 'normal');
    ctx.fillStyle = COLORES.tinta;
    const nom = partirLineas(ej.nombre, aw - 104 - wDato, (t) => ctx.measureText(t).width, 1)[0] || '';
    ctx.fillText(nom, m + 40, yf + 8);
    yf += altoFila;
  });

  if (ocultas > 0) {
    ponerFuente(ctx, 700, 27, 'normal');
    ctx.fillStyle = COLORES.tenue;
    ctx.textAlign = 'left';
    ctx.fillText(`Y ${ocultas} ${ocultas === 1 ? 'ejercicio más' : 'ejercicios más'}`, m + 40, yf + 6);
  }
  ctx.restore();
  dibujarPie(ctx, W, H, modelo.autor);
}

function componerRango(ctx, fondo, modelo, W, H) {
  const d = modelo.datos, m = 68, aw = W - m * 2, esHistoria = H > 1500;
  let y = dibujarCabecera(ctx, m, esHistoria ? 94 : 68, aw - 120, d.escala, `${formatearNumero(d.puntos, 0)} de 100 puntos`, esHistoria ? 84 : 70);
  y += esHistoria ? 28 : 18;

  // Placa protagonista con el disco grande del material y la palanca completa dentro
  const altoHero = esHistoria ? 490 : 374;
  placaVidrio(ctx, fondo, m, y, aw, altoHero, 46, 'densa');
  const radioDisco = esHistoria ? 132 : 98;
  const anchoPalanca = esHistoria ? aw - 110 : aw - 160;
  const altoPalanca = Math.round(48 * (anchoPalanca / 330));
  const yPalanca = y + altoHero - altoPalanca - 22;
  const cyDisco = y + (yPalanca - y) / 2;
  dibujarInsignia(ctx, d.total, m + 54 + radioDisco, cyDisco, radioDisco);

  ctx.save();
  ctx.textBaseline = 'top';
  const xTxt = m + 96 + radioDisco * 2;
  const wTxt = m + aw - 44 - xTxt;
  ponerFuente(ctx, 700, 28, 'normal');
  ctx.fillStyle = COLORES.tenue;
  ctx.fillText('Rango total', xTxt, cyDisco - (esHistoria ? 88 : 72));

  const ajR = ajustarTamano(d.total.texto, wTxt, esHistoria ? 84 : 66, 42, medirCon(ctx, 900, 'expanded'), 2, 4);
  ponerFuente(ctx, 900, ajR.tam, 'expanded');
  ctx.fillStyle = COLORES.tinta;
  let yr = cyDisco - (esHistoria ? 44 : 34);
  for (const linea of ajR.lineas) {
    ctx.fillText(linea, xTxt, yr);
    yr += Math.round(ajR.tam * 1.04);
  }

  ponerFuente(ctx, 700, 30, 'normal');
  ctx.fillStyle = COLORES.moradoTexto;
  ctx.fillText(`${formatearNumero(d.puntos, 0)} puntos`, xTxt, yr + 10);

  // Palanca centrada dentro de la parte inferior de la placa
  dibujarPalanca(ctx, m + (aw - anchoPalanca) / 2, yPalanca, anchoPalanca, 9, d.total.i, d.puntos / 100, false);
  ctx.restore();
  y += altoHero + (esHistoria ? 30 : 20);

  // Rejilla de 6 grupos (2 columnas x 3 filas)
  const yFin = H - 118;
  const altoGrid = yFin - y;
  const sep = 22;
  const colW = (aw - sep) / 2;
  const filaH = Math.min(esHistoria ? 270 : 190, Math.floor((altoGrid - sep * 2) / 3));

  d.grupos.forEach((g, idx) => {
    const col = idx % 2, fila = Math.floor(idx / 2);
    const gx = m + col * (colW + sep), gy = y + fila * (filaH + sep);
    placaVidrio(ctx, fondo, gx, gy, colW, filaH, 34, 'clara');
    const rMini = esHistoria ? 46 : 36;
    dibujarInsignia(ctx, g.rango, gx + 32 + rMini, gy + filaH / 2, rMini);

    ctx.save();
    ctx.textBaseline = 'top';
    const tx = gx + 54 + rMini * 2;
    const tw = gx + colW - 26 - tx;
    ponerFuente(ctx, 700, esHistoria ? 28 : 24, 'normal');
    ctx.fillStyle = COLORES.tenue;
    ctx.fillText(g.nombre, tx, gy + (esHistoria ? 44 : 28));

    const ajG = ajustarTamano(g.texto, tw, esHistoria ? 42 : 34, 24, medirCon(ctx, 800, 'condensed'), 1, 2);
    ponerFuente(ctx, 800, ajG.tam, 'condensed');
    ctx.fillStyle = g.rango ? COLORES.tinta : COLORES.tenue;
    ctx.fillText(ajG.lineas[0], tx, gy + (esHistoria ? 86 : 62));

    if (g.puntos !== null) {
      dibujarTubo(ctx, tx, gy + filaH - (esHistoria ? 54 : 40), tw, 16, g.puntos / 100, 'morado');
    }
    ctx.restore();
  });

  dibujarPie(ctx, W, H, modelo.autor, d.escala);
}

function componerAnio(ctx, fondo, modelo, W, H) {
  const d = modelo.datos, m = 68, aw = W - m * 2, esHistoria = H > 1500;
  let y = dibujarCabecera(ctx, m, esHistoria ? 94 : 68, aw, String(d.anio), `${formatearNumero(d.dias, 0)} días activos, ${d.tiempo}`, esHistoria ? 128 : 100);
  y += esHistoria ? 28 : 18;

  // Placa morada protagonista con el total de entrenos
  const altoHero = esHistoria ? 330 : 254;
  placaVidrio(ctx, fondo, m, y, aw, altoHero, 46, 'morada');
  ctx.save();
  ctx.textBaseline = 'top';
  ponerFuente(ctx, 700, 30, 'normal');
  ctx.fillStyle = '#e6dbff';
  ctx.fillText('Entrenos completados', m + 44, y + 36);

  const ajE = ajustarTamano(formatearNumero(d.entrenos, 0), aw - 88, esHistoria ? 168 : 132, 82, medirCon(ctx, 900, 'expanded'), 1, 6);
  ponerFuente(ctx, 900, ajE.tam, 'expanded');
  ctx.fillStyle = '#ffffff';
  ctx.fillText(ajE.lineas[0], m + 44, y + (esHistoria ? 82 : 70));

  ponerFuente(ctx, 700, 30, 'normal');
  ctx.fillStyle = '#e6dbff';
  ctx.fillText(`${d.series} series registradas en ${d.anio}`, m + 44, y + altoHero - 62);
  ctx.restore();
  y += altoHero + (esHistoria ? 28 : 20);

  // Cuatro bloques de resumen en 2 x 2
  const sep = 22, colW = (aw - sep) / 2;
  const tieneCambio = Boolean(d.cambioRango && d.ahora);
  const altoCambio = tieneCambio ? (esHistoria ? 210 : 156) : 0;
  const espacioGrid = H - 118 - y - (tieneCambio ? altoCambio + (esHistoria ? 28 : 20) : 0);
  const filaH = Math.min(esHistoria ? 310 : 210, Math.floor((espacioGrid - sep) / 2));

  const cuadros = [
    { etiqueta: d.volumen.etiqueta, valor: d.volumen.valor, nota: `${d.series} series` },
    { etiqueta: 'Tiempo entrenado', valor: d.tiempo, nota: d.larga ? `Más larga: ${d.larga.min}` : '' },
    { etiqueta: 'Más repetido', valor: d.favorito.nombre, nota: `${formatearNumero(d.favorito.veces, 0)} sesiones`, textoLargo: true },
    { etiqueta: 'Mes más fuerte', valor: d.mes || String(d.anio), nota: d.diaSemana ? `Tu día: ${d.diaSemana.toLowerCase()}` : '' },
  ];

  cuadros.forEach((c, idx) => {
    const col = idx % 2, fila = Math.floor(idx / 2);
    const cx = m + col * (colW + sep), cy = y + fila * (filaH + sep);
    placaVidrio(ctx, fondo, cx, cy, colW, filaH, 36, 'densa');
    ctx.save();
    ctx.textBaseline = 'top';
    ponerFuente(ctx, 700, 26, 'normal');
    ctx.fillStyle = COLORES.tenue;
    ctx.fillText(c.etiqueta, cx + 34, cy + 30);

    const ajV = ajustarTamano(c.valor, colW - 68, c.textoLargo ? 46 : 64, 30, medirCon(ctx, 900, 'condensed'), c.textoLargo ? 2 : 1, 4);
    ponerFuente(ctx, 900, ajV.tam, 'condensed');
    ctx.fillStyle = COLORES.tinta;
    let yv = cy + (esHistoria ? 82 : 70);
    for (const linea of ajV.lineas) {
      ctx.fillText(linea, cx + 34, yv);
      yv += Math.round(ajV.tam * 1.06);
    }

    if (c.nota) {
      ponerFuente(ctx, 600, 25, 'normal');
      ctx.fillStyle = COLORES.moradoTexto;
      const nL = partirLineas(c.nota, colW - 68, (t) => ctx.measureText(t).width, 1)[0] || '';
      ctx.fillText(nL, cx + 34, cy + filaH - 54);
    }
    ctx.restore();
  });

  y += filaH * 2 + sep + (esHistoria ? 28 : 20);

  if (tieneCambio) {
    placaVidrio(ctx, fondo, m, y, aw, altoCambio, 38, 'clara');
    const rad = esHistoria ? 54 : 42;
    const cy = y + altoCambio / 2;
    if (d.antes && d.antes.texto !== d.ahora.texto) {
      dibujarInsignia(ctx, d.antes, m + 42 + rad, cy, rad);
      dibujarInsignia(ctx, d.ahora, m + aw - 42 - rad, cy, rad);
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ponerFuente(ctx, 700, 26, 'normal');
      ctx.fillStyle = COLORES.tenue;
      ctx.fillText('Evolución de rango', m + aw / 2, cy - 26);
      const ajC = ajustarTamano(d.cambioRango, aw - rad * 4 - 130, 44, 26, medirCon(ctx, 900, 'condensed'), 1, 2);
      ponerFuente(ctx, 900, ajC.tam, 'condensed');
      ctx.fillStyle = COLORES.tinta;
      ctx.fillText(ajC.lineas[0], m + aw / 2, cy + 20);
      ctx.restore();
    } else {
      dibujarInsignia(ctx, d.ahora, m + 46 + rad, cy, rad);
      ctx.save();
      ctx.textBaseline = 'middle';
      ponerFuente(ctx, 700, 26, 'normal');
      ctx.fillStyle = COLORES.tenue;
      ctx.fillText('Rango al cerrar el año', m + 84 + rad * 2, cy - 24);
      ponerFuente(ctx, 900, 48, 'expanded');
      ctx.fillStyle = COLORES.tinta;
      ctx.fillText(d.ahora.texto, m + 84 + rad * 2, cy + 22);
      ctx.restore();
    }
  }
  dibujarPie(ctx, W, H, modelo.autor);
}

function componerMarca(ctx, fondo, modelo, W, H) {
  const d = modelo.datos, m = 68, aw = W - m * 2, esHistoria = H > 1500;
  let y = dibujarCabecera(ctx, m, esHistoria ? 94 : 68, aw, d.nombre, d.fecha, esHistoria ? 88 : 74);
  y += esHistoria ? 32 : 20;

  // Gran escenario de vidrio con el monigote y la mejor serie centrados verticalmente
  const altoDetalles = d.detalles.length || d.rango ? (esHistoria ? 250 : 194) : 0;
  const altoEscenario = H - 118 - y - (altoDetalles ? altoDetalles + (esHistoria ? 28 : 20) : 0);
  placaVidrio(ctx, fondo, m, y, aw, altoEscenario, 46, 'densa');

  const ajM = ajustarTamano(d.mejorSerie, aw - 84, esHistoria ? 118 : 94, 50, medirCon(ctx, 900, 'expanded'), 1, 6);
  const tamMono = Math.min(esHistoria ? 540 : 350, Math.round(altoEscenario * 0.56));
  const sepBloque = esHistoria ? 56 : 30;
  const altoBloque = tamMono + sepBloque + 42 + ajM.tam;
  const cx = W / 2, yMono = y + Math.max(28, Math.round((altoEscenario - altoBloque) / 2));

  // Plinto luminoso dentro de la placa para el monigote
  ctx.save();
  const plinto = ctx.createRadialGradient(cx, yMono + tamMono * 0.48, 20, cx, yMono + tamMono * 0.48, tamMono * 0.64);
  plinto.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
  plinto.addColorStop(0.65, 'rgba(225, 215, 250, 0.52)');
  plinto.addColorStop(1, 'rgba(225, 215, 250, 0)');
  ctx.fillStyle = plinto;
  ctx.beginPath();
  ctx.arc(cx, yMono + tamMono * 0.48, tamMono * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  dibujarMonigote(ctx, d.pose, cx - tamMono / 2, yMono, tamMono, COLORES.tinta, COLORES.r1);

  // Dato protagonista debajo del monigote
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  const yDato = yMono + tamMono + sepBloque;
  ponerFuente(ctx, 700, 30, 'normal');
  ctx.fillStyle = COLORES.tenue;
  ctx.fillText('Mejor serie', cx, yDato);

  ponerFuente(ctx, 900, ajM.tam, 'expanded');
  ctx.fillStyle = COLORES.morado;
  ctx.fillText(ajM.lineas[0], cx, yDato + 42);
  ctx.restore();

  y += altoEscenario + (esHistoria ? 28 : 20);

  if (altoDetalles) {
    placaVidrio(ctx, fondo, m, y, aw, altoDetalles, 38, 'clara');
    ctx.save();
    ctx.textBaseline = 'top';
    let xIni = m + 42;
    if (d.rango) {
      const r = esHistoria ? 54 : 44;
      dibujarInsignia(ctx, d.rango, xIni + r, y + altoDetalles / 2, r);
      xIni += r * 2 + 28;
      ponerFuente(ctx, 700, 24, 'normal');
      ctx.fillStyle = COLORES.tenue;
      ctx.fillText('Rango', xIni, y + (esHistoria ? 68 : 46));
      ponerFuente(ctx, 900, esHistoria ? 44 : 36, 'condensed');
      ctx.fillStyle = COLORES.tinta;
      ctx.fillText(d.rango.texto, xIni, y + (esHistoria ? 104 : 80));
      xIni += 220;
    }

    const restoW = m + aw - 42 - xIni;
    if (d.detalles.length && restoW > 140) {
      const colW = restoW / d.detalles.length;
      d.detalles.forEach((det, idx) => {
        const dx = xIni + idx * colW;
        ponerFuente(ctx, 700, 24, 'normal');
        ctx.fillStyle = COLORES.tenue;
        const etL = partirLineas(det.etiqueta, colW - 16, (t) => ctx.measureText(t).width, 1)[0] || '';
        ctx.fillText(etL, dx, y + (esHistoria ? 68 : 46));
        const ajD = ajustarTamano(det.valor, colW - 16, esHistoria ? 42 : 34, 24, medirCon(ctx, 800, 'condensed'), 1, 2);
        ponerFuente(ctx, 800, ajD.tam, 'condensed');
        ctx.fillStyle = COLORES.tinta;
        ctx.fillText(ajD.lineas[0], dx, y + (esHistoria ? 104 : 80));
      });
    }
    ctx.restore();
  }

  dibujarPie(ctx, W, H, modelo.autor);
}

function componerEscaneo(ctx, fondo, modelo, W, H) {
  const d = modelo.datos, m = 68, aw = W - m * 2, esHistoria = H > 1500;
  let y = dibujarCabecera(ctx, m, esHistoria ? 94 : 68, aw, 'Cifras del cuerpo', d.fecha, esHistoria ? 88 : 74);
  y += esHistoria ? 30 : 20;

  // Placa tinta oscura con el puntaje o cifra protagonista
  const altoHero = esHistoria ? 320 : 244;
  placaVidrio(ctx, fondo, m, y, aw, altoHero, 44, 'tinta');
  ctx.save();
  ctx.textBaseline = 'top';
  ponerFuente(ctx, 700, 28, 'normal');
  ctx.fillStyle = '#d5cdec';
  ctx.fillText(d.protagonista.etiqueta, m + 44, y + 36);

  const ajP = ajustarTamano(d.protagonista.valor, aw - 220, esHistoria ? 156 : 122, 72, medirCon(ctx, 900, 'expanded'), 1, 6);
  ponerFuente(ctx, 900, ajP.tam, 'expanded');
  ctx.fillStyle = '#ffffff';
  ctx.fillText(ajP.lineas[0], m + 44, y + (esHistoria ? 82 : 70));

  if (d.protagonista.sufijo) {
    const anchoVal = ctx.measureText(ajP.lineas[0]).width;
    ponerFuente(ctx, 700, 36, 'normal');
    ctx.fillStyle = COLORES.menta;
    ctx.fillText(d.protagonista.sufijo, m + 62 + anchoVal, y + (esHistoria ? 168 : 134));
  }
  ctx.restore();
  y += altoHero + (esHistoria ? 28 : 20);

  // Medidas numéricas (sin foto en ningún caso)
  if (d.medidas.length) {
    const visibles = d.medidas.slice(0, esHistoria ? 6 : 4);
    const cols = visibles.length === 1 ? 1 : 2;
    const filas = Math.ceil(visibles.length / cols);
    const altoCelda = esHistoria ? 120 : 96;
    const altoMed = 74 + filas * altoCelda;
    placaVidrio(ctx, fondo, m, y, aw, altoMed, 38, 'densa');
    ctx.save();
    ctx.textBaseline = 'top';
    ponerFuente(ctx, 800, 28, 'normal');
    ctx.fillStyle = COLORES.tenue;
    ctx.fillText('Proporciones y medidas', m + 40, y + 30);

    const colW = (aw - 80) / cols;
    visibles.forEach((med, i) => {
      const col = i % cols, fila = Math.floor(i / cols);
      const mx = m + 40 + col * colW, my = y + 82 + fila * altoCelda;
      ponerFuente(ctx, 600, 25, 'normal');
      ctx.fillStyle = COLORES.tenue;
      ctx.fillText(med.etiqueta, mx, my);
      const ajM = ajustarTamano(med.valor, colW - 24, esHistoria ? 48 : 40, 28, medirCon(ctx, 900, 'condensed'), 1, 2);
      ponerFuente(ctx, 900, ajM.tam, 'condensed');
      ctx.fillStyle = COLORES.tinta;
      ctx.fillText(ajM.lineas[0], mx, my + 34);
    });
    ctx.restore();
    y += altoMed + (esHistoria ? 28 : 20);
  }

  // Grupos estimados por IA con tubos de vidrio
  if (d.grupos.length) {
    const altoGrupos = Math.max(180, H - 118 - y);
    placaVidrio(ctx, fondo, m, y, aw, altoGrupos, 38, 'clara');
    ctx.save();
    ctx.textBaseline = 'top';
    ponerFuente(ctx, 800, 28, 'normal');
    ctx.fillStyle = COLORES.tenue;
    ctx.fillText('Balance por grupos', m + 40, y + 30);

    const altoFila = esHistoria ? 72 : 44;
    const { visibles } = elegirFilas(d.grupos, altoGrupos - (esHistoria ? 96 : 78), altoFila, 36);
    const escalaMax = Math.max(10, ...d.grupos.map((g) => g.valor)) <= 10 ? 10 : 100;
    let yg = y + (esHistoria ? 84 : 72);
    visibles.forEach((g) => {
      ponerFuente(ctx, 700, esHistoria ? 28 : 25, 'normal');
      ctx.fillStyle = COLORES.tinta;
      ctx.textAlign = 'left';
      ctx.fillText(g.nombre, m + 40, yg);

      ponerFuente(ctx, 800, esHistoria ? 28 : 25, 'condensed');
      ctx.fillStyle = COLORES.moradoTexto;
      ctx.textAlign = 'right';
      ctx.fillText(formatearNumero(g.valor, 0), m + aw - 40, yg);

      dibujarTubo(ctx, m + 250, yg + (esHistoria ? 8 : 6), aw - 375, esHistoria ? 18 : 15, g.valor / escalaMax, g.valor / escalaMax >= 0.75 ? 'menta' : 'morado');
      yg += altoFila;
    });
    ctx.restore();
  }

  dibujarPie(ctx, W, H, modelo.autor, 'Cifras estimadas');
}

function componerDia(ctx, fondo, modelo, W, H) {
  const d = modelo.datos, m = 68, aw = W - m * 2, esHistoria = H > 1500;
  let y = dibujarCabecera(ctx, m, esHistoria ? 94 : 68, aw - 180, d.fecha, `${formatearNumero(d.comidas.length, 0)} ${d.comidas.length === 1 ? 'comida registrada' : 'comidas registradas'}`, esHistoria ? 78 : 66);
  y += esHistoria ? 28 : 18;

  // Placa protagonista con calorías enormes y anillo de meta
  const altoHero = esHistoria ? 360 : 284;
  placaVidrio(ctx, fondo, m, y, aw, altoHero, 46, 'densa');
  ctx.save();
  ctx.textBaseline = 'top';
  const conAnillo = d.avanceKcal !== null;
  const radioAnillo = esHistoria ? 116 : 92;
  const anchoTexto = conAnillo ? aw - radioAnillo * 2 - 140 : aw - 88;

  ponerFuente(ctx, 700, 28, 'normal');
  ctx.fillStyle = COLORES.tenue;
  ctx.fillText('Energía del día', m + 44, y + (esHistoria ? 48 : 34));

  const ajK = ajustarTamano(`${formatearNumero(d.kcal, 0)} kcal`, anchoTexto, esHistoria ? 112 : 90, 52, medirCon(ctx, 900, 'expanded'), 1, 6);
  ponerFuente(ctx, 900, ajK.tam, 'expanded');
  ctx.fillStyle = COLORES.morado;
  ctx.fillText(ajK.lineas[0], m + 44, y + (esHistoria ? 96 : 74));

  ponerFuente(ctx, 700, 30, 'normal');
  ctx.fillStyle = COLORES.tenue;
  const subMeta = d.metaKcal ? `Meta: ${formatearNumero(d.metaKcal, 0)} kcal` : 'Sin meta de calorías configurada';
  ctx.fillText(subMeta, m + 44, y + altoHero - (esHistoria ? 86 : 68));

  if (conAnillo) {
    const cxA = m + aw - 44 - radioAnillo, cyA = y + altoHero / 2;
    dibujarAnillo(ctx, cxA, cyA, radioAnillo - 14, 24, d.avanceKcal, d.avanceKcal >= 0.9 && d.avanceKcal <= 1.1 ? COLORES.menta : COLORES.morado);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ponerFuente(ctx, 900, esHistoria ? 54 : 44, 'condensed');
    ctx.fillStyle = COLORES.tinta;
    ctx.fillText(`${Math.round(d.avanceKcal * 100)} %`, cxA, cyA);
  }
  ctx.restore();
  y += altoHero + (esHistoria ? 28 : 20);

  // Placa de macronutrientes con tubos morado, menta y coral
  const altoMacros = esHistoria ? 404 : 334;
  placaVidrio(ctx, fondo, m, y, aw, altoMacros, 42, 'clara');
  ctx.save();
  ctx.textBaseline = 'top';
  ponerFuente(ctx, 800, 30, 'normal');
  ctx.fillStyle = COLORES.tenue;
  ctx.fillText('Macronutrientes', m + 42, y + 32);

  const pasoMacro = esHistoria ? 104 : 84;
  let ym = y + 86;
  const totalGramos = Math.max(1, d.macros.reduce((s, x) => s + x.gramos, 0));
  for (const mac of d.macros) {
    ponerFuente(ctx, 700, 30, 'normal');
    ctx.fillStyle = COLORES.tinta;
    ctx.textAlign = 'left';
    ctx.fillText(mac.nombre, m + 42, ym);

    ponerFuente(ctx, 800, 30, 'condensed');
    ctx.fillStyle = mac.color === 'menta' ? COLORES.mentaTexto : mac.color === 'coral' ? '#b02d44' : COLORES.moradoTexto;
    ctx.textAlign = 'right';
    const cifra = mac.meta ? `${formatearNumero(mac.gramos, 0)} de ${formatearNumero(mac.meta, 0)} g` : `${formatearNumero(mac.gramos, 0)} g`;
    ctx.fillText(cifra, m + aw - 42, ym);

    const fraccion = mac.meta ? mac.gramos / mac.meta : mac.gramos / totalGramos;
    dibujarTubo(ctx, m + 42, ym + 44, aw - 84, 22, fraccion, mac.color);
    ym += pasoMacro;
  }
  ctx.restore();
  y += altoMacros + (esHistoria ? 28 : 20);

  // Resumen de comidas si queda espacio vertical suficiente
  const altoComidas = H - 118 - y;
  if (altoComidas >= 170 && d.comidas.length) {
    placaVidrio(ctx, fondo, m, y, aw, altoComidas, 38, 'densa');
    ctx.save();
    ctx.textBaseline = 'top';
    ponerFuente(ctx, 800, 28, 'normal');
    ctx.fillStyle = COLORES.tenue;
    ctx.fillText('Comidas del día', m + 40, y + 28);

    const altoFila = esHistoria ? 74 : 58;
    const { visibles, ocultas } = elegirFilas(d.comidas, altoComidas - 100, altoFila, 48);
    let yc = y + 76;
    visibles.forEach((c, idx) => {
      if (idx > 0) {
        ctx.strokeStyle = COLORES.linea;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(m + 40, yc - 10);
        ctx.lineTo(m + aw - 40, yc - 10);
        ctx.stroke();
      }
      ponerFuente(ctx, 800, 30, 'condensed');
      ctx.fillStyle = COLORES.moradoTexto;
      ctx.textAlign = 'right';
      const txtK = `${formatearNumero(c.kcal, 0)} kcal`;
      const wK = ctx.measureText(txtK).width;
      ctx.fillText(txtK, m + aw - 40, yc + 6);

      ctx.textAlign = 'left';
      ponerFuente(ctx, 700, 30, 'normal');
      ctx.fillStyle = COLORES.tinta;
      const nom = partirLineas(c.nombre, aw - 104 - wK, (t) => ctx.measureText(t).width, 1)[0] || '';
      ctx.fillText(nom, m + 40, yc + 6);
      yc += altoFila;
    });
    if (ocultas > 0) {
      ponerFuente(ctx, 700, 26, 'normal');
      ctx.fillStyle = COLORES.tenue;
      ctx.textAlign = 'left';
      ctx.fillText(`Y ${ocultas} ${ocultas === 1 ? 'comida más' : 'comidas más'}`, m + 40, yc + 4);
    }
    ctx.restore();
  }

  dibujarPie(ctx, W, H, modelo.autor);
}

/* ---------- Pintado principal del lienzo ---------- */

export function dibujarTarjeta(canvas, modelo) {
  if (!canvas || !modelo?.ok) throw new Error('No hay lienzo o datos válidos para dibujar la tarjeta.');
  const { ancho, alto } = modelo.dimensiones;
  canvas.width = ancho;
  canvas.height = alto;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Este navegador no pudo abrir el lienzo gráfico.');

  const colorDisco = modelo.tipo === 'rango' ? (modelo.datos.total?.color || COLORES.morado) : COLORES.morado;
  const fondo = crearFondoEscena(ancho, alto, modelo.tipo, colorDisco);
  ctx.drawImage(fondo, 0, 0);

  switch (modelo.tipo) {
    case 'sesion': componerSesion(ctx, fondo, modelo, ancho, alto); break;
    case 'rango': componerRango(ctx, fondo, modelo, ancho, alto); break;
    case 'anio': componerAnio(ctx, fondo, modelo, ancho, alto); break;
    case 'marca': componerMarca(ctx, fondo, modelo, ancho, alto); break;
    case 'escaneo': componerEscaneo(ctx, fondo, modelo, ancho, alto); break;
    case 'dia': componerDia(ctx, fondo, modelo, ancho, alto); break;
    default: throw new Error(`Tipo de tarjeta no soportado: ${modelo.tipo}`);
  }
}

/* ---------- Exportación resistente a archivo ---------- */

function lienzoABlob(canvas, tipo, calidad) {
  return new Promise((resolver, rechazar) => {
    try {
      canvas.toBlob((blob) => (blob ? resolver(blob) : rechazar(new Error(`No se generó el archivo ${tipo}.`))), tipo, calidad);
    } catch (e) {
      rechazar(e);
    }
  });
}

function dataUrlABlob(dataUrl, tipo) {
  const partes = dataUrl.split(',');
  const binario = atob(partes[1]);
  const bytes = new Uint8Array(binario.length);
  for (let i = 0; i < binario.length; i++) bytes[i] = binario.charCodeAt(i);
  return new Blob([bytes], { type: tipo });
}

async function exportarArchivo(canvas, nombreBase) {
  // Intenta primero PNG; si falla, cae a JPEG y por último a dataURL
  try {
    const png = await lienzoABlob(canvas, 'image/png');
    return new File([png], nombreBase, { type: 'image/png' });
  } catch {
    try {
      const jpg = await lienzoABlob(canvas, 'image/jpeg', 0.93);
      return new File([jpg], nombreBase.replace(/\.png$/i, '.jpg'), { type: 'image/jpeg' });
    } catch {
      const url = canvas.toDataURL('image/png');
      return new File([dataUrlABlob(url, 'image/png')], nombreBase, { type: 'image/png' });
    }
  }
}

/* ---------- Hoja e interacción ---------- */

const formatosLista = Object.values(FORMATOS);

// Espera a que el lienzo exista en el DOM (incluso cuando la hoja entra apilada sobre otra)
function esperarLienzo(ciclo, intentos = 30) {
  return new Promise((resolver) => {
    const revisar = (n) => {
      if (ui.tarjeta?.ciclo !== ciclo) return resolver(null);
      const el = $('#lienzo-tarjeta');
      if (el) return resolver(el);
      if (n <= 0) return resolver(null);
      requestAnimationFrame(() => revisar(n - 1));
    };
    revisar(intentos);
  });
}

async function prepararImagen() {
  const t = ui.tarjeta;
  if (!t || !t.modelo?.ok) return;
  const ciclo = ++t.ciclo;
  t.estado = 'cargando';
  t.motivoError = '';
  pintar();

  try {
    await cargarFuentes();
    const lienzo = await esperarLienzo(ciclo);
    if (!lienzo || ui.tarjeta?.ciclo !== ciclo) return;
    dibujarTarjeta(lienzo, t.modelo);
    t.estado = 'listo';
  } catch (e) {
    if (ui.tarjeta?.ciclo !== ciclo) return;
    t.estado = 'error';
    t.motivoError = e?.message || 'Falló el dibujo en el navegador.';
  }
  pintar();
}

function redibujarConGiro(sentido) {
  const t = ui.tarjeta;
  if (!t) return;
  t.modelo = construirTarjeta(S, t.x, { formato: t.formato, mostrarNombre: t.mostrarNombre });
  if (!t.modelo.ok) {
    t.estado = 'vacio';
    pintar();
    return;
  }
  voltear('#marco-tarjeta', () => {
    try {
      const lienzo = $('#lienzo-tarjeta');
      if (lienzo) {
        dibujarTarjeta(lienzo, t.modelo);
        t.estado = 'listo';
        t.motivoError = '';
      }
    } catch (e) {
      t.estado = 'error';
      t.motivoError = e?.message || 'Falló el dibujo al cambiar la vista.';
    }
    pintar();
  }, 'Y', sentido);
}

function contenidoHoja() {
  const t = ui.tarjeta;
  if (!t) return '';
  const m = t.modelo;

  if (!m?.ok) {
    return `<div class="tarjeta-vacia" data-k="vacio">
      <div class="nota" role="status">
        <strong>No se puede crear esta imagen</strong>
        <p>${esc(m?.motivo || 'Faltan datos para armar la tarjeta.')}</p>
        <p class="tenue">${esc(m?.sugerencia || 'Completa un registro y vuelve a intentar.')}</p>
      </div>
      <button class="boton claro toca" data-a="cerrar">Cerrar</button>
    </div>`;
  }

  const nombrePerfil = String(S.perfil?.nombre ?? '').trim();
  const indiceFormato = formatosLista.findIndex((f) => f.id === t.formato);
  const cargando = t.estado === 'cargando';
  const conError = t.estado === 'error';

  return `<figure class="tarjeta-figura" data-k="figura">
      <div id="marco-tarjeta" class="marco-tarjeta ${t.formato === 'publicacion' ? 'publicacion' : ''}" data-estado="${t.estado}">
        <div class="tarjeta-caja" data-fijo>
          <canvas id="lienzo-tarjeta" role="img" aria-labelledby="alt-tarjeta"></canvas>
        </div>
        <div class="tarjeta-capa" ${cargando ? '' : 'hidden'} role="status" aria-live="polite">
          <p>Preparando la imagen</p>
        </div>
      </div>
      <figcaption id="alt-tarjeta" class="oculto">${esc(m.textoAlt)}</figcaption>
    </figure>
    ${conError ? `<div class="tarjeta-error" data-k="error">
      <div class="nota" role="alert">
        <strong>No se pudo preparar la imagen</strong>
        <p>${esc(t.motivoError)}</p>
        <p class="tenue">Intenta dibujar otra vez o cambia entre Historia y Publicación.</p>
      </div>
      <button class="boton claro toca" data-a="reintentarTarjeta">Intentar otra vez</button>
    </div>` : ''}
    <div class="tarjeta-controles" data-k="controles">
      <div class="segmentos" style="--n:2;--i:${indiceFormato < 0 ? 0 : indiceFormato}" role="group" aria-label="Formato de la imagen">
        ${formatosLista.map((f) => `<button data-a="formatoTarjeta" data-x="${f.id}" aria-pressed="${t.formato === f.id}">${f.nombre}</button>`).join('')}
      </div>
      <label class="interruptor ${nombrePerfil ? '' : 'desactivado'}">
        <span>Mostrar mi nombre</span>
        <input type="checkbox" data-c="tarjetaNombre" ${t.mostrarNombre ? 'checked' : ''} ${nombrePerfil ? '' : 'disabled'}>
        <i></i>
      </label>
      ${nombrePerfil ? '' : '<p class="tarjeta-pista">Agrega tu nombre en Perfil y ajustes para mostrarlo en la imagen.</p>'}
      <button class="boton toca" data-a="entregarTarjeta" ${cargando || conError || t.compartiendo ? 'disabled' : ''}>${icono('compartir')}${t.compartiendo ? 'Preparando archivo' : 'Compartir imagen'}</button>
    </div>`;
}

function abrirTarjeta(x) {
  const modelo = construirTarjeta(S, x, { formato: 'historia', mostrarNombre: false });
  ui.tarjeta = {
    x,
    formato: 'historia',
    mostrarNombre: false,
    estado: modelo.ok ? 'cargando' : 'vacio',
    motivoError: '',
    compartiendo: false,
    modelo,
    ciclo: 0,
  };
  abrir(modelo.tituloHoja, contenidoHoja, {
    clase: 'hoja-tarjeta',
    alCerrar: () => { ui.tarjeta = null; },
  });
  if (modelo.ok) prepararImagen();
}

registrar({
  acciones: {
    compartir: (x) => abrirTarjeta(x),
    formatoTarjeta: (formato) => {
      const t = ui.tarjeta;
      if (!t || !FORMATOS[formato] || t.formato === formato) return;
      const sentido = formato === 'publicacion' ? 1 : -1;
      t.formato = formato;
      redibujarConGiro(sentido);
    },
    reintentarTarjeta: () => prepararImagen(),
    entregarTarjeta: async () => {
      const t = ui.tarjeta;
      const lienzo = $('#lienzo-tarjeta');
      if (!t || !t.modelo?.ok || !lienzo || t.estado !== 'listo' || t.compartiendo) return;
      t.compartiendo = true;
      pintar();
      try {
        const archivo = await exportarArchivo(lienzo, t.modelo.nombreArchivo);
        const ok = await entregar(archivo, t.modelo.tituloCompartir);
        if (ok) avisar('Imagen lista para compartir.');
      } catch (e) {
        avisar(`No se pudo compartir la imagen: ${e?.message || 'error del navegador'}. Intenta de nuevo.`);
      } finally {
        if (ui.tarjeta) {
          ui.tarjeta.compartiendo = false;
          pintar();
        }
      }
    },
  },
  cambios: {
    tarjetaNombre: (activo) => {
      const t = ui.tarjeta;
      if (!t) return;
      t.mostrarNombre = Boolean(activo);
      redibujarConGiro(t.mostrarNombre ? 1 : -1);
    },
  },
});
