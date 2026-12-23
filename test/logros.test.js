import test from 'node:test';
import assert from 'node:assert/strict';
import { EJ } from '../public/datos/datos.js';
import { estadoInicial, rachaDias, DIA } from '../public/logica/logica.js';
import { fuerza, rangoDe } from '../public/logica/rangos.js';
import * as G from '../public/logica/logros.js';
import { semilla } from '../scripts/semilla.mjs';

// Martes 22 de diciembre de 2026, 6 de la tarde. Todo lo demás se cuenta hacia atrás desde aquí
const AHORA = new Date(2026, 11, 22, 18).getTime();
const dia = (n, h = 10) => new Date(2026, 11, 22 - n, h).getTime();
const ses = (fecha, ...items) => ({ fecha, nombre: 'Torso', min: 45, items: items.map(([ej, rs, kg]) => ({ ej, series: rs.map((r) => ({ r, ok: true, ...(kg ? { kg } : {}) })) })) });
const estado = (sesiones = [], extra = {}) => ({ ...estadoInicial(), perfil: { sexo: 'h', dias: 3, objetivo: 'fuerza' }, sesiones, ...extra });
const por = (lista) => Object.fromEntries(lista.map((l) => [l.id, l]));
const PROHIBIDO = /[—–·→←↑↓!¡]|\p{Extended_Pictographic}/u;

test('logros: sin datos nada está hecho, todo dice cuánto falta y los textos cumplen la guía', () => {
  for (const e of [estado(), { ...estado(), perfil: null }]) {
    const l = G.logros(e, AHORA);
    assert.ok(l.length >= 30 && l.length <= 36, `hay ${l.length}`);
    assert.equal(new Set(l.map((x) => x.id)).size, l.length);
    for (const x of l) {
      assert.deepEqual(Object.keys(x).sort(), ['avance', 'detalle', 'falta', 'fecha', 'hecho', 'id', 'nombre']);
      assert.equal(x.hecho, false, x.id); assert.equal(x.fecha, null); assert.ok(x.avance >= 0 && x.avance < 1, x.id); assert.ok(x.falta.length > 5, x.id);
      for (const t of [x.nombre, x.detalle, x.falta]) assert.doesNotMatch(t, PROHIBIDO, `${x.id}: ${t}`);
    }
  }
});
test('logros: los ejercicios que piden existen', () => {
  for (const [k, c] of Object.entries(G.CONJUNTOS)) { assert.ok(c.size >= 1, k); for (const id of c) assert.ok(EJ[id], `${k}: ${id}`); }
});
test('logros: entrenos, series y toneladas se cuentan solo con series válidas y dan la fecha en que se llegó', () => {
  const s = Array.from({ length: 10 }, (_, i) => ses(dia(30 - i * 3), ['banca', [10, 10, 10], 100]));
  s[0].items[0].series.push({ r: 50, ok: false, kg: 500 }, { r: 50, ok: true, t: 'c', kg: 500 }); // ni la sin hacer ni el calentamiento suman
  const l = por(G.logros(estado(s), AHORA));
  assert.equal(l['primer-entreno'].fecha, dia(30)); assert.equal(l['entrenos-10'].fecha, dia(3)); assert.equal(l['entrenos-100'].hecho, false);
  // 3 000 kilos por sesión: en la cuarta se suman 12 000
  assert.equal(l['toneladas-10'].fecha, dia(21)); assert.equal(l['series-1000'].hecho, false);
  assert.ok(Math.abs(l['series-1000'].avance - 0.03) < 1e-9); assert.match(l['series-1000'].falta, /^Te faltan 970 series$/);
  const pocas = por(G.logros(estado(s.slice(0, 2)), AHORA));
  assert.equal(pocas['toneladas-10'].hecho, false); assert.ok(Math.abs(pocas['toneladas-10'].avance - 0.6) < 1e-9); assert.equal(pocas['toneladas-10'].falta, 'Te faltan 4 toneladas');
});
test('logros: no importa el orden en que estén guardadas las sesiones', () => {
  const s = [ses(dia(9), ['dom', [4]]), ses(dia(2), ['dom', [11]]), ses(dia(5), ['flex', [30]])];
  const a = G.logros(estado(s), AHORA), b = G.logros(estado([...s].reverse()), AHORA);
  assert.deepEqual(a, b);
  assert.equal(por(a)['dominadas-10'].fecha, dia(2));
});
test('logros: hitos de una serie, con la mejor marca hasta ahora', () => {
  const l = por(G.logros(estado([ses(dia(8), ['dom', [3, 2]], ['colgado', [40]], ['front-tuck', [8]]), ses(dia(4), ['dom-banda', [12]], ['pino-pared', [25]])]), AHORA));
  assert.equal(l['dominada-1'].fecha, dia(8)); // la dominada con banda no cuenta
  assert.equal(l['dominadas-10'].hecho, false); assert.equal(l['dominadas-10'].falta, 'Te faltan 7 repeticiones en una serie'); assert.ok(Math.abs(l['dominadas-10'].avance - 0.3) < 1e-9);
  assert.equal(l['front-1'].fecha, dia(8)); assert.equal(l['colgado-60'].falta, 'Te faltan 20 segundos en una serie'); assert.equal(l['pino-30'].falta, 'Te faltan 5 segundos en una serie');
  assert.equal(l['muscleup-1'].falta, 'Todavía no registras un muscle-up'); assert.equal(l['habilidad-completa'].hecho, false);
  const mas = por(G.logros(estado([ses(dia(2), ['front-full', [3]], ['mu', [1]], ['pistol', [2]], ['lsit', [10]], ['fondo', [10]])]), AHORA));
  for (const id of ['habilidad-completa', 'muscleup-1', 'pistol-1', 'lsit-1', 'fondos-10']) assert.equal(mas[id].fecha, dia(2), id);
});
test('logros: cien flexiones se suman dentro de una misma semana, de lunes a domingo', () => {
  const e = estado([ses(dia(9), ['flex', [30, 30, 30]]), ses(dia(8), ['flex-diamante', [20]]), ses(dia(1), ['flex', [40, 40]]), ses(dia(0), ['flex-escapular', [30]])]);
  // 9 y 8 días atrás caen en semanas distintas (domingo 13 y lunes 14): 90 y 20; ayer y hoy: 80 y las escapulares no cuentan
  let l = por(G.logros(e, AHORA))['flexiones-100'];
  assert.equal(l.hecho, false); assert.equal(l.falta, 'Te faltan 10 flexiones en tu mejor semana');
  e.sesiones.push(ses(dia(10), ['flex', [10]])); // el sábado 12, en la semana de los 90
  l = por(G.logros(e, AHORA))['flexiones-100'];
  assert.equal(l.fecha, dia(9)); // 10 el sábado y 90 el domingo: se pasa de 100 en la sesión del domingo
});
test('logros: semanas cumplidas seguidas, con los días que elegiste', () => {
  // Cuatro semanas completas (lunes, miércoles y viernes) y la actual con un solo día
  const s = [];
  for (let w = 4; w >= 1; w--) for (const d of [0, 2, 4]) s.push(ses(new Date(2026, 11, 21 - 7 * w + d, 10).getTime(), ['dom', [5]]));
  s.push(ses(dia(1), ['dom', [5]]));
  const l = por(G.logros(estado(s), AHORA));
  assert.equal(l['semana-1'].fecha, new Date(2026, 11, 21 - 28 + 4, 10).getTime());
  assert.equal(l['semanas-4'].fecha, new Date(2026, 11, 21 - 7 + 4, 10).getTime());
  assert.equal(l['semanas-12'].hecho, false); assert.equal(l['semanas-12'].falta, 'Te faltan 8 semanas cumplidas'); assert.ok(Math.abs(l['semanas-12'].avance - 4 / 12) < 1e-9);
  // Si faltó una semana en medio, la tanda de cuatro no existe
  const rota = s.filter((x) => !(x.fecha >= new Date(2026, 11, 7).getTime() && x.fecha < new Date(2026, 11, 14).getTime()));
  const r = por(G.logros(estado(rota), AHORA));
  assert.equal(r['semana-1'].hecho, true); assert.equal(r['semanas-4'].hecho, false);
  assert.equal(por(G.logros(estado(s, { perfil: { sexo: 'h', dias: 4, objetivo: 'fuerza' } }), AHORA))['semana-1'].hecho, false);
});
test('racha histórica: da lo mismo que rachaDias() en cualquier día, con pausas, y encuentra la mejor y la fecha de cada meta', () => {
  const azar = (n) => () => (n = (n * 1664525 + 1013904223) % 4294967296) / 4294967296;
  for (let caso = 1; caso <= 40; caso++) {
    const r = azar(caso), sesiones = [], otras = [], pausas = [];
    for (let d = 0; d < 120; d++) { const p = r(); if (p < 0.4) sesiones.push(ses(dia(d), ['dom', [5]])); else if (p < 0.45) otras.push({ fecha: dia(d), tipo: 'Correr', min: 20, nota: '' }); }
    if (r() < 0.8) pausas.push({ desde: dia(40 + Math.floor(r() * 25)), hasta: r() < 0.5 ? dia(20) : null, motivo: 'Viaje' });
    if (r() < 0.4) pausas.push({ desde: dia(90), hasta: dia(80), motivo: 'Enfermedad' });
    const e = estado(sesiones, { otras, pausas });
    let mejor = 0, primeraVez7 = null;
    for (let atras = 119; atras >= 0; atras--) {
      const t = new Date(2026, 11, 22 - atras, 18).getTime(), v = rachaDias(e, t);
      mejor = Math.max(mejor, v); if (v >= 7 && primeraVez7 === null) primeraVez7 = new Date(2026, 11, 22 - atras, 12).getTime();
    }
    const h = G.rachaHistorica(e, AHORA, [7]);
    assert.equal(h.actual, rachaDias(e, AHORA), `caso ${caso}`); assert.equal(h.mejor, mejor, `caso ${caso}`); assert.equal(h.cuando[7], sesiones.length || otras.length ? primeraVez7 : null, `caso ${caso}`);
  }
  assert.deepEqual(G.rachaHistorica(estado(), AHORA, [7]), { mejor: 0, actual: 0, cuando: { 7: null } });
});
test('logros: racha de días con descansos y pausas, tal como la cuenta la app', () => {
  const diez = Array.from({ length: 10 }, (_, i) => ses(dia(11 - i), ['dom', [5]])); // de hace 11 a hace 2 días; ayer y hoy son descanso
  const l = por(G.logros(estado(diez), AHORA));
  assert.equal(l['racha-7'].fecha, new Date(2026, 11, 22 - 5, 12).getTime()); // el séptimo día seguido
  assert.equal(l['racha-30'].hecho, false);
  assert.equal(rachaDias(estado(diez), AHORA), 11); // el descanso de ayer cuenta; hoy todavía se puede entrenar
  assert.ok(Math.abs(l['racha-30'].avance - 11 / 30) < 1e-9); assert.equal(l['racha-30'].falta, 'Te faltan 19 días de racha');
});
test('logros: cuerpo entero, otra actividad, volver tras una pausa y un año', () => {
  // Lunes y martes de esta semana: faltan lumbares, isquios y pantorrillas
  const e = estado([ses(dia(1), ['dom', [8, 8]], ['flex', [15, 15]], ['sent', [15, 15]], ['hollow', [30, 30]]), ses(dia(0), ['remo-aus', [10, 10]], ['pino-pared', [30, 30]], ['curl', [10, 10], 20])]);
  const c = por(G.logros(e, AHORA))['todos-musculos'];
  assert.equal(c.hecho, false); assert.equal(c.falta, 'Te faltan 3 músculos en tu mejor semana'); assert.ok(Math.abs(c.avance - 10 / 13) < 1e-9);
  const todo = estado([ses(dia(3), ...Object.keys(EJ).filter((id) => ['dom', 'flex', 'fondo', 'sent', 'hollow', 'puente', 'talones-suelo', 'pino-pared', 'remo-aus', 'curl', 'rumano', 'banca'].includes(id)).map((id) => [id, [10, 10, 10], EJ[id].peso ? 20 : 0]))]);
  assert.equal(por(G.logros(todo, AHORA))['todos-musculos'].fecha, dia(3));

  const a = por(G.logros(estado([], { otras: [{ fecha: dia(5), tipo: 'Correr', min: 30, nota: '' }, { fecha: dia(9), tipo: 'Yoga', min: 20, nota: '' }] }), AHORA));
  assert.equal(a['actividad-1'].fecha, dia(9));
  const sinVuelta = por(G.logros(estado([ses(dia(20), ['dom', [5]])], { pausas: [{ desde: dia(10), hasta: dia(5), motivo: 'Viaje' }] }), AHORA))['volver-pausa'];
  assert.equal(sinVuelta.hecho, false); assert.equal(sinVuelta.avance, 0.5);
  const vuelta = por(G.logros(estado([ses(dia(20), ['dom', [5]]), ses(dia(4), ['dom', [5]])], { pausas: [{ desde: dia(10), hasta: dia(5), motivo: 'Viaje' }] }), AHORA))['volver-pausa'];
  assert.equal(vuelta.fecha, dia(4));
  assert.equal(por(G.logros(estado([ses(dia(365 + 3), ['dom', [5]])]), AHORA))['un-anio'].hecho, true);
  const casi = por(G.logros(estado([ses(dia(300), ['dom', [5]])]), AHORA))['un-anio'];
  assert.equal(casi.hecho, false); assert.equal(casi.falta, 'Te faltan 65 días'); assert.ok(Math.abs(casi.avance - 300 / 365) < 0.01);
});
test('logros: los rangos coinciden con calcular la fuerza fecha por fecha, y sin datos medidos no hay rango', () => {
  const e = semilla(AHORA); // en la semilla las sesiones están de la más nueva a la más vieja
  const orden = [...e.sesiones].sort((a, b) => a.fecha - b.fecha), esperado = [];
  for (const s of orden) { const r = rangoDe(fuerza({ ...e, niveles: {} }, s.fecha).total); for (let i = 1; i <= (r?.i ?? 0); i++) esperado[i] ??= s.fecha; }
  const l = G.logros(e, AHORA).filter((x) => x.id.startsWith('rango-'));
  assert.equal(l.length, 8);
  l.forEach((x, k) => { assert.equal(x.fecha, esperado[k + 1] ?? null, x.id); assert.equal(x.hecho, esperado[k + 1] !== undefined); });
  assert.ok(l.some((x) => x.hecho) && l.some((x) => !x.hecho), 'la semilla debe quedar a medias');
  const faltan = l.find((x) => !x.hecho); assert.match(faltan.falta, /^Te faltan? \d+ puntos? de fuerza$/);
  // Si la persona esconde los puntajes, no se le muestran números
  assert.doesNotMatch(G.logros({ ...e, ajustes: { puntajes: false } }, AHORA).find((x) => x.id.startsWith('rango-') && !x.hecho).falta, /\d/);
  // Los niveles que se eligen al empezar no dan rango: solo cuentan las series
  const vacio = G.logros({ ...estado(), niveles: { flexion: 5, dominada: 5, fondo: 4, pierna: 4, core: 4, remo: 4, posterior: 3 } }, AHORA).filter((x) => x.id.startsWith('rango-'));
  assert.ok(vacio.every((x) => !x.hecho && x.avance === 0));
});
test('logros: con cientos de sesiones tarda poco', () => {
  const base = semilla(AHORA), e = { ...base, sesiones: [] };
  for (let i = 0; i < 700; i++) e.sesiones.push({ ...base.sesiones[i % base.sesiones.length], fecha: AHORA - i * 1.5 * DIA });
  const t0 = performance.now(), l = G.logros(e, AHORA), ms = performance.now() - t0;
  assert.ok(ms < 4000, `${Math.round(ms)} ms`);
  assert.equal(por(l)['entrenos-100'].hecho, true);
  const t1 = performance.now(); G.recordsRecientes(e); assert.ok(performance.now() - t1 < 4000);
});

test('calendario: semanas de lunes a domingo, con lo que pasó cada día', () => {
  const e = estado([ses(dia(1), ['dom', [5, 5, 5, 5]], ['flex', Array(8).fill(10)]), ses(dia(0, 9), ['dom', [5, 5, 5]])], {
    otras: [{ fecha: dia(2), tipo: 'Correr', min: 30, nota: '' }, { fecha: dia(1), tipo: 'Yoga', min: 20, nota: '' }],
    pausas: [{ desde: dia(12), hasta: dia(10), motivo: 'Viaje' }, { desde: dia(1, 8), hasta: dia(0), motivo: 'Descanso' }],
  });
  const m = G.calendario(e, 2026, 11, AHORA);
  assert.equal(m.semanas.length, 5); assert.ok(m.semanas.every((s) => s.length === 7));
  assert.deepEqual(m.semanas[0].map((c) => c?.dia ?? null), [null, 1, 2, 3, 4, 5, 6]); // el 1 de diciembre de 2026 fue martes
  assert.deepEqual(m.semanas[4].map((c) => c?.dia ?? null), [28, 29, 30, 31, null, null, null]);
  const c = (n) => m.semanas.flat().find((x) => x?.dia === n);
  assert.equal(c(22).hoy, true); assert.equal(c(21).hoy, false); assert.equal(c(23).futuro, true); assert.equal(c(22).futuro, false);
  assert.equal(c(20).otras, 1); assert.equal(c(20).entrenos, 0); assert.ok(Math.abs(c(20).tam - (0.66 + 30 / 300)) < 1e-9);
  assert.equal(c(21).entrenos, 1); assert.equal(c(21).otras, 1); assert.equal(c(21).series, 12); assert.ok(Math.abs(c(21).tam - (0.66 + 12 / 60)) < 1e-9);
  assert.equal(c(22).entrenos, 1); assert.ok(c(22).tam < c(21).tam); // menos series, disco más chico
  assert.equal(c(11).pausa, 'Viaje'); assert.equal(c(9).pausa, null); assert.equal(c(11).tam, 0);
  assert.deepEqual(m.resumen, { entrenos: 2, dias: 2, otras: 2, pausas: 3 }); // 10, 11 y 12 de pausa sin nada; 21 y 22 tienen disco
  const ene = G.calendario(e, 2027, 0, AHORA); // enero de 2027 empieza en viernes y es futuro
  assert.deepEqual(ene.semanas[0].map((x) => x?.dia ?? null), [null, null, null, null, 1, 2, 3]); assert.ok(ene.semanas.flat().filter(Boolean).every((x) => x.futuro));
  assert.equal(G.calendario(estado(), 2026, 1, AHORA).semanas.length, 5); // febrero de 2026 empieza en domingo
  assert.equal(G.calendario(estado(), 2027, 1, AHORA).semanas.length, 4); // febrero de 2027 empieza en lunes y tiene 28 días
});
test('calendario: límites y paso de un mes a otro', () => {
  assert.deepEqual(G.limitesCalendario(estado(), AHORA), { desde: { anio: 2026, mes: 11 }, hasta: { anio: 2026, mes: 11 } });
  const l = G.limitesCalendario(estado([ses(new Date(2026, 9, 15).getTime(), ['dom', [5]])], { otras: [{ fecha: new Date(2026, 7, 3).getTime(), tipo: 'Yoga', min: 10, nota: '' }] }), AHORA);
  assert.deepEqual(l, { desde: { anio: 2026, mes: 7 }, hasta: { anio: 2026, mes: 11 } });
  assert.deepEqual(G.mesVecino({ anio: 2026, mes: 11 }, 1, l), { anio: 2026, mes: 11 });
  assert.deepEqual(G.mesVecino({ anio: 2026, mes: 11 }, -1, l), { anio: 2026, mes: 10 });
  assert.deepEqual(G.mesVecino({ anio: 2026, mes: 7 }, -1, l), { anio: 2026, mes: 7 });
  const anual = { desde: { anio: 2025, mes: 10 }, hasta: { anio: 2026, mes: 11 } };
  assert.deepEqual(G.mesVecino({ anio: 2026, mes: 0 }, -1, anual), { anio: 2025, mes: 11 });
  assert.deepEqual(G.mesVecino({ anio: 2025, mes: 11 }, 1, anual), { anio: 2026, mes: 0 });
  assert.deepEqual(G.mesVecino({ anio: 2026, mes: 5 }, 0, anual), { anio: 2026, mes: 5 });
});
test('calendario: lo que hubo en un día', () => {
  const e = estado([ses(dia(1, 18), ['dom', [5]]), ses(dia(1, 8), ['dom', [4]]), ses(dia(2), ['dom', [3]])], { otras: [{ fecha: dia(1), tipo: 'Yoga', min: 20, nota: '' }, { fecha: dia(3), tipo: 'Correr', min: 30, nota: '' }] });
  const d = G.delDia(e, '2026-12-21');
  assert.deepEqual(d.sesiones.map((s) => s.fecha), [dia(1, 8), dia(1, 18)]); assert.deepEqual(d.otras.map((o) => [o.tipo, o.i]), [['Yoga', 0]]);
  assert.equal(G.deClave('2026-12-21'), dia(1, 12));
});

test('semana contra semana: hasta el mismo momento, con valores de 0 a 1 contra la mayor', () => {
  const e = estado([ses(dia(1, 10), ['banca', [10, 10], 50]), ses(dia(0, 9), ['dom', [5, 5, 5]]), ses(dia(7, 10), ['banca', [10, 10, 10, 10], 50]), ses(dia(6, 9), ['dom', [5]]), ses(dia(5, 10), ['dom', [8, 8]])]);
  const v = G.semanaVs(e, AHORA), f = Object.fromEntries(v.filas.map((x) => [x.id, x]));
  assert.deepEqual(v.filas.map((x) => x.id), ['entrenos', 'series', 'kilos', 'minutos']); assert.equal(v.vacia, false);
  // A esta altura (martes 6 de la tarde) la semana pasada solo llevaba el martes: el miércoles y el jueves aún no cuentan
  assert.deepEqual([f.entrenos.esta, f.entrenos.misma, f.entrenos.pasada, f.entrenos.dif], [2, 1, 3, 1]);
  assert.deepEqual([f.series.esta, f.series.misma, f.series.pasada], [5, 4, 7]); assert.deepEqual([f.minutos.esta, f.minutos.misma, f.minutos.pasada], [90, 45, 135]);
  assert.deepEqual([f.kilos.esta, f.kilos.misma, f.kilos.pasada], [1000, 2000, 2000]); assert.equal(f.kilos.dif, -1000);
  assert.equal(f.kilos.vEsta, 0.5); assert.equal(f.kilos.vMisma, 1); assert.deepEqual([f.entrenos.vEsta, f.entrenos.vMisma], [1, 0.5]);
  assert.deepEqual(G.semanaVs(estado(), AHORA).filas.map((x) => [x.vEsta, x.vMisma]), [[0, 0], [0, 0], [0, 0], [0, 0]]);
  assert.equal(G.semanaVs(estado(), AHORA).vacia, true);
});

test('volumen por músculo: te falta, vas bien o te pasaste frente a las series por semana del objetivo', () => {
  const e = estado([ses(dia(1), ['dom', Array(12).fill(5)]), ses(dia(40), ['flex', Array(30).fill(10)]), ses(dia(2), ['correr', [600]])]);
  const v = G.volumenPorMusculo(e, 7, AHORA), m = Object.fromEntries(v.musculos.map((x) => [x.m, x]));
  assert.equal(v.objetivo, 'fuerza'); assert.deepEqual([v.bajo, v.alto], [6, 14]); assert.equal(v.series, 12); // correr es cardio y no cuenta
  assert.deepEqual([m.dorsal.semana, m.dorsal.estado], [12, 'bien']); assert.equal(m.biceps.semana, 8); assert.equal(m.trapecio.estado, 'falta'); assert.equal(m.pecho.estado, 'falta'); assert.equal(m.pecho.semana, 0);
  assert.equal(v.musculos[0].m, 'dorsal'); assert.deepEqual(v.musculos.map((x) => x.semana), [...v.musculos.map((x) => x.semana)].sort((a, b) => b - a));
  assert.ok(Math.abs(v.franja[0] - 6 / 21) < 1e-9 && Math.abs(v.franja[1] - 14 / 21) < 1e-9); assert.ok(m.dorsal.v > v.franja[0] && m.dorsal.v < v.franja[1] + 0.3);
  const pasado = G.volumenPorMusculo(estado([ses(dia(1), ['dom', Array(20).fill(5)])]), 7, AHORA).musculos.find((x) => x.m === 'dorsal');
  assert.deepEqual([pasado.semana, pasado.estado, pasado.tono, pasado.v], [20, 'paso', 1, 20 / 21]);
  // En 28 días se compara el promedio por semana
  const largo = G.volumenPorMusculo(e, 28, AHORA), d = largo.musculos.find((x) => x.m === 'dorsal'), p = largo.musculos.find((x) => x.m === 'pecho');
  assert.deepEqual([d.series, d.semana], [12, 3]); assert.equal(d.estado, 'falta'); assert.equal(largo.series, 12);
  assert.deepEqual([p.series, p.semana], [0, 0]); // la serie de pecho de hace 40 días queda fuera
  assert.equal(G.volumenPorMusculo(estado([], { perfil: { sexo: 'h', objetivo: 'musculo', dias: 4 } }), 7, AHORA).bajo, 10);
  assert.equal(G.volumenPorMusculo({ ...estado(), perfil: null }, 7, AHORA).objetivo, 'fuerza');
});

test('un ejercicio en el tiempo: mejor serie, volumen y máximo estimado, en 3 meses, 1 año o todo', () => {
  const e = estado([ses(dia(200), ['dom', [4, 4]], ['banca', [8, 8, 8], 55]), ses(dia(60), ['dom', [5, 5, 4]], ['banca', [8, 8, 8], 60]), ses(dia(10), ['dom', [7, 6, 6]], ['banca', [8, 8, 8], 62.5]), ses(dia(5), ['colgado', [30, 40]])]);
  const pts = (id, m, p) => G.evolucion(e, id, m, p, AHORA).puntos.map((x) => x.v);
  assert.deepEqual(pts('dom', 'serie', 'todo'), [4, 5, 7]); assert.deepEqual(pts('dom', 'serie', '1a'), [4, 5, 7]); assert.deepEqual(pts('dom', 'serie', '3m'), [5, 7]);
  assert.deepEqual(pts('dom', 'volumen', 'todo'), [8, 14, 19]);
  assert.deepEqual(pts('banca', 'serie', 'todo'), [55, 60, 62.5]); assert.deepEqual(pts('banca', 'volumen', 'todo'), [1320, 1440, 1500]);
  assert.deepEqual(pts('banca', 'rm', '3m'), [76, 79.2]); // 60 x (1 + 8 / 30) y 62,5 x (1 + 8 / 30)
  const a = G.evolucion(e, 'banca', 'rm', 'todo', AHORA), b = G.evolucion(e, 'dom', 'rm', 'todo', AHORA);
  assert.deepEqual([a.hayRm, a.unidad, a.medida], [true, ' kg', 'rm']); assert.deepEqual([b.hayRm, b.unidad, b.medida], [false, '', 'serie']); // sin peso no hay máximo estimado
  assert.equal(G.evolucion(e, 'colgado', 'serie', 'todo', AHORA).unidad, ' s'); assert.deepEqual(pts('colgado', 'volumen', 'todo'), [70]);
  assert.deepEqual(G.evolucion(e, 'dom', 'serie', 'raro', AHORA).puntos.length, 3); assert.equal(G.evolucion(e, 'dom', 'raro', 'todo', AHORA).medida, 'serie');
  assert.equal(G.evolucion(e, 'no-existe', 'serie', 'todo', AHORA), null);
  assert.deepEqual(G.evolucion(estado(), 'dom', 'serie', '3m', AHORA).puntos, []);
  assert.deepEqual(G.ejerciciosHechos(e).map((x) => [x.id, x.veces]), [['dom', 3], ['banca', 3], ['colgado', 1]]);
});
test('ejercicios hechos: no cuentan las series sin hacer ni el calentamiento, ni los ejercicios que ya no existen', () => {
  const s = ses(dia(2), ['dom', [5]], ['flex', [10]], ['ya-no-existe', [3]]);
  s.items[1].series = [{ r: 10, ok: false }, { r: 10, ok: true, t: 'c' }];
  assert.deepEqual(G.ejerciciosHechos(estado([s])).map((x) => x.id), ['dom']);
});

test('récords: lo que cada sesión rompió, de lo más nuevo a lo más viejo, y la primera vez no es récord', () => {
  const e = estado([ses(dia(30), ['dom', [5]]), ses(dia(20), ['dom', [6]]), ses(dia(10), ['dom', [5]]), ses(dia(3), ['dom', [7]]), ses(dia(25), ['flex', [10]])]);
  const r = G.recordsRecientes(e);
  assert.deepEqual(r.map((x) => [x.ej, x.tipo, x.texto, x.antes, x.fecha]), [['dom', 'Mejor serie', '7 repeticiones', '6 repeticiones', dia(3)], ['dom', 'Mejor serie', '6 repeticiones', '5 repeticiones', dia(20)]]);
  assert.equal(G.recordsRecientes(e, 1).length, 1); assert.deepEqual(G.recordsRecientes(estado()), []); assert.deepEqual(G.recordsRecientes(estado([ses(dia(3), ['dom', [7]])])), []);
  const marcas = G.marcasDelDia(e, e.sesiones[3]); assert.deepEqual(marcas.map((x) => x.texto), ['7 repeticiones']);
  assert.deepEqual(G.marcasDelDia(e, e.sesiones[0]), []);
  assert.equal(G.recordsDe(e), G.recordsDe(e)); // sin cambios, no se recalcula
});

test('historial: de lo más nuevo a lo más viejo, por mes, de 20 en 20', () => {
  const s = Array.from({ length: 45 }, (_, i) => ses(new Date(2026, 11, 22 - i * 2, 10).getTime(), ['dom', [5, 5]]));
  const h = G.historialPorMes(estado(s.reverse()), 20);
  assert.equal(h.total, 45); assert.equal(h.quedan, 25); assert.equal(h.meses.reduce((n, m) => n + m.sesiones.length, 0), 20);
  assert.deepEqual(h.meses.map((m) => m.clave), ['2026-12', '2026-11']);
  assert.ok(h.meses[0].sesiones.every((x, i, l) => !i || l[i - 1].fecha > x.fecha)); assert.equal(h.meses[0].total, 11); // diciembre: 22, 20, ... 2
  assert.equal(h.meses[1].sesiones.length, 9); assert.equal(h.meses[1].total, 15); // de noviembre se ven 9 de 15
  const todo = G.historialPorMes(estado(s), 100); assert.equal(todo.quedan, 0); assert.equal(todo.meses.length, 4);
  assert.deepEqual(G.historialPorMes(estado()), { meses: [], total: 0, quedan: 0 });
  assert.deepEqual(G.resumenSesion(ses(dia(1), ['banca', [10, 10], 50], ['dom', [5]])), { ejercicios: 2, series: 3, kg: 1000, min: 45 });
});

test('tu año: el actual si ya tiene entrenos y, si no, el último', () => {
  const e = estado([ses(new Date(2026, 4, 3, 10).getTime(), ['dom', [5]]), ses(new Date(2026, 4, 3, 18).getTime(), ['dom', [5]]), ses(new Date(2026, 6, 1).getTime(), ['dom', [5]])]);
  assert.deepEqual(G.anioDeResumen(e, new Date(2026, 11, 1).getTime()), { anio: 2026, entrenos: 3, dias: 2 });
  assert.equal(G.anioDeResumen(e, new Date(2027, 0, 5).getTime()).anio, 2026);
  e.sesiones.push(ses(new Date(2027, 0, 4).getTime(), ['dom', [5]]));
  assert.deepEqual(G.anioDeResumen(e, new Date(2027, 0, 5).getTime()), { anio: 2027, entrenos: 1, dias: 1 });
  assert.equal(G.anioDeResumen(estado(), AHORA), null);
});

test('huella y memoria: cambia con cualquier edición de una serie y los cálculos pesados se reusan si nada cambió', () => {
  const e = estado([ses(dia(3), ['dom', [5, 5]]), ses(dia(1), ['flex', [10]])]), antes = G.huella(e);
  assert.equal(G.huella(structuredClone(e)), antes);
  const otra = structuredClone(e); otra.sesiones[0].items[0].series[1].r = 6; assert.notEqual(G.huella(otra), antes);
  const kg = structuredClone(e); kg.sesiones[1].items[0].series[0].kg = 5; assert.notEqual(G.huella(kg), antes);
  const mas = structuredClone(e); mas.otras.push({ fecha: dia(2), tipo: 'Yoga', min: 10, nota: '' }); assert.notEqual(G.huella(mas), antes);
  const l = G.logrosDe(e, AHORA); assert.equal(G.logrosDe(e, AHORA), l); assert.deepEqual(l, G.logros(e, AHORA));
  assert.notEqual(G.logrosDe(otra, AHORA), l); assert.notEqual(G.logrosDe(otra, AHORA + 2 * DIA), G.logrosDe(otra, AHORA));
});
