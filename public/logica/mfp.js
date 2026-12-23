// Traer comidas y peso de MyFitnessPal. Su exportación es un ZIP con tablas CSV: «Nutrition-Summary» tiene una fila
// por comida y día, con totales y sin alimentos, y «Measurement-Summary» el peso, sin decir la unidad. Sin pantalla.
import { leerCSV, normal } from './importar.js';
import { NUTRIENTES } from './nutricion.js';
import { clave } from './logica.js';

const LIBRA = 0.45359237, ANIOS = 2; // más atrás casi no se consulta y ocupa el espacio del teléfono
const NO_ES = 'Ese archivo no es de MyFitnessPal. Elige el ZIP que te llega al correo, o el CSV de comidas o de medidas que trae adentro.';
// Columnas sin tildes ni unidades. Van en inglés; las de español, por si la cuenta está en ese idioma
const COLUMNAS = {
  dia: ['date', 'fecha'], comida: ['meal', 'comida'], alimento: ['food', 'food name', 'alimento'], nota: ['note', 'notes', 'nota', 'notas'], kg: ['weight', 'peso'],
  kcal: ['calories', 'calorias'], p: ['protein', 'proteina', 'proteinas'], c: ['carbohydrates', 'carbs', 'carbohidratos'], g: ['fat', 'grasa', 'grasas'],
  fibra: ['fiber', 'fibre', 'fibra'], azucar: ['sugar', 'sugars', 'azucar', 'azucares'], saturada: ['saturated fat', 'grasa saturada', 'grasas saturadas'], sodio: ['sodium', 'sodio'],
};
const COMIDAS = [['desayuno', 8, /breakfast|desayuno/], ['almuerzo', 13, /lunch|almuerzo/], ['cena', 19, /dinner|supper|cena/], ['merienda', 16, /./]];
const NOMBRES = { breakfast: 'Desayuno', lunch: 'Almuerzo', dinner: 'Cena', snacks: 'Meriendas', snack: 'Merienda' };

// «1,234.5» es mil doscientos treinta y cuatro y medio; «12,5», doce y medio. Vacío no es cero
function numero(v) {
  const t = String(v ?? '').trim();
  if (!t) return null;
  const n = Number(/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(t) ? t.replace(/,/g, '') : t.replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function leerDia(v) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v ?? '').trim());
  if (!m) return null;
  const d = new Date(+m[1], m[2] - 1, +m[3], 12);
  return clave(d) === m[0] ? d : null;
}

// Devuelve lo que hay en los CSV, listo para S.comidas y S.peso. Los id salen del día y la comida: importar otra vez no repite
export function leerMFP(textos, { libras = false, ahora = Date.now() } = {}) {
  const comidas = new Map(), pesos = new Map(), desde = new Date(ahora);
  desde.setFullYear(desde.getFullYear() - ANIOS);
  let sirve = false, viejas = 0;
  for (const texto of textos) {
    const filas = leerCSV(texto), cabeceras = Object.keys(filas[0] || {});
    const col = Object.fromEntries(Object.entries(COLUMNAS).map(([k, nombres]) => [k, cabeceras.find((c) => nombres.includes(normal(c.replace(/\([^)]*\)/g, ' '))))]));
    const deComida = col.dia && col.comida && col.kcal, dePeso = col.dia && col.kg && !col.comida;
    if (!deComida && !dePeso) continue;
    sirve = true;
    const deEste = new Map();
    for (const f of filas) {
      const d = leerDia(f[col.dia]);
      if (!d || d > ahora + 864e5) continue;
      if (d < desde) { viejas++; continue; }
      const dia = clave(d);
      if (dePeso) {
        const n = numero(f[col.kg]), kg = n && Math.round(n * (libras ? LIBRA : 1) * 100) / 100;
        if (kg >= 25 && kg <= 350) pesos.set(dia, { t: new Date(d).setHours(8, 0, 0, 0), kg });
        continue;
      }
      const v = NUTRIENTES.map((n, i) => { const x = numero(f[col[n]]); return x === null ? null : i === 0 || i === 7 ? Math.round(x) : Math.round(x * 10) / 10; });
      if (!v.slice(0, 4).some((x) => x > 0)) continue;
      const nombre = String(f[col.comida]).trim() || 'Comida', corto = normal(nombre), [comida, hora] = COMIDAS.find((c) => c[2].test(corto));
      const id = `mfp-${dia}-${corto.replace(/ /g, '-') || 'comida'}`;
      if (!deEste.has(id)) deEste.set(id, { id, t: new Date(d).setHours(hora, 0, 0, 0), dia, comida, items: [], foto: null, nota: String(f[col.nota] ?? '').trim().slice(0, 300) });
      deEste.get(id).items.push({ id: null, nombre: (String(f[col.alimento] ?? '').trim() || `${NOMBRES[corto] || nombre} (MyFitnessPal)`).slice(0, 120), g: 0, v, origen: 'rapido' });
    }
    for (const [id, r] of deEste) comidas.set(id, r);
  }
  if (!sirve) throw new Error(NO_ES);
  return { comidas: [...comidas.values()].sort((a, b) => a.t - b.t), pesos: [...pesos.values()].sort((a, b) => a.t - b.t), viejas };
}

// Lo que de verdad entra: nada repetido, ni en días que la persona ya anotó en Palanca, porque se sumaría dos veces
export function nuevoDeMFP(estado, { comidas, pesos }) {
  const antes = estado.comidas || []; // no existe hasta que se abre Nutrición por primera vez
  const ids = new Set(antes.map((r) => r.id)), conPeso = new Set(estado.peso.map((p) => clave(p.t)));
  const anotados = new Set(antes.filter((r) => r.items?.length && !String(r.id).startsWith('mfp-')).map((r) => r.dia));
  const sinRepetir = comidas.filter((r) => !ids.has(r.id)), entran = sinRepetir.filter((r) => !anotados.has(r.dia));
  return { comidas: entran, pesos: pesos.filter((p) => !conPeso.has(clave(p.t))), diasAnotados: new Set(sinRepetir.filter((r) => anotados.has(r.dia)).map((r) => r.dia)).size };
}

/* ---------- ZIP ---------- */
// Saca los CSV del ZIP con lo que ya trae el navegador (Safari 16.4 o más nuevo)
export async function textosDe(archivo) {
  const bytes = new Uint8Array(await archivo.arrayBuffer()), ver = new DataView(bytes.buffer), texto = (b) => new TextDecoder().decode(b);
  if (bytes.length < 4 || ver.getUint32(0, true) !== 0x04034b50) return [texto(bytes)];
  let fin = bytes.length - 22;
  while (fin >= 0 && ver.getUint32(fin, true) !== 0x06054b50) fin--;
  if (fin < 0) throw new Error('El ZIP está incompleto. Descárgalo otra vez.');
  const salida = [];
  for (let i = 0, p = ver.getUint32(fin + 16, true); i < ver.getUint16(fin + 10, true); i++) {
    const metodo = ver.getUint16(p + 10, true), largo = ver.getUint32(p + 20, true), nombre = ver.getUint16(p + 28, true), lugar = ver.getUint32(p + 42, true);
    if (/\.csv$/i.test(texto(bytes.subarray(p + 46, p + 46 + nombre)))) {
      const ini = lugar + 30 + ver.getUint16(lugar + 26, true) + ver.getUint16(lugar + 28, true), datos = bytes.subarray(ini, ini + largo);
      if (metodo === 0) salida.push(texto(datos));
      else if (metodo === 8) salida.push(await new Response(new Blob([datos]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text());
    }
    p += 46 + nombre + ver.getUint16(p + 30, true) + ver.getUint16(p + 32, true);
  }
  return salida;
}
