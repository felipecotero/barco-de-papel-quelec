'use strict';

(() => {
  const indicador = document.getElementById('conexion');
  let preparada = false;

  function informar() {
    if (!indicador) return;
    indicador.textContent = preparada
      ? (navigator.onLine ? 'Disponible sin conexión' : 'Trabajando sin conexión')
      : (navigator.onLine ? 'En línea' : 'Sin conexión');
  }

  informar();
  window.addEventListener('online', informar);
  window.addEventListener('offline', informar);
  if (!('serviceWorker' in navigator) || !window.isSecureContext || location.protocol === 'file:') return;

  navigator.serviceWorker.register('./sw.js', {updateViaCache: 'none'}).then(async registro => {
    const listo = await navigator.serviceWorker.ready;
    preparada = listo.scope === registro.scope && Boolean(listo.active);
    informar();
  }).catch(informar);
})();
