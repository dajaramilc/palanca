// Recordatorio semanal en formato iCalendar (.ics): días, hora local y una alarma. Sin pantalla, para poder probarlo.

// Lunes primero, igual que la semana de la app
export const CODIGOS_DIA = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
export const NOMBRES_DIA = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const SUGERIDOS = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 3, 4, 5] };

export const horaValida = (hora) => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(hora));
// Días repartidos con descanso entre ellos, según cuántos entrenos hay por semana
export const diasSugeridos = (porSemana) => [...(SUGERIDOS[porSemana] || SUGERIDOS[3])];

// Coma, punto y coma, barra y saltos de línea tienen significado en iCalendar
export const escaparTexto = (texto) => String(texto ?? '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r\n|\r|\n/g, '\\n');

const octetos = (texto) => new TextEncoder().encode(texto).length;
// Una línea no pasa de 75 octetos; lo que sobra sigue en la línea de abajo, que empieza con un espacio (y ese espacio también cuenta).
// Se recorre por caracteres para no partir una letra con tilde ni un emoji a la mitad.
export function plegar(linea) {
  const partes = [];
  let actual = '', largo = 0;
  for (const caracter of linea) {
    const peso = octetos(caracter), tope = partes.length ? 74 : 75;
    if (largo + peso > tope) { partes.push(actual); actual = ''; largo = 0; }
    actual += caracter; largo += peso;
  }
  partes.push(actual);
  return partes.join('\r\n ');
}

const dosCifras = (n) => String(n).padStart(2, '0');
// Hora de pared, sin zona: el calendario la toma como la hora local de quien la importa
const comoLocal = (f) => `${f.getFullYear()}${dosCifras(f.getMonth() + 1)}${dosCifras(f.getDate())}T${dosCifras(f.getHours())}${dosCifras(f.getMinutes())}00`;
const comoUTC = (f) => f.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

// Primer momento futuro que cae en uno de los días elegidos; desde ahí se repite cada semana
export function primeraVez(dias, hora, ahora = new Date()) {
  const [h, m] = hora.split(':').map(Number);
  for (let i = 0; i < 8; i++) {
    const f = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + i, h, m);
    if (dias.includes((f.getDay() + 6) % 7) && f > ahora) return f;
  }
  return new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + 7, h, m);
}

// opciones: { dias: [0 a 6, lunes es 0], hora: 'HH:MM', titulo, descripcion, duracion (minutos), antes (minutos de aviso previo) }
export function crearICS(opciones, ahora = new Date()) {
  const { hora, titulo = 'Entrenar con Palanca', descripcion = 'Abre Palanca y mira qué toca hoy.', duracion = 60, antes = 0 } = opciones || {};
  const dias = [...new Set(opciones?.dias || [])].filter((d) => Number.isInteger(d) && d >= 0 && d <= 6).sort((a, b) => a - b);
  if (!dias.length) throw new Error('Elige al menos un día para el recordatorio.');
  if (!horaValida(hora)) throw new Error('La hora debe tener el formato 18:30.');
  const aviso = antes > 0 ? `-PT${Math.round(antes)}M` : 'PT0S';
  const lineas = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Palanca//Recordatorio//ES', 'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    'UID:recordatorio-entreno@palanca', // fijo: al importarlo otra vez, el calendario reemplaza el anterior
    `DTSTAMP:${comoUTC(ahora)}`,
    `DTSTART:${comoLocal(primeraVez(dias, hora, ahora))}`,
    `DURATION:PT${Math.max(5, Math.round(duracion))}M`,
    `RRULE:FREQ=WEEKLY;BYDAY=${dias.map((d) => CODIGOS_DIA[d]).join(',')}`,
    `SUMMARY:${escaparTexto(titulo)}`,
    `DESCRIPTION:${escaparTexto(descripcion)}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escaparTexto(titulo)}`, `TRIGGER:${aviso}`, 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ];
  return `${lineas.map(plegar).join('\r\n')}\r\n`;
}
