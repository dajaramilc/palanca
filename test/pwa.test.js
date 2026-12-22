import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import path from 'node:path';
import { listarArchivos, calcularVersion, MARCA_INICIO, MARCA_FIN } from '../scripts/cache.mjs';

const RAIZ = new URL('..', import.meta.url).pathname;
const PUBLIC = path.join(RAIZ, 'public');
const RUTA_SW = path.join(PUBLIC, 'sw.js');
const RUTA_MANIFEST = path.join(PUBLIC, 'manifest.webmanifest');
const RUTA_HEADERS = path.join(PUBLIC, '_headers');

// Lee el encabezado PNG (firma + IHDR) y devuelve ancho, alto, tipo de color y si tiene chunk tRNS.
function leerInfoPng(ruta) {
  const buf = readFileSync(ruta);
  const firma = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  assert.ok(buf.subarray(0, 8).equals(firma), `${ruta} no es un PNG válido`);
  assert.equal(buf.subarray(12, 16).toString('ascii'), 'IHDR', `${ruta} sin IHDR`);
  const ancho = buf.readUInt32BE(16);
  const alto = buf.readUInt32BE(20);
  const profundidad = buf[24];
  const color = buf[25];
  const tieneTrns = buf.includes(Buffer.from('tRNS', 'ascii'));
  return { buf, ancho, alto, profundidad, color, tieneTrns };
}

// Verifica que un PNG RGBA de 8 bits no tenga píxeles con transparencia.
function tienePixelesTransparentes(info) {
  if (info.color === 0 || info.color === 2 || info.color === 3) return info.tieneTrns;
  if (info.color !== 6 || info.profundidad !== 8) return false;
  const chunks = [];
  let pos = 8;
  while (pos < info.buf.length) {
    const largo = info.buf.readUInt32BE(pos);
    const tipo = info.buf.subarray(pos + 4, pos + 8).toString('ascii');
    if (tipo === 'IDAT') chunks.push(info.buf.subarray(pos + 8, pos + 8 + largo));
    pos += 12 + largo;
  }
  const crudo = inflateSync(Buffer.concat(chunks));
  const bpp = 4;
  const filaBytes = info.ancho * bpp;
  const anterior = Buffer.alloc(filaBytes);
  const actual = Buffer.alloc(filaBytes);
  let offset = 0;
  for (let y = 0; y < info.alto; y++) {
    const filtro = crudo[offset++];
    for (let x = 0; x < filaBytes; x++) {
      const val = crudo[offset++];
      const izq = x >= bpp ? actual[x - bpp] : 0;
      const arr = anterior[x];
      const diag = x >= bpp ? anterior[x - bpp] : 0;
      let p = val;
      if (filtro === 1) p = (val + izq) & 255;
      else if (filtro === 2) p = (val + arr) & 255;
      else if (filtro === 3) p = (val + ((izq + arr) >> 1)) & 255;
      else if (filtro === 4) {
        const pred = izq + arr - diag;
        const pa = Math.abs(pred - izq);
        const pb = Math.abs(pred - arr);
        const pc = Math.abs(pred - diag);
        p = (val + (pa <= pb && pa <= pc ? izq : pb <= pc ? arr : diag)) & 255;
      }
      actual[x] = p;
      if (x % 4 === 3 && p < 255) return true;
    }
    actual.copy(anterior);
  }
  return false;
}

// Extrae VERSION y ARCHIVOS del bloque generado en public/sw.js.
function leerBloqueSw() {
  const texto = readFileSync(RUTA_SW, 'utf8');
  const ini = texto.indexOf(MARCA_INICIO);
  const fin = texto.indexOf(MARCA_FIN);
  assert.ok(ini !== -1 && fin !== -1 && fin > ini, 'Faltan marcas en public/sw.js; corre node scripts/cache.mjs');
  const bloque = texto.slice(ini, fin + MARCA_FIN.length);
  const matchVersion = bloque.match(/const VERSION = '([^']+)';/);
  const matchArchivos = bloque.match(/const ARCHIVOS = \[([\s\S]*?)\];/);
  assert.ok(matchVersion && matchArchivos, 'No se pudo leer VERSION o ARCHIVOS; corre node scripts/cache.mjs');
  const archivos = [...matchArchivos[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  return { texto, version: matchVersion[1], archivos };
}

test('sw.js: ARCHIVOS y VERSION coinciden con public/ y cada archivo existe', () => {
  const { version, archivos } = leerBloqueSw();
  const esperados = listarArchivos(PUBLIC);
  const versionEsperada = calcularVersion(esperados, PUBLIC);

  assert.deepEqual(
    archivos,
    esperados,
    'ARCHIVOS en public/sw.js está desactualizado: corre node scripts/cache.mjs',
  );
  assert.equal(
    version,
    versionEsperada,
    'VERSION en public/sw.js está desactualizado: corre node scripts/cache.mjs',
  );
  for (const rel of archivos) {
    assert.ok(rel.startsWith('./'), `Ruta debe ser relativa: ${rel}`);
    assert.ok(!rel.startsWith('./vision/'), `vision/ no debe precargarse: ${rel}`);
    assert.ok(!rel.startsWith('./arranque/'), `arranque/ no debe precargarse: ${rel}`);
    assert.notEqual(rel, './sw.js', 'sw.js no debe precargarse');
    assert.notEqual(rel, './_headers', '_headers no debe precargarse');
    assert.ok(existsSync(path.join(PUBLIC, rel.slice(2))), `Falta el archivo ${rel}`);
  }
});

test('manifiesto válido, iconos con tamaño real PNG y sin colores ámbar ni amarillo', () => {
  const crudo = readFileSync(RUTA_MANIFEST, 'utf8');
  const manifest = JSON.parse(crudo);

  assert.equal(manifest.name, 'Palanca');
  assert.equal(manifest.short_name, 'Palanca');
  assert.equal(manifest.lang, 'es');
  assert.equal(manifest.id, './');
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.scope, './');
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.orientation, 'portrait');
  assert.equal(manifest.background_color, '#e8e8f1');
  assert.equal(manifest.theme_color, '#e8e8f1');
  assert.deepEqual(manifest.categories, ['health', 'fitness', 'lifestyle']);
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 3);
  assert.ok(Array.isArray(manifest.shortcuts) && manifest.shortcuts.length === 3);
  assert.deepEqual(
    manifest.shortcuts.map((s) => s.url),
    ['./?ir=entreno', './?ir=comida', './?ir=progreso'],
  );

  for (const icono of manifest.icons) {
    const rutaIcono = path.join(PUBLIC, icono.src);
    assert.ok(existsSync(rutaIcono), `Falta icono ${icono.src}`);
    const [w, h] = icono.sizes.split('x').map(Number);
    const info = leerInfoPng(rutaIcono);
    assert.equal(info.ancho, w, `${icono.src}: ancho real distinto`);
    assert.equal(info.alto, h, `${icono.src}: alto real distinto`);
  }

  // 180.png para iPhone sin transparencia
  const info180 = leerInfoPng(path.join(PUBLIC, 'iconos/180.png'));
  assert.equal(info180.ancho, 180);
  assert.equal(info180.alto, 180);
  assert.equal(tienePixelesTransparentes(info180), false, 'public/iconos/180.png no debe tener transparencia');

  // Pantallas de arranque esperadas y menores a 60 KB
  const esperadas = [
    [750, 1334], [828, 1792], [1125, 2436], [1242, 2688], [1170, 2532],
    [1284, 2778], [1179, 2556], [1290, 2796], [1206, 2622], [1320, 2868], [1260, 2736],
  ];
  for (const [w, h] of esperadas) {
    const ruta = path.join(PUBLIC, 'arranque', `${w}x${h}.png`);
    assert.ok(existsSync(ruta), `Falta arranque ${w}x${h}.png`);
    const info = leerInfoPng(ruta);
    assert.equal(info.ancho, w, `${w}x${h}.png ancho incorrecto`);
    assert.equal(info.alto, h, `${w}x${h}.png alto incorrecto`);
    const bytes = statSync(ruta).size;
    assert.ok(bytes < 60 * 1024, `${w}x${h}.png pesa ${(bytes / 1024).toFixed(1)} KB (>= 60 KB)`);
  }

  // Ningún color amarillo ni ámbar en manifiesto ni en SVG de public/iconos/
  const esAmarilloOAmbar = (texto) => {
    if (/\b(?:yellow|amber|gold|orange)\b/i.test(texto)) return true;
    const hexes = texto.match(/#[0-9a-f]{3,6}\b/gi) || [];
    for (const h of hexes) {
      let c = h.slice(1);
      if (c.length === 3) c = c.split('').map((x) => x + x).join('');
      if (c.length !== 6) continue;
      const r = parseInt(c.slice(0, 2), 16) / 255;
      const g = parseInt(c.slice(2, 4), 16) / 255;
      const b = parseInt(c.slice(4, 6), 16) / 255;
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const d = max - min;
      if (d < 0.15) continue;
      let tono = 0;
      if (max === r) tono = ((g - b) / d + (g < b ? 6 : 0)) * 60;
      else if (max === g) tono = ((b - r) / d + 2) * 60;
      else tono = ((r - g) / d + 4) * 60;
      if (tono >= 25 && tono <= 70) return h;
    }
    return false;
  };
  assert.equal(esAmarilloOAmbar(crudo), false, 'El manifiesto contiene un color amarillo o ámbar');
  const svgs = readdirSync(path.join(PUBLIC, 'iconos')).filter((n) => n.endsWith('.svg'));
  assert.ok(svgs.length >= 1, 'Falta public/iconos/icono.svg');
  for (const nombre of svgs) {
    const svg = readFileSync(path.join(PUBLIC, 'iconos', nombre), 'utf8');
    const hallazgo = esAmarilloOAmbar(svg);
    assert.equal(hallazgo, false, `${nombre} contiene un color amarillo o ámbar: ${hallazgo}`);
  }
});

test('_headers incluye CSP, cabeceras de seguridad y políticas de caché', () => {
  const headers = readFileSync(RUTA_HEADERS, 'utf8');
  assert.match(headers, /default-src 'self'/);
  assert.match(headers, /script-src 'self' 'wasm-unsafe-eval'/);
  assert.match(headers, /connect-src 'self' https:\/\/world\.openfoodfacts\.org/);
  assert.match(headers, /X-Content-Type-Options:\s*nosniff/);
  assert.match(headers, /Referrer-Policy:\s*same-origin/);
  assert.match(headers, /Permissions-Policy:\s*camera=\(self\), microphone=\(self\), screen-wake-lock=\(self\), geolocation=\(\)/);
  assert.match(headers, /\/sw\.js[\s\S]*no-cache/);
  assert.match(headers, /\/index\.html[\s\S]*no-cache/);
  assert.match(headers, /\/vision\/\*[\s\S]*max-age=2592000/);
  assert.match(headers, /\/iconos\/\*[\s\S]*max-age=2592000/);
});

// Entorno simulado para ejecutar public/sw.js en subcarpeta /palanca/
function crearEntornoSw(scope = 'https://ejemplo.test/palanca/') {
  const listeners = new Map();
  const almacen = new Map();
  const llamadasFetch = [];
  let skipWaitingLlamado = 0;
  let claimLlamado = 0;

  const claveDe = (req) => {
    const crudo = typeof req === 'string' ? req : req instanceof URL ? req.href : req.url;
    return new URL(crudo, scope).href;
  };

  const abrirCache = (nombre) => {
    if (!almacen.has(nombre)) almacen.set(nombre, new Map());
    const mapa = almacen.get(nombre);
    return {
      async put(req, res) { mapa.set(claveDe(req), res); },
      async match(req, op = {}) {
        const u = new URL(claveDe(req));
        if (op.ignoreSearch) {
          u.search = '';
          for (const [k, v] of mapa) {
            const ku = new URL(k);
            ku.search = '';
            if (ku.href === u.href) return v;
          }
          return undefined;
        }
        return mapa.get(u.href);
      },
    };
  };

  const caches = {
    async open(nombre) { return abrirCache(nombre); },
    async keys() { return [...almacen.keys()]; },
    async delete(nombre) { return almacen.delete(nombre); },
  };

  const fetch = async (req) => {
    const u = claveDe(req);
    llamadasFetch.push(u);
    return new Response(`cuerpo:${u}`, { status: 200, headers: { 'content-type': 'text/plain' } });
  };

  const self = {
    registration: { scope },
    clients: { async claim() { claimLlamado++; } },
    skipWaiting() { skipWaitingLlamado++; },
    addEventListener(tipo, fn) { listeners.set(tipo, fn); },
  };

  const contexto = vm.createContext({ self, caches, fetch, URL, Request, Response });
  vm.runInContext(readFileSync(RUTA_SW, 'utf8'), contexto, { filename: 'public/sw.js' });

  const dispararWait = async (tipo, extra = {}) => {
    const pendientes = [];
    listeners.get(tipo)({ ...extra, waitUntil: (p) => pendientes.push(p) });
    await Promise.all(pendientes);
  };

  const dispararFetch = async (url, { method = 'GET', mode = 'cors' } = {}) => {
    let promesa = null;
    listeners.get('fetch')({
      request: { url, method, mode },
      respondWith: (p) => { promesa = p; },
    });
    return { interceptado: promesa !== null, respuesta: promesa ? await promesa : null };
  };

  return {
    almacen,
    llamadasFetch,
    dispararWait,
    dispararFetch,
    dispararMensaje: (data) => listeners.get('message')({ data }),
    skipWaitingLlamado: () => skipWaitingLlamado,
    claimLlamado: () => claimLlamado,
  };
}

test('sw.js simulado: install, saltar, activate y reglas de fetch en subcarpeta', async () => {
  const { version, archivos } = leerBloqueSw();
  const nombreCache = `palanca-${version}`;
  const env = crearEntornoSw('https://ejemplo.test/palanca/');

  // install precarga todo sin skipWaiting automático
  await env.dispararWait('install');
  assert.equal(env.skipWaitingLlamado(), 0);
  const cacheApp = env.almacen.get(nombreCache);
  assert.ok(cacheApp, 'Debe crear caché con versión');
  assert.equal(cacheApp.size, archivos.length);

  // mensaje saltar activa skipWaiting
  env.dispararMensaje('saltar');
  assert.equal(env.skipWaitingLlamado(), 1);

  // activate borra cachés viejas y conserva la actual y palanca-vision-1
  env.almacen.set('palanca-vieja', new Map());
  env.almacen.set('palanca-vision-1', new Map([['https://ejemplo.test/palanca/vision/modelo.bin', new Response('modelo')]]));
  await env.dispararWait('activate');
  assert.equal(env.almacen.has('palanca-vieja'), false);
  assert.equal(env.almacen.has(nombreCache), true);
  assert.equal(env.almacen.has('palanca-vision-1'), true);
  assert.equal(env.claimLlamado(), 1);

  // /api/, otros orígenes, fuera de alcance y POST no se interceptan
  assert.equal((await env.dispararFetch('https://ejemplo.test/palanca/api/coach')).interceptado, false);
  assert.equal((await env.dispararFetch('https://world.openfoodfacts.org/api/v2/product/1')).interceptado, false);
  assert.equal((await env.dispararFetch('https://ejemplo.test/otra-app/app.js')).interceptado, false);
  assert.equal((await env.dispararFetch('https://ejemplo.test/palanca/app.js', { method: 'POST' })).interceptado, false);

  // navegación responde index.html desde caché (guardado desde base para evitar redirecciones)
  const antesNav = env.llamadasFetch.length;
  const nav = await env.dispararFetch('https://ejemplo.test/palanca/?ir=entreno', { mode: 'navigate' });
  assert.equal(nav.interceptado, true);
  assert.equal(await nav.respuesta.text(), 'cuerpo:https://ejemplo.test/palanca/');
  assert.equal(env.llamadasFetch.length, antesNav);

  // archivo de la app responde primero caché
  const app = await env.dispararFetch('https://ejemplo.test/palanca/app.js?v=1');
  assert.equal(app.interceptado, true);
  assert.equal(await app.respuesta.text(), 'cuerpo:https://ejemplo.test/palanca/app.js');
  assert.equal(env.llamadasFetch.length, antesNav);

  // vision/ se guarda al usarse en caché aparte palanca-vision-1
  const v1 = await env.dispararFetch('https://ejemplo.test/palanca/vision/nuevo.wasm');
  assert.equal(v1.interceptado, true);
  assert.equal(await v1.respuesta.text(), 'cuerpo:https://ejemplo.test/palanca/vision/nuevo.wasm');
  assert.equal(env.llamadasFetch.length, antesNav + 1);
  assert.equal(env.almacen.get('palanca-vision-1').has('https://ejemplo.test/palanca/vision/nuevo.wasm'), true);
  // Segunda lectura de vision/ sale de caché
  const v2 = await env.dispararFetch('https://ejemplo.test/palanca/vision/nuevo.wasm');
  assert.equal(await v2.respuesta.text(), 'cuerpo:https://ejemplo.test/palanca/vision/nuevo.wasm');
  assert.equal(env.llamadasFetch.length, antesNav + 1);
});
