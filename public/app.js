// Arranque: carga las vistas, revisa la semana y abre donde ibas.
import { S, ir, guardar, avisar } from './nucleo/nucleo.js';
import { inicioSemana } from './logica/logica.js';
import { revisar } from './logica/plan.js';
import './vistas/hoy.js';
import './vistas/ejercicio.js';
import './vistas/entreno.js';
import './vistas/intervalos.js';
import './vistas/inicio.js';
import './vistas/ajustes.js';
import './vistas/biblioteca.js';
import './vistas/niveles.js';
import './vistas/cuerpo.js';
import './vistas/escaneo.js';
import './vistas/comida.js';
import './vistas/dieta.js';
import './vistas/progreso.js';
import './vistas/coach.js';
import './vistas/tarjetas.js';
import { instalar } from './nucleo/instalar.js';
import { iniciarAvisos } from './nucleo/avisos.js';
import { iniciarCuenta, pedirCuenta } from './nucleo/cuenta.js';
import { saludar } from './vistas/bienvenida.js';

if (S.ajustes.movimiento === 'suave') document.documentElement.dataset.movimiento = 'suave';
if (S.perfil && S.plan.semana !== inicioSemana(Date.now())) { S.plan = revisar(S); guardar(); }
// Los atajos del icono abren una pantalla concreta: ?ir=entreno, comida o progreso
const pedida = new URLSearchParams(location.search).get('ir'), atajo = { entreno: 'hoy', comida: 'comida', progreso: 'progreso', escaneo: 'escaneo' }[pedida];
const pide = pedirCuenta();
ir(pide ? 'entrada' : !S.perfil ? 'inicio' : S.activa && pedida !== 'escaneo' ? 'entreno' : atajo || 'hoy', null, S.perfil && !S.activa ? null : 'cuelga');
if (pedida) history.replaceState(null, '', location.pathname);
if (!pide && pedida !== 'escaneo') saludar();
instalar(avisar);
iniciarAvisos(iniciarCuenta());
navigator.storage?.persist?.();
setTimeout(() => import('./nucleo/maniqui.js').then((m) => m.bajarManiqui()).catch(() => {}), 8000);
setTimeout(() => window.palancaFotos?.limpiar?.().catch(() => {}), 20000);
