// Pone el tema antes de pintar, para que de noche no haya un destello blanco. Va aparte porque los módulos llegan tarde.
(() => {
  const CLAVE = 'palanca.tema', raiz = document.documentElement, noche = matchMedia('(prefers-color-scheme: dark)');
  const leer = () => { try { return localStorage.getItem(CLAVE); } catch { return null; } };
  const aplicar = () => {
    const t = leer(), negro = t === 'negro', oscuro = negro || t === 'oscuro' || (t !== 'claro' && noche.matches);
    raiz.dataset.tema = oscuro ? 'oscuro' : 'claro';
    raiz.toggleAttribute('data-negro', negro); // Dark plus: parte del oscuro y negro.css lo lleva a negro puro
    document.querySelector('meta[name="theme-color"]').content = negro ? '#000000' : oscuro ? '#18122f' : '#f0eff7';
  };
  window.palancaTema = {
    leer: () => leer() || 'auto',
    poner: (t) => { try { localStorage.setItem(CLAVE, t); } catch { /* sin espacio */ } aplicar(); },
  };
  noche.addEventListener('change', aplicar);
  aplicar();
})();
