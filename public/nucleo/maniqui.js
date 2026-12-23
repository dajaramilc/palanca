// Baja al teléfono las imágenes de los ejercicios, poco a poco y una sola vez, para que se vean sin internet.
import { CUADROS } from '../datos/maniqui.js';

const MARCA = 'palanca-maniqui-2';
export async function bajarManiqui() {
  if (!navigator.serviceWorker?.controller || navigator.connection?.saveData) return;
  const lista = [...Object.keys(CUADROS).map((id) => `mini/${id}`), ...new Set(Object.values(CUADROS).flat())], firma = String(lista.length);
  try { if (localStorage.getItem(MARCA) === firma) return; } catch { return; }
  for (let i = 0; i < lista.length; i += 4) {
    const bien = await Promise.all(lista.slice(i, i + 4).map((n) => fetch(`maniqui/${n}.webp`).then((r) => r.ok && r.blob()).catch(() => false)));
    if (bien.includes(false)) return; // sin red o con falla: sigue la próxima vez
  }
  try { localStorage.setItem(MARCA, firma); } catch { /* solo se repetiría la revisión */ }
}
