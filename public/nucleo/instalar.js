// Registro del service worker, aviso de nueva versión y detección de app instalada.
const UNA_HORA = 3600e3;

export const instalada = typeof window !== 'undefined'
  && Boolean(window.matchMedia?.('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true);

export const esAndroid = typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent);
export const esIphone = typeof navigator !== 'undefined' && /iPhone|iPod/i.test(navigator.userAgent);

// Registra sw.js fuera de localhost y avisa cuando hay una versión lista para activar.
export function instalar(avisar) {
  if (!('serviceWorker' in navigator)) return;
  if (['localhost', '127.0.0.1'].includes(location.hostname)) return;

  let avisado = null;
  let esperandoRecarga = false;
  let recargado = false;
  let ultimaRevision = Date.now();

  const pedirActualizar = (registro) => {
    const nuevo = registro.waiting;
    if (!nuevo || nuevo === avisado) return;
    avisado = nuevo;
    avisar?.('Hay una versión nueva de Palanca', {
      boton: 'Actualizar',
      al: () => {
        esperandoRecarga = true;
        registro.waiting?.postMessage('saltar');
      },
    });
  };

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!esperandoRecarga || recargado) return;
    recargado = true;
    location.reload();
  });

  navigator.serviceWorker.register('sw.js').then((registro) => {
    if (registro.waiting) pedirActualizar(registro);

    registro.addEventListener('updatefound', () => {
      const candidato = registro.installing;
      if (!candidato) return;
      candidato.addEventListener('statechange', () => {
        if (candidato.state === 'installed' && navigator.serviceWorker.controller) {
          pedirActualizar(registro);
        }
      });
    });

    // Busca actualizaciones al volver a la app, como mucho una vez por hora
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return;
      if (registro.waiting) { avisado = null; pedirActualizar(registro); }
      if (Date.now() - ultimaRevision < UNA_HORA) return;
      ultimaRevision = Date.now();
      registro.update().catch((error) => {
        console.warn('No se pudo buscar actualización de la app:', error);
      });
    });
  }).catch((error) => {
    console.warn('No se pudo registrar el service worker:', error);
  });
}
