// Cuerpo: escaneos, recuperación y registros personales.
import { S, ui, $, $$, registrar, cabecera, esc, num, fecha, guardar, pintar, abrir, cerrar, avisar } from '../nucleo/nucleo.js';
import { voltear } from '../nucleo/movimiento.js';
import { grafica, anillo, icono, tono } from '../nucleo/dibujos.js';
import { cuerpo, lados } from '../nucleo/mapa.js';
import { elegirFotos, reducir, guardarFoto, fotos, urlDe, borrarFoto } from '../nucleo/fotos.js';
import { MUSCULOS } from '../datos/datos.js';
import { clave, enLista, recuperacion } from '../logica/logica.js';
import { lectura, partes, horasPara, curvaPeso, ritmo, meta, cambioMedidas, cambiosEscaneo, composicion } from '../logica/medidas.js';

const dia = (t) => fecha(t, { day: 'numeric', month: 'short', year: 'numeric' });
const signo = (v) => (v > 0 ? '+' : '') + num(v, 2);
const segmentos = (titulo, accion, opciones, actual) => `<div class="segmentos" role="group" aria-label="${titulo}" style="--n:${opciones.length};--i:${opciones.findIndex(([k]) => k === actual)}">${opciones.map(([k, texto]) => `<button data-a="${accion}" data-x="${k}" aria-pressed="${k === actual}">${texto}</button>`).join('')}</div>`;
const imagen = (id, alt) => `<span class="foto-cuerpo" data-k="${esc(id)}" data-fijo><img data-foto="${esc(id)}" alt="${esc(alt)}" hidden><span role="status">${id ? 'Cargando foto' : 'Sin foto'}</span></span>`;

function escaneo() {
  const u = S.escaneos.at(-1), a = S.escaneos.at(-2);
  if (!u) return `<section class="placa tinta scan-cuerpo" data-k="scan">
    <h2>Escaneo corporal</h2><p>Una silueta te guía para tomar tres fotos de frente, de perfil y de espalda.</p>
    <p class="tenue">Tu teléfono mide proporciones, simetría y postura. Si quieres, puedes pedir una valoración con IA.</p>
    <button class="boton menta toca" data-a="escanear">${icono('camara')}Hacer un escaneo</button></section>`;
  const total = S.ajustes.puntajes && Number.isFinite(u.ia?.total) ? u.ia.total : null;
  const cambios = Object.entries(cambiosEscaneo(S.escaneos, S.ajustes.puntajes));
  const rotulos = { total: 'Puntaje', simetria: 'Simetría', hombros: 'Hombros sobre cintura', peso: 'Peso' };
  return `<section class="placa tinta scan-cuerpo" data-k="scan"><h2>Escaneo corporal</h2>
    <div class="retrato-cuerpo">${imagen(u.fotos?.frente, 'Foto de frente del último escaneo')}
      <div class="pila"><b>${dia(u.t)}</b>${total === null ? '<span>Último escaneo</span>' : anillo([[total / 100, 'var(--menta)']], 104, `<b class="num" data-cuenta>${num(total)}</b> de 100`, `Puntaje de ${num(total)} sobre 100`)}</div></div>
    <div>${a ? cambios.length ? `<h3>Desde el ${dia(a.t)}</h3>${cambios.map(([k, v]) => `<p class="fila"><span>${rotulos[k]}</span><b class="num">${v === 0 ? 'Sin cambio' : signo(v) + (k === 'peso' ? ' kg' : k === 'simetria' ? ' puntos' : '')}</b></p>`).join('')}` : '<p>Los dos últimos escaneos no tienen medidas en común.</p>' : '<p>Con otro escaneo podrás ver qué cambió.</p>'}</div>
    <button class="boton menta toca" data-a="escaneo" data-x="${esc(u.t)}">Ver el resultado</button>
    <button class="enlace toca" data-a="escanear">${icono('camara')}Hacer otro escaneo</button></section>`;
}

function descanso() {
  const r = recuperacion(S), faltan = Object.keys(r).filter((m) => r[m] < 0.9).sort((a, b) => r[a] - r[b]).slice(0, 4);
  const porcentaje = (m) => num(r[m] * 100, 0) + ' %';
  return `<section class="placa densa" data-k="recuperacion"><h2>Recuperación</h2>
    <p class="tenue">Estimación según las series que hiciste y las horas que han pasado.</p>
    ${lados('descanso')}<div class="reposo-cuerpo">${cuerpo('descanso', { accion: 'musculo', color: (m) => S.sesiones.length ? tono(r[m]) : null, etiqueta: (m) => S.sesiones.length ? `${MUSCULOS[m]}, ${porcentaje(m)} de recuperación` : MUSCULOS[m] })}
    <div>${faltan.length ? `<h3>Hasta el 90 %</h3><ul class="lista">${faltan.map((m) => `<li data-k="${m}"><button class="toca" data-a="musculo" data-x="${m}">${MUSCULOS[m]}<span class="fila num"><b>${porcentaje(m)}</b><span>${r[m] === 0 ? '≥ ' : ''}${horasPara(r[m])} h</span></span></button></li>`).join('')}</ul>` : `<p>${S.sesiones.length ? 'Todos los músculos están al 90 % o más.' : 'Registra un entreno para ver tu recuperación.'}</p>`}
    <p class="tenue chico">Toca un músculo para ver su ficha.</p></div></div>
    ${S.sesiones.length ? '<p class="chico tenue">Cuanto más intenso el morado, mayor la recuperación.</p>' : ''}</section>`;
}

const campoKg = (titulo, valor) => `<label class="campo">${titulo} (kg)<input class="texto num" name="kg" inputmode="decimal" required value="${valor ? num(valor, 2) : ''}"></label>`;
function peso() {
  const u = S.peso.at(-1), objetivo = S.perfil.pesoMeta, meses = ui.mesesPeso || 1, ahora = Date.now();
  const serie = curvaPeso(S.peso, meses, ahora), semanal = ritmo(S.peso), llega = meta(S.peso, objetivo);
  const hoy = u && clave(u.t) === clave(ahora);
  return `<section class="placa densa" id="peso-cuerpo" data-k="peso"><h2>Peso</h2>
    ${u ? `<div class="fila"><b class="cifra-cuerpo num"><span data-cuenta>${num(u.kg, 2)}</span> kg</b><span class="tenue chico">${dia(u.t)}</span></div>
      ${segmentos('Periodo del peso', 'mesesPeso', [[1, '1 mes'], [3, '3 meses'], [12, '1 año']], meses)}
      <div id="curva-peso">${!serie ? '<p>Revisa los pesos y las fechas de tus registros.</p>' : serie.length ? `<h3>Tendencia suavizada</h3>${grafica(serie, ' kg', { etiqueta: 'Media móvil exponencial' })}` : '<p>No hay pesajes en este periodo. Prueba con otro.</p>'}
      <p class="tenue chico">${semanal === null ? 'Con otro pesaje verás tu cambio semanal.' : `${signo(semanal)} kg por semana en la tendencia reciente.`}</p></div>` : '<p class="tenue">Anota tu primer peso para ver cómo cambia con el tiempo.</p>'}
    <form class="pila" data-k="pesar-${u?.t}" data-f="pesoCuerpo">${campoKg('Peso de hoy', hoy && u.kg)}<button class="boton toca">${hoy ? 'Actualizar' : 'Guardar'} peso</button></form>
    <div class="nota">${objetivo ? `<h3>Meta de ${num(objetivo, 2)} kg</h3><p class="chico">${u?.kg === objetivo ? 'Tu último peso coincide con la meta.' : llega && llega > ahora ? `A este ritmo llegarías hacia el ${dia(llega)}.` : 'Verás una fecha estimada si la tendencia se acerca a tu meta.'}</p>` : ''}
    <button class="enlace toca" data-a="metaPeso">${icono('meta')}${objetivo ? 'Cambiar meta' : 'Añadir una meta de peso'}</button></div>
    ${u ? `<div><h3>Últimos pesos</h3><ul class="lista">${S.peso.slice(-5).reverse().map(({ t, kg }) => `<li class="fila" data-k="${t}"><span class="chico">${dia(t)}</span><b class="num">${num(kg, 2)} kg</b><button class="enlace rojo toca" data-a="quitarPeso" data-x="${t}" aria-label="Borrar peso del ${dia(t)}">${icono('borrar')}</button></li>`).join('')}</ul></div>` : ''}</section>`;
}

const cinta = {
  cuello: ['Cuello', 'Pasa la cinta justo debajo de la nuez.'],
  hombros: ['Hombros', 'Rodea la parte más ancha con los brazos sueltos.'],
  pecho: ['Pecho', 'Mide a la altura de los pezones al soltar el aire.'],
  cintura: ['Cintura', 'Mide a la altura del ombligo al soltar el aire.'],
  cadera: ['Cadera', 'Rodea la parte más ancha de los glúteos.'],
  brazo: ['Brazo', 'Mide a mitad del brazo relajado.'],
  muslo: ['Muslo', 'Mide a mitad de camino entre la cadera y la rodilla.'],
  pantorrilla: ['Pantorrilla', 'Mide donde la pantorrilla sea más ancha.'],
};
const nombre = (k) => cinta[k][0];
function medidas() {
  const u = S.medidas.find((m) => m.t === ui.tomaCinta) || S.medidas.at(-1);
  const cambios = cambioMedidas(S.medidas.slice(0, S.medidas.indexOf(u) + 1)), disponibles = partes.filter((k) => S.medidas.some((m) => m[k]));
  const k = disponibles.includes(ui.parteCinta) ? ui.parteCinta : disponibles[0];
  const puntos = S.medidas.filter((m) => m[k]).map((m) => ({ t: m.t, v: m[k] }));
  const delta = (d) => d === null ? '<span class="tenue">Sin dato</span>' : signo(d);
  return `<section class="placa" data-k="cinta"><h2>Medidas con cinta</h2>
    ${u ? `<label class="campo">Toma en centímetros<select class="texto" data-c="tomaCinta">${S.medidas.slice().reverse().map((m) => `<option value="${m.t}" ${m === u ? 'selected' : ''}>${fecha(m.t, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</option>`).join('')}</select></label>
      <div id="tabla-cinta">${cambios ? `<table class="num"><thead><tr><th>Zona</th><th>cm</th><th>Desde la anterior</th><th>Desde la primera</th></tr></thead>
      <tbody>${Object.entries(cambios).map(([p, d]) => `<tr data-k="${p}"><th scope="row">${nombre(p)}</th><td>${num(u[p], 2)}</td><td>${delta(d.anterior)}</td><td>${delta(d.primera)}</td></tr>`).join('')}</tbody></table>` : '<p>Revisa los valores de esta toma.</p>'}</div>
      <div class="fila"><button class="enlace toca" data-a="hojaCinta" data-x="${u.t}">${icono('editar')}Editar</button>
      <button class="enlace rojo toca" data-a="quitarCinta" data-x="${u.t}">${icono('borrar')}Borrar</button></div>` : '<p class="tenue">Anota las zonas que quieras medir. Con dos tomas podrás ver las diferencias en centímetros.</p>'}
    <button class="boton claro toca" data-a="hojaCinta">${icono('regla')}Anotar medidas</button>
    ${k ? `<label class="campo">Medida para la gráfica<select class="texto" data-c="parteCinta">${disponibles.map((p) => `<option value="${p}" ${p === k ? 'selected' : ''}>${nombre(p)}</option>`).join('')}</select></label>
    <div id="curva-cinta">${grafica(puntos, ' cm', { etiqueta: nombre(k) })}${puntos.length === 1 ? '<p class="tenue chico">Vuelve a medir esta zona para ver el cambio.</p>' : ''}</div>` : ''}</section>`;
}

function hojaCinta(x) {
  const m = S.medidas.find((p) => p.t === Number(x));
  abrir(m ? 'Editar medidas' : 'Anotar medidas', `<p>Usa centímetros. Deja en blanco las zonas que no midas. Mantén la cinta horizontal, sin apretar.</p>
    <form data-f="guardarCinta" data-t="${m?.t ?? ''}" class="pila">${partes.map((k) => `<label class="campo">${nombre(k)}<small>${k === 'cintura' && S.perfil.sexo === 'm' ? 'Mide la parte más estrecha al soltar el aire.' : cinta[k][1]}</small>
    <input class="texto num" inputmode="decimal" name="${k}" value="${m?.[k] ? num(m[k], 2) : ''}"></label>`).join('')}
    <button class="boton toca">Guardar medidas</button></form>`);
}

const formulas = {
  grasa: ['Grasa por cinta', ' %', 'La Marina de EE. UU. usa pulgadas. Divide cada medida en centímetros por 2,54. Para hombres, 86,010 × log₁₀(cintura − cuello) − 70,041 × log₁₀(estatura) + 36,76. Para mujeres, 163,205 × log₁₀(cintura + cadera − cuello) − 97,684 × log₁₀(estatura) − 78,387.', 'El margen aproximado es de ±3 a 4 puntos porcentuales. La posición de la cinta influye.'],
  magra: ['Masa magra', ' kg', 'Peso en kg × (1 − porcentaje de grasa / 100). Incluye agua, huesos y músculos.', 'El intervalo usa un margen de 4 puntos de grasa en cada dirección. También influye la precisión de la báscula.'],
  ffmi: ['FFMI normalizado', ' kg/m²', 'El índice de masa libre de grasa es la masa magra en kg dividida por la estatura en metros al cuadrado. Para normalizarlo se suma 6,3 × (1,80 − estatura en metros).', 'El intervalo traslada el margen de 4 puntos de la grasa. También influyen el peso y la estatura.'],
  cintura: ['Cintura sobre estatura', '', 'Divide la cintura por la estatura, ambas en centímetros. La referencia de 0,5 equivale a la mitad de tu estatura.', 'El error depende de dónde pongas la cinta y de cómo midas tu estatura. No es un diagnóstico.'],
  hombros: ['Hombros sobre cintura', '', 'Divide el contorno de los hombros por el de la cintura, ambos en centímetros.', 'La postura y la tensión de la cinta cambian el resultado. No hay un margen fijo.'],
  basal: ['Metabolismo basal', ' kcal/día', 'Mifflin y St Jeor estiman el gasto en reposo con 10 × peso en kg + 6,25 × estatura en cm − 5 × edad en años. Se suman 5 para hombres o se restan 161 para mujeres.', 'El cálculo usa tu año de nacimiento. El error individual varía. No incluye actividad física ni indica cuánto comer.'],
  proteina: ['Proteína sugerida', ' g/día', 'Multiplica tu peso en kg por 1,6 y por 2,2 para obtener los dos extremos en gramos por día.', 'Es un intervalo orientativo sin un margen de error fijo. Tus necesidades varían con la edad y el entrenamiento.'],
};

function estimaciones() {
  const datos = composicion(S, new Date().getFullYear()), u = S.medidas.at(-1);
  const cintaGrasa = ['cuello', 'cintura', ...(S.perfil.sexo === 'm' ? ['cadera'] : [])];
  const requisitos = { grasa: ['sexo', 'altura', ...cintaGrasa], cintura: ['altura', 'cintura'], hombros: ['hombros', 'cintura'], basal: ['sexo', 'altura', 'nacimiento', 'peso'], proteina: ['peso'] };
  requisitos.magra = requisitos.ffmi = [...requisitos.grasa, 'peso'];
  const nombres = { sexo: 'sexo', altura: 'estatura', nacimiento: 'año de nacimiento', peso: 'peso' };
  return `<section class="placa densa" data-k="estimaciones"><h2>Composición estimada</h2>
    <p class="tenue">Se usan tu último peso y tu última toma de cinta cuando hacen falta. Las cifras son orientativas.</p>
    <ul class="lista">${Object.entries(formulas).map(([k, [titulo, unidad]]) => {
      const [v, rango] = datos[k], dec = ['cintura', 'hombros'].includes(k) ? 2 : k === 'basal' ? 0 : 1;
      const falta = requisitos[k].filter((p) => p === 'peso' ? !S.peso.length : partes.includes(p) ? !u?.[p] : !S.perfil[p]);
      const enlaces = [];
      if (falta.includes('peso')) enlaces.push('<button class="enlace toca" data-a="irPeso">Anotar peso</button>');
      if (falta.some((p) => partes.includes(p)) || (!falta.length && v === null && k !== 'basal')) enlaces.push(`<button class="enlace toca" data-a="hojaCinta" data-x="${u?.t ?? ''}">Completar medidas</button>`);
      if (falta.some((p) => p !== 'peso' && nombres[p]) || (!falta.length && v === null && k === 'basal')) enlaces.push('<button class="enlace toca" data-a="ir" data-x="ajustes">Completar perfil</button>');
      let detalle = '';
      if (v === null) detalle = falta.length ? `Falta completar ${enLista(falta.map((p) => nombres[p] || nombre(p).toLowerCase()))}.` : 'Revisa tus datos para poder estimar este valor.';
      else if (k === 'proteina') detalle = 'Intervalo orientativo de 1,6 a 2,2 g por kg.';
      else if (k === 'cintura') detalle = `${v < 0.5 ? 'Por debajo de' : v > 0.5 ? 'Por encima de' : 'Coincide con'} la referencia de salud de 0,5.`;
      else {
        const historial = k === 'hombros' || k === 'basal';
        detalle = historial && rango[0] === rango[1] ? 'Tu única referencia hasta ahora.' :
          `${historial ? 'Tu rango registrado' : 'Intervalo estimado'} de ${num(rango[0], dec)} a ${num(rango[1], dec)}${unidad}.`;
      }
      return `<li data-k="${k}"><h3>${titulo}</h3>${v === null ? '' : `<b class="num"><span data-cuenta>${num(v, dec)}</span>${k === 'proteina' ? ' a ' + num(rango) : ''}${unidad}</b>`}
        <p class="tenue chico">${detalle}</p><div class="opciones">${enlaces.join('')}<button class="enlace toca" data-a="formulaCuerpo" data-x="${k}" aria-label="Cómo se calcula ${titulo.toLowerCase()}">Cómo se calcula</button></div></li>`;
    }).join('')}</ul></section>`;
}

const caras = [['frente', 'Frente'], ['perfil', 'Perfil'], ['espalda', 'Espalda']];
const lado = () => ui.ladoFoto || 'frente';
const delLado = () => (ui.fotosCuerpo || []).filter((f) => f.lado === lado());
const hora = (t) => new Date(t).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });
function delDia(t) {
  const mismo = (p) => clave(p.t) === clave(t), p = S.peso.findLast(mismo), tomas = S.medidas.filter(mismo);
  return `<div class="chico num">${p ? `<b>${num(p.kg, 2)} kg</b>` : ''}${tomas.map((m) => `<p>${partes.filter((k) => m[k]).map((k) => nombre(k) + ' ' + num(m[k], 2) + ' cm').join(', ')}</p>`).join('')}</div>`;
}

function galeria() {
  const lista = delLado();
  if (ui.errorFotos) return '<p role="status">No pude leer las fotos del teléfono.</p><button class="enlace toca" data-a="leerGaleria">Volver a intentar</button>';
  if (!ui.fotosCuerpo) return '<p role="status">Buscando tus fotos.</p>';
  return `<p class="chico tenue">${lista.length > 1 ? 'Toca una foto para verla o compararla.' : lista.length ? 'Añade otra foto del mismo lado para comparar.' : 'Aún no tienes fotos de este lado. Toma una o elígela de tu galería.'}</p>
    <ul class="lista">${lista.map(({ id, t }) => `<li data-k="${esc(id)}"><button class="item toca" data-a="verProgreso" data-x="${esc(id)}">${imagen(id, 'Foto de ' + lado())}
      <span class="cuerpo-item"><b>${dia(t)}</b><span class="tenue chico">${hora(t)}</span>${delDia(t)}</span>${icono('sigue')}</button></li>`).join('')}</ul>`;
}

function progreso() {
  return `<section class="placa" data-k="fotos-cuerpo"><h2>Fotos de progreso</h2>
    <p class="tenue">Estas fotos se guardan en tu teléfono y no salen de él.</p>
    ${segmentos('Lado de las fotos', 'ladoFoto', caras, lado())}
    <div class="fila"><button class="boton claro toca" data-a="fotoProgreso" data-x="camara">${icono('camara')}Tomar</button><button class="boton claro toca" data-a="fotoProgreso" data-x="galeria">${icono('foto')}Elegir</button></div>
    <div id="fotos-cuerpo">${galeria()}</div></section>`;
}

// Solo conservamos las referencias. Los bytes se quedan en IndexedDB.
let carga = 0;
async function leerGaleria() {
  const turno = ++carga;
  try {
    const lista = await fotos('progreso');
    if (turno !== carga) return;
    ui.fotosCuerpo = lista.map(({ id, t, lado }) => ({ id, t, lado }));
    ui.errorFotos = false;
  } catch {
    if (turno !== carga) return;
    ui.errorFotos = true;
  }
  if ($('#vista #fotos-cuerpo')) pintar();
}

async function ponerImagen(img) {
  if (!img.dataset.foto || img.src || img.dataset.cargando) return;
  img.dataset.cargando = '1';
  const estado = img.nextElementSibling;
  try {
    const url = await urlDe(img.dataset.foto);
    if (!url) throw new Error();
    img.src = url;
    await img.decode();
    img.hidden = false; estado.hidden = true;
  } catch { estado.textContent = 'Foto no disponible'; }
}

// Evita decodificar de golpe toda la galería en el teléfono.
const visibles = new IntersectionObserver((entradas) => {
  for (const e of entradas) if (e.isIntersecting) {
    visibles.unobserve(e.target); ponerImagen($('img', e.target));
  }
}, { rootMargin: '400px' });
function al() {
  const caja = $('#vista #fotos-cuerpo');
  if (!caja.leida) { caja.leida = true; leerGaleria(); }
  visibles.disconnect();
  $$('.foto-cuerpo', caja).forEach((el) => visibles.observe(el));
  // La hoja termina de pintarse después de la vista.
  queueMicrotask(() => $$('#vista .scan-cuerpo img, #hoja img[data-foto]').forEach(ponerImagen));
}

function verProgreso(id) {
  const lista = delLado(), f = lista.find((x) => x.id === id), otras = lista.filter((x) => x !== f);
  ui.otraFoto = otras[0]?.id;
  ui.compararFotos = false; ui.parFotos = false; ui.corteFoto = 50;
  abrir(`Foto de ${f.lado}`, () => {
    const otra = otras.find((x) => x.id === ui.otraFoto);
    const par = ui.compararFotos && otra, juntas = ui.parFotos;
    const [a, b] = par && otra.t < f.t ? [otra, f] : [f, otra];
    return `<div class="pila" id="comparar-cuerpo">
      <div class="visor-cuerpo ${par ? juntas ? 'doble' : 'corte' : ''}" style="--corte:${ui.corteFoto}%">
        ${imagen(a.id, dia(a.t) + ' ' + hora(a.t))}${par ? imagen(b.id, dia(b.t) + ' ' + hora(b.t)) : ''}</div>
      ${par && !juntas ? `<label class="campo">Ver más de la primera foto<input type="range" min="0" max="100" value="${ui.corteFoto}" data-e="corteFoto"></label>` : ''}
      <div class="fechas-cuerpo">${(par ? [a, b] : [f]).map((p) => `<div data-k="${esc(p.id)}"><b>${dia(p.t)}</b><p class="chico tenue">${hora(p.t)}</p>${delDia(p.t)}</div>`).join('')}</div>
      ${par ? `<button class="boton claro toca" data-a="parFotos">${icono('girar')}${juntas ? 'Superponer fotos' : 'Ver lado a lado'}</button>` : ''}
      ${otras.length ? `<label class="campo">Otra foto de ${f.lado}<select class="texto" data-c="otraFoto">${otras.map((x) => `<option value="${esc(x.id)}" ${x === otra ? 'selected' : ''}>${dia(x.t)}, ${hora(x.t)}</option>`).join('')}</select></label>
        <button class="boton toca" data-a="compararFotos">${par ? 'Volver a la foto' : 'Comparar fotos'}</button>` : ''}
      ${par ? '' : `<button class="enlace rojo toca" data-a="borrarProgreso" data-x="${esc(id)}" data-seguro="Toca otra vez para borrar">${icono('borrar')}Borrar foto</button>`}
    </div>`;
  });
  $$('#hoja img[data-foto]').forEach(ponerImagen);
}

function quitar(lista, x, texto) {
  const i = lista.findIndex((p) => p.t === Number(x));
  if (i < 0) return;
  const [p] = lista.splice(i, 1);
  guardar(); pintar();
  avisar(texto, { boton: 'Deshacer', al: () => { lista.splice(i, 0, p); guardar(); pintar(); } });
}

async function guardarMeta(kg) {
  if (kg) S.perfil.pesoMeta = kg;
  else delete S.perfil.pesoMeta;
  guardar(); await cerrar(); pintar();
}
function corregir(campo, mensaje) {
  campo.focus();
  campo.setCustomValidity(mensaje); campo.reportValidity(); campo.setCustomValidity('');
}
const girarFotos = (cambio) => voltear('#comparar-cuerpo', () => { cambio(); pintar(); });
registrar({
  vistas: { cuerpo: { html: () => cabecera('Cuerpo') + escaneo() + descanso() + peso() + medidas() + estimaciones() + progreso(), al } },
  acciones: {
    mesesPeso: (x) => voltear('#curva-peso', () => { ui.mesesPeso = Number(x); pintar(); }, 'X', Number(x) > (ui.mesesPeso || 1) ? 1 : -1),
    irPeso: () => { const el = $('#peso-cuerpo input'); el.scrollIntoView({ block: 'center' }); el.focus({ preventScroll: true }); },
    quitarPeso: (x) => quitar(S.peso, x, 'Borraste el peso.'),
    metaPeso: () => abrir('Meta de peso', `<form data-f="metaPeso" class="pila">${campoKg('Meta', S.perfil.pesoMeta)}
      <button class="boton toca">Guardar meta</button></form>${S.perfil.pesoMeta ? '<button class="enlace rojo toca" data-a="sinMeta" data-seguro="Toca otra vez para quitar la meta">Quitar meta</button>' : ''}`),
    sinMeta: () => guardarMeta(null),
    hojaCinta,
    quitarCinta: (x) => quitar(S.medidas, x, 'Borraste la toma.'),
    formulaCuerpo: (k) => {
      const [titulo, , formula, error] = formulas[k];
      abrir(titulo, `<h3>Cómo se calcula</h3><p>${formula}</p><p class="nota">${error}</p>`);
    },
    leerGaleria, verProgreso,
    ladoFoto: (x) => voltear('#fotos-cuerpo', () => { ui.ladoFoto = x; pintar(); }),
    fotoProgreso: async (x) => {
      const cara = lado();
      try {
        const [archivo] = await elegirFotos({ camara: x === 'camara' });
        if (!archivo) return;
        await guardarFoto({ tipo: 'progreso', lado: cara, ...await reducir(archivo) });
        await leerGaleria(); avisar('Guardaste la foto de ' + cara + '.');
      } catch (e) { avisar(e.message || 'No pude guardar la foto. Prueba con otra.'); }
    },
    borrarProgreso: async (id) => {
      try { await borrarFoto(id); await cerrar(); await leerGaleria(); avisar('Borraste la foto.'); }
      catch { await cerrar(); avisar('No pude borrar la foto. Intenta otra vez.'); }
    },
    compararFotos: () => girarFotos(() => { ui.compararFotos = !ui.compararFotos; }),
    parFotos: () => girarFotos(() => { ui.parFotos = !ui.parFotos; }),
  },
  formularios: {
    pesoCuerpo: (d, form) => {
      const kg = lectura(d.get('kg'), true), t = Date.now();
      if (!kg) { form.elements.kg.focus(); return avisar('Revisa el peso en kg. Usa hasta dos decimales.'); }
      const antes = S.peso.findLast((p) => clave(p.t) === clave(t));
      if (antes) S.peso.splice(S.peso.indexOf(antes), 1);
      S.peso.push({ t, kg }); guardar(); pintar();
      avisar(antes ? 'Actualizaste el peso de hoy.' : 'Guardaste el peso de hoy.', { boton: 'Deshacer', al: () => {
        const i = S.peso.findIndex((p) => p.t === t);
        if (i < 0) return;
        if (antes) S.peso[i] = antes; else S.peso.splice(i, 1);
        guardar(); pintar();
      } });
    },
    metaPeso: (d, form) => {
      const kg = lectura(d.get('kg'), true);
      if (!kg) return corregir(form.elements.kg, 'Revisa la meta en kg. Usa hasta dos decimales.');
      guardarMeta(kg);
    },
    guardarCinta: async (d, form) => {
      const m = { t: form.dataset.t ? Number(form.dataset.t) : Date.now() };
      for (const k of partes) {
        if (!d.get(k).trim()) continue;
        m[k] = lectura(d.get(k));
        if (!m[k]) return corregir(form.elements[k], `Revisa la medida de ${nombre(k).toLowerCase()} en cm. Usa hasta dos decimales.`);
      }
      if (!partes.some((k) => m[k])) return corregir(form.elements.cuello, 'Anota al menos una medida en centímetros.');
      const i = S.medidas.findIndex((p) => p.t === m.t);
      if (i < 0) S.medidas.push(m); else S.medidas[i] = m;
      ui.tomaCinta = m.t; guardar(); await cerrar(); pintar();
    },
  },
  cambios: {
    tomaCinta: (x) => voltear('#tabla-cinta', () => { ui.tomaCinta = Number(x); pintar(); }, 'X'),
    parteCinta: (x) => voltear('#curva-cinta', () => { ui.parteCinta = x; pintar(); }),
    otraFoto: (id) => girarFotos(() => { ui.otraFoto = id; }),
  },
  entradas: {
    corteFoto: (v) => { ui.corteFoto = Number(v); $('.visor-cuerpo').style.setProperty('--corte', ui.corteFoto + '%'); },
  },
});
