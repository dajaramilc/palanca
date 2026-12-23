// Banco de pruebas: abre la app de public/ como en un iPhone, con datos de ejemplo, y corre los pasos de un archivo.
// Uso: CHROMIUM=/ruta/a/chrome node scripts/banco.mjs pasos.mjs carpeta-de-capturas
// pasos.mjs: export default async ({ p, foto, espera, abrir, ir, semilla, fallas }) => { await abrir(); await foto('hoy'); }
// Variables: ANCHO, ALTO, DPR, QUIETO=1 (reducir movimiento), GPU=1 (tarjeta gráfica: el vidrio se ve como en un teléfono)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright-core';
import { semilla } from './semilla.mjs';
const raiz = new URL('../public', import.meta.url).pathname, [pasos, salida = '.'] = process.argv.slice(2), V = process.env;
fs.mkdirSync(salida, { recursive: true });
const TIPOS = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.webp': 'image/webp', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => {
  const f = path.join(raiz, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!f.startsWith(raiz) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(q.url === '/favicon.ico' ? 204 : 404); return r.end(); }
  r.writeHead(200, { 'content-type': TIPOS[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
}).listen(0);
const url = `http://localhost:${srv.address().port}/`;
const n = await chromium.launch({ executablePath: V.CHROMIUM, args: [...(V.GPU ? ['--headless=new', '--enable-gpu', '--use-angle=gl-egl', '--ignore-gpu-blocklist'] : []), '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', ...(V.VIDEO ? [`--use-file-for-fake-video-capture=${V.VIDEO}`] : [])] });
const ctx = await n.newContext({ viewport: { width: +(V.ANCHO || 393), height: +(V.ALTO || 780) }, deviceScaleFactor: +(V.DPR || 2), hasTouch: true, isMobile: true, locale: 'es-CO', timezoneId: 'America/Bogota', serviceWorkers: 'block', acceptDownloads: true, reducedMotion: V.QUIETO ? 'reduce' : 'no-preference' });
const p = await ctx.newPage(), fallas = []; p.setDefaultTimeout(4000);
p.on('pageerror', (e) => fallas.push(`ERROR ${e.message} ${(e.stack || '').split('\n')[1] || ''}`));
p.on('console', (m) => (m.type() === 'error' ? fallas.push(`CONSOLA ${m.text()} ${m.location().url}`) : m.type() === 'log' && console.log(m.text())));
const espera = (ms) => p.waitForTimeout(ms);
const foto = async (x, todo = false) => {
  const sobra = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (sobra > 0) fallas.push(`${x}: se sale ${sobra}px de ancho`);
  await p.screenshot({ path: path.join(salida, `${x}.png`), fullPage: todo });
};
// estado: por defecto los datos de ejemplo; null abre la app vacía. Sin saludo, salvo que se pida
const abrir = async (estado, { saludo = false } = {}) => {
  await p.goto(`${url}manifest.webmanifest`);
  await p.evaluate((s) => { localStorage.clear(); if (s) localStorage['palanca.v1'] = JSON.stringify(s); }, estado === undefined ? semilla() : estado);
  await p.goto(url); if (!saludo && estado !== null) { await p.locator('.bienvenida').dispatchEvent('pointerdown').catch(() => {}); await espera(1500); }
};
const ir = async (t) => { await p.locator('#menu button', { hasText: t }).tap(); await espera(900); };
try { await (await import(path.resolve(pasos))).default({ p, foto, espera, abrir, ir, semilla, url, ctx, fallas }); } catch (e) { fallas.push(`PASO ${e.message.split('\n').slice(0, 5).join(' ')}`); await p.screenshot({ path: path.join(salida, 'fallo.png') }).catch(() => {}); }
console.log(fallas.length ? [...new Set(fallas)].join('\n') : 'sin errores');
await n.close(); srv.close();
