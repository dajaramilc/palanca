// Datos de ejemplo con comidas, para las pruebas de Nutrición
import fs from 'node:fs';
import * as N from '../public/logica/nutricion.js';
import { semilla } from './semilla.mjs';
const json = JSON.parse(fs.readFileSync(new URL('../public/datos/alimentos.json', import.meta.url)));
export const T = N.abrirTabla(json);
const clave = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const DIA = (n = 0) => clave(Date.now() + n * 864e5);
export const it = (q, g, origen = 'porcion', extra) => N.nuevoItem(T.por.get(q) || N.buscar(T, q)[0], g, origen, extra);
export function conComidas({ dias = 6 } = {}) {
  const s = { ...semilla(), ...N.estadoNutricion() };
  s.peso = semilla().peso;
  let n = 0;
  const pon = (d, comida, items) => s.comidas.push({ id: `s${n++}`, t: Date.now() + d * 864e5 - (10 - n % 8) * 6e4, dia: DIA(d), comida, items, foto: null, nota: '' });
  pon(0, 'desayuno', [it('huevo-revuelto', 120), it('arepa-blanca', 90), it('cafe-con-leche', 240, 'texto', { min: 200, max: 280 })]);
  pon(0, 'almuerzo', [it('arroz-blanco-cocido', 180, 'peso'), it('pechuga-de-pollo-a-la-plancha', 150, 'foto', { min: 120, max: 190, seguro: 0.8, ia: 150 }), it('aguacate', 60), N.nuevoItem(null, 0, 'rapido', { nombre: 'Jugo de la casa', v: [110, 1, 26, 0] })]);
  for (let i = 1; i <= dias; i++) {
    pon(-i, 'desayuno', [it('avena-en-hojuelas-cruda', 60), it('leche-entera', 240), it('banano', 118)]);
    pon(-i, 'almuerzo', [it('arroz-blanco-cocido', i % 2 ? 250 : 120), it('frijol-rojo-cocido', 180), it('carne-molida-de-res-90-magra-cocida', 120)]);
    if (i % 3) pon(-i, 'cena', [it('pasta-cocida', 220), it('atun-en-agua-enlatado', 100)]);
  }
  s.agua = { [DIA()]: 750 };
  return s;
}
