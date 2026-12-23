// Dibuja el icono SVG de Palanca y exporta iconos PNG y pantallas de arranque de iPhone con Chrome.
import { writeFileSync, mkdirSync, statSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { chromium } from 'playwright-core';

const raiz = new URL('..', import.meta.url).pathname;
const dirIconos = `${raiz}public/iconos/`;
const dirArranque = `${raiz}public/arranque/`;

// Pantallas de arranque de iPhone en píxeles físicos (ancho x alto)
const ARRANQUES = [
  [750, 1334],
  [828, 1792],
  [1125, 2436],
  [1242, 2688],
  [1170, 2532],
  [1284, 2778],
  [1179, 2556],
  [1290, 2796],
  [1206, 2622],
  [1320, 2868],
  [1260, 2736],
];

// Genera el SVG del icono: disco morado casi de frente, barra de acero diagonal y pivote oscuro.
function crearSvg({ escala = 1, prefijo = 'i', conFondo = true } = {}) {
  const cx = 294;
  const cy = 224;
  // Capas densas del canto para lograr un borde 3D liso sin franjas visibles
  const pasos = 28;
  const canto = Array.from({ length: pasos }, (_, idx) => {
    const paso = pasos - idx;
    const dx = ((paso * 26) / pasos).toFixed(2);
    const dy = ((paso * 14) / pasos).toFixed(2);
    return `<ellipse cx="${cx}" cy="${cy}" rx="124" ry="134" transform="translate(${dx} ${dy})" fill="url(#${prefijo}-canto)"/>`;
  }).join('');

  // Relieve del centro blanco
  const cantoCentro = `<ellipse cx="${cx}" cy="${cy}" rx="58" ry="63" transform="translate(3 2)" fill="#b9b6ce"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <radialGradient id="${prefijo}-lila" cx="94%" cy="6%" r="74%">
      <stop offset="0" stop-color="#e0d0ff"/>
      <stop offset="1" stop-color="#e0d0ff" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="${prefijo}-menta" cx="6%" cy="94%" r="70%">
      <stop offset="0" stop-color="#b3e8dd"/>
      <stop offset="1" stop-color="#b3e8dd" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="${prefijo}-canto" x1="0.1" y1="0" x2="0.8" y2="1">
      <stop offset="0" stop-color="#5d25c7"/>
      <stop offset="0.35" stop-color="#3a118e"/>
      <stop offset="1" stop-color="#270866"/>
    </linearGradient>
    <linearGradient id="${prefijo}-disco" x1="0.1" y1="0.06" x2="0.88" y2="0.94">
      <stop offset="0" stop-color="#a27af4"/>
      <stop offset="0.36" stop-color="#6b2fd9"/>
      <stop offset="1" stop-color="#4315a0"/>
    </linearGradient>
    <linearGradient id="${prefijo}-luz" x1="0.14" y1="0" x2="0.86" y2="1">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.48"/>
      <stop offset="0.34" stop-color="#ffffff" stop-opacity="0.1"/>
      <stop offset="0.54" stop-color="#ffffff" stop-opacity="0"/>
      <stop offset="1" stop-color="#1b1636" stop-opacity="0.34"/>
    </linearGradient>
    <radialGradient id="${prefijo}-centro" cx="0.35" cy="0.3" r="0.72">
      <stop offset="0" stop-color="#ffffff"/>
      <stop offset="0.62" stop-color="#f1f0f7"/>
      <stop offset="1" stop-color="#d5d3e6"/>
    </radialGradient>
    <linearGradient id="${prefijo}-acero" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#a4abc0"/>
      <stop offset="0.2" stop-color="#fdfdff"/>
      <stop offset="0.4" stop-color="#dfe2ec"/>
      <stop offset="0.66" stop-color="#9ca3ba"/>
      <stop offset="0.88" stop-color="#656b84"/>
      <stop offset="1" stop-color="#8b92a8"/>
    </linearGradient>
    <linearGradient id="${prefijo}-pivote" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#312859"/>
      <stop offset="0.45" stop-color="#1b1636"/>
      <stop offset="1" stop-color="#120e26"/>
    </linearGradient>
    <radialGradient id="${prefijo}-sombra" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="#1b1636" stop-opacity="0.24"/>
      <stop offset="1" stop-color="#1b1636" stop-opacity="0"/>
    </radialGradient>
    <clipPath id="${prefijo}-barra-dentro">
      <rect x="-260" y="-120" width="268" height="240"/>
    </clipPath>
  </defs>

  <rect width="512" height="512" fill="#e8e8f1"/>
  ${conFondo ? `<rect width="512" height="512" fill="url(#${prefijo}-lila)"/><rect width="512" height="512" fill="url(#${prefijo}-menta)"/>` : ''}

  <g transform="translate(256 256) scale(${escala}) translate(-266 -256)">
    <ellipse cx="300" cy="408" rx="134" ry="22" fill="url(#${prefijo}-sombra)"/>
    <ellipse cx="148" cy="426" rx="84" ry="17" fill="url(#${prefijo}-sombra)"/>

    <g transform="translate(${cx} ${cy}) rotate(-25)">
      <rect x="74" y="-16.5" width="108" height="33" rx="11" fill="url(#${prefijo}-acero)"/>
      <rect x="74" y="-16.5" width="108" height="33" rx="11" fill="none" stroke="#1b1636" stroke-opacity="0.2" stroke-width="2.5"/>
    </g>

    ${canto}
    <ellipse cx="${cx}" cy="${cy}" rx="124" ry="134" fill="url(#${prefijo}-disco)"/>
    <ellipse cx="${cx}" cy="${cy}" rx="108" ry="117" fill="none" stroke="#3a118e" stroke-opacity="0.46" stroke-width="5"/>
    <ellipse cx="${cx}" cy="${cy}" rx="103" ry="112" fill="none" stroke="#a27af4" stroke-opacity="0.58" stroke-width="2.5"/>
    <ellipse cx="${cx}" cy="${cy}" rx="124" ry="134" fill="url(#${prefijo}-luz)"/>

    ${cantoCentro}
    <ellipse cx="${cx}" cy="${cy}" rx="57" ry="62" fill="url(#${prefijo}-centro)" stroke="#c7c5da" stroke-width="3"/>
    <ellipse cx="${cx}" cy="${cy}" rx="28" ry="30" fill="#1b1636"/>
    <ellipse cx="${cx}" cy="${cy}" rx="22" ry="24" transform="translate(3 -2)" fill="#100b22"/>
    <ellipse cx="${cx}" cy="${cy}" rx="28" ry="30" fill="none" stroke="#3f3763" stroke-width="2.5"/>

    <g transform="translate(${cx} ${cy}) rotate(-25)">
      <g clip-path="url(#${prefijo}-barra-dentro)">
        <rect x="-224" y="-16.5" width="246" height="33" rx="13" fill="url(#${prefijo}-acero)"/>
        <rect x="-224" y="-16.5" width="246" height="33" rx="13" fill="none" stroke="#1b1636" stroke-opacity="0.2" stroke-width="2.5"/>
        <ellipse cx="-214" cy="0" rx="6.5" ry="13" fill="#cdd2e0" opacity="0.8"/>
      </g>
      <ellipse cx="8" cy="0" rx="5.5" ry="16.2" fill="#4f566d" opacity="0.5"/>
      <ellipse cx="8" cy="0" rx="5.5" ry="16.2" fill="none" stroke="#1b1636" stroke-opacity="0.35" stroke-width="1.5"/>
    </g>

    <path d="M148 308 L216 420 L80 420 Z" fill="url(#${prefijo}-pivote)" stroke="url(#${prefijo}-pivote)" stroke-width="14" stroke-linejoin="round"/>
    <path d="M148 313 L85 415" stroke="#a27af4" stroke-opacity="0.28" stroke-width="4" stroke-linecap="round"/>
  </g>
</svg>`;
}

// Reemplaza la compresión de PNG RGB/RGBA a PNG indexado (8 bits) para dejar cada arranque bien por debajo de 60 KB.
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunkPng(tipo, datos) {
  const largo = Buffer.alloc(4);
  largo.writeUInt32BE(datos.length, 0);
  const cuerpo = Buffer.concat([Buffer.from(tipo, 'ascii'), datos]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(cuerpo), 0);
  return Buffer.concat([largo, cuerpo, crc]);
}

// Cuantiza con corte por mediana a 256 colores (el fondo #e8e8f1 queda exacto en el índice 0)
// y solo procesa el cuadro del icono, así cada pantalla de arranque queda nítida y bajo 60 KB.
function codificarPngIndexado(ancho, alto, rgba, caja, [fR, fG, fB]) {
  const { x0, y0, x1, y1 } = caja;

  // Cuenta frecuencias solo dentro del icono para dedicar los 255 tonos restantes al dibujo
  const conteos = new Map();
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const p = (y * ancho + x) * 4;
      const r = rgba[p];
      const g = rgba[p + 1];
      const b = rgba[p + 2];
      if (r === fR && g === fG && b === fB) continue;
      const clave = (r << 16) | (g << 8) | b;
      conteos.set(clave, (conteos.get(clave) || 0) + 1);
    }
  }

  const entradaInicial = [];
  for (const [clave, peso] of conteos) {
    entradaInicial.push([(clave >> 16) & 255, (clave >> 8) & 255, clave & 255, peso]);
  }

  const rango = (lista) => {
    let minR = 255, maxR = 0, minG = 255, maxG = 0, minB = 255, maxB = 0;
    for (const [r, g, b] of lista) {
      if (r < minR) minR = r; if (r > maxR) maxR = r;
      if (g < minG) minG = g; if (g > maxG) maxG = g;
      if (b < minB) minB = b; if (b > maxB) maxB = b;
    }
    const dR = maxR - minR, dG = maxG - minG, dB = maxB - minB;
    const canal = dR >= dG && dR >= dB ? 0 : dG >= dB ? 1 : 2;
    return { canal, mayor: Math.max(dR, dG, dB) };
  };

  const cubetas = entradaInicial.length ? [entradaInicial] : [];
  while (cubetas.length < 255 && cubetas.length > 0) {
    let mejorIdx = -1;
    let mejorSpread = 0;
    let mejorCanal = 0;
    for (let i = 0; i < cubetas.length; i++) {
      if (cubetas[i].length < 2) continue;
      const info = rango(cubetas[i]);
      if (info.mayor > mejorSpread) {
        mejorSpread = info.mayor;
        mejorIdx = i;
        mejorCanal = info.canal;
      }
    }
    if (mejorIdx === -1 || mejorSpread === 0) break;
    const cubeta = cubetas.splice(mejorIdx, 1)[0];
    cubeta.sort((a, b) => a[mejorCanal] - b[mejorCanal]);
    let total = 0;
    for (const item of cubeta) total += item[3];
    let acum = 0;
    let corte = 1;
    for (let i = 0; i < cubeta.length - 1; i++) {
      acum += cubeta[i][3];
      if (acum >= total / 2) { corte = i + 1; break; }
    }
    cubetas.push(cubeta.slice(0, corte), cubeta.slice(corte));
  }

  const paleta = [[fR, fG, fB]];
  for (const cubeta of cubetas) {
    let sR = 0, sG = 0, sB = 0, sW = 0;
    for (const [r, g, b, w] of cubeta) { sR += r * w; sG += g * w; sB += b * w; sW += w; }
    paleta.push([Math.round(sR / sW), Math.round(sG / sW), Math.round(sB / sW)]);
  }

  const plte = Buffer.alloc(paleta.length * 3);
  for (let i = 0; i < paleta.length; i++) {
    plte[i * 3] = paleta[i][0];
    plte[i * 3 + 1] = paleta[i][1];
    plte[i * 3 + 2] = paleta[i][2];
  }

  const cacheColor = new Map();
  const buscarIndice = (r, g, b) => {
    if (r === fR && g === fG && b === fB) return 0;
    const clave = (r << 16) | (g << 8) | b;
    const previo = cacheColor.get(clave);
    if (previo !== undefined) return previo;
    let mejor = 0;
    let minD = Infinity;
    for (let i = 0; i < paleta.length; i++) {
      const dr = r - paleta[i][0];
      const dg = g - paleta[i][1];
      const db = b - paleta[i][2];
      const d = dr * dr + dg * dg + db * db;
      if (d < minD) { minD = d; mejor = i; }
    }
    cacheColor.set(clave, mejor);
    return mejor;
  };

  // El índice 0 llena todo el fondo; solo asignamos índices dentro de la caja del icono
  const crudo = Buffer.alloc((ancho + 1) * alto);
  for (let y = y0; y < y1; y++) {
    const inicioFila = y * (ancho + 1);
    for (let x = x0; x < x1; x++) {
      const p = (y * ancho + x) * 4;
      crudo[inicioFila + 1 + x] = buscarIndice(rgba[p], rgba[p + 1], rgba[p + 2]);
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(ancho, 0);
  ihdr.writeUInt32BE(alto, 4);
  ihdr[8] = 8;
  ihdr[9] = 3;
  const firma = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const idat = deflateSync(crudo, { level: 9 });
  return Buffer.concat([firma, chunkPng('IHDR', ihdr), chunkPng('PLTE', plte), chunkPng('IDAT', idat), chunkPng('IEND', Buffer.alloc(0))]);
}

mkdirSync(dirIconos, { recursive: true });
mkdirSync(dirArranque, { recursive: true });

const svgBase = crearSvg({ escala: 1, prefijo: 'i', conFondo: true });
const svgMascara = crearSvg({ escala: 0.78, prefijo: 'm', conFondo: true });
writeFileSync(`${dirIconos}icono.svg`, svgBase);

const rutaChrome = process.env.CHROMIUM;
if (!rutaChrome) {
  throw new Error('Falta la variable de entorno CHROMIUM con la ruta a Chrome.');
}

const navegador = await chromium.launch({ executablePath: rutaChrome });
try {
  // Iconos principales (180 sin transparencia para iPhone, 192 y 512)
  for (const [nombre, tam, svg] of [
    ['180.png', 180, svgBase],
    ['192.png', 192, svgBase],
    ['512.png', 512, svgBase],
    ['512-mascara.png', 512, svgMascara],
  ]) {
    const pagina = await navegador.newPage({ viewport: { width: tam, height: tam }, deviceScaleFactor: 1 });
    await pagina.setContent(`<!doctype html><html><head><style>*{margin:0;padding:0}html,body{width:100%;height:100%;background:#e8e8f1;overflow:hidden}svg{display:block;width:100vw;height:100vh}</style></head><body>${svg}</body></html>`);
    await pagina.screenshot({ path: `${dirIconos}${nombre}`, omitBackground: false });
    await pagina.close();
  }

  // Pantallas de arranque para iPhone: fondo #e8e8f1 con icono de 128 pt al centro (< 60 KB)
  const svgUrl = `data:image/svg+xml;base64,${Buffer.from(svgBase).toString('base64')}`;
  const paginaArranque = await navegador.newPage({ viewport: { width: 1320, height: 2868 }, deviceScaleFactor: 1 });
  await paginaArranque.setContent('<!doctype html><html><body style="margin:0"></body></html>');

  // De día y de noche: iOS elige según el modo del teléfono
  for (const [ancho, alto, fondo, fin] of ARRANQUES.flatMap(([w, h]) => [[w, h, [0xe8, 0xe8, 0xf1], ''], [w, h, [0x14, 0x10, 0x2a], '-oscuro']])) {
    const dpr = ancho < 1000 ? 2 : 3;
    const tamIcono = 128 * dpr;
    const radio = Math.round(tamIcono * 0.225);

    const base64Rgba = await paginaArranque.evaluate(async ({ ancho, alto, tamIcono, radio, svgUrl, fondo }) => {
      const lienzo = document.createElement('canvas');
      lienzo.width = ancho;
      lienzo.height = alto;
      const ctx = lienzo.getContext('2d');
      ctx.fillStyle = `rgb(${fondo.join(' ')})`;
      ctx.fillRect(0, 0, ancho, alto);

      const img = new Image();
      await new Promise((ok, mal) => { img.onload = ok; img.onerror = mal; img.src = svgUrl; });

      const x = Math.round((ancho - tamIcono) / 2);
      const y = Math.round((alto - tamIcono) / 2);
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x, y, tamIcono, tamIcono, radio);
      ctx.clip();
      ctx.drawImage(img, x, y, tamIcono, tamIcono);
      ctx.restore();

      // Borde sutil para despegar la esquinita clara del fondo #e8e8f1
      ctx.beginPath();
      ctx.roundRect(x, y, tamIcono, tamIcono, radio);
      ctx.strokeStyle = 'rgba(27,22,54,0.08)';
      ctx.lineWidth = dprLine(tamIcono);
      ctx.stroke();

      function dprLine(t) { return t > 300 ? 2 : 1.5; }

      const pix = ctx.getImageData(0, 0, ancho, alto).data;
      const bytes = new Uint8Array(pix.buffer);
      let bin = '';
      const tramo = 0x8000;
      for (let i = 0; i < bytes.length; i += tramo) {
        bin += String.fromCharCode(...bytes.subarray(i, i + tramo));
      }
      return btoa(bin);
    }, { ancho, alto, tamIcono, radio, svgUrl, fondo });

    const rgba = Buffer.from(base64Rgba, 'base64');
    const x0 = Math.max(0, Math.round((ancho - tamIcono) / 2) - 4);
    const y0 = Math.max(0, Math.round((alto - tamIcono) / 2) - 4);
    const x1 = Math.min(ancho, x0 + tamIcono + 8);
    const y1 = Math.min(alto, y0 + tamIcono + 8);
    const png = codificarPngIndexado(ancho, alto, rgba, { x0, y0, x1, y1 }, fondo);
    const salida = `${dirArranque}${ancho}x${alto}${fin}.png`;
    writeFileSync(salida, png);
    const bytes = statSync(salida).size;
    console.log(`${ancho}x${alto}${fin}.png ${(bytes / 1024).toFixed(1)} KB`);
  }
  await paginaArranque.close();
} finally {
  await navegador.close();
}
