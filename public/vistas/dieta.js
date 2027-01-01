// El plan se edita en borrador. Los menús y las compras usan la última meta guardada.
import { S, ui, vista, esc, num, plural, fecha, registrar, cabecera, ir, pintar, guardar, abrir, volver, cerrar, avisar, api, entregar, hayIA, avisoIA } from '../nucleo/nucleo.js';
import { voltear } from '../nucleo/movimiento.js';
import { anillo, grafica, icono } from '../nucleo/dibujos.js';
import { clave, inicioSemana } from '../logica/logica.js';
import * as N from '../logica/nutricion.js';
import { planificar, cambiarItem, cuadrar, compras } from '../logica/menu.js';
import { asegurar, tabla, tablaYa, conTabla, elegirAlimento, diaVisto, ocultas, porciento } from './alimentos.js';

const PARTES = { metas: 'Metas', menu: 'Menú', compras: 'Compras', informe: 'Informe' };
const MACROS = ['p', 'c', 'g'], NOMBRES = ['Energía', 'Proteína', 'Carbohidratos', 'Grasa', 'Fibra', 'Azúcar', 'Grasa saturada', 'Sodio'];
const hoy = () => clave(Date.now());
const tiempo = (dia) => new Date(dia + 'T12:00:00').getTime();
const despues = (dia, n) => { const d = new Date(tiempo(dia)); return clave(d.setDate(d.getDate() + n)); };
const semana = (dia) => clave(inicioSemana(tiempo(dia)));
const diaCorto = (dia) => fecha(tiempo(dia), { weekday: 'short', day: 'numeric', month: 'short' });
const cifra = (v) => `<span data-cuenta>${num(v)}</span>`;
const opcion = (nombre, titulo, valor, lista, cambio) => `<label class="campo" data-k="${nombre}">${titulo}<select class="texto" name="${nombre}" data-c="${cambio}">${Object.entries(lista).map(([k, t]) => `<option value="${esc(k)}" ${String(valor) === k ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
const campo = (nombre, titulo, valor, entrada, limites = '') => `<label class="campo" data-k="${nombre}">${titulo}<input class="texto" name="${nombre}" data-e="${entrada}" value="${esc(valor)}" ${limites}></label>`;
const decimal = 'type="number" inputmode="decimal" min="0" step="any"';
const elegirFecha = (k, titulo) => `<label class="campo">${titulo}<input class="texto" type="date" name="${k}" data-c="fechaDieta" value="${ui.dieta[k]}" required></label>`;
const guarda = () => { guardar(); pintar(); };
// El aviso global se desmonta junto con la hoja al cerrarla.
const errorHoja = (texto) => abrir('No se pudo guardar', `<p role="status">${esc(texto)}</p><button class="boton claro" data-a="volver">Volver a revisar</button>`);

function iniciar(parte, dia = diaVisto()) {
  return { parte, dia, desde: dia, hasta: despues(dia, 6), semana: dia };
}
function pantalla() {
  asegurar();
  const partes = Object.keys(PARTES);
  ui.dieta ??= iniciar('metas');
  const k = ui.dieta.parte;
  return cabecera('Mi plan', '', 'comida') + `<nav class="placa densa partes-dieta" aria-label="Plan de nutrición" data-k="partes-dieta">
    <div class="segmentos" style="--n:4;--i:${partes.indexOf(k)}">${partes.map((p) => `<button aria-pressed="${p === k}" data-a="dieta" data-x="${p}">${PARTES[p]}</button>`).join('')}</div></nav>
    <div id="dieta" class="pila">${({ metas, menu, compras: mercado, informe })[k]()}</div>`;
}
function dieta(k) {
  if (!Object.hasOwn(PARTES, k)) k = 'metas';
  if (vista !== 'dieta') { ui.dieta = iniciar(k); return ir('dieta'); }
  const d = ui.dieta, partes = Object.keys(PARTES);
  if (k !== d.parte) voltear('#dieta', () => { d.parte = k; pintar(); }, 'Y', partes.indexOf(k) > partes.indexOf(d.parte) ? 1 : -1);
}

// Usa el reparto de la misma forma que el diario, sin guardar una comida ficticia.
function macros(v, oc = ocultas()) {
  const { energia } = N.delDia({ comidas: [{ dia: hoy(), items: [{ v }] }] }, hoy());
  return `<div class="resumen-dieta num">${oc || v[0] == null ? '' : `<p class="energia-dieta">${cifra(v[0])} kcal</p>`}
    <div class="banda-dieta" aria-hidden="true">${MACROS.map((k) => `<i style="flex:${energia[k]}"></i>`).join('')}</div>
    <div class="macros-dieta">${MACROS.map((k, i) => `<div>${NOMBRES[i + 1]}<b>${v[i + 1] == null ? 'Sin dato' : `${cifra(v[i + 1])} g`}</b>${v.slice(1, 4).includes(null) ? '' : energia[k] + ' %'}</div>`).join('')}</div></div>`;
}
function frente(v, meta) {
  return `<div class="frente-dieta num">${N.NUTRIENTES.slice(0, 5).map((k, i) => {
    if (!i && ocultas()) return '';
    const m = meta?.[k], avance = m && v[i] != null ? v[i] / m : null;
    return `<div><div class="fila"><span>${NOMBRES[i]}</span><b>${v[i] == null ? 'Sin dato' : `${cifra(v[i])}${m != null ? ' de ' + num(m) : ''} ${i ? 'g' : 'kcal'}`}</b></div>
      ${avance == null ? '' : `<div class="fila"><i class="tubo ${avance >= 0.9 && avance <= 1.1 ? 'menta' : ''}" style="--v:${Math.min(1, avance)}"></i>${porciento(avance)}</div>`}</div>`;
  }).join('')}</div>`;
}

/* ---------- Metas ---------- */
const anio = () => new Date().getFullYear();
function calcular(b) {
  const n = S.nutricion;
  const m = N.calcularMeta({ perfil: { ...S.perfil, altura: +b.altura, nacimiento: +b.nacimiento }, kg: +b.peso, plan: b.plan, gasto: n.gasto });
  // Reabrir el plan no debe saltarse el límite del ajuste semanal.
  if (!m.falta && n.meta?.t && !n.meta.manual && n.meta.t === n.gasto?.t && ['objetivo', 'ritmo'].every((k) => n.plan[k] === b.plan[k])) {
    Object.assign(m, n.meta, N.repartir(n.meta.kcal, { kg: +b.peso, cm: +b.altura, plan: b.plan }));
    m.pasos.ajuste = m.kcal - m.pasos.gasto;
    m.avisos.push('La meta conserva el último ajuste semanal.');
  }
  return m;
}
const menor = (b) => +b.nacimiento > anio() - 18;
const nutrientes = (m) => N.NUTRIENTES.slice(0, 5).map((k) => +m[k]);
function borrador() {
  const n = S.nutricion, plan = structuredClone({ ...N.planInicial(S.perfil), ...n.plan });
  if (n.plan?.vida === undefined) { // plan de antes: pasa a los valores de ahora
    plan.vida = N.vidaDe(n.plan, S.perfil);
    if (plan.objetivo === 'mantener' && plan.proteina === 1.6) plan.proteina = N.PROTEINA.mantener;
  }
  const b = { plan, peso: S.peso.filter((p) => p.kg >= 25 && p.kg <= 350).sort((a, b) => a.t - b.t).at(-1)?.kg, altura: S.perfil.altura, nacimiento: S.perfil.nacimiento,
    evita: plan.evita.join(', '), manual: n.meta?.manual ? { ...n.meta } : null, partes: plan.comidas.map((c) => Math.round(c.parte * 100)) };
  if (menor(b)) { plan.objetivo = 'mantener'; b.manual = null; }
  b.falta = calcular(b).falta || [];
  return b;
}
function resultado(b, m) {
  if (m.falta) return '<p role="status">Completa los datos del perfil para ver tu meta diaria.</p>';
  const { plan: p, manual } = b, r = manual || m, a = m.pasos;
  const avisos = m.avisos.filter((x) => !p.ocultar || !/kcal/i.test(x));
  return `<div role="status">${macros(nutrientes(r), p.ocultar)}<p class="chico tenue">Fibra ${num(r.fibra)} g y agua ${num(r.agua)} ml</p></div>
    ${manual ? '<p class="nota">Usas los valores que escribiste para cada día.</p>' : `<button type="button" class="enlace toca" data-a="origenMeta" aria-expanded="${!!b.ver}">${icono('info')}De dónde sale</button>
    ${b.ver ? `<div class="nota pila chico" data-k="pasos"><p>La fórmula de Mifflin y St Jeor estima tu gasto en reposo${p.ocultar ? '' : ` en ${num(a.basal)} kcal`} según tu edad, sexo, estatura y peso.</p>
    <p>${a.medido ? 'El gasto medido con tus comidas y pesajes reemplaza la estimación por actividad.' : `Tu día a día lo multiplica por ${num(a.factor, 2)}${p.ocultar ? ' y tus entrenos se suman aparte' : ` y tus entrenos suman ${num(a.entreno)} kcal diarias, promediadas en la semana`}.`}</p>
    ${p.ocultar ? '' : `<p>Gasto diario de ${num(a.gasto)} kcal. ${Math.abs(a.ajuste) >= 10 ? `Para tu objetivo se ${a.ajuste > 0 ? 'suman' : 'restan'} ${num(Math.abs(a.ajuste))} kcal.` : 'La meta coincide con ese gasto.'}</p>`}
    <p>La proteína sale de tu peso, para cuidar el músculo. ${p.dieta === 'baja-carbo' ? 'Los carbohidratos se quedan en la quinta parte de la energía y la grasa completa el resto.' : `La grasa es el ${p.objetivo === 'bajar' ? 25 : 30} % de la energía, con un mínimo según tu peso, y los carbohidratos completan el resto.`}</p></div>` : ''}
    ${avisos.map((x) => `<p class="nota chico">${esc(x)}</p>`).join('')}`}`;
}
const interruptor = (k, titulo, activo) => `<label class="interruptor" data-k="${k}">${titulo}<input type="checkbox" name="${k}" data-c="planDieta" ${activo ? 'checked' : ''}><i></i></label>`;
const sumaPartes = (b) => b.partes.reduce((a, v) => a + Number(v), 0);
function metas() {
  const b = ui.dieta.b ??= borrador(), p = b.plan, m = calcular(b);
  const datos = { peso: ['Peso en kg', 'min="25" max="350" step="0.1"'], altura: ['Estatura en cm', 'min="100" max="250"'], nacimiento: ['Año de nacimiento', `min="${anio() - 110}" max="${anio() - 10}"`] };
  return `<form data-f="metasDieta" class="pila" data-k="metas">
    ${b.falta.length ? `<section class="placa densa" data-k="perfil-dieta"><h2>Datos del perfil</h2>${b.falta.map((k) => campo(k, datos[k][0], b[k], 'datoDieta', `type="number" inputmode="${k === 'peso' ? 'decimal' : 'numeric'}" required ${datos[k][1]}`)).join('')}</section>` : ''}
    <section class="placa densa meta-dieta" data-k="meta"><h2>${b.manual ? 'Meta manual' : 'Meta diaria estimada'}</h2>
      ${resultado(b, m)}${interruptor('ocultar', 'Ocultar calorías', p.ocultar)}
      ${!menor(b) && !m.falta ? interruptor('manual', 'Poner mi propia meta', !!b.manual) : ''}
      ${b.manual ? `<div class="par-dieta" data-k="manual">${['kcal', ...MACROS, 'fibra', 'agua'].map((k, i) => !i && p.ocultar ? '' : campo(k, i === 5 ? 'Agua en ml' : NOMBRES[i] + (i ? ' en g' : ' en kcal'), b.manual[k], 'manualDieta', `${decimal} required`)).join('')}</div>
        ${N.revisarEtiqueta(nutrientes(b.manual)).cuadra === false ? '<p class="nota">Revisa los gramos. La energía y los nutrientes no coinciden.</p>' : ''}` : ''}
    </section>
    <section class="placa" data-k="objetivo"><h2>Tu objetivo</h2>
      ${menor(b) ? '<p class="nota">Mientras creces, la meta es mantener tu peso. Si necesitas cambiarlo, busca orientación profesional.</p>' : b.manual ? '' : `
      ${opcion('objetivo', 'Cambio de peso', p.objetivo, { mantener: 'Mantener', bajar: 'Bajar', subir: 'Subir' }, 'planDieta')}
      ${p.objetivo === 'mantener' ? '' : campo('ritmo', 'Porcentaje del peso por semana', p.ritmo, 'cantidadPlan', `type="number" inputmode="decimal" required step="any" ${p.objetivo === 'bajar' ? 'min="0.25" max="1"' : 'min="0.125" max="0.5"'}`)}`}
      ${b.manual ? '' : `${opcion('vida', 'Tu día sin contar los entrenos', p.vida, ['Casi siempre sentado', 'A ratos de pie', 'De pie casi todo el día', 'Trabajo físico'], 'planDieta')}
      ${p.dieta === 'proteina' ? '<p class="nota">Esta dieta usa 2,2 g de proteína por kg.</p>' : campo('proteina', 'Proteína en g por kg (1,6 a 2,2)', p.proteina, 'cantidadPlan', 'type="number" inputmode="decimal" required step="any" min="1.6" max="2.2"')}`}
      ${opcion('dieta', 'Dieta', p.dieta, { normal: 'Variada', proteina: 'Alta en proteína', 'baja-carbo': 'Baja en carbohidratos', vegetariana: 'Vegetariana', vegana: 'Vegana' }, 'planDieta')}
      ${campo('evita', 'Qué evitas', b.evita, 'datoDieta', 'placeholder="Mariscos, maní"')}<p class="pista">Separa los alimentos con comas.</p>
      ${interruptor('entreno', 'Más energía en días de entreno', p.entreno)}
      ${!b.manual ? interruptor('ajuste', 'Proponer un ajuste semanal', p.ajuste) : ''}
    </section>
    <section class="placa densa" data-k="reparto"><h2>Reparto por comida</h2>
      <p class="tenue chico">Reparte el 100 % entre tus comidas.</p>
      ${p.comidas.map((c, i) => `<div class="fila parte-dieta" data-k="parte-${esc(c.id)}">${campo('nombre' + i, 'Comida ' + (i + 1), c.nombre, 'nombreParte', 'required maxlength="35"')}${campo('parte' + i, 'Porcentaje', b.partes[i], 'parteDieta', 'type="number" min="1" max="100" required inputmode="numeric"')}
        ${p.comidas.length > 1 ? `<button type="button" class="redondo toca" data-a="quitarParte" data-x="${i}" aria-label="Quitar ${esc(c.nombre)}">${icono('menos')}</button>` : ''}</div>`).join('')}
      <div class="fila">${p.comidas.length < 5 ? `<button type="button" class="enlace toca" data-a="otraParte">${icono('mas')}Otra comida</button>` : ''}<b role="status" class="num">Total ${num(sumaPartes(b))} %</b></div>
      <button class="boton">Guardar metas</button>
    </section></form>${ajuste(b)}`;
}
function cambiarPlan(v, el) {
  const b = ui.dieta.b, p = b.plan, k = el.name;
  if (k === 'manual') b.manual = v ? { ...calcular(b) } : null;
  else p[k] = k === 'vida' ? +v : v;
  // Ocultar es cómo se ve, no cuánto se come: vale en toda la app sin esperar a guardar las metas.
  if (k === 'ocultar') { S.nutricion.plan.ocultar = v; guardar(); }
  if (k === 'objetivo') { p.proteina = N.PROTEINA[v]; p.ritmo = v === 'subir' ? 0.25 : 0.5; }
  pintar();
}
function guardarMetas() {
  const b = ui.dieta.b, p = b.plan, m = calcular(b);
  if (m.falta) return avisar('Revisa los datos del perfil.');
  if (sumaPartes(b) !== 100 || p.comidas.some((c) => !c.nombre.trim())) return avisar('Pon un nombre a cada comida y reparte el 100 %.');
  if (b.manual && !(+b.manual.kcal > 0)) return avisar('Revisa la energía de tu meta manual.');
  if (b.falta.includes('peso')) S.peso.push({ kg: +b.peso, t: Date.now() });
  Object.assign(S.perfil, { altura: +b.altura, nacimiento: +b.nacimiento });
  p.evita = b.evita.split(',').map((x) => x.trim()).filter(Boolean);
  p.comidas.forEach((c, i) => { c.nombre = c.nombre.trim(); c.parte = b.partes[i] / 100; });
  const { kcal, p: proteina, c, g, fibra, agua } = b.manual || m;
  S.nutricion.plan = p;
  S.nutricion.meta = { kcal, p: proteina, c, g, fibra, agua, manual: !!b.manual, calculo: N.CALCULO, t: b.manual ? Date.now() : m.t || Date.now() };
  ui.dieta.b = null; ui.dieta.ajuste = null; guarda(); avisar('Metas guardadas.');
}

function ajuste(b) {
  const historial = S.nutricion.ajustes, ultimo = historial.at(-1), a = ui.dieta.ajuste ??= N.ajusteSemanal(S);
  const ocultar = b.plan.ocultar, revisado = ultimo && semana(clave(ultimo.t)) === semana(hoy());
  return `<section class="placa" id="ajuste-dieta" data-k="ajuste-dieta"><h2>Ajuste semanal</h2>
    ${revisado ? '<p>Ya revisaste la meta esta semana.</p>' : !a.listo ? `<p>${esc(a.falta)}</p>` : `
      <p>${ocultar ? `Según tus pesajes y ${a.dias} días completos, puedes ${a.cambio ? a.cambio > 0 ? 'subir' : 'bajar' : 'mantener'} la meta.` : esc(a.motivo)}</p>
      ${ocultar ? '' : `<p class="num fuerte">Meta propuesta de ${num(a.kcal)} kcal</p>`}
      <button class="boton" data-a="decidirMeta" data-x="si">${a.cambio ? 'Aplicar ajuste' : 'Actualizar gasto'}</button>
      <button class="enlace toca" data-a="decidirMeta" data-x="no">Dejarla igual</button>`}
    ${historial.length ? `<h3>Historial de ajustes</h3><ul class="lista">${[...historial].reverse().map((h) => `<li class="item" data-k="aj-${h.t}"><div class="cuerpo-item"><b>${fecha(h.t)}${ocultar ? '' : `, de ${num(h.antes)} a ${num(h.despues)} kcal`}</b><span class="tenue chico">${ocultar ? h.antes === h.despues ? 'Sin cambio' : 'Meta ajustada' : esc(h.motivo)}</span></div></li>`).join('')}</ul>` : '<p class="tenue chico">Aquí quedarán los ajustes que revises.</p>'}
  </section>`;
}
function decidirMeta(x) {
  const n = S.nutricion, a = N.ajusteSemanal(S), t = Date.now();
  if (!a.listo || semana(clave(n.ajustes.at(-1)?.t || 0)) === semana(hoy())) return;
  const antes = a.kcal - a.cambio;
  if (x === 'si') {
    // La propuesta ya incluye el cambio de peso y el tope semanal. Solo falta repartirla.
    const b = borrador();
    if (b.falta.length) return avisar(`Completa tu perfil: ${b.falta.join(', ')}.`);
    const { p, c, g, fibra, agua } = N.repartir(a.kcal, { kg: b.peso, cm: S.perfil.altura, plan: b.plan });
    n.gasto = { kcal: a.gasto, dias: a.dias, t };
    n.meta = { kcal: a.kcal, p, c, g, fibra, agua, manual: false, calculo: N.CALCULO, t };
    ui.dieta.b = null;
  }
  n.ajustes.push({ t, antes, despues: x === 'si' ? a.kcal : antes, motivo: x === 'si' ? a.motivo : 'Elegiste mantener tu meta.' });
  guardar(); voltear('#ajuste-dieta', pintar, 'X');
}

/* ---------- Menú ---------- */
const delMenu = () => S.nutricion.menu[ui.dieta.dia] || [];
const nombreComida = (id) => S.nutricion.plan.comidas.find((c) => c.id === id)?.nombre || id;
const itemsDe = (t, c) => c.items.map((i) => N.nuevoItem(t.por.get(i.id), i.g, 'porcion'));
const biblioteca = `<button class="enlace toca" data-a="misAlimentos">${icono('biblioteca')}Mis recetas y alimentos</button>`;
function plato(t, c, i) {
  const items = itemsDe(t, c), total = N.sumar(items), fija = c.fija || c.hecha;
  return `<section class="placa densa" data-k="plato-${esc(c.comida)}" id="plato-${i}"><div class="fila"><h2>${esc(nombreComida(c.comida))}</h2>
    ${c.hecha ? `<span class="ya-dieta">${icono('listo')}Registrada</span>` : `<button class="redondo toca" data-a="fijarComida" data-x="${i}" aria-label="${fija ? 'Desbloquear' : 'Bloquear'} comida" aria-pressed="${!!fija}">${icono(fija ? 'candado' : 'candadoAbierto')}</button>`}</div>
    ${!items.length || items.some((a) => !a.id) ? '<p>Faltan alimentos. Revisa lo que evitas y vuelve a proponer el día.</p>' : `
    ${macros(total.v)}<ul class="lista">${items.map((a, j) => `<li class="item" data-k="al-${j}" id="al-${i}-${j}"><div class="cuerpo-item"><b>${esc(a.nombre)}</b>
      <span class="chico tenue num">${num(a.g)} g${ocultas() || a.v[0] == null ? '' : `, ${num(a.v[0])} kcal`}</span></div>
      ${fija ? '' : `<button class="redondo toca" data-a="otroAlimento" data-x="${i},${j}" aria-label="Cambiar ${esc(a.nombre)}">${icono('cambiar')}</button>`}</li>`).join('')}</ul>
    ${c.hecha ? '' : `<button class="boton claro" data-a="comiMenu" data-x="${i}">Ya me lo comí</button>`}`}
    </section>`;
}
function menu() {
  const { dia } = ui.dieta, meta = N.metaDe(S, dia), lista = delMenu();
  return `<section class="placa densa" data-k="fecha-menu">${elegirFecha('dia', 'Fecha del menú')}
    ${!meta ? '<p>Completa tus datos para calcular las porciones.</p><button class="boton" data-a="dieta" data-x="metas">Definir metas</button>' : `
    <button class="boton" data-a="proponerDia">${icono('girar')}${lista.length ? 'Proponer otro menú' : 'Proponer menú'}</button>
    <div class="opciones"><button class="ficha toca" data-a="ideasDieta">Ideas con lo que tengo</button>${lista.length ? '<button class="ficha toca" data-a="repetirMenu">Repetir</button>' : ''}</div>`}
    ${meta && !lista.length ? '<p class="tenue chico">Todavía no hay menú para este día. Propón uno y cambia lo que no te guste.</p>' : ''}
    ${biblioteca}</section>
    ${!lista.length ? '' : conTabla((t) => {
      const total = N.sumar(lista.flatMap((c) => itemsDe(t, c)));
      return `<section class="placa densa total-dieta" data-k="total-menu"><h2>Total del menú</h2>
        <p class="tenue chico">Estimación frente a tu meta${meta?.entreno ? ' de entreno' : ''}.</p>${frente(total.v, meta)}</section>
        ${lista.map((c, i) => plato(t, c, i)).join('')}`;
    })}`;
}
async function proponerDia() {
  const { dia } = ui.dieta, n = S.nutricion, meta = N.metaDe(S, dia), lista = delMenu(), fijas = lista.filter((c) => c.fija || c.hecha);
  if (n.plan.comidas.every((c) => fijas.some((f) => f.comida === c.id))) return avisar('Todas las comidas están bloqueadas o registradas.');
  try {
    const t = await tabla();
    const menu = planificar(t, { dia, meta, plan: n.plan, fijas, semilla: lista.length ? Date.now() : 0, preferidos: n.favoritos });
    if (!menu.some((c) => !c.fija && c.items.length)) return avisar('No encontré una combinación. Revisa la dieta y lo que evitas.');
    n.menu[dia] = menu.map((c) => fijas.find((f) => f.comida === c.comida) || { ...c, hecha: false });
    for (const f of fijas) if (!n.menu[dia].includes(f)) n.menu[dia].push(f);
    guardar(); voltear('#dieta', pintar, 'X');
  } catch (e) { avisar(e.message); }
}
function otroAlimento(x) {
  const [i, j] = x.split(',').map(Number), lista = delMenu(), c = lista[i];
  const nueva = cambiarItem(tablaYa(), lista, c.comida, j, 0, S.nutricion.plan);
  if (nueva === lista) return avisar('No hay otro equivalente para tu dieta.');
  S.nutricion.menu[ui.dieta.dia] = nueva;
  guardar(); voltear('#al-' + i + '-' + j, pintar);
}
function registrarPlato(c, dia) {
  const items = itemsDe(tablaYa(), c), t = new Date(), h = new Date(tiempo(dia));
  h.setHours(t.getHours(), t.getMinutes(), t.getSeconds(), t.getMilliseconds());
  S.comidas.push({ id: crypto.randomUUID(), t: h.getTime(), dia, comida: c.comida, items, foto: null, nota: '' });
  ui.dieta.ajuste = null;
}
function repetirMenu() {
  const dia = ui.dieta.dia;
  abrir('Repetir menú', () => `<form data-f="copiarMenu" class="pila"><p>Se conservan las comidas bloqueadas y registradas. Las demás se reemplazan.</p>
    ${Array.from({ length: 7 }, (_, i) => despues(dia, i + 1)).map((d) => `<label class="interruptor">${diaCorto(d)}<input type="checkbox" name="dias" value="${d}"><i></i></label>`).join('')}
    <button class="boton">Repetir en estos días</button></form>`);
}
async function copiarMenu(datos) {
  const dias = datos.getAll('dias'), menus = S.nutricion.menu;
  if (!dias.length) return errorHoja('Elige al menos un día.');
  for (const dia of dias) {
    const fijas = (menus[dia] || []).filter((c) => c.hecha || c.fija);
    menus[dia] = structuredClone(delMenu()).map((c) => fijas.find((f) => f.comida === c.comida) || { ...c, hecha: false });
    for (const f of fijas) if (!menus[dia].includes(f)) menus[dia].push(f);
  }
  guardar(); await cerrar(); avisar(`Repetiste el menú en ${plural(dias.length, 'día', 'días')}.`);
}

/* ---------- Ideas ---------- */
function ideasDieta() {
  const dia = ui.dieta.dia, comidas = S.nutricion.plan.comidas;
  const idea = ui.ideaDieta = { dia, comida: comidas.find((c) => !delMenu().some((m) => m.comida === c.id && (m.hecha || m.fija)))?.id || comidas[0].id, tengo: '' };
  abrir('Ideas con lo que tengo', () => {
    const error = idea.error ? `<p role="status" class="nota">${esc(idea.error)}</p>` : '';
    if (!hayIA()) return error + avisoIA() + '<p class="tenue">El menú del día funciona sin IA.</p><button class="enlace" data-a="ir" data-x="coach">Ya tengo un código de acceso</button>';
    if (idea.espera) return '<p role="status">Buscando ideas y ajustando las porciones.</p>';
    return `<form class="pila" data-f="pedirIdeas">${opcion('comida', 'Comida', idea.comida, Object.fromEntries(comidas.map((c) => [c.id, c.nombre])), 'comidaIdea')}
      <label class="campo">Ingredientes disponibles<textarea class="texto" required name="tengo" placeholder="Huevos, arroz y tomate">${esc(idea.tengo)}</textarea></label>
      <button class="boton">Pedir ideas</button></form>${error}
      ${(idea.lista || []).map((r, i) => `<div class="nota pila" data-k="idea-${i}"><h3>${esc(r.nombre)}</h3><p>${esc(r.como)}</p>
      <ul>${r.items.map((a) => `<li>${esc(tablaYa().por.get(a.id).nombre)}, ${num(a.g)} g</li>`).join('')}</ul>
      ${macros(N.sumar(itemsDe(tablaYa(), r)).v)}
      <button class="boton claro" data-a="usarIdea" data-x="${i}">Agregar al menú</button><button class="boton" data-a="anotarIdea" data-x="${i}">Registrar en el día</button></div>`).join('')}`;
  }, { clase: 'hoja-dieta' });
}
async function pedirIdeas(d) {
  const idea = ui.ideaDieta, { dieta, evita } = S.nutricion.plan, dia = N.delDia(S, idea.dia);
  // La idea es para una comida: le toca su parte de lo que falta, no el día entero.
  const libres = dia.comidas.filter((x) => x.id === idea.comida || !x.registros.length), parte = dia.comidas.find((x) => x.id === idea.comida).parte / libres.reduce((a, x) => a + x.parte, 0);
  const queda = Object.fromEntries(['kcal', 'p', 'c', 'g'].map((k) => [k, Math.round(dia.queda[k] * parte)]));
  idea.tengo = d.get('tengo').trim();
  if (!idea.tengo) { idea.error = 'Escribe qué ingredientes tienes.'; return pintar(); }
  idea.espera = true; idea.error = ''; idea.lista = []; pintar();
  try {
    const t = await tabla(), r = await api('comida', { modo: 'ideas', queda, tengo: idea.tengo, dieta, evita });
    for (const x of Array.isArray(r.ideas) ? r.ideas : []) {
      if (!Array.isArray(x?.items) || !x.items.length || x.items.some((a) => !t.por.has(a?.id))) continue;
      idea.lista.push({ nombre: x.nombre, como: x.como, items: cuadrar(t, x.items, queda).map(({ id, g }) => ({ id, g })) });
    }
    if (!idea.lista.length) idea.error = 'No reconocí los alimentos. Prueba con otros ingredientes.';
  } catch (e) { idea.error = e.message; }
  finally { idea.espera = false; pintar(); }
}
async function usarIdea(i, diario) {
  const { dia, comida, lista } = ui.ideaDieta, c = { comida, items: lista[i].items, fija: false, hecha: false };
  if (diario) registrarPlato(c, dia);
  else {
    const menu = S.nutricion.menu[dia] ??= [], actual = menu.find((m) => m.comida === comida);
    if (actual?.fija || actual?.hecha) { ui.ideaDieta.error = 'Esa comida está bloqueada o registrada. Elige otra.'; return pintar(); }
    if (actual) actual.items.push(...c.items); else menu.push(c);
  }
  guardar(); await cerrar(); pintar(); avisar(diario ? 'Comida registrada.' : 'Idea agregada al menú.');
}

/* ---------- Compras e informe ---------- */
const marca = (id) => `${ui.dieta.desde}:${ui.dieta.hasta}:${id}`;
function grupos(t) {
  const { desde, hasta } = ui.dieta;
  return compras(t, Object.entries(S.nutricion.menu).filter(([dia]) => dia >= desde && dia <= hasta).map(([, m]) => m));
}
function mercado() {
  const { desde, hasta } = ui.dieta, marcas = S.nutricion.compras;
  const rango = `<section class="placa densa" data-k="fechas-compras"><h2>Lista de compras</h2><div class="par-dieta fechas-dieta">${elegirFecha('desde', 'Desde')}${elegirFecha('hasta', 'Hasta')}</div></section>`;
  if (desde > hasta) return rango + '<p class="placa" role="status">La fecha final debe ser igual o posterior a la inicial.</p>';
  return rango + conTabla((t) => {
    const lista = grupos(t), items = lista.flatMap((g) => g.items), hechos = items.filter((a) => marcas[marca(a.id)]).length;
    if (!items.length) return '<section class="placa"><p>No hay compras para estas fechas. Elige otro rango o prepara un menú.</p><button class="boton" data-a="dieta" data-x="menu">Planear menú</button></section>';
    return `<section class="placa tinta" data-k="canasta"><div class="fila"><div><h2>En la canasta</h2><p class="num cuenta-dieta" role="status">${cifra(hechos)} de ${items.length}</p></div>
      ${anillo([[hechos / items.length, 'var(--menta)']], 94, icono('lista'), porciento(hechos / items.length) + ' comprado')}</div>
      <button class="boton menta" data-a="copiarCompras">${icono('copiar')}Copiar lista</button></section>
      ${lista.map((g) => `<section class="placa densa" data-k="grupo-${esc(g.grupo)}"><h2>${esc(g.nombre)}</h2>
        <ul class="lista">${g.items.map((a) => `<li data-k="${esc(a.id)}"><button class="item toca compra-dieta" data-a="marcarCompra" data-x="${esc(a.id)}" aria-pressed="${!!marcas[marca(a.id)]}">
          <span class="cuerpo-item"><b>${esc(a.nombre)}</b><span class="chico num">${esc(a.medida)}</span></span>${icono('listo')}</button></li>`).join('')}</ul></section>`).join('')}`;
  });
}
async function copiarCompras() {
  const texto = grupos(tablaYa()).map((g) => [g.nombre, ...g.items.map((a) => `[${S.nutricion.compras[marca(a.id)] ? 'x' : ' '}] ${a.nombre}, ${a.medida}`)].join('\n')).join('\n\n');
  try { await navigator.clipboard.writeText(texto); avisar('Lista copiada.'); }
  catch { abrir('Copiar lista', `<label class="campo">Selecciona el texto y cópialo<textarea class="texto" rows="12" readonly>${esc(texto)}</textarea></label>`); }
}
function semanaElegida() {
  const lunes = semana(ui.dieta.semana), fin = despues(lunes, 6);
  return { lunes, fin, enSemana: (dia) => dia >= lunes && dia <= fin };
}
// Un solo punto no es una evolución: se dice la cifra en vez de dibujarla.
const curva = (puntos, unidad, etiqueta) => puntos.length > 1 ? grafica(puntos, unidad, { etiqueta }) : puntos.length ? `<p class="tenue chico">Hay un solo registro, de ${num(puntos[0].v)}${unidad}. Con dos ya dibujo la gráfica.</p>` : '';
function informe() {
  const { lunes, fin, enSemana } = semanaElegida(), r = N.informe(S, lunes), oc = ocultas();
  const energia = r.dias.filter((x) => x.estado !== 'vacio' && x.v[0] != null).map((x) => ({ t: tiempo(x.dia), v: x.v[0] }));
  const peso = S.peso.filter((x) => enSemana(clave(x.t)) && x.kg >= 25 && x.kg <= 350).map((x) => ({ t: x.t, v: x.kg })).sort((a, b) => a.t - b.t);
  return `<section class="placa densa" data-k="fecha-informe">${elegirFecha('semana', 'Un día de la semana')}<p class="tenue chico">Del ${fecha(tiempo(lunes))} al ${fecha(tiempo(fin))}</p></section>
    <section class="placa tinta" data-k="informe"><div class="fila"><div><h2>Días completos</h2><p class="num cuenta-dieta">${cifra(r.completos)} de 7</p></div>
      ${anillo([[r.completos / 7, 'var(--menta)']], 94, icono('calendario'), r.completos + ' de 7 días completos')}</div>
      ${r.completos && r.meta ? `<p>${oc ? '' : `En rango, ${r.enRango} de ${r.completos}. `}Proteína cumplida, ${r.proteinaCumplida} de ${r.completos}.</p>` : ''}
      <p class="fila">Racha actual<b>${plural(N.rachaComida(S), 'día', 'días')}</b></p></section>
    <section class="placa densa" data-k="promedios"><h2>Promedio diario</h2>
      ${r.media ? `${frente(r.media, r.meta)}<p class="tenue chico">Solo cuenta los días completos.${oc ? '' : ` Margen estimado de energía del ${porciento(r.margen)}.`}</p>` : ''}
      <p>${r.frases.filter((x) => !oc || !/kcal/.test(x)).map(esc).join(' ')}</p>
      ${!r.meta ? '<button class="enlace" data-a="dieta" data-x="metas">Definir metas para comparar</button>' : ''}
    </section>
    ${oc ? '' : `<section class="placa" data-k="graf-energia"><h2>Energía registrada</h2>${curva(energia, ' kcal', 'Energía registrada') || '<p>Registra una comida para ver la gráfica.</p>'}</section>`}
    <section class="placa" data-k="graf-peso"><h2>Peso</h2>
      ${r.pesoCambio == null ? '<p>Faltan pesajes para comparar esta semana.</p>' : `<p class="num">Cambio de ${num(r.pesoCambio)} kg</p>`}${curva(peso, ' kg', 'Peso')}</section>
    ${energia.length ? `<section class="placa" data-k="csv-dieta"><button class="boton claro" data-a="csvDieta">${icono('compartir')}Exportar en CSV</button></section>` : ''}`;
}
async function csvDieta() {
  const { lunes, enSemana } = semanaElegida(), csv = N.csvComidas({ ...S, comidas: S.comidas.filter((r) => enSemana(r.dia)) });
  try { await entregar(new File([csv], `comidas-${lunes}.csv`, { type: 'text/csv;charset=utf-8' }), 'Comidas de la semana'); }
  catch { avisar('No se pudo guardar el archivo. Intenta de nuevo.'); }
}

/* ---------- Recetas y etiquetas ---------- */
function misAlimentos() {
  abrir('Mis recetas y alimentos', () => [['recetas', 'Recetas', 'receta', 'Crear receta'], ['propios', 'Alimentos propios', 'alimentoPropio', 'Crear alimento']].map(([k, titulo, accion, boton]) => `
    <div class="pila" data-k="${k}"><h3>${titulo}</h3><button class="boton claro" data-a="${accion}">${icono('mas')}${boton}</button>
    ${S.nutricion[k].length ? `<ul class="lista">${S.nutricion[k].map((a) => `<li data-k="${esc(a.id)}"><button class="item toca" data-a="${accion}" data-x="${esc(a.id)}"><b class="cuerpo-item">${esc(a.nombre)}</b>${icono('editar')}</button></li>`).join('')}</ul>` : '<p class="tenue chico">Lo que guardes aparecerá aquí y en el buscador.</p>'}</div>`).join(''), { clase: 'hoja-dieta' });
}
const borrar = (a) => a.id ? '<button type="button" class="boton rojo" data-a="borrarDieta" data-seguro="Toca otra vez para borrar">Borrar</button>' : '';
const nombre = (a) => campo('nombre', 'Nombre', a.nombre, 'editarDieta', 'required maxlength="100"');
function porcion(r, t) {
  if (!r.porciones || !r.items.length || r.items.some((a) => !t.por.has(a.id) || !a.g)) return '';
  const base = r.items.map((i) => t.por.get(i.id));
  const a = N.abrirTabla(null, base, [{ ...r, id: 'prueba' }]).por.get('prueba'), g = a?.porciones[0]?.[1];
  if (!g) return '';
  const v = N.valores(a, g);
  return `<div class="nota" role="status"><h3>Por porción de ${num(g)} g</h3>${macros(v)}
    <p class="chico tenue">${v.map((x, i) => i < 4 || x == null ? '' : `${NOMBRES[i]} ${num(x)} ${i === 7 ? 'mg' : 'g'}`).filter(Boolean).join(', ')}</p></div>`;
}
async function receta(id) {
  asegurar();
  let t;
  try { t = await tabla(); } catch (e) { return abrir('Falta la tabla', `<p role="status">${esc(e.message)}</p>`); }
  const r = ui.editarDieta = structuredClone(S.nutricion.recetas.find((a) => a.id === id) || { nombre: '', porciones: 1, items: [] });
  abrir(id ? 'Editar receta' : 'Crear receta', () => `<form data-f="guardarReceta" class="pila">${nombre(r)}
    ${campo('porciones', 'Porciones que salen', r.porciones, 'editarDieta', 'type="number" min="1" required inputmode="numeric"')}
    <h3>Ingredientes</h3>
    ${r.items.map((i, j) => `<div class="fila ingrediente-dieta" data-k="ing-${j}">${campo('g' + j, esc(t.por.get(i.id)?.nombre || 'Alimento no disponible') + ' en g', i.g, 'gramosReceta', 'type="number" inputmode="decimal" step="0.1" min="0.1" required')}
      <button type="button" class="redondo toca" data-a="quitarIngrediente" data-x="${j}" aria-label="Quitar ingrediente">${icono('menos')}</button></div>`).join('')}
    <button type="button" class="boton claro" data-a="ingredienteDieta">${icono('mas')}Agregar ingrediente</button>
    ${porcion(r, t)}<button class="boton">Guardar receta</button>${borrar(r)}</form>`, { clase: 'hoja-dieta' });
}
function alimentoPropio(id) {
  const original = asegurar().propios.find((a) => a.id === id);
  const a = ui.editarDieta = { id: original?.id, nombre: original?.nombre || '', por: '100g', gramos: original?.porciones?.[0]?.[1], v: original ? [...original.v] : N.NUTRIENTES.map(() => null) };
  abrir(id ? 'Editar alimento' : 'Crear alimento', () => {
    const revision = N.revisarEtiqueta(a.v);
    return `<form data-f="guardarPropio" class="pila">${nombre(a)}
      ${opcion('por', 'Valores de la etiqueta', a.por, { '100g': 'Por 100 g', porcion: 'Por porción' }, 'unidadPropio')}
      ${a.por === 'porcion' ? campo('gramos', 'Gramos por porción', a.gramos, 'editarDieta', 'type="number" inputmode="decimal" step="0.1" min="0.1" required') : ''}
      <p class="tenue chico">Los primeros cuatro datos son obligatorios. Deja los demás en blanco si no aparecen.</p>
      <div class="par-dieta">${a.v.map((x, i) => campo('v' + i, NOMBRES[i] + ' en ' + (i === 0 ? 'kcal' : i === 7 ? 'mg' : 'g'), x, 'valorPropio', decimal + (i < 4 ? ' required' : ''))).join('')}</div>
      ${revision.cuadra === null ? '' : `<p class="nota" role="status">${revision.cuadra ? 'Los valores coinciden.' : 'La energía no cuadra con los gramos. Revisa la porción y los valores de la etiqueta.'}</p>`}
      <button class="boton">Guardar alimento</button>${borrar(a)}</form>`;
  }, { clase: 'hoja-dieta' });
}
function guardarFicha(receta) {
  const a = ui.editarDieta, lista = receta ? S.nutricion.recetas : S.nutricion.propios;
  const nombre = a.nombre.trim();
  if (!nombre) return errorHoja('Escribe un nombre.');
  const anterior = lista.find((x) => x.id === a.id);
  const id = a.id || (receta ? 'receta-' : 'mio-') + crypto.randomUUID();
  let nuevo;
  if (receta) {
    if (!a.items.length || a.items.some((i) => !tablaYa().por.has(i.id))) return errorHoja('Agrega ingredientes disponibles antes de guardar.');
    nuevo = { ...a, id, nombre };
  } else {
    const porcion = a.por === 'porcion';
    nuevo = { grupo: 'platos', fuente: 'etiqueta', ...anterior, id, nombre, porciones: porcion ? [['1 porción', a.gramos]] : anterior?.porciones || [],
      v: porcion ? a.v.map((v) => v === null ? null : v * 100 / a.gramos) : a.v };
  }
  if (anterior) Object.assign(anterior, nuevo); else lista.push(nuevo);
  guardar(); volver(); pintar();
}
function borrarDieta() {
  const { id, items } = ui.editarDieta, n = S.nutricion, k = items ? 'recetas' : 'propios';
  if (n.recetas.some((r) => r.items.some((a) => a.id === id))) return abrir('Ingrediente en uso', '<p>Para borrarlo, quítalo primero de tus recetas.</p>');
  n[k] = n[k].filter((x) => x.id !== id);
  n.favoritos = n.favoritos.filter((x) => x !== id);
  guardar(); volver(); pintar();
}

registrar({
  vistas: { dieta: { menu: false, lugar: 'comida', html: pantalla } },
  acciones: {
    dieta, decidirMeta, proponerDia, otroAlimento, repetirMenu, ideasDieta, copiarCompras, csvDieta, misAlimentos, receta, alimentoPropio, borrarDieta,
    origenMeta: () => { const b = ui.dieta.b; b.ver = !b.ver; pintar(); },
    otraParte: () => {
      const b = ui.dieta.b, comidas = b.plan.comidas;
      if (comidas.length >= 5) return;
      const falta = N.COMIDAS.find((c) => !comidas.some((x) => x.id === c.id));
      comidas.push(falta ? { ...falta } : { id: 'extra', nombre: 'Media mañana' });
      b.partes.push(falta ? Math.round(falta.parte * 100) : 10); pintar();
    },
    quitarParte: (i) => { const b = ui.dieta.b; b.plan.comidas.splice(i, 1); b.partes.splice(i, 1); pintar(); },
    fijarComida: (i) => { const c = delMenu()[i]; c.fija = !c.fija; guardar(); voltear('#plato-' + i, pintar); },
    comiMenu: (i) => {
      const c = delMenu()[i];
      if (c.hecha) return;
      registrarPlato(c, ui.dieta.dia); c.hecha = true; guardar(); voltear('#plato-' + i, pintar, 'X'); avisar('Comida registrada.');
    },
    usarIdea: (i) => usarIdea(i, false), anotarIdea: (i) => usarIdea(i, true),
    marcarCompra: (id) => { const c = S.nutricion.compras, k = marca(id); if (c[k]) delete c[k]; else c[k] = true; guarda(); },
    ingredienteDieta: () => elegirAlimento((a, g) => {
      // La tabla resuelve las recetas en el orden en que se guardaron.
      const r = ui.editarDieta, recetas = S.nutricion.recetas;
      if (r.id && recetas.findIndex((x) => x.id === a.id) >= recetas.findIndex((x) => x.id === r.id)) return abrir('Revisa el ingrediente', '<p>Elige un alimento o una receta anterior a esta.</p>');
      ui.editarDieta.items.push({ id: a.id, g }); pintar();
    }, { titulo: 'Elegir ingrediente' }),
    quitarIngrediente: (i) => { ui.editarDieta.items.splice(i, 1); pintar(); },
  },
  formularios: { metasDieta: guardarMetas, copiarMenu, pedirIdeas, guardarReceta: () => guardarFicha(true), guardarPropio: () => guardarFicha(false) },
  cambios: {
    planDieta: cambiarPlan,
    fechaDieta: (v, el) => {
      const d = ui.dieta, k = el.name;
      if (!v) { el.value = d[k]; return; }
      const sentido = v > d[k] ? 1 : -1;
      d[k] = v; voltear('#dieta', pintar, 'X', sentido);
    },
    comidaIdea: (v) => { ui.ideaDieta.comida = v; },
    unidadPropio: (v) => { ui.editarDieta.por = v; pintar(); },
  },
  entradas: {
    datoDieta: (v, el) => {
      const b = ui.dieta.b; b[el.name] = v;
      if (menor(b)) { b.plan.objetivo = 'mantener'; b.manual = null; }
      pintar();
    },
    cantidadPlan: (v, el) => { ui.dieta.b.plan[el.name] = v === '' ? '' : +v; pintar(); },
    manualDieta: (v, el) => { ui.dieta.b.manual[el.name] = v === '' ? '' : +v; pintar(); },
    nombreParte: (v, el) => { ui.dieta.b.plan.comidas[el.name.slice(6)].nombre = v; },
    parteDieta: (v, el) => { ui.dieta.b.partes[el.name.slice(5)] = v; pintar(); },
    editarDieta: (v, el) => { ui.editarDieta[el.name] = el.name === 'nombre' || v === '' ? v : +v; pintar(); },
    gramosReceta: (v, el) => { ui.editarDieta.items[el.name.slice(1)].g = v === '' ? '' : +v; pintar(); },
    valorPropio: (v, el) => { ui.editarDieta.v[el.name.slice(1)] = v === '' ? null : +v; pintar(); },
  },
});
