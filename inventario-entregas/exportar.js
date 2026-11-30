/* Exportación local de la recepción de utilería. Ambos formatos usan la misma acta. */
(() => {
  'use strict';

  const estados = {
    sin_revisar: 'Sin revisar',
    recibido: 'Recibido',
    con_detalles: 'Recibido con detalles',
    parcial: 'Entrega parcial',
    no_entregado: 'No entregado'
  };
  // Los índices siguen a los cinco formatos base (texto, encabezado, número y fechas).
  const etiquetas = {
    no_existe: {texto:'No existe', color:'E06666', estilo:5},
    empezando: {texto:'Empezando', color:'F6B26B', estilo:6},
    casi_lista: {texto:'Casi lista', color:'93C47D', estilo:7},
    lista: {texto:'Lista', color:'00D050', estilo:8},
    asignada: {texto:'Asignada', color:'87BDF4', estilo:9}
  };
  function etiquetaEtapa(etapa) {
    return etiquetas[etapa] || {texto:'Por confirmar', estilo:0};
  }
  function etiquetaAsignacion(p) {
    if (!p.asignaciones.length) return {texto:'Sin asignar', estilo:0};
    const unidades = p.asignaciones.reduce((n, x) => n + x.cantidad, 0);
    return {...etiquetas.asignada, texto:'Asignada · ' + unidades + ' de ' + p.recibida};
  }
  const zona = 'America/Bogota';
  const fechaHora = new Intl.DateTimeFormat('es-CO', {
    timeZone: zona, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
  });
  const fechaLarga = new Intl.DateTimeFormat('es-CO', {
    timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric'
  });

  function contar(partidas) {
    const totales = Object.fromEntries(Object.keys(estados).map(estado => [estado, 0]));
    for (const partida of partidas) totales[partida.estado]++;
    return totales;
  }

  const sustituciones = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  function escapar(valor) {
    return String(valor ?? '')
      .replace(/[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '')
      .replace(/[&<>"']/g, signo => sustituciones[signo]);
  }

  function corteDocumental(a) {
    return a.origen === 'javeriana-2026-11-30' ? window.CORTE_JAVERIANA : null;
  }

  function nombreDocumento(a) {
    const corte = corteDocumental(a);
    const fecha = a.fecha || (corte && 'corte-' + corte.fechaCorte);
    return ['Quelec-Acta', fecha, a.folio, 'r' + a.revision].join('-').replace(/[^A-Za-z0-9._-]/g, '_');
  }

  // Se conserva el formato ZIP del exportador de objetos del taller. En libros
  // pequeños guardar sin compresión evita dependencias y operaciones asíncronas.
  const codificador = new TextEncoder();
  const tablaCRC = Uint32Array.from({ length: 256 }, (_, byte) => {
    let valor = byte;
    for (let bit = 0; bit < 8; bit++) valor = valor & 1 ? 0xedb88320 ^ (valor >>> 1) : valor >>> 1;
    return valor >>> 0;
  });
  const tipoExcel = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  function empaquetar(archivos) {
    const entradas = [];
    const directorio = [];
    let posicion = 0;
    let largoDirectorio = 0;
    for (const [ruta, contenido] of archivos) {
      const nombre = codificador.encode(ruta);
      const datos = codificador.encode(contenido);
      let crc = 0xffffffff;
      for (const byte of datos) crc = tablaCRC[(crc ^ byte) & 255] ^ (crc >>> 8);
      crc = (crc ^ 0xffffffff) >>> 0;

      const local = new Uint8Array(30 + nombre.length);
      const l = new DataView(local.buffer);
      l.setUint32(0, 0x04034b50, true);
      l.setUint16(4, 20, true);
      l.setUint16(6, 0x0800, true);
      l.setUint16(12, 0x21, true);
      l.setUint32(14, crc, true);
      l.setUint32(18, datos.length, true);
      l.setUint32(22, datos.length, true);
      l.setUint16(26, nombre.length, true);
      local.set(nombre, 30);

      const central = new Uint8Array(46 + nombre.length);
      const c = new DataView(central.buffer);
      c.setUint32(0, 0x02014b50, true);
      c.setUint16(4, 20, true);
      c.setUint16(6, 20, true);
      c.setUint16(8, 0x0800, true);
      c.setUint16(14, 0x21, true);
      c.setUint32(16, crc, true);
      c.setUint32(20, datos.length, true);
      c.setUint32(24, datos.length, true);
      c.setUint16(28, nombre.length, true);
      c.setUint32(42, posicion, true);
      central.set(nombre, 46);
      entradas.push(local, datos);
      directorio.push(central);
      posicion += local.length + datos.length;
      largoDirectorio += central.length;
    }
    const fin = new Uint8Array(22);
    const vista = new DataView(fin.buffer);
    vista.setUint32(0, 0x06054b50, true);
    vista.setUint16(8, archivos.length, true);
    vista.setUint16(10, archivos.length, true);
    vista.setUint32(12, largoDirectorio, true);
    vista.setUint32(16, posicion, true);
    return new Blob([...entradas, ...directorio, fin], { type: tipoExcel });
  }

  const declaracion = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const hojaNS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const relacionNS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const paqueteNS = 'http://schemas.openxmlformats.org/package/2006/relationships';
  const contenidoNS = 'http://schemas.openxmlformats.org/package/2006/content-types';

  // Los números de serie no llevan zona horaria. Se emite la fecha civil de Bogotá.
  function fechaExcel(texto, conHora = false) {
    if (!texto) return '';
    let ms;
    if (conHora) {
      const partes = Object.fromEntries(fechaHora.formatToParts(new Date(texto))
        .map(parte => [parte.type, Number(parte.value)]));
      ms = Date.UTC(partes.year, partes.month - 1, partes.day, partes.hour, partes.minute, partes.second);
    } else {
      ms = Date.parse(texto + 'T00:00:00Z');
    }
    return { numero: ms / 86400000 + 25569, estilo: conHora ? 4 : 3 };
  }

  const formato = (valor, estilo) => `<xf numFmtId="${valor}" fontId="${estilo ? 1 : 0}" fillId="${estilo ? 2 : 0}" borderId="0" xfId="0" applyFont="1" applyFill="1" applyNumberFormat="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>`;
  const rellenosEtapa = Object.values(etiquetas).map(e =>
    `<fill><patternFill patternType="solid"><fgColor rgb="FF${e.color}"/><bgColor indexed="64"/></patternFill></fill>`).join('');
  const formatosEtapa = Object.values(etiquetas).map((_, i) =>
    `<xf numFmtId="0" fontId="0" fillId="${3+i}" borderId="0" xfId="0" applyFill="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>`).join('');
  const estilos = declaracion + `<styleSheet xmlns="${hojaNS}"><numFmts count="2"><numFmt numFmtId="164" formatCode="yyyy-mm-dd"/><numFmt numFmtId="165" formatCode="yyyy-mm-dd hh:mm:ss"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="${3+Object.keys(etiquetas).length}"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF254839"/><bgColor indexed="64"/></patternFill></fill>${rellenosEtapa}</fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${5+Object.keys(etiquetas).length}">${formato(0, false)}${formato(0, true)}${formato(0, false)}${formato(164, false)}${formato(165, false)}${formatosEtapa}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

  function celdaExcel(valor, ref, cabecera) {
    if (typeof valor === 'number' || (valor && typeof valor.numero === 'number')) {
      const numero = typeof valor === 'number' ? valor : valor.numero;
      return `<c r="${ref}" s="${valor.estilo || 2}"><v>${numero}</v></c>`;
    }
    // inlineStr conserva como texto incluso entradas que comienzan por "=".
    const estilo = cabecera ? 1 : (valor?.estilo ?? 0);
    const literal = String(valor?.texto ?? valor ?? '').replace(/_x([\da-f]{4})_/gi, '_x005F_x$1_');
    return `<c r="${ref}" s="${estilo}" t="inlineStr"><is><t xml:space="preserve">${escapar(literal)}</t></is></c>`;
  }

  function hojaExcel(filas, anchos, filtrar) {
    const columnas = anchos.map((ancho, i) => `<col min="${i+1}" max="${i+1}" width="${ancho}" customWidth="1"/>`).join('');
    const cuerpo = filas.map((fila, i) => {
      const celdas = fila.map((valor, j) => celdaExcel(valor, String.fromCharCode(65 + j) + (i + 1), i === 0));
      return `<row r="${i+1}">${celdas.join('')}</row>`;
    }).join('');
    const ultima = String.fromCharCode(64 + anchos.length) + filas.length;
    return declaracion + `<worksheet xmlns="${hojaNS}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${columnas}</cols><sheetData>${cuerpo}</sheetData>${filtrar ? '<autoFilter ref="A1:' + ultima + '"/>' : ''}<pageMargins left="0.3" right="0.3" top="0.5" bottom="0.5" header="0.2" footer="0.2"/><pageSetup orientation="landscape"/></worksheet>`;
  }

  function libro(a) {
    const corte = corteDocumental(a);
    const totales = contar(a.partidas);
    const resumen = [
      ['Acta de inventario de entregas', 'Quelec y la semilla del futuro'],
      ['Folio', a.folio], ['Revisión del acta', a.revision], ['Fecha de recepción', fechaExcel(a.fecha)],
      ...(corte ? [['Fecha del corte documental · Javeriana', fechaExcel(corte.fechaCorte)]] : []),
      ['Generada el (Bogotá)', fechaExcel(a.generado, true)], ['Diligenció', a.diligencia],
      ['Entrega', a.entrega], ['Lugar de recepción', a.lugar], ['Observaciones generales', a.observaciones],
      ['Total de partidas', a.partidas.length],
      ...Object.entries(estados).map(([clave, titulo]) => [titulo, totales[clave]])
    ];
    const inventario = [['Código', 'Elemento', 'Grupo', 'Cantidad prevista', 'Resultado de recepción',
      'Cantidad recibida', 'Lugar de llegada', 'Asignaciones', 'Observaciones', 'Revisó', 'Registrado el (Bogotá)',
      'Etapa del objeto', 'Asignación (unidades)', ...(corte ? ['Entrega según el corte de Javeriana'] : [])]];
    const personas = [];
    for (const p of a.partidas) {
      const cantidad = corte && (p.recibida === '' || p.recibida == null) ? 'Por confirmar' : p.recibida;
      inventario.push([p.id, p.elemento, p.grupo, p.cantidad, estados[p.estado], cantidad, p.lugar,
        p.asignaciones.map(describirAsignacion).join('\n'), p.observaciones, p.revisadoPor, fechaExcel(p.registrado, true),
        etiquetaEtapa(p.etapa), etiquetaAsignacion(p), ...(corte ? [p.entregaDocumental || 'Sin dato en el corte'] : [])]);
      for (const asig of p.asignaciones) {
        personas.push([asig.grupo, asig.interprete, p.id, p.elemento, asig.cantidad, asig.pieza,
          fechaExcel(a.fecha), p.lugar, estados[p.estado]]);
      }
    }
    const grupos = ['Actores y actrices', 'Bailarines', 'Acróbatas', 'Coristas', 'Manipuladores de objetos'];
    const orden = new Map(grupos.map((grupo, i) => [grupo, i]));
    const porNombre = new Intl.Collator('es-CO', {numeric: true, sensitivity: 'base'});
    personas.sort((a, b) => (orden.get(a[0]) ?? grupos.length) - (orden.get(b[0]) ?? grupos.length)
      || porNombre.compare(a[1], b[1]) || porNombre.compare(a[2], b[2]));
    const asignaciones = [['Grupo del intérprete', 'Intérprete responsable', 'Código', 'Elemento', 'Cantidad asignada',
      'Referencia de la pieza', 'Fecha de recepción', 'Lugar de llegada', 'Resultado de recepción'], ...personas];
    const hojas = [
      ['Resumen', hojaExcel(resumen, [38, 90], false)],
      ['Inventario', hojaExcel(inventario, [12, 43, 23, 28, 25, 17, 32, 44, 68, 25, 26, 22, 24, ...(corte ? [37] : [])], true)],
      ['Asignaciones', hojaExcel(asignaciones, [29, 34, 12, 43, 22, 40, 22, 34, 26], true)]
    ];
    const tipos = hojas.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('');
    const nombres = hojas.map(([n], i) => `<sheet name="${n}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('');
    const relaciones = hojas.map((_, i) => `<Relationship Id="rId${i+1}" Type="${relacionNS}/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('');
    return empaquetar([
      ['[Content_Types].xml', declaracion + `<Types xmlns="${contenidoNS}"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${tipos}</Types>`],
      ['_rels/.rels', declaracion + `<Relationships xmlns="${paqueteNS}"><Relationship Id="rId1" Type="${relacionNS}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
      ['xl/workbook.xml', declaracion + `<workbook xmlns="${hojaNS}" xmlns:r="${relacionNS}"><sheets>${nombres}</sheets></workbook>`],
      ['xl/_rels/workbook.xml.rels', declaracion + `<Relationships xmlns="${paqueteNS}">${relaciones}<Relationship Id="styles" Type="${relacionNS}/styles" Target="styles.xml"/></Relationships>`],
      ['xl/styles.xml', estilos],
      ...hojas.map(([,xml], i) => [`xl/worksheets/sheet${i+1}.xml`, xml])
    ]);
  }

  function excel(acta) {
    const url = URL.createObjectURL(libro(acta));
    const enlace = document.createElement('a');
    enlace.download = nombreDocumento(acta) + '.xlsx';
    enlace.href = url;
    document.body.append(enlace);
    enlace.click();
    enlace.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  function describirAsignacion(a) {
    const partes = [a.interprete || 'Intérprete por definir'];
    if (a.grupo) partes.push(a.grupo);
    if (a.cantidad !== '' && a.cantidad != null) partes.push(a.cantidad + (a.cantidad === 1 ? ' unidad' : ' unidades'));
    if (a.pieza) partes.push(a.pieza);
    return partes.join(' · ');
  }

  const cssActa = `
    @page { size: letter; margin: 14mm 12mm 15mm }
    * { box-sizing: border-box }
    body { color: #1c2b26; background: white; font: 10pt/1.35 Arial, sans-serif; margin: 0 auto; max-width: 980px; padding: 22px; }
    header { border-top: 5px solid #2b5240; padding-top: 9px; }
    header p { color: #365646; margin: 0; font-size: 9pt; font-weight: 700; }
    h1 { font: 25pt/1.1 Georgia, serif; margin: 5px 0; }
    h2 { font: 16pt/1.15 Georgia, serif; margin: 14px 0 5px; }
    small { font-size: 8.2pt; color: #40524b; }
    dl { display: grid; grid-template-columns: repeat(3, minmax(0,1fr)); gap: 7px 15px; border-top: 1px solid #93a99a; padding: 8px 0 0; }
    dt { color: #3c5d4b; font-size: 8pt; font-weight: bold; }
    dd { margin: 2px 0 0; }
    dd, td, .nota { white-space: pre-wrap; overflow-wrap: anywhere; }
    .nota { margin: 4px 0; }
    .sumas { margin: 8px 0 11px; padding: 6px 0; border-block: 1px solid #a6b7ab; }
    .sumas span { display: inline-block; margin-right: 12px; }
    table { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: 8.7pt; }
    th { background: #e6eee8; text-align: left; border-block: 1px solid #809888; }
    th, td { padding: 5px 4px; vertical-align: top; }
    td { border-bottom: 1px solid #c7d2c9; }
    td span { display: block; margin-top: 2px; }
    .etiqueta { width: fit-content; font-size: 8pt; font-weight: bold; padding: 1px 5px; border-left: 4px solid; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
    th:nth-child(1) { width: 22%; } th:nth-child(2) { width: 22%; } th:nth-child(3) { width: 26%; }
    thead { display: table-header-group; } tr, .firmas { break-inside: avoid; }
    .firmas { display: grid; grid-template-columns: 1fr 1fr; gap: 35px; margin-top: 36px; }
    .firmas div { border-top: 1px solid #70867a; padding-top: 4px; }
    button { padding: 8px 15px; margin-bottom: 14px; }
    @media print { body { padding: 0; max-width: none } button { display: none } }
    @media screen and (max-width: 600px) { body { padding: 8px } dl { grid-template-columns: 1fr 1fr } table { font-size: 8pt } }
  `;
  function marcaHTML(e) {
    const estilo = e.color ? ' class="etiqueta" style="border-color:#' + e.color + '"' : '';
    return '<span' + estilo + '>' + escapar(e.texto) + '</span>';
  }
  function textoActa(a) {
    const corte = corteDocumental(a);
    const totales = contar(a.partidas);
    const ficha = [
      ['Fecha de recepción', a.fecha ? fechaLarga.format(new Date(a.fecha + 'T12:00:00Z')) : 'Sin registrar'],
      ...(corte ? [['Fecha del corte documental · Javeriana', fechaLarga.format(new Date(corte.fechaCorte + 'T12:00:00Z'))]] : []),
      ['Diligenció', a.diligencia || (corte ? 'Sin registrar' : '')], ['Entrega', a.entrega || 'Sin registrar'],
      ['Lugar de recepción', a.lugar || 'Sin registrar'], ['Folio y revisión', a.folio + ' · ' + a.revision],
      ['Generada el (Bogotá)', fechaHora.format(new Date(a.generado))]
    ].map(([n, v]) => `<div><dt>${escapar(n)}</dt><dd>${escapar(v)}</dd></div>`).join('');
    const totalesHTML = Object.entries(estados).map(([k, n]) => `<span>${n} <strong>${totales[k]}</strong></span>`).join('');
    const cuerpo = a.partidas.map(p => {
      const destino = p.lugar ? '<span>Lugar · ' + escapar(p.lugar) + '</span>' : '';
      const responsables = p.asignaciones.map(s => '<span>' + escapar(describirAsignacion(s)) + '</span>').join('');
      const revision = [p.revisadoPor, p.registrado && fechaHora.format(new Date(p.registrado))].filter(Boolean).join(' · ');
      const entregaDocumental = corte ? '<span>Corte de Javeriana · ' + escapar(p.entregaDocumental || 'Sin dato en el corte') + '</span>' : '';
      const recibida = p.recibida === '' || p.recibida == null ? (corte ? 'Por confirmar' : 'Sin registrar') : escapar(p.recibida);
      return `<tr><td><small>${escapar(p.id)} · ${escapar(p.grupo)}</small><span><strong>${escapar(p.elemento)}</strong></span>${marcaHTML(etiquetaEtapa(p.etapa))}</td><td><strong>${estados[p.estado]}</strong>${entregaDocumental}<span>Prevista · ${escapar(p.cantidad)}</span><span>Recibida · ${recibida}</span></td><td>${destino}${marcaHTML(etiquetaAsignacion(p))}${responsables}</td><td>${p.observaciones ? escapar(p.observaciones) : '—'}${revision ? '<span><small>' + escapar(revision) + '</small></span>' : ''}</td></tr>`;
    }).join('');
    return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapar(nombreDocumento(a))}</title><style>${cssActa}</style></head><body><button type="button" id="imprimir">Imprimir o guardar en PDF</button><header><p>QUELEC Y LA SEMILLA DEL FUTURO · TALLER DE OBJETOS</p><h1>Acta de inventario de entregas</h1></header><dl>${ficha}</dl>${a.observaciones ? '<h2>Observaciones generales</h2><p class="nota">' + escapar(a.observaciones) + '</p>' : ''}<h2>Recepción de ${a.partidas.length} partidas</h2><div class="sumas">${totalesHTML}</div><table><thead><tr><th>Elemento</th><th>Recepción y cantidad</th><th>Lugar e intérpretes responsables</th><th>Observaciones y registro</th></tr></thead><tbody>${cuerpo}</tbody></table><div class="firmas"><div>Firma de quien entrega<br>${escapar(a.entrega)}</div><div>Firma de quien diligencia<br>${escapar(a.diligencia)}</div></div></body></html>`;
  }

  function imprimir(acta) {
    const html = textoActa(acta);
    const ventana = window.open('', '_blank');
    if (!ventana) throw new Error('Habilita las ventanas emergentes para abrir el acta.');
    ventana.opener = null;
    ventana.document.open();
    ventana.document.write(html);
    ventana.document.close();
    ventana.document.getElementById('imprimir').addEventListener('click', () => ventana.print());
    ventana.focus();
    ventana.print();
  }

  window.InventarioExportar = Object.freeze({ excel, imprimir });
})();
