/* Archivo local de las actas de recepción. Los respaldos son transferibles entre dispositivos. */
(() => {
  'use strict';
  const prefijo = 'quelec.entregas.v1.';
  const registros = prefijo + 'acta.';
  const copias = prefijo + 'copia.';
  const activa = prefijo + 'activa';
  const esquema = 'quelec.inventario-entregas';
  const origenJaveriana = 'javeriana-2026-11-30';
  const folioJaveriana = 'Q-Javeriana-20261130';
  const estados = new Set(['sin_revisar', 'recibido', 'con_detalles', 'parcial', 'no_entregado']);
  const etapas = new Set(['', 'no_existe', 'empezando', 'casi_lista', 'lista']);
  const catalogo = new Set(window.CATALOGO_ENTREGAS.map(p => p.id));
  const formatoFolio = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,119}$/;
  const maxUnidades = 1000000;
  const maxArchivo = 4 * 1024 * 1024;
  const memoria = new Map();
  const aliasEnPestana = new Map();
  const vistos = new Map();
  let enPestana = '';
  let almacen = null;
  try {
    almacen = window.localStorage;
    const prueba = prefijo + 'prueba';
    if (almacen.length === 0) { almacen.setItem(prueba, '1'); almacen.removeItem(prueba); }
  } catch { almacen = null; }

  function leer(k) { return almacen ? almacen.getItem(k) : memoria.get(k) ?? null; }
  function escribir(k, v) {
    try { if (almacen) almacen.setItem(k, v); else memoria.set(k, v); }
    catch { throw new Error('El dispositivo no pudo guardar la recepción. Conserva esta pantalla y descarga el respaldo.'); }
  }
  function quitar(k) { if (almacen) almacen.removeItem(k); else memoria.delete(k); }
  function identificador() {
    const bytes = window.crypto.getRandomValues(new Uint8Array(12));
    return Array.from(bytes, n => n.toString(16).padStart(2, '0')).join('');
  }
  function fechaLocal() {
    const partes = new Intl.DateTimeFormat('en-CA', {timeZone:'America/Bogota', year:'numeric', month:'2-digit', day:'2-digit'}).formatToParts(new Date());
    const valores = Object.fromEntries(partes.map(({type, value}) => [type, value]));
    return `${valores.year}-${valores.month}-${valores.day}`;
  }
  function exigir(condicion, mensaje) { if (!condicion) throw new Error(mensaje); }
  function objeto(x) { return x !== null && typeof x === 'object' && !Array.isArray(x); }
  function cadena(x, max) {
    exigir(typeof x === 'string' && x.length <= max && !/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(x), 'Un campo de texto del acta es inválido o excede su longitud admitida.');
    return x;
  }
  function entero(n, min, max) {
    exigir(Number.isSafeInteger(n) && n >= min && n <= max, 'Revisa las cantidades o la revisión del acta.');
    return n;
  }
  function fechaValida(f) {
    if (typeof f !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(f)) return false;
    const t = new Date(f + 'T00:00:00Z');
    return Number.isFinite(t.getTime()) && t.toISOString().slice(0, 10) === f;
  }
  function horaValida(s) {
    return s === '' || (typeof s === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(s) && fechaValida(s.slice(0, 10)) && Number.isFinite(Date.parse(s)));
  }
  function estadoDelCorte(partida) {
    const equivalencias = {entregada:'recibido', no_entregada:'no_entregado', ensayo:'con_detalles', parcial:'parcial', sin_dato:'sin_revisar'};
    return partida.entrega === 'entregada' && partida.conPendientes ? 'con_detalles' : equivalencias[partida.entrega];
  }
  function validar(a) {
    const esCorte = a?.origen === origenJaveriana;
    exigir(objeto(a) && typeof a.folio === 'string' && formatoFolio.test(a.folio) && (fechaValida(a.fecha) || (esCorte && a.fecha === '')) && objeto(a.partidas), 'El acta no tiene un folio, fecha o listado válidos.');
    const limpio = {folio:a.folio, revision:entero(a.revision, 0, Number.MAX_SAFE_INTEGER - 1), fecha:a.fecha,
      diligencia:cadena(a.diligencia, 256), entrega:cadena(a.entrega, 256), lugar:cadena(a.lugar, 512), observaciones:cadena(a.observaciones, 10000), partidas:{}};
    if (esCorte) limpio.origen = origenJaveriana;
    for (const id of Object.keys(a.partidas).sort()) {
      const p = a.partidas[id];
      exigir(catalogo.has(id) && objeto(p) && estados.has(p.estado) && Array.isArray(p.asignaciones) && p.asignaciones.length <= 500 && horaValida(p.registrado), 'Una partida no corresponde al catálogo o tiene un registro inválido.');
      const etapa = p.etapa === undefined ? '' : p.etapa;
      exigir(etapas.has(etapa), 'La etapa de la pieza no es válida.');
      const recibida = p.recibida === '' ? '' : entero(p.recibida, 0, maxUnidades);
      const fisico = p.estado !== 'sin_revisar' && p.estado !== 'no_entregado';
      if (fisico) {
        const referencia = esCorte && window.CORTE_JAVERIANA?.partidas[id];
        const sinConteoDocumentado = recibida === '' && referencia?.recibida === null && p.estado === estadoDelCorte(referencia);
        exigir(recibida > 0 || sinConteoDocumentado, 'Indica cuántas unidades recibiste.');
      }
      exigir(fisico || ((!recibida) && !p.asignaciones.length), 'Una partida no recibida contiene unidades o asignaciones.');
      if (p.estado === 'parcial' || p.estado === 'con_detalles') {
        exigir(typeof p.observaciones === 'string' && p.observaciones.trim(), 'Describe lo pendiente en la partida que se recibe parcialmente o con detalles.');
      }
      let asignadas = 0;
      const asignaciones = p.asignaciones.map(x => {
        exigir(objeto(x) && typeof x.interprete === 'string' && x.interprete.trim(), 'Una asignación carece de intérprete responsable.');
        const cantidad = entero(x.cantidad, 1, maxUnidades);
        asignadas += cantidad;
        return {grupo:cadena(x.grupo, 256), interprete:cadena(x.interprete, 256), cantidad, pieza:cadena(x.pieza, 512)};
      });
      exigir(asignadas <= Number(recibida), 'Las asignaciones exceden la cantidad recibida.');
      limpio.partidas[id] = {estado:p.estado, etapa, recibida, lugar:cadena(p.lugar, 512), observaciones:cadena(p.observaciones, 10000), asignaciones, revisadoPor:cadena(p.revisadoPor, 256), registrado:p.registrado};
    }
    return limpio;
  }

  // Cada escritura usa una clave distinta. Dos pestañas que guarden a la vez dejan ambas copias recuperables.
  function leerArchivo() {
    const claves = almacen ? Array.from({length:almacen.length}, (_, i) => almacen.key(i)) : [...memoria.keys()];
    const entradas = [], padres = new Set();
    for (const clave of claves) {
      if (!clave || !clave.startsWith(registros)) continue;
      const crudo = leer(clave);
      if (crudo === null) continue;
      const entrada = JSON.parse(crudo);
      const acta = validar(entrada.acta);
      entradas.push({clave, hora:entrada.hora, acta});
      if (entrada.padre) padres.add(entrada.padre);
    }
    const cabezas = entradas.filter(x => !padres.has(x.clave));
    cabezas.sort((a, b) => a.hora.localeCompare(b.hora) || a.clave.localeCompare(b.clave));
    const folios = new Map();
    for (const x of cabezas) {
      const llaveCopia = copias + x.clave.slice(-24);
      let f = leer(llaveCopia) || aliasEnPestana.get(llaveCopia) || x.acta.folio;
      if (folios.has(f)) {
        f = f.slice(0, 84) + '-copia-' + x.clave.slice(-24);
        // Fija la identidad de esta rama aun después de editar la otra desde otra pestaña.
        try { escribir(llaveCopia, f); } catch { aliasEnPestana.set(llaveCopia, f); }
      }
      x.acta.folio = f;
      folios.set(f, x);
    }
    return folios;
  }
  function listar() { return [...leerArchivo().values()].reverse().map(x => x.acta); }
  function marcar(folio, clave) {
    enPestana = folio;
    vistos.set(folio, clave);
    try { escribir(activa, folio); } catch { /* La recepción ya quedó guardada bajo su propia clave. */ }
    try { window.sessionStorage.setItem(activa, folio); } catch { /* El navegador puede restringir esta preferencia. */ }
  }
  function seleccionar(folio) {
    const x = leerArchivo().get(folio);
    exigir(x, 'No se encontró el acta seleccionada.');
    marcar(folio, x.clave);
    return x.acta;
  }
  function agregar(acta, padre = '', clave = registros + identificador()) {
    escribir(clave, JSON.stringify({acta, padre, hora:new Date().toISOString()}));
    if (padre) {
      quitar(padre);
      const llaveCopia = copias + padre.slice(-24);
      quitar(llaveCopia);
      aliasEnPestana.delete(llaveCopia);
    }
    const x = [...leerArchivo().values()].find(r => r.clave === clave);
    exigir(x, 'Otra pestaña actualizó el archivo. Abre la versión más reciente.');
    marcar(x.acta.folio, x.clave);
    return x.acta;
  }
  function crear() {
    const fecha = fechaLocal();
    return agregar({folio:'Q-' + fecha.replace(/-/g,'') + '-' + identificador().slice(0, 12), revision:0, fecha,
      diligencia:'', entrega:'Henry Alarcón', lugar:'Universidad Javeriana', observaciones:'', partidas:{}});
  }
  function abrirJaveriana() {
    const actas = listar();
    const previa = actas.find(a => a.folio === folioJaveriana && a.origen === origenJaveriana) || actas.find(a => a.origen === origenJaveriana);
    if (previa) return seleccionar(previa.folio);
    const corte = window.CORTE_JAVERIANA;
    exigir(corte && corte.fechaCorte === '2026-11-30' && objeto(corte.partidas) && Object.keys(corte.partidas).length === catalogo.size,
      'El corte de Javeriana no está disponible. Vuelve a cargar el inventario.');
    const partidas = {};
    for (const id of catalogo) {
      const referencia = corte.partidas[id];
      exigir(objeto(referencia), 'Falta una partida en el corte de Javeriana.');
      const estado = estadoDelCorte(referencia);
      partidas[id] = {estado, etapa:'', recibida:referencia.recibida ?? '', lugar:estado === 'no_entregado' || estado === 'sin_revisar' ? '' : corte.lugar,
        observaciones:referencia.observaciones, asignaciones:[], revisadoPor:'', registrado:''};
    }
    const acta = validar({folio:folioJaveriana, origen:origenJaveriana, revision:0, fecha:'', diligencia:'', entrega:'', lugar:corte.lugar, observaciones:'', partidas});
    // Una misma clave inicial evita que dos pestañas creen dos copias del corte al estrenarlo.
    return agregar(acta, '', registros + '202611300000000000000001');
  }
  function borradorInicial(a) {
    if (a.origen || a.revision !== 0 || !/^Q-\d{8}-[a-f0-9]{12}$/.test(a.folio) || a.diligencia || a.observaciones ||
        a.entrega !== 'Henry Alarcón' || a.lugar !== 'Universidad Javeriana' || Object.keys(a.partidas).length) return false;
    try {
      const borradores = JSON.parse(window.sessionStorage.getItem('quelec-recepcion-borradores:' + a.folio) || '{}');
      return objeto(borradores) && Object.keys(borradores).length === 0;
    } catch { return false; }
  }
  function abrir() {
    const indice = leerArchivo();
    if (window.CORTE_JAVERIANA && [...indice.values()].every(x => borradorInicial(x.acta))) return abrirJaveriana();
    let seleccion = enPestana;
    try { seleccion ||= window.sessionStorage.getItem(activa); } catch { /* Se conserva la selección en memoria. */ }
    for (const f of [seleccion, leer(activa), ...[...indice.keys()].reverse()]) {
      if (indice.has(f)) return seleccionar(f);
    }
    return crear();
  }
  function guardar(a) {
    const acta = validar(a);
    const previo = leerArchivo().get(acta.folio);
    exigir(previo && previo.acta.revision === acta.revision && vistos.get(acta.folio) === previo.clave,
      'Otra pestaña actualizó esta acta. Descarga tu respaldo antes de abrir la versión más reciente.');
    acta.revision += 1;
    return agregar(acta, previo.clave);
  }
  function descargar(a) {
    const acta = validar(a);
    const blob = new Blob([JSON.stringify({esquema, version:1, exportado:new Date().toISOString(), acta}, null, 2)], {type:'application/json'});
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url; enlace.download = `Quelec-respaldo-${acta.folio}-r${acta.revision}.json`;
    document.body.append(enlace); enlace.click(); enlace.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  async function importar(file) {
    exigir(file && Number.isFinite(file.size) && file.size > 0 && file.size <= maxArchivo, 'Elige un respaldo JSON de hasta 4 MB.');
    let contenido;
    try { contenido = JSON.parse(await file.text()); } catch { throw new Error('El archivo seleccionado no contiene JSON válido.'); }
    exigir(objeto(contenido) && contenido.esquema === esquema && contenido.version === 1, 'El archivo no es un respaldo compatible de este inventario.');
    const acta = validar(contenido.acta);
    const indice = leerArchivo();
    if (!indice.has(acta.folio)) return agregar(acta);
    const origen = acta.folio;
    for (const x of indice.values()) {
      if (x.acta.folio !== origen && !x.acta.folio.startsWith(origen.slice(0,84) + '-copia-')) continue;
      if (JSON.stringify({...x.acta, folio:origen}) === JSON.stringify(acta)) return seleccionar(x.acta.folio);
    }
    acta.folio = origen.slice(0, 84) + '-copia-' + identificador().slice(0, 12);
    return agregar(acta);
  }
  window.ArchivoQuelec = Object.freeze({abrir, abrirJaveriana, crear, listar, seleccionar, guardar, descargar, importar, persistente:Boolean(almacen)});
})();
