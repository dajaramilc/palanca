// Fotos guardadas solo en el teléfono (IndexedDB). Al entrar se reducen y se vuelven a codificar: así pierden la ubicación y los datos de la cámara.
import { S } from './nucleo.js';

let base;
const abrirBase = () => (base ??= new Promise((ok, mal) => {
  const p = indexedDB.open('palanca', 1);
  p.onupgradeneeded = () => p.result.createObjectStore('fotos', { keyPath: 'id' });
  p.onsuccess = () => ok(p.result);
  p.onerror = () => { base = null; mal(new Error('Este navegador no deja guardar fotos. Revisa que no estés en navegación privada.')); };
}));
async function pedir(modo, hacer) {
  const b = await abrirBase();
  return new Promise((ok, mal) => {
    const t = b.transaction('fotos', modo), r = hacer(t.objectStore('fotos'));
    t.oncomplete = () => ok(r?.result);
    t.onerror = t.onabort = () => mal(new Error(t.error?.name === 'QuotaExceededError' ? 'No queda espacio en el teléfono para esta foto.' : 'No pude guardar la foto. Intenta otra vez.'));
  });
}

// Registro: { id, t, tipo: 'progreso' | 'escaneo' | 'comida', lado: 'frente' | 'perfil' | 'espalda' | '', mime, bytes, ancho, alto }
export async function guardarFoto({ tipo, lado = '', blob, ancho = 0, alto = 0, t = Date.now() }) {
  const id = `${tipo}-${t}-${lado || Math.random().toString(36).slice(2, 7)}`;
  // Los bytes y no el Blob: Safari ha perdido Blobs guardados en IndexedDB
  const bytes = await blob.arrayBuffer();
  await pedir('readwrite', (a) => a.put({ id, t, tipo, lado, mime: blob.type || 'image/jpeg', bytes, ancho, alto }));
  return id;
}
export const foto = (id) => pedir('readonly', (a) => a.get(id));
// Las de un tipo, de la más reciente a la más antigua
export const fotos = async (tipo) => ((await pedir('readonly', (a) => a.getAll())) || []).filter((f) => !tipo || f.tipo === tipo).sort((a, b) => b.t - a.t);
export async function borrarFoto(id) { await pedir('readwrite', (a) => a.delete(id)); if (urls.has(id)) { URL.revokeObjectURL(urls.get(id)); urls.delete(id); } }
export async function borrarFotos() { await pedir('readwrite', (a) => a.clear()); olvidar(); }
// Las direcciones guardadas dejan de valer; cada pantalla vacía también las suyas
function olvidar() { urls.forEach((u) => URL.revokeObjectURL(u)); urls.clear(); window.dispatchEvent(new Event('palanca-fotos')); }

// Dirección para un <img>. Se reutiliza mientras la app esté abierta
const urls = new Map();
export async function urlDe(id) {
  if (urls.has(id)) return urls.get(id);
  const f = await foto(id); if (!f) return '';
  const u = URL.createObjectURL(new Blob([f.bytes], { type: f.mime })); urls.set(id, u);
  return u;
}

// De un archivo, imagen o lienzo a un JPEG de lado máximo max. Devuelve { blob, ancho, alto, lienzo }
export async function reducir(origen, max = 1600, calidad = 0.84) {
  let img = origen;
  if (origen instanceof Blob) {
    img = await createImageBitmap(origen, { imageOrientation: 'from-image' }).catch(async () => {
      const i = new Image(); i.src = URL.createObjectURL(origen);
      try { await i.decode(); } catch { throw new Error('Ese archivo no es una foto que pueda abrir. Prueba con JPG, PNG o HEIC.'); } finally { setTimeout(() => URL.revokeObjectURL(i.src), 1000); }
      return i;
    });
  }
  const w = img.videoWidth || img.naturalWidth || img.width, h = img.videoHeight || img.naturalHeight || img.height, k = Math.min(1, max / Math.max(w, h));
  const lienzo = Object.assign(document.createElement('canvas'), { width: Math.round(w * k), height: Math.round(h * k) });
  lienzo.getContext('2d').drawImage(img, 0, 0, lienzo.width, lienzo.height);
  const blob = await new Promise((ok) => lienzo.toBlob(ok, 'image/jpeg', calidad));
  if (!blob) throw new Error('No pude preparar la foto. Intenta con otra.');
  return { blob, ancho: lienzo.width, alto: lienzo.height, lienzo };
}
// Texto base64, sin el encabezado, para mandarla a la IA
export async function enBase64(blob) {
  const b = new Uint8Array(await blob.arrayBuffer()); let s = '';
  for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768));
  return btoa(s);
}

// Abre la cámara o la galería del teléfono. Hay que llamarla dentro de un toque. Devuelve los archivos elegidos, o []
export const elegirFotos = ({ camara = false, varias = false } = {}) => new Promise((ok) => {
  const i = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*', multiple: varias });
  if (camara) i.capture = 'environment';
  i.addEventListener('change', () => ok([...i.files])); i.addEventListener('cancel', () => ok([]));
  i.click();
});

/* ---------- Copia ---------- */
export async function exportar() {
  const l = await fotos().catch(() => []);
  return Promise.all(l.map(async ({ bytes, ...f }) => ({ ...f, datos: await enBase64(new Blob([bytes])) })));
}
export async function importar(lista) {
  let n = 0;
  for (const { datos, ...f } of Array.isArray(lista) ? lista : []) {
    if (!f.id || typeof datos !== 'string' || !/^image\//.test(f.mime)) continue;
    const bytes = Uint8Array.from(atob(datos), (c) => c.charCodeAt(0)).buffer;
    await pedir('readwrite', (a) => a.put({ ...f, bytes })); n++;
  }
  olvidar();
  return n;
}
// Borra las fotos de escaneos y comidas que ya no existen en los datos
export async function limpiar() {
  if (!S.perfil) return; // sin datos no se sabe qué sobra
  const vivas = new Set([...S.escaneos.flatMap((e) => Object.values(e.fotos || {})), ...(S.comidas || []).flatMap((c) => (c.foto ? [c.foto] : []))]);
  for (const f of await fotos()) if (f.tipo !== 'progreso' && !vivas.has(f.id) && Date.now() - f.t > 36e5) await borrarFoto(f.id);
}
window.palancaFotos = { exportar, importar, borrarFotos, limpiar };
