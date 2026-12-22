// Lógica pura para tarjetas compartibles: armado de datos, ajuste de textos y selección de filas.
import { EJ } from '../datos/datos.js';
import { totales, resumenAnual, marcas, marcasNuevas, clave, vale, enLista } from './logica.js';
import { metaDe } from './nutricion.js';
import { fuerza, rangoDe, puntosDe, pesoEn, GRUPOS } from './rangos.js';

export const FORMATOS = {
  historia: { id: 'historia', nombre: 'Historia', ancho: 1080, alto: 1920, proporcion: '9 / 16' },
  publicacion: { id: 'publicacion', nombre: 'Publicación', ancho: 1080, alto: 1350, proporcion: '4 / 5' },
};

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const DIAS_SEMANA = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

// Etiquetas legibles para las cifras conocidas del escaneo corporal
const MEDIDAS_ESCANEO = {
  simetria: { etiqueta: 'Simetría', tipo: 'porcentaje' },
  hombroCintura: { etiqueta: 'Hombro a cintura', tipo: 'razon' },
  cinturaCadera: { etiqueta: 'Cintura a cadera', tipo: 'razon' },
  cinturaEstatura: { etiqueta: 'Cintura a estatura', tipo: 'razon' },
  grasa: { etiqueta: 'Grasa estimada', tipo: 'porcentaje' },
  postura: { etiqueta: 'Postura', tipo: 'puntos' },
  hombros: { etiqueta: 'Inclinación de hombros', tipo: 'grados' },
  pecho: { etiqueta: 'Pecho', tipo: 'cm' },
  cintura: { etiqueta: 'Cintura', tipo: 'cm' },
  cadera: { etiqueta: 'Inclinación de cadera', tipo: 'grados' },
  hombroCadera: { etiqueta: 'Hombro a cadera', tipo: 'razon' },
  piernaTorso: { etiqueta: 'Pierna a tronco', tipo: 'razon' },
  cabeza: { etiqueta: 'Cabeza hacia adelante', tipo: 'grados' },
  tronco: { etiqueta: 'Tronco hacia adelante', tipo: 'grados' },
  cuello: { etiqueta: 'Cuello', tipo: 'cm' },
  brazo: { etiqueta: 'Brazo', tipo: 'cm' },
  muslo: { etiqueta: 'Muslo', tipo: 'cm' },
  pantorrilla: { etiqueta: 'Pantorrilla', tipo: 'cm' },
};

/* ---------- Formato de cifras y fechas ---------- */

export function formatearNumero(valor, decimales = 1) {
  const numero = Number(valor);
  if (!Number.isFinite(numero)) return '0';
  try {
    return numero.toLocaleString('es-CO', { maximumFractionDigits: decimales });
  } catch {
    // Respaldo simple con coma decimal si el entorno no tiene datos de idioma
    const fijo = Number(numero.toFixed(decimales));
    return String(fijo).replace('.', ',');
  }
}

// Convierte una fecha AAAA-MM-DD a mediodía local para evitar saltos por huso horario
export function fechaDesdeClave(texto) {
  if (typeof texto !== 'string') return null;
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto.trim());
  if (!partes) return null;
  const anio = Number(partes[1]), mes = Number(partes[2]), dia = Number(partes[3]);
  const fecha = new Date(anio, mes - 1, dia, 12, 0, 0, 0);
  if (fecha.getFullYear() !== anio || fecha.getMonth() !== mes - 1 || fecha.getDate() !== dia) return null;
  return fecha.getTime();
}

export function formatearFecha(valor, incluirAnio = false) {
  const tiempo = typeof valor === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(valor) ? fechaDesdeClave(valor) : Number(valor);
  if (!Number.isFinite(tiempo)) return '';
  const fecha = new Date(tiempo);
  const dia = fecha.getDate();
  const mes = MESES[fecha.getMonth()].toLowerCase();
  return incluirAnio ? `${dia} de ${mes} de ${fecha.getFullYear()}` : `${dia} de ${mes}`;
}

export function formatearMinutos(minutos) {
  const total = Math.max(0, Math.round(Number(minutos) || 0));
  if (total < 60) return `${formatearNumero(total, 0)} min`;
  const horas = Math.floor(total / 60), resto = total % 60;
  return resto ? `${formatearNumero(horas, 0)} h ${resto} min` : `${formatearNumero(horas, 0)} h`;
}

export function formatearSerieCorta(ej, serie) {
  if (!serie) return '';
  const esTiempo = ej?.unidad === 's';
  const cant = formatearNumero(serie.r, 0);
  if (serie.kg) return `${cant}${esTiempo ? ' s' : ''} × ${formatearNumero(serie.kg, 1)} kg`;
  return esTiempo ? `${cant} s` : `${cant} rep`;
}

function pluralSimple(n, uno, varios) {
  return `${formatearNumero(n, 0)} ${n === 1 ? uno : varios}`;
}

/* ---------- Ajuste de textos y filas ---------- */

// Estima ancho cuando no hay contexto de lienzo disponible (pruebas unitarias)
const medirAproximado = (tam) => (texto) => String(texto ?? '').length * tam * 0.56;

// Recorta una línea con puntos suspensivos hasta que quepa en anchoMax
function recortarLinea(texto, anchoMax, medir) {
  const limpio = String(texto ?? '').trim();
  if (medir(limpio) <= anchoMax) return limpio;
  let izq = 0, der = limpio.length;
  while (izq < der) {
    const mid = Math.ceil((izq + der) / 2);
    if (medir(`${limpio.slice(0, mid).trimEnd()}…`) <= anchoMax) izq = mid;
    else der = mid - 1;
  }
  return izq > 0 ? `${limpio.slice(0, izq).trimEnd()}…` : '…';
}

// Parte un texto en varias líneas sin superar anchoMax ni maxLineas
export function partirLineas(texto, anchoMax, medir = medirAproximado(36), maxLineas = 2) {
  const limpio = String(texto ?? '').replace(/\s+/g, ' ').trim();
  if (!limpio) return [];
  const limite = Math.max(1, maxLineas);
  const palabras = limpio.split(' ');
  const lineas = [];
  let actual = '';

  for (let i = 0; i < palabras.length; i++) {
    const palabra = palabras[i];
    const prueba = actual ? `${actual} ${palabra}` : palabra;
    if (medir(prueba) <= anchoMax) {
      actual = prueba;
      continue;
    }
    if (!actual) {
      // Palabra más ancha que toda la caja: se parte en su lugar
      if (lineas.length === limite - 1) return [...lineas, recortarLinea(palabras.slice(i).join(' '), anchoMax, medir)];
      let corte = palabra.length;
      while (corte > 1 && medir(palabra.slice(0, corte)) > anchoMax) corte--;
      lineas.push(palabra.slice(0, corte));
      palabras[i] = palabra.slice(corte);
      i--;
      continue;
    }
    if (lineas.length === limite - 1) {
      return [...lineas, recortarLinea(`${actual} ${palabras.slice(i).join(' ')}`, anchoMax, medir)];
    }
    lineas.push(actual);
    actual = palabra;
  }
  if (actual) lineas.push(medir(actual) <= anchoMax ? actual : recortarLinea(actual, anchoMax, medir));
  return lineas.slice(0, limite);
}

// Reduce el tamaño de fuente por pasos hasta que el texto quepa sin recortarse
export function ajustarTamano(texto, anchoMax, tamInicial, tamMin, medirConTam, maxLineas = 1, paso = 4) {
  const limpio = String(texto ?? '').replace(/\s+/g, ' ').trim();
  const medirFn = typeof medirConTam === 'function' ? medirConTam : (tam) => medirAproximado(tam);
  for (let tam = tamInicial; tam >= tamMin; tam -= Math.max(1, paso)) {
    const medir = (t) => medirFn(tam, t);
    const lineas = partirLineas(limpio, anchoMax, medir, maxLineas);
    const sinRecorte = !lineas.some((l) => l.endsWith('…'));
    if (sinRecorte && lineas.length <= maxLineas) return { tam, lineas };
  }
  const medirMin = (t) => medirFn(tamMin, t);
  return { tam: tamMin, lineas: partirLineas(limpio, anchoMax, medirMin, maxLineas) };
}

// Decide cuántas filas caben en una zona y reserva espacio para la línea de resumen si sobran
export function elegirFilas(filas, altoDisponible, altoFila, altoResumen = altoFila) {
  const lista = Array.isArray(filas) ? filas : [];
  if (!lista.length || altoDisponible <= 0 || altoFila <= 0) return { visibles: [], ocultas: lista.length };
  const cabenTodas = Math.floor(altoDisponible / altoFila);
  if (lista.length <= cabenTodas) return { visibles: lista, ocultas: 0 };
  const cabenConResumen = Math.max(0, Math.floor((altoDisponible - altoResumen) / altoFila));
  const visibles = lista.slice(0, cabenConResumen);
  return { visibles, ocultas: lista.length - visibles.length };
}

/* ---------- Lectura del pedido ---------- */

export function analizarPedido(x) {
  const texto = String(x ?? '').trim();
  if (!texto) return { tipo: '', valor: '' };
  const indice = texto.indexOf(':');
  if (indice < 0) return { tipo: texto.toLowerCase(), valor: '' };
  return { tipo: texto.slice(0, indice).toLowerCase(), valor: texto.slice(indice + 1).trim() };
}

function autorDe(estado, mostrarNombre) {
  if (!mostrarNombre) return '';
  return String(estado?.perfil?.nombre ?? '').trim();
}

function nombreSeguro(texto) {
  return String(texto || 'tarjeta')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'tarjeta';
}

/* ---------- Constructores por tipo de tarjeta ---------- */

function mejorSerieDeItem(estado, fechaSesion, item) {
  const ej = EJ[item.ej];
  const seriesValidas = (item.series || []).filter(vale);
  if (!seriesValidas.length) return null;
  const pc = pesoEn(estado, fechaSesion);
  const sexo = estado.perfil?.sexo;
  const mejor = seriesValidas.reduce((acc, serie) => {
    const pts = ej ? (puntosDe(ej, serie, pc, sexo) ?? serie.r + (serie.kg || 0) * 100) : serie.r + (serie.kg || 0) * 100;
    return !acc || pts > acc.pts ? { pts, serie } : acc;
  }, null);
  return {
    id: item.ej,
    nombre: ej?.nombre || item.nombre || item.ej,
    mejor: formatearSerieCorta(ej, mejor.serie),
    series: seriesValidas.length,
  };
}

function construirSesion(estado, valor, autor) {
  const sesiones = Array.isArray(estado?.sesiones) ? estado.sesiones : [];
  const numero = Number(valor);
  const sesion = sesiones.find((s) => String(s.fecha) === valor || (Number.isFinite(numero) && s.fecha === numero))
    || [...sesiones].sort((a, b) => b.fecha - a.fecha).find((s) => clave(s.fecha) === valor);

  if (!sesion) {
    return {
      ok: false, tipo: 'sesion', tituloHoja: 'Compartir entreno',
      motivo: 'No encontramos ese entreno en tu historial.',
      sugerencia: 'Registra una sesión completa y vuelve a tocar compartir.',
    };
  }

  const resumen = totales([sesion]);
  const ejercicios = (sesion.items || []).map((it) => mejorSerieDeItem(estado, sesion.fecha, it)).filter(Boolean);
  if (!resumen.series && !ejercicios.length) {
    return {
      ok: false, tipo: 'sesion', tituloHoja: 'Compartir entreno',
      motivo: 'Este entreno no tiene series completadas.',
      sugerencia: 'Marca al menos una serie hecha para generar la imagen.',
    };
  }

  // Compara contra sesiones anteriores para sacar solo las marcas rotas ese día
  let marcasDia = [];
  try {
    const previo = { ...estado, sesiones: sesiones.filter((s) => s.fecha < sesion.fecha) };
    marcasDia = marcasNuevas(previo, sesion.items || []).map((m) => ({
      ej: m.ej,
      nombre: EJ[m.ej]?.nombre || m.ej,
      tipo: m.tipo,
      texto: m.texto,
    }));
  } catch {
    marcasDia = [];
  }

  const protagonista = resumen.kg > 0
    ? { valor: `${formatearNumero(resumen.kg, 0)} kg`, etiqueta: 'Kilos movidos' }
    : resumen.reps > 0
      ? { valor: formatearNumero(resumen.reps, 0), etiqueta: resumen.reps === 1 ? 'Repetición' : 'Repeticiones' }
      : { valor: `${formatearNumero(resumen.segundos, 0)} s`, etiqueta: 'Tiempo bajo tensión' };

  const secundarios = [
    { etiqueta: 'Duración', valor: formatearMinutos(sesion.min) },
    { etiqueta: 'Series', valor: formatearNumero(resumen.series, 0) },
    resumen.kg > 0 && resumen.reps > 0
      ? { etiqueta: 'Repeticiones', valor: formatearNumero(resumen.reps, 0) }
      : { etiqueta: 'Ejercicios', valor: formatearNumero(ejercicios.length, 0) },
  ];

  const nombreEntreno = sesion.nombre || 'Entreno';
  const fechaTexto = formatearFecha(sesion.fecha, true);
  const textoAlt = [
    `Tarjeta de entreno de Palanca${autor ? ` de ${autor}` : ''}.`,
    `${nombreEntreno}, ${fechaTexto}.`,
    `${protagonista.etiqueta}: ${protagonista.valor}.`,
    secundarios.map((s) => `${s.etiqueta}: ${s.valor}`).join(', ') + '.',
    marcasDia.length ? `Marcas del día: ${marcasDia.map((m) => `${m.nombre} ${m.texto}`).join(', ')}.` : '',
    `Ejercicios: ${ejercicios.map((e) => `${e.nombre} ${e.mejor}`).join(', ')}.`,
  ].filter(Boolean).join(' ');

  return {
    ok: true,
    tipo: 'sesion',
    tituloHoja: 'Compartir entreno',
    tituloCompartir: `${nombreEntreno} en Palanca`,
    nombreArchivo: `palanca-entreno-${clave(sesion.fecha)}.png`,
    autor,
    datos: {
      nombre: nombreEntreno,
      fecha: fechaTexto,
      protagonista,
      secundarios,
      marcas: marcasDia,
      ejercicios,
    },
    textoAlt,
  };
}

function construirRango(estado, autor) {
  let medicion;
  try {
    medicion = fuerza(estado);
  } catch {
    medicion = null;
  }

  if (!medicion || medicion.total === null) {
    const faltantes = (medicion?.faltan || []).map((g) => GRUPOS[g]?.[0]?.toLowerCase()).filter(Boolean);
    return {
      ok: false, tipo: 'rango', tituloHoja: 'Compartir rango',
      motivo: 'Todavía no hay datos suficientes para calcular tu rango total.',
      sugerencia: faltantes.length
        ? `Registra ejercicios de ${enLista(faltantes)} para desbloquear tu rango.`
        : 'Registra algunos entrenos y vuelve aquí para compartir tu rango.',
    };
  }

  const total = rangoDe(medicion.total);
  const grupos = Object.entries(GRUPOS).map(([id, [nombre]]) => {
    const pts = medicion.grupos[id];
    const rango = pts === null ? null : rangoDe(pts);
    return {
      id,
      nombre,
      puntos: pts === null ? null : Math.round(pts),
      rango,
      texto: rango ? rango.texto : 'Sin datos',
    };
  });

  const puntosTotal = Math.round(medicion.total);
  const textoAlt = [
    `Tarjeta de Rangos de Palanca${autor ? ` de ${autor}` : ''}.`,
    `Rango total: ${total.texto} con ${puntosTotal} puntos sobre 100.`,
    `Grupos: ${grupos.map((g) => `${g.nombre} ${g.texto}`).join(', ')}.`,
  ].join(' ');

  return {
    ok: true,
    tipo: 'rango',
    tituloHoja: 'Compartir rango',
    tituloCompartir: `Rango ${total.texto} en Palanca`,
    nombreArchivo: `palanca-rango-${nombreSeguro(total.texto)}.png`,
    autor,
    datos: {
      escala: 'Rangos de Palanca',
      total,
      puntos: puntosTotal,
      grupos,
    },
    textoAlt,
  };
}

function construirAnio(estado, valor, autor, ahora) {
  const anioPedido = /^\d{4}$/.test(valor) ? Number(valor) : new Date(ahora).getFullYear();
  let resumen = null;
  try {
    // Evita fallos si una sesión del año no tiene ejercicios cargados
    const filtrado = { ...estado, sesiones: (estado?.sesiones || []).filter((s) => (s.items || []).length > 0) };
    resumen = resumenAnual(filtrado, anioPedido);
  } catch {
    resumen = null;
  }

  if (!resumen) {
    return {
      ok: false, tipo: 'anio', tituloHoja: 'Compartir resumen del año',
      motivo: `Todavía no tienes entrenos registrados en ${anioPedido}.`,
      sugerencia: 'Completa y guarda tu primer entreno del año para crear esta tarjeta.',
    };
  }

  const nombreFavorito = EJ[resumen.favorito?.ej]?.nombre || resumen.favorito?.ej || 'Sin favorito';
  const mesFuerte = MESES[resumen.mes] || '';
  const diaFuerte = DIAS_SEMANA[resumen.diaSemana] || '';
  const volumen = resumen.kg > 0
    ? { etiqueta: 'Kilos movidos', valor: `${formatearNumero(resumen.kg, 0)} kg` }
    : resumen.reps > 0
      ? { etiqueta: 'Repeticiones', valor: formatearNumero(resumen.reps, 0) }
      : { etiqueta: 'Tiempo', valor: `${formatearNumero(resumen.segundos, 0)} s` };

  const cambioRango = resumen.antes && resumen.ahora
    ? resumen.antes.texto === resumen.ahora.texto
      ? `Rango mantenido en ${resumen.ahora.texto}`
      : `De ${resumen.antes.texto} a ${resumen.ahora.texto}`
    : resumen.ahora ? `Rango ${resumen.ahora.texto}` : '';

  const textoAlt = [
    `Resumen del año ${resumen.anio} en Palanca${autor ? ` de ${autor}` : ''}.`,
    `${pluralSimple(resumen.entrenos, 'entreno', 'entrenos')}, ${pluralSimple(resumen.dias, 'día activo', 'días activos')}, ${formatearMinutos(resumen.min)}.`,
    `${formatearNumero(resumen.series, 0)} series, ${volumen.etiqueta.toLowerCase()}: ${volumen.valor}.`,
    `Ejercicio más repetido: ${nombreFavorito} en ${pluralSimple(resumen.favorito.veces, 'sesión', 'sesiones')}.`,
    mesFuerte ? `Mes más activo: ${mesFuerte}.` : '',
    cambioRango ? `${cambioRango}.` : '',
  ].filter(Boolean).join(' ');

  return {
    ok: true,
    tipo: 'anio',
    tituloHoja: `Compartir ${resumen.anio}`,
    tituloCompartir: `Mi ${resumen.anio} en Palanca`,
    nombreArchivo: `palanca-resumen-${resumen.anio}.png`,
    autor,
    datos: {
      anio: resumen.anio,
      entrenos: resumen.entrenos,
      dias: resumen.dias,
      tiempo: formatearMinutos(resumen.min),
      series: formatearNumero(resumen.series, 0),
      volumen,
      favorito: { nombre: nombreFavorito, veces: resumen.favorito.veces },
      mes: mesFuerte,
      diaSemana: diaFuerte,
      larga: resumen.larga ? { min: formatearMinutos(resumen.larga.min), nombre: resumen.larga.nombre || 'Entreno' } : null,
      antes: resumen.antes,
      ahora: resumen.ahora,
      cambioRango,
    },
    textoAlt,
  };
}

function construirMarca(estado, valor, autor) {
  const ej = EJ[valor];
  if (!ej) {
    return {
      ok: false, tipo: 'marca', tituloHoja: 'Compartir marca',
      motivo: 'No encontramos ese ejercicio en el catálogo.',
      sugerencia: 'Abre la ficha de un ejercicio con sesiones registradas y vuelve a intentar.',
    };
  }

  let m = null, rango = null;
  try {
    m = marcas(estado, ej.id);
    const f = fuerza(estado).ej[ej.id];
    rango = f ? rangoDe(f.puntos) : null;
  } catch {
    m = null;
  }

  if (!m?.serie) {
    return {
      ok: false, tipo: 'marca', tituloHoja: 'Compartir marca',
      motivo: `Todavía no tienes marcas en ${ej.nombre.toLowerCase()}.`,
      sugerencia: 'Registra al menos una serie completada de este ejercicio para compartir tu marca.',
    };
  }

  const detalles = [
    m.sesion ? { etiqueta: 'Más en una sesión', valor: m.sesion.texto } : null,
    m.rm?.kg ? { etiqueta: 'Máximo estimado a 1 rep', valor: `${formatearNumero(m.rm.kg, 1)} kg` } : null,
  ].filter(Boolean);

  const fechaMarca = formatearFecha(m.serie.fecha, true);
  const textoAlt = [
    `Tarjeta de marca personal en Palanca${autor ? ` de ${autor}` : ''}.`,
    `${ej.nombre}: mejor serie ${m.serie.texto}, lograda el ${fechaMarca}.`,
    rango ? `Rango en este ejercicio: ${rango.texto}.` : '',
    detalles.map((d) => `${d.etiqueta}: ${d.valor}`).join(', ') + (detalles.length ? '.' : ''),
  ].filter(Boolean).join(' ');

  return {
    ok: true,
    tipo: 'marca',
    tituloHoja: 'Compartir marca',
    tituloCompartir: `Marca en ${ej.nombre}`,
    nombreArchivo: `palanca-marca-${nombreSeguro(ej.id)}.png`,
    autor,
    datos: {
      id: ej.id,
      nombre: ej.nombre,
      pose: ej.pose,
      mejorSerie: m.serie.texto,
      fecha: fechaMarca,
      rango,
      detalles,
    },
    textoAlt,
  };
}

// La misma meta que muestra Nutrición, con el ajuste por entreno
function metaDelDia(estado, dia) { try { return metaDe(estado, dia); } catch { return estado?.nutricion?.meta || null; } }

function formatearMedidaEscaneo(claveMedida, valor) {
  const numero = Number(valor);
  if (!Number.isFinite(numero)) return null;
  const info = MEDIDAS_ESCANEO[claveMedida];
  const etiqueta = info?.etiqueta || claveMedida.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());
  if (info?.tipo === 'porcentaje') {
    const pct = numero > 0 && numero <= 1 ? numero * 100 : numero;
    return { clave: claveMedida, etiqueta, valor: `${formatearNumero(pct, 0)} %`, numerico: pct };
  }
  if (info?.tipo === 'razon') return { clave: claveMedida, etiqueta, valor: formatearNumero(numero, 2), numerico: numero };
  if (info?.tipo === 'cm') return { clave: claveMedida, etiqueta, valor: `${formatearNumero(numero, 1)} cm`, numerico: numero };
  if (info?.tipo === 'grados') return { clave: claveMedida, etiqueta, valor: `${formatearNumero(Math.abs(numero), 1)}°`, numerico: numero };
  if (info?.tipo === 'puntos') return { clave: claveMedida, etiqueta, valor: `${formatearNumero(numero, 0)}`, numerico: numero };
  return { clave: claveMedida, etiqueta, valor: formatearNumero(numero, 2), numerico: numero };
}

function construirEscaneo(estado, valor, autor) {
  const escaneos = Array.isArray(estado?.escaneos) ? estado.escaneos : [];
  const numero = Number(valor);
  const escaneo = escaneos.find((e) => String(e.t) === valor || (Number.isFinite(numero) && e.t === numero))
    || [...escaneos].sort((a, b) => b.t - a.t).find((e) => clave(e.t) === valor);

  if (!escaneo) {
    return {
      ok: false, tipo: 'escaneo', tituloHoja: 'Compartir escaneo',
      motivo: 'No encontramos ese escaneo corporal.',
      sugerencia: 'Haz un escaneo en la sección Cuerpo para compartir sus cifras.',
    };
  }

  // Solo se leen cifras de medida e ia; nunca fotos ni rutas de imagen
  const medidas = Object.entries(escaneo.medida || {})
    .filter(([k, v]) => typeof v === 'number' && Number.isFinite(v) && Object.hasOwn(MEDIDAS_ESCANEO, k))
    .map(([k, v]) => formatearMedidaEscaneo(k, v))
    .filter(Boolean);

  const conPuntajes = estado?.ajustes?.puntajes !== false;
  const gruposIa = Object.entries((conPuntajes && escaneo.ia?.grupos) || {})
    .map(([k, v]) => {
      const n = typeof v === 'number' ? v : Number(v?.puntos ?? v?.nota ?? v?.valor);
      if (!Number.isFinite(n)) return null;
      return { id: k, nombre: GRUPOS[k]?.[0] || k.replace(/^./, (c) => c.toUpperCase()), valor: n };
    })
    .filter(Boolean);

  const totalIa = conPuntajes && typeof escaneo.ia?.total === 'number' && Number.isFinite(escaneo.ia.total) ? escaneo.ia.total : null;

  if (totalIa === null && !medidas.length && !gruposIa.length) {
    return {
      ok: false, tipo: 'escaneo', tituloHoja: 'Compartir escaneo',
      motivo: 'Ese escaneo todavía no tiene cifras calculadas.',
      sugerencia: 'Completa el análisis del escaneo para poder compartir los números.',
    };
  }

  const protagonista = totalIa !== null
    ? { etiqueta: 'Puntaje general estimado', valor: formatearNumero(totalIa, 0), sufijo: totalIa <= 10 ? 'de 10' : 'de 100' }
    : { etiqueta: medidas[0]?.etiqueta || gruposIa[0].nombre, valor: medidas[0]?.valor || formatearNumero(gruposIa[0].valor, 0), sufijo: '' };

  const medidasRestantes = totalIa !== null ? medidas : medidas.slice(1);
  const fechaTexto = formatearFecha(escaneo.t, true);

  const textoAlt = [
    `Tarjeta con cifras del escaneo corporal en Palanca${autor ? ` de ${autor}` : ''}, sin fotografía.`,
    `Fecha: ${fechaTexto}.`,
    `${protagonista.etiqueta}: ${protagonista.valor}${protagonista.sufijo ? ` ${protagonista.sufijo}` : ''}.`,
    medidasRestantes.length ? `Medidas: ${medidasRestantes.map((m) => `${m.etiqueta} ${m.valor}`).join(', ')}.` : '',
    gruposIa.length ? `Grupos estimados: ${gruposIa.map((g) => `${g.nombre} ${formatearNumero(g.valor, 0)}`).join(', ')}.` : '',
    'Cifras estimadas.',
  ].filter(Boolean).join(' ');

  return {
    ok: true,
    tipo: 'escaneo',
    tituloHoja: 'Compartir escaneo',
    tituloCompartir: `Cifras de escaneo en Palanca`,
    nombreArchivo: `palanca-escaneo-${clave(escaneo.t)}.png`,
    autor,
    datos: {
      fecha: fechaTexto,
      protagonista,
      medidas: medidasRestantes,
      grupos: gruposIa,
    },
    textoAlt,
  };
}

const NOMBRES_COMIDA = {
  desayuno: 'Desayuno', almuerzo: 'Almuerzo', cena: 'Cena', merienda: 'Meriendas', meriendas: 'Meriendas',
};

function nombreComidaDe(comida, planComidas) {
  if (comida.nombre) return comida.nombre;
  const encontrada = (planComidas || []).find((x) => x.id === comida.comida);
  if (encontrada?.nombre) return encontrada.nombre;
  if (comida.comida && NOMBRES_COMIDA[comida.comida]) return NOMBRES_COMIDA[comida.comida];
  return comida.comida ? comida.comida.replace(/^./, (c) => c.toUpperCase()) : 'Comida';
}

function construirDia(estado, valor, autor) {
  const tiempoDia = fechaDesdeClave(valor);
  if (tiempoDia === null) {
    return {
      ok: false, tipo: 'dia', tituloHoja: 'Compartir nutrición',
      motivo: 'La fecha del día no es válida.',
      sugerencia: 'Abre un día en Nutrición y vuelve a tocar compartir.',
    };
  }

  // Cada comida puede traer dia ('AAAA-MM-DD') o marca de tiempo t
  const comidasDia = (Array.isArray(estado?.comidas) ? estado.comidas : [])
    .filter((c) => (c.dia ? c.dia === valor : clave(c.t) === valor));
  const planComidas = estado?.nutricion?.plan?.comidas;
  let kcal = 0, p = 0, c = 0, g = 0, fibra = 0, totalItems = 0;
  const listaComidas = comidasDia.map((comida) => {
    let kcalComida = 0;
    for (const it of comida.items || []) {
      // Orden oficial de docs/nutricion.md: v = [kcal, p, c, g, fibra, azucar, saturada, sodio]
      const vec = Array.isArray(it.v) ? it.v : null;
      const k = Number(vec ? vec[0] : it.kcal) || 0;
      const prot = Number(vec ? vec[1] : it.p) || 0;
      const carb = Number(vec ? vec[2] : it.c) || 0;
      const grasa = Number(vec ? vec[3] : (it.g_ ?? it.grasa ?? 0)) || 0;
      const fib = Number(vec ? vec[4] : it.fibra) || 0;
      kcal += k; p += prot; c += carb; g += grasa; fibra += fib; kcalComida += k; totalItems++;
    }
    return { nombre: nombreComidaDe(comida, planComidas), kcal: Math.round(kcalComida) };
  });

  const meta = metaDelDia(estado, valor);
  const tieneMeta = meta && Number(meta.kcal) > 0;
  if (!comidasDia.length || !totalItems || (kcal <= 0 && p <= 0 && c <= 0 && g <= 0)) {
    return {
      ok: false, tipo: 'dia', tituloHoja: 'Compartir nutrición',
      motivo: `No hay comidas registradas el ${formatearFecha(tiempoDia)}.`,
      sugerencia: 'Anota tus comidas en Nutrición para poder compartir el resumen del día.',
    };
  }

  const fechaTexto = formatearFecha(tiempoDia, true);
  const macros = [
    { id: 'p', nombre: 'Proteína', gramos: Math.round(p), meta: Number(meta?.p) > 0 ? Math.round(meta.p) : null, color: 'morado' },
    { id: 'c', nombre: 'Carbohidratos', gramos: Math.round(c), meta: Number(meta?.c) > 0 ? Math.round(meta.c) : null, color: 'menta' },
    { id: 'g', nombre: 'Grasa', gramos: Math.round(g), meta: Number(meta?.g) > 0 ? Math.round(meta.g) : null, color: 'coral' },
  ];

  const kcalRedondeadas = Math.round(kcal);
  const metaKcal = tieneMeta ? Math.round(meta.kcal) : null;
  const textoAlt = [
    `Tarjeta de nutrición del día en Palanca${autor ? ` de ${autor}` : ''}.`,
    `Fecha: ${fechaTexto}.`,
    metaKcal
      ? `Energía: ${formatearNumero(kcalRedondeadas, 0)} de ${formatearNumero(metaKcal, 0)} kcal.`
      : `Energía: ${formatearNumero(kcalRedondeadas, 0)} kcal.`,
    macros.map((m) => `${m.nombre}: ${formatearNumero(m.gramos, 0)} g${m.meta ? ` de ${formatearNumero(m.meta, 0)} g` : ''}`).join(', ') + '.',
    `${pluralSimple(listaComidas.length, 'comida registrada', 'comidas registradas')}.`,
  ].join(' ');

  return {
    ok: true,
    tipo: 'dia',
    tituloHoja: 'Compartir nutrición',
    tituloCompartir: `Nutrición del ${formatearFecha(tiempoDia)} en Palanca`,
    nombreArchivo: `palanca-nutricion-${valor}.png`,
    autor,
    datos: {
      fecha: fechaTexto,
      kcal: kcalRedondeadas,
      metaKcal,
      fibra: Math.round(fibra),
      avanceKcal: metaKcal ? kcalRedondeadas / metaKcal : null,
      macros,
      comidas: listaComidas,
    },
    textoAlt,
  };
}

// Punto único de entrada para armar cualquier tarjeta a partir del estado y del argumento x
export function construirTarjeta(estado, x, op = {}) {
  const { tipo, valor } = analizarPedido(x);
  const formato = FORMATOS[op.formato] ? op.formato : 'historia';
  const autor = autorDe(estado, Boolean(op.mostrarNombre));
  const ahora = op.ahora ?? Date.now();

  let resultado;
  switch (tipo) {
    case 'sesion': resultado = construirSesion(estado, valor, autor); break;
    case 'rango': resultado = construirRango(estado, autor); break;
    case 'anio': resultado = construirAnio(estado, valor, autor, ahora); break;
    case 'marca': resultado = construirMarca(estado, valor, autor); break;
    case 'escaneo': resultado = construirEscaneo(estado, valor, autor); break;
    case 'dia': resultado = construirDia(estado, valor, autor); break;
    default:
      resultado = {
        ok: false, tipo: 'desconocido', tituloHoja: 'Compartir imagen',
        motivo: 'No reconocimos qué tarjeta quieres compartir.',
        sugerencia: 'Vuelve atrás e intenta desde el botón de compartir de tu pantalla.',
      };
  }
  return { ...resultado, formato, dimensiones: FORMATOS[formato] };
}
