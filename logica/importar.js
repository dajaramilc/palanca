// Importar el historial de Hevy y Strong y exportarlo a CSV. Funciones puras, sin DOM.

const LIBRA = 0.45359237;
const MESES = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const TIPOS = { warmup: 'c', dropset: 'd', failure: 'f', w: 'c', d: 'd', f: 'f' };
const NOMBRE_TIPO = { c: 'calentamiento', d: 'descendente', f: 'fallo' };

// Separa por la primera línea: gana el separador que más aparezca fuera de comillas
function separador(texto) {
  let comas = 0, puntos = 0, dentro = false;
  for (const c of texto) {
    if (c === '"') dentro = !dentro;
    else if (dentro) continue;
    else if (c === ',') comas++;
    else if (c === ';') puntos++;
    else if (c === '\n' || c === '\r') break;
  }
  return puntos > comas ? ';' : ',';
}

export function leerCSV(texto) {
  const t = texto.replace(/^\uFEFF/, ''), sep = separador(t), filas = [];
  let fila = [], campo = '', dentro = false;
  const cerrar = () => {
    fila.push(campo);
    if (fila.length > 1 || campo.trim()) filas.push(fila);
    fila = []; campo = '';
  };
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (dentro) {
      if (c !== '"') campo += c;
      else if (t[i + 1] === '"') { campo += '"'; i++; }
      else dentro = false;
    } else if (c === '"' && !campo) dentro = true;
    else if (c === sep) { fila.push(campo); campo = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; cerrar(); }
    else campo += c;
  }
  cerrar();
  const [cabeceras = [], ...resto] = filas;
  return resto.map((f) => Object.fromEntries(cabeceras.map((k, i) => [k.trim(), f[i] ?? ''])));
}

export const normal = (nombre) => String(nombre).normalize('NFD').replace(/\p{M}/gu, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

const sinParentesis = (nombre) => normal(String(nombre).replace(/\([^)]*\)/g, ' '));

function reconocedor(ejercicios) {
  const nombres = Object.values(ejercicios).map((e) => ({ id: e.id, todos: [e.nombre, ...(e.en ? e.en.split('|') : [])] }));
  return (nombre) => {
    const buscado = normal(nombre);
    if (!buscado) return null;
    const exacto = nombres.find((e) => e.todos.some((n) => normal(n) === buscado));
    if (exacto) return exacto.id;
    const corto = sinParentesis(nombre);
    const parecidos = nombres.filter((e) => e.todos.some((n) => sinParentesis(n) === corto));
    return corto && parecidos.length === 1 ? parecidos[0].id : null;
  };
}

const numero = (v) => Number(String(v ?? '').trim().replace(',', '.')) || 0;

// Las fechas son hora local, sin zona
function fechaHevy(v) {
  const m = /^(\d{1,2}) ([a-z]{3})[a-z]* (\d{4}), (\d{1,2}):(\d{2})/i.exec(String(v).trim());
  const mes = m ? MESES.indexOf(m[2].toLowerCase()) : -1;
  return mes < 0 ? NaN : new Date(+m[3], mes, +m[1], +m[4], +m[5]).getTime();
}

function fechaStrong(v) {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/.exec(String(v).trim());
  return m ? new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0)).getTime() : NaN;
}

// «1h 5m», «45m» o «3600s»
function minutos(v) {
  const parte = (u) => Number(new RegExp(`(\\d+)\\s*${u}`, 'i').exec(v)?.[1] || 0);
  return parte('h') * 60 + parte('m') + parte('s') / 60;
}

// Cada formato convierte una fila en los mismos campos
const FORMATOS = {
  hevy: {
    columnas: ['title', 'start_time', 'exercise_title'],
    fila: (f) => {
      const fecha = fechaHevy(f.start_time);
      return {
        clave: `${f.title}\n${f.start_time}`, fecha, nombre: f.title, min: (fechaHevy(f.end_time) - fecha) / 60000,
        ejercicio: f.exercise_title, tipo: f.set_type, reps: f.reps, segundos: f.duration_seconds, rpe: f.rpe,
        kg: 'weight_kg' in f ? numero(f.weight_kg) : numero(f.weight_lbs) * LIBRA,
      };
    },
  },
  strong: {
    columnas: ['Date', 'Workout Name', 'Exercise Name'],
    fila: (f, kgPorLibra) => {
      if (normal(f['Set Order']) === 'rest timer') return null;
      // La columna de unidad, si viene, manda sobre la opción
      const unidad = normal(f['Weight Unit'] ?? '');
      const libras = unidad ? unidad.startsWith('lb') : kgPorLibra;
      return {
        clave: `${f['Workout Name']}\n${f.Date}`, fecha: fechaStrong(f.Date), nombre: f['Workout Name'], min: minutos(f.Duration ?? ''),
        ejercicio: f['Exercise Name'], tipo: f['Set Order'], reps: f.Reps, segundos: f.Seconds, rpe: f.RPE,
        kg: numero(f.Weight) * (libras ? LIBRA : 1),
      };
    },
  },
};

export function importar(texto, ejercicios, kgPorLibra = false) {
  const filas = leerCSV(texto);
  const origen = Object.keys(FORMATOS).find((o) => filas.length && FORMATOS[o].columnas.every((c) => c in filas[0]));
  if (!origen) throw new Error('Ese archivo no es una exportación de Hevy ni de Strong.');
  const reconocer = reconocedor(ejercicios), sesiones = new Map(), perdidos = new Map();
  for (const cruda of filas) {
    const f = FORMATOS[origen].fila(cruda, kgPorLibra);
    if (!f || Number.isNaN(f.fecha)) continue;
    const reps = Math.round(numero(f.reps)), segundos = Math.round(numero(f.segundos));
    if (reps <= 0 && segundos <= 0) continue;
    const id = reconocer(f.ejercicio);
    if (!id) { perdidos.set(f.ejercicio, (perdidos.get(f.ejercicio) || 0) + 1); continue; }
    const [primero, segundo] = ejercicios[id].unidad === 's' ? [segundos, reps] : [reps, segundos];
    const serie = { r: primero > 0 ? primero : segundo, kg: f.kg > 0 ? Math.round(f.kg * 4) / 4 : null, ok: true };
    const tipo = TIPOS[normal(f.tipo ?? '')], rpe = numero(f.rpe);
    if (tipo) serie.t = tipo;
    if (rpe > 0) serie.rpe = rpe;
    let s = sesiones.get(f.clave);
    if (!s) sesiones.set(f.clave, s = { fecha: f.fecha, nombre: f.nombre, min: f.min > 0 ? Math.max(1, Math.round(f.min)) : 1, items: [], origen });
    let item = s.items.find((i) => i.ej === id);
    if (!item) s.items.push(item = { ej: id, series: [] });
    item.series.push(serie);
  }
  return {
    origen,
    sesiones: [...sesiones.values()].sort((a, b) => a.fecha - b.fecha),
    sinReconocer: [...perdidos].map(([nombre, series]) => ({ nombre, series })).sort((a, b) => b.series - a.series),
  };
}

// El apóstrofo evita que una hoja de cálculo ejecute el texto como fórmula
function celda(texto) {
  const t = String(texto ?? '').replace(/^[=+\-@]/, "'$&");
  return /[",;\r\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
}

export function exportarCSV(sesiones, ejercicios) {
  const filas = [['fecha', 'entreno', 'ejercicio', 'serie', 'repeticiones', 'segundos', 'kilos', 'rpe', 'tipo']];
  for (const s of sesiones) {
    const fecha = new Date(s.fecha).toISOString();
    for (const it of s.items) {
      const e = ejercicios[it.ej], enSegundos = e?.unidad === 's';
      it.series.forEach((x, i) => filas.push([fecha, celda(s.nombre), celda(e?.nombre ?? it.ej), i + 1,
        enSegundos ? '' : x.r, enSegundos ? x.r : '', x.kg ?? '', x.rpe ?? '', NOMBRE_TIPO[x.t] || 'normal']));
    }
  }
  return filas.map((f) => f.join(',')).join('\n') + '\n';
}
