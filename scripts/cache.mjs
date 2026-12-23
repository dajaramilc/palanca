// Calcula la lista de archivos y la huella corta de public/ para el service worker.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const MARCA_INICIO = '// INICIO-CACHE';
export const MARCA_FIN = '// FIN-CACHE';

const RAIZ_PUBLIC = new URL('../public', import.meta.url).pathname;
const ARCHIVO_SW = path.join(RAIZ_PUBLIC, 'sw.js');

// Archivos y carpetas fuera de la precarga principal
function seExcluye(rel) {
  return rel === 'sw.js' || rel === '_headers' || rel === 'privacidad.html' || rel === 'terminos.html' || rel.startsWith('vision/') || rel.startsWith('maniqui/') || rel.startsWith('arranque/');
}

// Recorre public/ y devuelve rutas relativas ordenadas en formato ./ruta
export function listarArchivos(raiz = RAIZ_PUBLIC) {
  const encontrados = [];
  function recorrer(dir) {
    for (const entrada of readdirSync(dir, { withFileTypes: true })) {
      if (entrada.name.startsWith('.')) continue;
      const completo = path.join(dir, entrada.name);
      const rel = path.relative(raiz, completo).split(path.sep).join('/');
      if (entrada.isDirectory()) {
        if (rel === 'vision' || rel === 'arranque' || rel === 'maniqui') continue;
        recorrer(completo);
      } else if (!seExcluye(rel)) {
        encontrados.push(`./${rel}`);
      }
    }
  }
  recorrer(raiz);
  return encontrados.sort();
}

// Huella SHA-256 corta (10 caracteres) del contenido de los archivos precargados
export function calcularVersion(archivos, raiz = RAIZ_PUBLIC) {
  const hash = createHash('sha256');
  for (const ruta of archivos) {
    const limpio = ruta.replace(/^\.\//, '');
    hash.update(ruta);
    hash.update('\0');
    hash.update(readFileSync(path.join(raiz, limpio)));
    hash.update('\0');
  }
  return hash.digest('hex').slice(0, 10);
}

// Genera el bloque exacto que vive entre las dos marcas de public/sw.js
export function generarBloque(version, archivos) {
  const lineas = archivos.map((a) => `  '${a}',`).join('\n');
  return `${MARCA_INICIO}\nconst VERSION = '${version}';\nconst ARCHIVOS = [\n${lineas}\n];\n${MARCA_FIN}`;
}

export function actualizarSw(archivoSw = ARCHIVO_SW, raiz = RAIZ_PUBLIC) {
  const archivos = listarArchivos(raiz);
  const version = calcularVersion(archivos, raiz);
  const actual = readFileSync(archivoSw, 'utf8');
  const ini = actual.indexOf(MARCA_INICIO);
  const fin = actual.indexOf(MARCA_FIN);
  if (ini === -1 || fin === -1 || fin < ini) {
    throw new Error('No se encontraron las marcas // INICIO-CACHE y // FIN-CACHE en public/sw.js');
  }
  const nuevo = `${actual.slice(0, ini)}${generarBloque(version, archivos)}${actual.slice(fin + MARCA_FIN.length)}`;
  writeFileSync(archivoSw, nuevo);
  return { version, cantidad: archivos.length };
}

// Si se ejecuta directo desde la terminal, actualiza public/sw.js
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const { version, cantidad } = actualizarSw();
  console.log(`sw.js actualizado: versión ${version} (${cantidad} archivos)`);
}
