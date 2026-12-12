// Media pulgada de margen en Carta horizontal. Dentro del SVG, 1 unidad = 1 mm.
function sheet(diameter, spacing) {
  const intervals = Math.floor(200 / spacing);
  const start = 127 - intervals * spacing / 2;
  const r = diameter / 2;
  const label = value => value.toLocaleString('es-CO', { maximumFractionDigits: 2 });
  const circles = Array.from({ length: intervals + 1 }, (_, i) => {
    const x = start + i * spacing;
    return `<g transform="translate(${x} 0)">
      <circle r="${r}" stroke-width=".33"/>
      <path d="M-2 0H2 M0 -2V2 M0 -25V${-r-1} M0 25V${r+1}"/>
    </g>`;
  }).join('');
  const row = y => `<g transform="translate(0 ${y})">
    <rect x=".5" y="-25" width="253" height="50" stroke-dasharray="3 1.6"/>
    <path d="M.5 0H253.5" stroke-dasharray="7 1.5 1 1.5"/>
    ${circles}
  </g>`;
  const ticks = Array.from({ length: 11 }, (_, i) =>
    `M${149 + i * 10} 177v-${i % 5 ? 3 : 6}`).join(' ');
  return `<!doctype html>
    <html lang="es"><head><meta charset="utf-8"><title>Nave 2.0 · Remaches Ø ${label(diameter)} mm</title>
    <style>
      @page { size: letter landscape; margin: 0; }
      html, body { margin: 0; background: white; color: black; }
      body { padding: 4.54545vw; }
      svg { display: block; width: 100%; height: auto; font-family: Arial, sans-serif; }
      text { fill: black; stroke: none; }
      @media print {
        body { padding: .5in 0 0 .5in; }
        svg { width: 10in; height: 7.5in; }
      }
    </style></head><body>
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 254 190.5" fill="none" stroke="black"
      stroke-width=".22" font-size="4">
      <text x=".5" y="5" font-weight="bold" letter-spacing=".6">QUELEC  /  NAVE 2.0</text>
      <text x="253.5" y="5" text-anchor="end">Carta horizontal · Escala 1:1</text>
      <text x=".5" y="17" font-weight="bold" font-size="8.4">Remaches pintados</text>
      <text x="253.5" y="16.5" text-anchor="end" font-weight="bold" font-size="5.6">Ø ${label(diameter)} mm · ${label(spacing)} mm entre centros</text>
      <path d="M.5 22H253.5" stroke-width=".6"/>
      <g transform="translate(${start} 34)">
        <path d="M0 8V-2 M${spacing} 8V-2 M0 0H${spacing}"/>
        <path d="M0 0l3 -1v2Z M${spacing} 0l-3 -1v2Z" fill="black"/>
        <text x="${spacing/2}" y="-2" text-anchor="middle" font-weight="bold">${label(spacing)} mm</text>
      </g>
      ${row(67)}${row(124)}
      <text x=".5" y="155" font-size="3.6">Cono rojo · Sigue el arco a 28 mm de la base. Empieza a ${label(spacing / 2)} mm del lomo hacia cada lado. Último centro a 28 mm o más del borde inferior.</text>
      <path d="M.5 158H253.5" stroke-width=".4"/>
      <text x=".5" y="165" font-weight="bold" font-size="4.5">Cómo repetir la hilera</text>
      <text x=".5" y="173">Recorta una tira por el borde punteado y abre los círculos.</text>
      <text x=".5" y="180">Alinea el eje de la tira con el trazo y pinta con marcador.</text>
      <text x=".5" y="187">Desliza la tira hasta que el primer hueco coincida con el último círculo.</text>
      <text x="199" y="165" text-anchor="middle" font-weight="bold" font-size="4.5">Control de impresión · 100 mm</text>
      <path d="M149 177h100 ${ticks}" stroke-width=".35"/>
      <text x="199" y="186" text-anchor="middle">Imprime al 100 % y verifica la medida con una regla.</text>
    </svg></body></html>`;
}

export function printRivetGuide(diameter, spacing) {
  const size = Math.max(8, Math.min(36, Number(diameter) || 22));
  const step = Math.max(50, Math.min(130, Number(spacing) || 70));
  const dialog = document.createElement('dialog');
  dialog.className = 'nave-rivet-dialog';
  dialog.setAttribute('aria-label', 'Vista previa de la plantilla de remaches');
  dialog.innerHTML = `<style>
    .nave-rivet-dialog { padding: 14px; margin: auto; width: min(94vw, 100vh, 950px);
      max-height: 96vh; box-sizing: border-box; overflow: auto; border: 1px solid var(--line, #354c57);
      border-radius: 12px; color: var(--ink, white); background: var(--panel, #1b2b34); }
    .nave-rivet-dialog::backdrop { background: #07131bd9; }
    .nave-rivet-dialog .guide-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
    .nave-rivet-dialog strong { margin-right: auto; }
    .nave-rivet-dialog button { padding: 8px 12px; font-size: 14px; }
    .nave-rivet-dialog .guide-print { background: var(--accent,#c8dfb6); color: #13252c; }
    .nave-rivet-dialog p { margin: 9px 0 12px; font: 14px/1.4 Arial, sans-serif; }
    .nave-rivet-dialog iframe { display:block; width: 100%; aspect-ratio: 11 / 8.5; border: none; background: white; }
    @media (max-width: 540px) { .nave-rivet-dialog strong { width: 100%; } }
  </style>
  <div class="guide-actions">
    <strong>Plantilla de remaches</strong>
    <button type="button" class="guide-print" disabled>Imprimir / Guardar PDF</button>
    <button type="button" class="guide-close">Cerrar</button>
  </div>
  <p>Usa papel Carta horizontal, escala del 100 % y márgenes en cero. La regla de control debe medir 10 cm.</p>
  <iframe title="Dos tiras de remaches a escala real"></iframe>`;
  const frame = dialog.querySelector('iframe');
  const print = dialog.querySelector('.guide-print');
  frame.addEventListener('load', () => { print.disabled = false; }, { once: true });
  frame.srcdoc = sheet(size, step);
  print.addEventListener('click', () => frame.contentWindow.print());
  dialog.querySelector('.guide-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  dialog.addEventListener('keydown', event => event.stopPropagation());
  (document.fullscreenElement || document.body).append(dialog);
  dialog.showModal();
}
