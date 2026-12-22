import { DIA } from './logica.js';

const positivo = (x) => Number.isFinite(x) && x > 0;
const sexoValido = (s) => s === 'h' || s === 'm';
const enCm = (x) => positivo(x) && x <= 300;
const kilos = (x) => positivo(x) && x <= 700;
export const partes = ['cuello', 'hombros', 'pecho', 'cintura', 'cadera', 'brazo', 'muslo', 'pantorrilla'];

export function lectura(texto, kg = false) {
  if (typeof texto !== 'string') return null;
  const s = texto.trim().replace(',', '.'), v = Number(s);
  return /^\d+(\.\d{1,2})?$/.test(s) && (kg ? kilos(v) : enCm(v)) ? v : null;
}

export function grasaCinta(sexo, altura, medidas) {
  const { cintura, cuello, cadera } = medidas || {};
  if (!sexoValido(sexo) || ![altura, cintura, cuello].every(enCm) || (sexo === 'm' && !enCm(cadera))) return null;
  const log = (cm) => Math.log10(cm / 2.54);
  const g = sexo === 'h' ? 86.010 * log(cintura - cuello) - 70.041 * log(altura) + 36.76
    : 163.205 * log(cintura + cadera - cuello) - 97.684 * log(altura) - 78.387;
  return g > 0 && g < 100 ? g : null;
}

export function ffmi(magra, altura) {
  if (!kilos(magra) || !enCm(altura)) return null;
  const m = altura / 100, indice = magra / m ** 2 + 6.3 * (1.8 - m);
  return positivo(indice) ? indice : null;
}

export function mifflin(sexo, kg, altura, edad) {
  if (!sexoValido(sexo) || !kilos(kg) || !enCm(altura) || !positivo(edad) || edad > 125) return null;
  const basal = 10 * kg + 6.25 * altura - 5 * edad + (sexo === 'h' ? 5 : -161);
  return positivo(basal) ? basal : null;
}

// Propaga el margen de la cinta a las dos estimaciones que dependen de ella.
export function composicion({ perfil, peso, medidas }, anio) {
  const { sexo, altura, nacimiento } = perfil, kg = peso.at(-1)?.kg, m = medidas.at(-1) || {};
  const edad = anio - nacimiento, grasa = grasaCinta(sexo, altura, m), magra = (g) => kg * (1 - g / 100);
  const intervalo = grasa === null ? [] : [Math.max(0, grasa - 4), Math.min(100, grasa + 4)];
  const masas = kilos(kg) ? intervalo.map(magra).reverse() : [];
  const masa = masas.length ? magra(grasa) : null;
  const proporcion = (x) => enCm(x.hombros) && enCm(x.cintura) ? x.hombros / x.cintura : null;
  const basal = (p) => mifflin(sexo, p.kg, altura, edad);
  const rango = (serie) => {
    const vs = serie.filter(positivo);
    return vs.length ? [Math.min(...vs), Math.max(...vs)] : [];
  };
  return {
    grasa: [grasa, intervalo], magra: [masa, masas], ffmi: [ffmi(masa, altura), masas.map((x) => ffmi(x, altura))],
    cintura: [enCm(m.cintura) && enCm(altura) ? m.cintura / altura : null],
    hombros: [proporcion(m), rango(medidas.map(proporcion))],
    basal: [mifflin(sexo, kg, altura, edad), rango(peso.map(basal))],
    proteina: kilos(kg) ? [kg * 1.6, kg * 2.2] : [null],
  };
}

// La influencia del dato anterior se reduce a la mitad cada semana, aun con intervalos irregulares.
export function tendencia(peso) {
  if (!Array.isArray(peso)) return null;
  const puntos = [];
  for (const p of peso) {
    const a = puntos.at(-1);
    if (!kilos(p?.kg) || !Number.isFinite(p.t) || p.t < 0 || (a && p.t <= a.t)) return null;
    puntos.push({ t: p.t, v: a ? p.kg + (a.v - p.kg) * 2 ** ((a.t - p.t) / (7 * DIA)) : p.kg });
  }
  return puntos;
}

export function ritmo(peso) {
  const serie = tendencia(peso);
  if (!serie || serie.length < 2) return null;
  const fin = serie.at(-1), inicio = serie.slice(0, -1).find((p) => p.t >= fin.t - 28 * DIA) || serie.at(-2);
  return (fin.v - inicio.v) * 7 * DIA / (fin.t - inicio.t);
}

export function meta(peso, objetivo) {
  const kgSemana = ritmo(peso);
  if (!kgSemana || !kilos(objetivo)) return null;
  const { kg, t } = peso.at(-1), semanas = (objetivo - kg) / kgSemana;
  const fecha = t + semanas * 7 * DIA;
  return semanas > 0 && fecha <= 8.64e15 ? Math.round(fecha) : null;
}

export function curvaPeso(peso, meses, ahora) {
  const corte = new Date(ahora), dia = corte.getDate();
  corte.setHours(0, 0, 0, 0);
  corte.setMonth(corte.getMonth() - meses, 1);
  corte.setDate(Math.min(dia, new Date(corte.getFullYear(), corte.getMonth() + 1, 0).getDate()));
  return tendencia(peso)?.filter((p) => p.t >= corte && p.t <= ahora) ?? null;
}

export function cambioMedidas(medidas) {
  const ultima = medidas?.at(-1);
  if (!ultima) return null;
  const cambios = {};
  for (const k of partes) {
    if (ultima[k] == null) continue;
    if (!enCm(ultima[k])) return null;
    const serie = medidas.slice(0, -1).filter((m) => enCm(m[k]));
    const diferencia = (m) => m ? +(ultima[k] - m[k]).toFixed(2) : null;
    cambios[k] = { anterior: diferencia(serie.at(-1)), primera: diferencia(serie[0]) };
  }
  return Object.keys(cambios).length ? cambios : null;
}

export function cambiosEscaneo(escaneos, puntajes) {
  const u = escaneos.at(-1), a = escaneos.at(-2);
  const cambios = {};
  if (!a) return cambios;
  const anotar = (k, v, antes) => {
    if (Number.isFinite(v) && Number.isFinite(antes)) cambios[k] = +(v - antes).toFixed(2);
  };
  if (puntajes) anotar('total', u.ia?.total, a.ia?.total);
  anotar('simetria', u.medida?.simetria, a.medida?.simetria);
  anotar('hombros', u.medida?.hombroCintura, a.medida?.hombroCintura);
  anotar('peso', u.peso, a.peso);
  return cambios;
}

// En recuperacion el cansancio restante se multiplica por exp(-horas / 26).
export function horasPara(recuperado, objetivo = 0.9) {
  if (![recuperado, objetivo].every((v) => Number.isFinite(v) && v >= 0 && v <= 1)) return null;
  if (recuperado >= objetivo) return 0;
  return objetivo === 1 ? null : Math.ceil(26 * Math.log((1 - recuperado) / (1 - objetivo)));
}
