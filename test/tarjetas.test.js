import test from 'node:test';
import assert from 'node:assert/strict';
import { estadoInicial, clave } from '../public/logica/logica.js';
import {
  FORMATOS, analizarPedido, construirTarjeta, partirLineas, ajustarTamano, elegirFilas,
  formatearNumero, formatearMinutos, formatearFecha, formatearSerieCorta,
} from '../public/logica/tarjetas.js';

const DIA = 864e5;
const AHORA = new Date(2026, 11, 22, 12, 0, 0).getTime();

function estadoBase() {
  const s = estadoInicial();
  s.perfil = {
    nombre: 'Diego', sexo: 'h', dias: 4, objetivo: 'fuerza',
    equipo: ['barra', 'paralelas', 'gimnasio'], molestias: [],
  };
  s.niveles = { flexion: 2, dominada: 3, fondo: 2, pino: 1, pierna: 1, core: 1, remo: 2, posterior: 1 };
  s.peso = [{ t: AHORA - 10 * DIA, kg: 74 }];
  return s;
}

function sesionEjemplo(fecha, nombre, items, min = 48) {
  return { fecha, nombre, min, items };
}

test('formatos: Historia 1080x1920 y Publicación 1080x1350', () => {
  assert.deepEqual([FORMATOS.historia.ancho, FORMATOS.historia.alto], [1080, 1920]);
  assert.deepEqual([FORMATOS.publicacion.ancho, FORMATOS.publicacion.alto], [1080, 1350]);
});

test('partirLineas: acomoda nombres largos sin pasarse del ancho ni del límite de líneas', () => {
  const medir = (t) => t.length * 20;
  const dos = partirLineas('Entrenamiento completo de torso superior con lastre extra', 320, medir, 2);
  assert.equal(dos.length, 2);
  for (const l of dos) assert.ok(medir(l) <= 320, `se pasó: ${l}`);
  assert.ok(dos[1].endsWith('…'));

  const unaPalabra = partirLineas('Supercalisteniaextremadamenteancha', 200, medir, 2);
  assert.equal(unaPalabra.length, 2);
  for (const l of unaPalabra) assert.ok(medir(l) <= 200, `se pasó: ${l}`);
});

test('ajustarTamano: reduce el tamaño hasta que quepa sin recorte y trunca si supera el mínimo', () => {
  const medirConTam = (tam, t) => t.length * tam * 0.55;
  const r = ajustarTamano('Torso superior con lastre', 600, 90, 24, medirConTam, 1, 5);
  assert.ok(r.tam < 90);
  assert.ok(r.tam >= 24);
  assert.equal(r.lineas.length, 1);
  assert.ok(!r.lineas[0].endsWith('…'));

  const apretado = ajustarTamano('Entrenamiento extremadamente largo que no cabe ni al mínimo', 300, 90, 40, medirConTam, 1, 5);
  assert.equal(apretado.tam, 40);
  assert.ok(apretado.lineas[0].endsWith('…'));
});

test('elegirFilas: con 9 ejercicios reserva línea de resumen y nunca se pasa del alto', () => {
  const filas = Array.from({ length: 9 }, (_, i) => ({ nombre: `Ejercicio ${i + 1}` }));
  const r = elegirFilas(filas, 450, 80, 50);
  assert.equal(r.visibles.length, 5);
  assert.equal(r.ocultas, 4);
  assert.ok(r.visibles.length * 80 + 50 <= 450);

  const caben = elegirFilas(filas.slice(0, 3), 450, 80, 50);
  assert.equal(caben.visibles.length, 3);
  assert.equal(caben.ocultas, 0);
});

test('formateo: decimales con coma, duración legible y fechas sin textos prohibidos', () => {
  assert.equal(formatearNumero(2.5, 1), '2,5');
  assert.equal(formatearMinutos(45), '45 min');
  assert.equal(formatearMinutos(90), '1 h 30 min');
  assert.equal(formatearFecha('2026-12-22', true), '22 de diciembre de 2026');
  assert.equal(formatearSerieCorta({ unidad: 'r' }, { r: 10, kg: 62.5 }), '10 × 62,5 kg');
  assert.equal(formatearSerieCorta({ unidad: 's' }, { r: 35 }), '35 s');
});

test('analizarPedido: separa tipo y argumento correctamente', () => {
  assert.deepEqual(analizarPedido('rango'), { tipo: 'rango', valor: '' });
  assert.deepEqual(analizarPedido('marca:dom'), { tipo: 'marca', valor: 'dom' });
  assert.deepEqual(analizarPedido('dia:2026-12-22'), { tipo: 'dia', valor: '2026-12-22' });
});

test('tarjeta sesion: incluye totales, marcas del día, ejercicios y respeta mostrarNombre', () => {
  const e = estadoBase();
  const antes = AHORA - 5 * DIA;
  const hoy = AHORA - DIA;
  e.sesiones = [
    sesionEjemplo(antes, 'Torso anterior', [
      { ej: 'dom', series: [{ r: 8, ok: true }, { r: 8, ok: true }] },
      { ej: 'banca', series: [{ r: 8, kg: 60, ok: true }] },
    ], 42),
    sesionEjemplo(hoy, 'Torso fuerte de fin de año', [
      { ej: 'dom', series: [{ r: 12, ok: true }, { r: 10, ok: true }] },
      { ej: 'banca', series: [{ r: 8, kg: 65, ok: true }, { r: 8, kg: 65, ok: true }] },
      { ej: 'flex', series: [{ r: 18, ok: true }] },
    ], 54),
  ];

  const sinNombre = construirTarjeta(e, `sesion:${hoy}`, { mostrarNombre: false });
  assert.equal(sinNombre.ok, true);
  assert.equal(sinNombre.autor, '');
  assert.equal(sinNombre.datos.ejercicios.length, 3);
  assert.equal(sinNombre.datos.marcas.length, 2);
  assert.ok(sinNombre.datos.protagonista.valor.includes('kg'));
  assert.ok(!sinNombre.textoAlt.includes('Diego'));

  const conNombre = construirTarjeta(e, `sesion:${clave(hoy)}`, { mostrarNombre: true, formato: 'publicacion' });
  assert.equal(conNombre.ok, true);
  assert.equal(conNombre.autor, 'Diego');
  assert.equal(conNombre.formato, 'publicacion');
  assert.ok(conNombre.textoAlt.includes('Diego'));

  const noExiste = construirTarjeta(e, 'sesion:1999-01-01');
  assert.equal(noExiste.ok, false);
});

test('tarjeta rango: calcula total, 6 grupos y falla limpio cuando faltan datos', () => {
  const vacio = estadoInicial();
  assert.equal(construirTarjeta(vacio, 'rango').ok, false);

  const e = estadoBase();
  const t = construirTarjeta(e, 'rango');
  assert.equal(t.ok, true);
  assert.equal(t.datos.escala, 'Rangos de Palanca');
  assert.equal(t.datos.grupos.length, 6);
  assert.ok(t.datos.total.texto);
  assert.ok(t.textoAlt.includes('Rangos de Palanca'));
});

test('tarjeta anio: arma resumen anual y maneja año sin sesiones', () => {
  const e = estadoBase();
  assert.equal(construirTarjeta(e, 'anio', { ahora: AHORA }).ok, false);

  e.sesiones = [
    sesionEjemplo(AHORA - 30 * DIA, 'Torso A', [{ ej: 'dom', series: [{ r: 8, ok: true }] }], 45),
    sesionEjemplo(AHORA - 2 * DIA, 'Torso B', [{ ej: 'dom', series: [{ r: 11, ok: true }] }, { ej: 'flex', series: [{ r: 15, ok: true }] }], 55),
  ];
  const t = construirTarjeta(e, 'anio', { ahora: AHORA });
  assert.equal(t.ok, true);
  assert.equal(t.datos.anio, 2026);
  assert.equal(t.datos.entrenos, 2);
  assert.equal(t.datos.favorito.nombre, 'Dominada');
  assert.ok(!/[→←—·!]/.test(t.textoAlt));
});

test('tarjeta marca: devuelve mejor serie, pose del ejercicio y estado vacío sin historial', () => {
  const e = estadoBase();
  assert.equal(construirTarjeta(e, 'marca:dom').ok, false);
  assert.equal(construirTarjeta(e, 'marca:no-existe').ok, false);

  e.sesiones = [
    sesionEjemplo(AHORA - 3 * DIA, 'Torso', [{ ej: 'banca', series: [{ r: 8, kg: 70, ok: true }, { r: 6, kg: 75, ok: true }] }], 50),
  ];
  const t = construirTarjeta(e, 'marca:banca');
  assert.equal(t.ok, true);
  assert.equal(t.datos.pose, 'banca');
  assert.ok(t.datos.mejorSerie.includes('75'));
  assert.ok(t.datos.detalles.some((d) => d.etiqueta.includes('1 rep')));
});

test('tarjeta escaneo: solo incluye cifras, nunca fotos', () => {
  const e = estadoBase();
  const tEsc = AHORA - DIA;
  e.escaneos = [{
    t: tEsc,
    fotos: { frente: 'id-secreto-123' },
    medida: { simetria: 0.94, hombroCintura: 1.44, cintura: 80.5, fotoUrl: 'no-debe-salir' },
    ia: { total: 84, grupos: { pecho: 82, espalda: 88, hombros: 80, brazos: 78, core: 81, piernas: 76 } },
  }];
  const t = construirTarjeta(e, `escaneo:${tEsc}`);
  assert.equal(t.ok, true);
  assert.equal(t.datos.protagonista.valor, '84');
  assert.equal(t.datos.grupos.length, 6);
  assert.ok(!JSON.stringify(t).includes('id-secreto-123'));
  assert.ok(!JSON.stringify(t).includes('no-debe-salir'));
  assert.equal(construirTarjeta(e, 'escaneo:99999').ok, false);
});

test('tarjeta dia: suma v [kcal, p, c, g, ...] según docs/nutricion.md y exige datos', () => {
  const e = estadoBase();
  assert.equal(construirTarjeta(e, 'dia:2026-12-22').ok, false);
  assert.equal(construirTarjeta(e, 'dia:fecha-mala').ok, false);

  e.nutricion = {
    plan: { entreno: false, comidas: [{ id: 'desayuno', nombre: 'Desayuno', parte: 0.25 }, { id: 'almuerzo', nombre: 'Almuerzo', parte: 0.35 }] },
    meta: { kcal: 2400, p: 160, c: 260, g: 75, fibra: 32, agua: 2500 },
  };
  e.comidas = [
    {
      id: 'c1',
      t: AHORA,
      dia: '2026-12-22',
      comida: 'desayuno',
      items: [
        { id: 'huevo-revuelto', nombre: 'Huevo revuelto', g: 180, v: [290, 21, 3, 21, 0, 2, 6, 260] },
        { id: 'avena', nombre: 'Avena', g: 80, v: [300, 11, 52, 6, 8, null, 1, 5] },
      ],
    },
    {
      id: 'c2',
      t: AHORA + 1000,
      dia: '2026-12-22',
      comida: 'almuerzo',
      items: [{ id: 'pollo-arroz', nombre: 'Pollo con arroz', g: 350, v: [620, 52, 68, 14, 4, 1, 3, 420] }],
    },
  ];

  const t = construirTarjeta(e, 'dia:2026-12-22');
  assert.equal(t.ok, true);
  assert.equal(t.datos.kcal, 1210);
  assert.equal(t.datos.metaKcal, 2400);
  const prot = t.datos.macros.find((m) => m.id === 'p');
  const carb = t.datos.macros.find((m) => m.id === 'c');
  const grasa = t.datos.macros.find((m) => m.id === 'g');
  assert.equal(prot.gramos, 84);
  assert.equal(carb.gramos, 123);
  assert.equal(grasa.gramos, 41);
  assert.deepEqual(t.datos.comidas.map((c) => c.nombre), ['Desayuno', 'Almuerzo']);
});
