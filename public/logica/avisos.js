// Lo que el teléfono sabe de las notificaciones: las preferencias iniciales y el resumen mínimo que manda al servidor. Sin pantalla, para poder probarlo.
import { clave, enPausa, rachaDias } from './logica.js';
import { diasSugeridos } from './recordatorio.js';

const SIN_FIN = '9999-12-31';

export const preferenciasIniciales = (porSemana) => ({ nivel: 'sin', entreno: { on: true, dias: diasSugeridos(porSemana || 3), hora: '18:30' }, racha: { on: true }, comida: { on: false, hora: '20:30' } });

// Último día para entrenar sin perder la racha: rachaDias aguanta 2 descansos seguidos, así que es el tercer día libre (sin contar pausas)
function ultimoDia(pausas, desde) {
  const d = new Date(desde);
  for (let libres = 0, i = 0; i < 3660; i++) {
    d.setDate(d.getDate() + 1);
    if (!enPausa(pausas, d) && ++libres === 3) return clave(d);
  }
  return null; // pausa sin fecha de fin
}

// Solo fechas y la cuenta de la racha: nada de nombre, medidas, fotos ni detalle de entrenos o comidas
export function estadoAvisos(estado, ahora = Date.now()) {
  const hoy = clave(ahora), ultima = (fechas) => fechas.filter((f) => f <= hoy).sort().at(-1) || null;
  const activa = ultima([...estado.sesiones, ...(estado.otras || [])].map((s) => clave(s.fecha)));
  const dia = activa && new Date(`${activa}T12:00:00`), pausa = enPausa(estado.pausas, ahora);
  const racha = activa ? rachaDias(estado, dia.getTime()) : 0, limite = activa ? ultimoDia(estado.pausas, dia) : null;
  // Las pausas en marcha y las que vienen: el servidor calla en esos días aunque no abras la app
  const pausas = (estado.pausas || []).map((p) => [clave(p.desde), p.hasta ? clave(p.hasta) : SIN_FIN]).filter(([desde, hasta]) => hasta >= hoy && desde <= hasta).sort().slice(0, 10);
  return {
    activa,
    racha,
    tope: limite ? rachaDias(estado, Date.parse(`${limite}T12:00:00`)) : racha, // lo que está en juego el último día
    limite,
    pausa: pausa ? (pausa.hasta ? clave(pausa.hasta) : SIN_FIN) : null,
    comida: ultima((estado.comidas || []).map((c) => c.dia)),
    ...(pausas.length && { pausas }),
  };
}
