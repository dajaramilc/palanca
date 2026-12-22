// Datos inventados para probar la app y hacer capturas. No son de nadie.
const D = 864e5;
export function semilla(ahora = Date.now()) {
  const s = {
    perfil: { nombre: 'Diego', dias: 4, objetivo: 'fuerza', equipo: ['gimnasio', 'barra', 'paralelas', 'mancuernas', 'banco'], molestias: [], sexo: 'h', altura: 175, nacimiento: 1998, experiencia: 2, metas: ['front'], prioridad: ['dorsal'], duracion: 0 },
    niveles: { flexion: 3, dominada: 3, fondo: 2, pino: 2, pierna: 1, core: 1, remo: 2, posterior: 1, front: 1 },
    sesiones: [], turno: 1, chat: [], codigo: '', peso: [], medidas: [], otras: [{ fecha: ahora - 2 * D, tipo: 'Correr', min: 32, nota: '' }], favoritos: ['dom', 'flex'], notas: { dom: 'Agarre un poco más ancho que los hombros' },
  };
  const nombres = ['Torso A', 'Pierna y abdomen A', 'Torso B', 'Pierna y abdomen B'];
  const serie = (r, kg) => ({ r: Math.max(3, Math.round(r)), ok: true, ...(kg ? { kg } : {}) });
  for (let i = 1; i <= 34; i++) {
    const f = 1 - i / 40; // avance: 1 es hoy
    const torso = [{ ej: 'dom', series: [0, 1, 2].map((j) => serie(5 + 8 * f - j)) }, { ej: 'flex', series: [0, 1, 2].map((j) => serie(9 + 12 * f - j * 2)) }, { ej: 'banca', series: [0, 1, 2].map(() => serie(8, Math.round(24 + 16 * f) * 2.5 / 2)) }, { ej: 'fondo', series: [0, 1, 2].map((j) => serie(4 + 9 * f - j)) }];
    const pierna = [{ ej: 'sentadilla-barra', series: [0, 1, 2].map(() => serie(6, Math.round(20 + 14 * f) * 2.5)) }, { ej: 'sent', series: [15, 15, 14].map((r) => serie(r)) }, { ej: 'hollow', series: [0, 1, 2].map((j) => serie(18 + 22 * f - j * 3)) }];
    s.sesiones.push({ fecha: Math.round(ahora - (i * 1.85 - 0.8) * D), nombre: nombres[i % 4], min: 46 + (i % 5) * 4, items: i % 2 ? pierna : torso });
  }
  s.sesiones.sort((a, b) => a.fecha - b.fecha);
  for (let i = 0; i < 20; i++) s.peso.unshift({ t: Math.round(ahora - i * 4 * D), kg: +(72.4 + i * 0.09 + ((i * 7) % 5) / 9).toFixed(1) });
  for (const [i, k] of [[84, 0], [42, 1], [2, 2]]) s.medidas.push({ t: ahora - i * D, cuello: 37.5 + k * 0.3, cintura: 82 - k, cadera: 95, pecho: 97 + k, hombros: 117 + k, brazo: 34 + k * 0.6, muslo: 55 + k * 0.5, pantorrilla: 37 });
  return s;
}
