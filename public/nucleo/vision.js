// Visión en el teléfono: MediaPipe Pose Landmarker (Apache 2.0) servido desde vision/. Las fotos no salen de aquí.
// Los puntos son [x, y, visibilidad] con x e y entre 0 y 1, los 33 de MediaPipe.
const CARPETA = new URL('../vision/', import.meta.url).href, MODELO = `${CARPETA}pose.task`;
export const PESO_MB = 20; // wasm 13,8 + modelo 5,8 + código 0,5 en bruto; con compresión baja a unos 9

let tarea = null, marca = null, lib = null, modo = 'VIDEO', delegado = '', cola = Promise.resolve(), leyendo = 0, callado = false;
// Una sola cosa a la vez sobre el modelo, aunque alguna falle
const encolar = (f) => (cola = cola.then(f, f));
const crear = (d) => lib.PoseLandmarker.createFromOptions(lib.archivos, { baseOptions: { modelAssetPath: MODELO, delegate: d }, runningMode: modo, numPoses: 1, outputSegmentationMasks: modo === 'IMAGE' });

// Si ya se bajó antes, entra sin avisar. El service worker los guarda en una caché aparte
export async function descargado() {
  try { if (await caches.match(MODELO)) return true; } catch { /* sin Cache API se mira la marca */ }
  try { return localStorage.getItem('palanca.vision') === '1'; } catch { return false; }
}
export const delegadoActual = () => delegado;

// Carga una sola vez. La GPU rinde más y, si el teléfono no la deja, sigue con la CPU
export function cargar() {
  if (!callado) { // MediaPipe escribe sus avisos informativos con console.error y aquí no son fallas
    callado = true; const consola = console.error;
    console.error = (...a) => { if (!/^INFO:/.test(String(a[0]))) consola.apply(console, a); };
    // MediaPipe manda estadísticas de uso a Google. La app promete que al medir nada sale: se contestan aquí mismo
    const red = globalThis.fetch;
    globalThis.fetch = (u, o) => (String(u?.url ?? u).startsWith('https://odml.pa.googleapis.com/') ? Promise.resolve(new Response(null, { status: 204 })) : red.call(globalThis, u, o));
  }
  tarea ??= (async () => {
    const { FilesetResolver, PoseLandmarker } = await import(`${CARPETA}vision_bundle.mjs`);
    lib = { PoseLandmarker, archivos: await FilesetResolver.forVisionTasks(CARPETA.slice(0, -1)) };
    modo = 'VIDEO';
    try { marca = await crear('GPU'); delegado = 'GPU'; } catch { marca = await crear('CPU'); delegado = 'CPU'; }
    try { localStorage.setItem('palanca.vision', '1'); } catch { /* la marca solo evita repetir el aviso */ }
    return marca;
  })();
  tarea.catch(() => { tarea = null; marca = null; });
  return tarea;
}

// Cambia entre vídeo (rápido, sin silueta) y foto (con silueta)
async function en(nuevo) {
  await cargar();
  if (modo === nuevo) return;
  await marca.setOptions({ runningMode: nuevo, outputSegmentationMasks: nuevo === 'IMAGE' });
  modo = nuevo;
}
export const modoVideo = () => encolar(() => en('VIDEO'));

// En algunos teléfonos la GPU entrega la silueta vacía; la CPU siempre la entrega
export const usarCPU = () => encolar(async () => {
  await cargar();
  if (delegado === 'CPU') return;
  marca.close(); marca = await crear('CPU'); delegado = 'CPU';
});

const puntos = (q) => q.map((a) => [a.x, a.y, a.visibility ?? 0]);
const aBytes = (f) => { const d = new Uint8Array(f.length); for (let i = 0; i < f.length; i++) d[i] = f[i] * 255; return d; };

// Un cuadro del vídeo. Devuelve los 33 puntos o null; si el modelo está ocupado con una foto, se salta el cuadro
export function leerVideo(video, t = performance.now()) {
  if (!marca || leyendo || modo !== 'VIDEO') return null;
  const q = marca.detectForVideo(video, t).landmarks[0];
  return q ? puntos(q) : null;
}

// Con la CPU, la silueta aborta todo el modelo si un lado no es múltiplo de 16: se rellena el borde y luego se quita
function detectar(fuente) {
  const w = fuente.videoWidth || fuente.naturalWidth || fuente.width, h = fuente.videoHeight || fuente.naturalHeight || fuente.height;
  const W = Math.ceil(w / 16) * 16, H = Math.ceil(h / 16) * 16, lienzo = Object.assign(document.createElement('canvas'), { width: W, height: H });
  lienzo.getContext('2d').drawImage(fuente, 0, 0, w, h);
  let salida = null;
  marca.detect(lienzo, (r) => {
    const q = r.landmarks[0], m = r.segmentationMasks?.[0];
    if (!q) return;
    let mascara = null;
    if (m) {
      const todo = aBytes(m.getAsFloat32Array()), d = new Uint8Array(w * h);
      for (let y = 0; y < h; y++) d.set(todo.subarray(y * m.width, y * m.width + w), y * w);
      mascara = { d, w, h };
    }
    salida = { p: puntos(q).map(([x, y, v]) => [(x * W) / w, (y * H) / h, v]), mascara };
  });
  return salida;
}

// Una foto (lienzo o imagen). Devuelve { p, mascara: { d: 0 a 255, w, h } } o null si no hay nadie
export function leerFoto(fuente) {
  leyendo++; // desde ya, para que el vídeo no se meta mientras espera su turno
  return encolar(async () => {
    try {
      await en('IMAGE');
      let r = detectar(fuente);
      if (r && delegado === 'GPU' && !r.mascara?.d.some((v) => v)) { // persona sin silueta: la GPU no la entregó
        marca.close(); marca = await crear('CPU'); delegado = 'CPU'; r = detectar(fuente);
      }
      return r;
    } finally { leyendo--; }
  });
}

// Copia en un lienzo de lado máximo max, para detectar sin gastar de más
export function escalar(origen, max = 1100) {
  const w = origen.videoWidth || origen.naturalWidth || origen.width, h = origen.videoHeight || origen.naturalHeight || origen.height, k = Math.min(1, max / Math.max(w, h));
  const l = Object.assign(document.createElement('canvas'), { width: Math.round(w * k), height: Math.round(h * k) });
  l.getContext('2d').drawImage(origen, 0, 0, l.width, l.height);
  return l;
}

// Disco opaco sobre la cara, calculado con los puntos de la cara (nariz, ojos, orejas y boca) y con margen.
// Se pinta en la copia que se envía, nunca en la foto guardada. Devuelve false si no encuentra la cara
export function taparCara(lienzo, p) {
  const cara = p.slice(0, 11).filter((q) => q[2] >= 0.15);
  if (cara.length < 3) return false;
  const W = lienzo.width, H = lienzo.height, cx = cara.reduce((s, q) => s + q[0], 0) / cara.length, cy = cara.reduce((s, q) => s + q[1], 0) / cara.length;
  // De perfil los puntos quedan muy juntos: el tronco da la medida mínima de una cabeza
  const [a, b, d, e] = [11, 12, 23, 24].map((i) => p[i]), torso = Math.hypot(((a[0] + b[0] - d[0] - e[0]) / 2) * W, ((a[1] + b[1] - d[1] - e[1]) / 2) * H);
  const radio = Math.max(1.9 * Math.max(...cara.map((q) => Math.hypot((q[0] - cx) * W, (q[1] - cy) * H))), 0.24 * torso, 0.03 * H);
  const c = lienzo.getContext('2d');
  c.fillStyle = '#1b1636'; c.beginPath(); c.arc(cx * W, cy * H, radio, 0, Math.PI * 2); c.fill();
  return true;
}

// Suelta el modelo y la memoria que usa
export function liberar() {
  const m = marca;
  tarea = null; marca = null; modo = 'VIDEO'; delegado = '';
  encolar(() => { try { m?.close(); } catch { /* ya estaba cerrado */ } });
}
