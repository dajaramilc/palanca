// Imágenes de docs/img. Uso: CHROMIUM=/ruta/a/chrome GPU=1 node scripts/banco.mjs scripts/capturas.mjs carpeta
// Deja una captura por pantalla, la portada y los cuadros del recorrido (demo/*.jpg)
import fs from 'node:fs';
import path from 'node:path';
import { conComidas } from './semilla-comida.mjs';

const carpeta = path.resolve(process.argv[3] || '.');
const datos = (n) => `data:image/png;base64,${fs.readFileSync(path.join(carpeta, `${n}.png`)).toString('base64')}`;

export default async ({ p, foto, espera, abrir, ir, ctx }) => {
  const toca = async (s, ms = 1100) => { await p.locator(s).first().tap(); await espera(ms); };
  await abrir(conComidas()); await foto('hoy');
  for (const [menu, n] of [['Nutrición', 'nutricion'], ['Cuerpo', 'cuerpo'], ['Niveles', 'niveles'], ['Progreso', 'progreso']]) { await ir(menu); await espera(500); await foto(n); }
  await ir('Cuerpo'); await toca('[data-a=escanear]'); await foto('escaneo');
  await abrir(conComidas()); await p.getByRole('button', { name: /Empezar entreno/ }).first().tap(); await espera(1300); await foto('entreno');
  await abrir(conComidas()); await toca('[data-a=programas]'); await toca('[data-a=biblio][data-x=ej]'); await foto('biblioteca');

  // Recorrido
  fs.mkdirSync(path.join(carpeta, 'demo'), { recursive: true });
  await abrir(conComidas());
  const cdp = await ctx.newCDPSession(p); let i = 0; const inicio = Date.now();
  cdp.on('Page.screencastFrame', (e) => {
    fs.writeFileSync(path.join(carpeta, 'demo', `${String(i++).padStart(4, '0')}-${Date.now() - inicio}.jpg`), Buffer.from(e.data, 'base64'));
    cdp.send('Page.screencastFrameAck', { sessionId: e.sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: 786, maxHeight: 1560 });
  await espera(700);
  for (const n of ['Nutrición', 'Cuerpo', 'Niveles', 'Progreso', 'Hoy']) { await p.locator('#menu button', { hasText: n }).tap(); await espera(1500); }
  await p.getByRole('button', { name: /Empezar entreno/ }).first().tap(); await espera(2000);
  await cdp.send('Page.stopScreencast');

  // Portada
  await p.setViewportSize({ width: 1600, height: 840 });
  await p.setContent(`<style>
    @font-face { font-family: A; src: url(/estilo/archivo.woff2); font-weight: 100 900; font-stretch: 62% 125%; }
    body { margin: 0; width: 1600px; height: 840px; overflow: hidden; background: radial-gradient(circle at 78% 20%, #e2d2ff, transparent 55%), radial-gradient(circle at 5% 95%, #bfeee2, transparent 45%), #e8e8f1; font-family: A, sans-serif; color: #1b1636; }
    h1 { position: absolute; left: 80px; top: 236px; margin: 0; font-size: 138px; font-weight: 850; font-stretch: 84%; letter-spacing: -.02em; line-height: 1; }
    p { position: absolute; left: 86px; top: 396px; margin: 0; width: 430px; font-size: 32px; line-height: 1.35; font-weight: 500; }
    .t { position: absolute; width: 300px; border-radius: 42px; border: 9px solid #1b1636; box-shadow: 0 40px 60px rgb(27 22 54 / .35); }
    main { perspective: 1800px; }
  </style><h1>Palanca</h1><p>Calistenia, gimnasio, nutrición y escaneo corporal en tu iPhone.</p><main>
    <img class="t" src="${datos('niveles')}" style="left:1230px;top:150px;transform:rotateY(-24deg) rotateZ(3deg)">
    <img class="t" src="${datos('nutricion')}" style="left:920px;top:80px;transform:rotateY(-18deg) rotateZ(1deg)">
    <img class="t" src="${datos('hoy')}" style="left:600px;top:130px;transform:rotateY(-12deg) rotateZ(-2deg)"></main>`);
  await espera(900); await foto('portada');
};
