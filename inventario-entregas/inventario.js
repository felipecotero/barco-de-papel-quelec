(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const catalogo = window.CATALOGO_ENTREGAS;
  const archivo = window.ArchivoQuelec;
  const corte = window.CORTE_JAVERIANA;
  const esJaveriana = () => actual.origen === 'javeriana-2026-11-30';
  const entregasCorte = {
    entregada: ['Entregada', 'entregadas'], no_entregada: ['No entregada', 'no entregadas'],
    ensayo: ['Solo para ensayo', 'solo para ensayo'], parcial: ['Entrega parcial', 'parciales'],
    sin_dato: ['Sin dato de entrega', 'sin dato de entrega']
  };
  function etiquetaCorte(id) {
    const dato = corte.partidas[id];
    return dato.conPendientes ? 'Entregada con ajustes pendientes' : entregasCorte[dato.entrega][0];
  }
  const estados = {
    sin_revisar: 'Sin revisar', recibido: 'Recibida', con_detalles: 'Recibida con pendientes',
    parcial: 'Entrega parcial', no_entregado: 'No entregada'
  };
  const etapas = {no_existe:'No existe', empezando:'Empezando', casi_lista:'Casi lista', lista:'Lista'};
  const fisica = estado => ['recibido', 'con_detalles', 'parcial'].includes(estado);
  function referenciaEtapa(p, estado) {
    if (estado === 'recibido') return 'lista';
    if (estado === 'con_detalles') return 'casi_lista';
    if (esJaveriana()) return '';
    const inicial = p.etapaInicial || '';
    return fisica(estado) && inicial === 'no_existe' ? '' : inicial;
  }
  function etapaVisible(p, registro) {
    return registro.etapa || referenciaEtapa(p,registro.estado);
  }
  const campos = { fecha:'fecha', lugar:'lugar', diligencia:'diligencia', entrega:'entrega', observaciones:'observacion-general' };
  const normalizar = texto => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const clonar = valor => JSON.parse(JSON.stringify(valor));
  const fechaVisible = iso => iso ? iso.split('-').reverse().join('/') : 'Fecha pendiente';
  let actual, asignaciones, demora;
  const pendientes = new Map();
  const tarjetas = new Map();
  function avisar(texto) { $('aviso').textContent = texto; }
  function nodo(tipo, texto, clase) {
    const item = document.createElement(tipo);
    if (texto !== undefined) item.textContent = texto;
    if (clase) item.className = clase;
    return item;
  }
  function fila(id) {
    return actual.partidas[id] || { estado:'sin_revisar', recibida:'', lugar:'', observaciones:'', asignaciones:[], registrado:'', revisadoPor:'' };
  }
  function guardar(acta) {
    try {
      actual = archivo.guardar(acta);
      $('guardado').textContent = archivo.persistente ? 'Guardado en este dispositivo' : 'Guardado solo en esta sesión. Descarga una copia.';
      return true;
    } catch (error) { avisar(error.message || 'No se pudo guardar el cambio.'); return false; }
  }
  function guardarCabecera() {
    clearTimeout(demora);
    const siguiente = clonar(actual);
    for (const [clave,id] of Object.entries(campos)) siguiente[clave] = $(id).value.trim();
    const cambio = Object.keys(campos).some(k => siguiente[k] !== actual[k]);
    if (cambio && !guardar(siguiente)) return false;
    $('datos-resumen').textContent = [actual.fecha ? fechaVisible(actual.fecha) : 'Fecha de entrega por confirmar', actual.lugar, actual.diligencia].filter(Boolean).join(' · ');
    if (cambio) listarActas();
    return true;
  }
  function datosCompletos() {
    if (!guardarCabecera()) return false;
    for (const id of (esJaveriana() ? ['diligencia','lugar'] : ['diligencia','fecha','lugar'])) {
      if (!$(id).value.trim() || !$(id).checkValidity()) {
        $('datos-acta').open = true; $(id).focus(); $(id).reportValidity();
        avisar(esJaveriana() ? 'Indica quién diligencia y el lugar de llegada.' : 'Completa quién diligencia, la fecha y el lugar de llegada.'); return false;
      }
    }
    return true;
  }
  const claveBorrador = () => 'quelec-recepcion-borradores:' + actual.folio;
  function guardarBorradores() {
    try {
      if (pendientes.size) sessionStorage.setItem(claveBorrador(), JSON.stringify(Object.fromEntries(pendientes)));
      else sessionStorage.removeItem(claveBorrador());
    } catch { /* Las ediciones en curso se mantienen en memoria. */ }
  }
  function leerBorradores() {
    pendientes.clear();
    try {
      const borrados = JSON.parse(sessionStorage.getItem(claveBorrador()) || '{}');
      for (const p of catalogo) {
        const b = borrados[p.id];
        if (b && Object.hasOwn(estados,b.estado) && ['string','number'].includes(typeof b.recibida) && typeof b.lugar === 'string' && typeof b.observaciones === 'string') pendientes.set(p.id,b);
      }
    } catch { /* Pestaña nueva o almacenamiento no disponible. */ }
  }
  function campo(padre, id, etiqueta, tipo, valor, clase) {
    const envoltorio = nodo('label', etiqueta, clase);
    const control = nodo(tipo === 'select' || tipo === 'textarea' ? tipo : 'input');
    control.id = id; envoltorio.htmlFor = id;
    if (control.tagName === 'INPUT') control.type = tipo;
    if (tipo === 'textarea') control.rows = 2;
    if (tipo !== 'select') control.value = valor ?? '';
    envoltorio.append(control); padre.append(envoltorio); return control;
  }
  function editarFicha(p, card) {
    const anterior = fila(p.id);
    const b = pendientes.get(p.id) || anterior;
    const cuerpo = nodo('div',undefined,'ficha-cuerpo');
    const esperada = Number.parseInt(p.cantidad,10);
    cuerpo.append(nodo('p', 'Cantidad prevista · ' + p.cantidad, 'pista'));
    if (esJaveriana()) {
      const fuente = corte.partidas[p.id];
      const conteo = fuente.recibida === null ? 'cantidad por confirmar' : 'cantidad reportada: '+fuente.recibida;
      cuerpo.append(nodo('p', 'Corte de Javeriana · '+etiquetaCorte(p.id)+' · '+conteo+'. '+fuente.observaciones, 'pista'));
    }
    const form = nodo('form',undefined,'campos'); form.noValidate = true;
    const estado = campo(form, p.id+'-estado', 'Estado de la entrega','select');
    for (const [v,t] of Object.entries(estados)) estado.add(new Option(t,v));
    estado.value = b.estado;
    const etapa = campo(form,p.id+'-etapa','Etiqueta del objeto','select');
    const referencia = new Option('', '');
    etapa.add(referencia);
    for (const [clave,texto] of Object.entries(etapas)) etapa.add(new Option(texto,clave));
    etapa.value = b.etapa ?? anterior.etapa ?? '';
    const cantidad = campo(form,p.id+'-cantidad','Cantidad recibida','number',b.recibida);
    cantidad.min = '0'; cantidad.step = '1'; cantidad.inputMode = 'numeric';
    const lugar = campo(form,p.id+'-lugar','Lugar de llegada de esta pieza','text',b.lugar,'ancho');
    lugar.maxLength = 200; lugar.placeholder = actual.lugar || 'Lugar de la recepción';
    const obs = campo(form,p.id+'-observaciones','Observaciones y pendientes','textarea',b.observaciones,'ancho');
    obs.maxLength = 3000; obs.placeholder = 'P. ej., falta probar la luz o falta una unidad';
    const botones = nodo('div',undefined,'acciones ancho');
    const enviar = nodo('button','Guardar recepción','principal'); enviar.type = 'submit';
    const asignar = nodo('button','Asignar a intérprete','secundario'); asignar.type = 'button';
    const mensaje = nodo('p','', 'pista ancho'); mensaje.setAttribute('role','status');
    const descartar = nodo('button','Descartar edición','secundario'); descartar.type = 'button';
    descartar.hidden = !pendientes.has(p.id);
    botones.append(enviar,asignar,descartar); form.append(botones,mensaje); cuerpo.append(form); card.append(cuerpo);
    function captura() { return {estado:estado.value,etapa:etapa.value,recibida:cantidad.value,lugar:lugar.value,observaciones:obs.value}; }
    function disponibilidad() {
      const sugerida=referenciaEtapa(p,estado.value);
      referencia.textContent='Automática · '+(etapas[sugerida] || 'Por confirmar');
      const soloEtapa=etapa.value!==(anterior.etapa||'') && estado.value===anterior.estado && cantidad.value===String(anterior.recibida) && lugar.value===anterior.lugar && obs.value===anterior.observaciones;
      enviar.textContent=soloEtapa ? 'Guardar etiqueta' : 'Guardar recepción';
      cantidad.disabled = !fisica(estado.value); lugar.disabled = !fisica(estado.value);
      asignar.hidden = !fisica(estado.value);
      asignar.textContent = pendientes.has(p.id) || !fisica(anterior.estado)
        ? 'Guardar y asignar a intérprete' : 'Asignar a intérprete';
    }
    function editar() {
      pendientes.set(p.id,captura()); guardarBorradores(); descartar.hidden=false;
      disponibilidad();
      mensaje.textContent = 'Edición pendiente de guardar.';
    }
    estado.addEventListener('change', () => {
      if (estado.value === 'no_entregado') cantidad.value='0';
      else if (estado.value === 'sin_revisar') cantidad.value='';
      else if (!esJaveriana() && (!cantidad.value || cantidad.value==='0') && estado.value !== 'parcial' && esperada === 1) cantidad.value='1';
      else if (cantidad.value==='0') cantidad.value='';
      disponibilidad(); editar();
    });
    etapa.addEventListener('change',editar);
    for (const el of [cantidad,lugar,obs]) el.addEventListener('input',editar);
    descartar.addEventListener('click', () => { pendientes.delete(p.id); guardarBorradores(); actualizarTarjeta(p,true); });
    form.addEventListener('submit', e => { e.preventDefault(); const soloEtapa=enviar.textContent==='Guardar etiqueta'; if (registrar(p,captura(),card)) { avisar((soloEtapa?'Etiqueta guardada · ':'Recepción guardada · ')+p.elemento); actualizarTarjeta(p,true); filtrar(); } });
    asignar.addEventListener('click', () => {
      if (fisica(estado.value) && !Number(cantidad.value)) {
        cantidad.focus(); mensaje.textContent='Confirma y guarda cuántas unidades llegaron antes de asignarlas.'; return;
      }
      if ((pendientes.has(p.id) || !fisica(anterior.estado)) && !registrar(p,captura(),card)) return;
      actualizarTarjeta(p,true); asignaciones.abrir(p.id);
    });
    disponibilidad();
    if (pendientes.has(p.id)) mensaje.textContent='Edición pendiente de guardar.';
    else if (anterior.registrado) mensaje.textContent='Último registro de '+anterior.revisadoPor+' · '+new Date(anterior.registrado).toLocaleString('es-CO',{timeZone:'America/Bogota'});
  }
  function registrar(p,b,card) {
    if (!datosCompletos()) return false;
    const anterior=fila(p.id), cantidad = fisica(b.estado) ? Number(b.recibida) : (b.estado==='no_entregado'?0:'');
    function error(mensaje,campo) {
      cambiarPestana('inventario'); $('buscar').value=''; $('filtro-estado').value=''; filtrar(); card.open=true;
      if (!card.querySelector('form')) editarFicha(p,card);
      const el=$(p.id+'-'+campo); el.focus(); el.setCustomValidity(mensaje); el.reportValidity(); el.setCustomValidity(''); avisar(mensaje); return false;
    }
    if (fisica(b.estado) && (!Number.isSafeInteger(cantidad) || cantidad < 1)) return error('Indica cuántas unidades llegaron.','cantidad');
    if (fisica(b.estado) && b.etapa==='no_existe') return error('Elige una etapa que corresponda a la pieza recibida.','etapa');
    const asignadas=anterior.asignaciones.reduce((total,a)=>total+a.cantidad,0);
    if (asignadas > Number(cantidad)) return error('Ya hay '+asignadas+' unidades asignadas. Ajusta primero las asignaciones de esta pieza.','estado');
    if (['con_detalles','parcial'].includes(b.estado) && !b.observaciones.trim()) return error('Anota qué detalle o qué parte queda pendiente.','observaciones');
    const siguiente=clonar(actual);
    siguiente.partidas[p.id] = {...anterior,estado:b.estado,etapa:b.etapa||'',recibida:cantidad,lugar:fisica(b.estado)?(b.lugar.trim()||actual.lugar):'',observaciones:b.observaciones.trim(),registrado:new Date().toISOString(),revisadoPor:actual.diligencia};
    if (!guardar(siguiente)) return false;
    pendientes.delete(p.id); guardarBorradores(); progreso(); asignaciones.render(); return true;
  }
  function actualizarTarjeta(p,recrear=false) {
    const card=tarjetas.get(p.id), a=fila(p.id);
    card.dataset.estado=a.estado;
    const mostrarCorte=esJaveriana();
    card.querySelector('.estado-breve').textContent=mostrarCorte
      ? 'Javeriana · '+etiquetaCorte(p.id)+(a.registrado ? ' · Registro local: '+estados[a.estado] : '')
      : 'Recepción · '+estados[a.estado];
    const grupo=card.querySelector('.etiquetas-pieza');
    const clave=etapaVisible(p,a);
    const etapa=nodo('span',etapas[clave]||'Por confirmar','etiqueta-etapa');
    etapa.dataset.etapa=clave||'sin_confirmar';
    etapa.title=a.etapa?'Etapa registrada en esta acta':(mostrarCorte?'Referencia según el estado de recepción':(fisica(a.estado)?'Referencia según la recepción y el seguimiento':'Referencia inicial de la matriz de Progreso'));
    grupo.replaceChildren(etapa);
    const asignadas=a.asignaciones.reduce((n,v)=>n+v.cantidad,0);
    if (asignadas) {
      const texto=a.recibida===1?'Asignada':'Asignada · '+asignadas+'/'+a.recibida+' recibidas';
      grupo.append(nodo('span',texto,'etiqueta-asignada'));
    }
    if (recrear) { card.querySelector('.ficha-cuerpo')?.remove(); if (card.open) editarFicha(p,card); }
  }
  function fichasIniciales() {
    const cont=$('fichas'); cont.replaceChildren(); tarjetas.clear();
    for (const p of catalogo) {
      const card=nodo('details',undefined,'ficha'); card.dataset.id=p.id;
      const titulo=nodo('summary'); titulo.append(nodo('span',p.id,'ficha-codigo'),nodo('strong',p.elemento,'ficha-nombre'),nodo('span',undefined,'etiquetas-pieza'),nodo('span','','estado-breve'));
      card.append(titulo); tarjetas.set(p.id,card); actualizarTarjeta(p);
      card.addEventListener('toggle',()=>{ if (card.open && !card.querySelector('form')) editarFicha(p,card); }); cont.append(card);
    }
    filtrar(); progreso();
  }
  function filtrar() {
    const term=normalizar($('buscar').value.trim()), filtro=$('filtro-estado').value;
    let n=0;
    for (const p of catalogo) {
      const reg=fila(p.id);
      const dato=corte.partidas[p.id];
      const coincide=!filtro || reg.estado===filtro || (etapaVisible(p,reg)||'sin_confirmar')===filtro || (filtro==='asignada' && reg.asignaciones.length>0)
        || (esJaveriana() && (filtro==='doc_'+dato.entrega || (filtro==='doc_con_pendientes' && dato.conPendientes)));
      const ver=coincide&&normalizar(p.id+' '+p.elemento).includes(term);
      tarjetas.get(p.id).hidden=!ver; if (ver) n++;
    }
    $('resultados').textContent=n ? n+' de '+catalogo.length : 'Sin coincidencias';
  }
  function progreso() {
    const n=catalogo.filter(p=>fila(p.id).estado!=='sin_revisar').length;
    $('progreso').max=catalogo.length; $('progreso').value=n;
    $('progreso-texto').textContent=n+' de '+catalogo.length+(esJaveriana() ? ' partidas con estado de recepción' : ' partidas revisadas');
  }
  function cambiarPestana(valor) {
    for (const clave of ['inventario','asignaciones']) {
      const activa=clave===valor,tab=$('tab-'+clave);
      tab.setAttribute('aria-selected',String(activa)); tab.tabIndex=activa?0:-1; $('panel-'+clave).hidden=!activa;
    }
    if (valor==='asignaciones') asignaciones?.render();
  }
  function listarActas() {
    const sel=$('actas-guardadas'); sel.replaceChildren();
    for (const a of archivo.listar()) sel.add(new Option([a.origen==='javeriana-2026-11-30'?'Corte de Javeriana':fechaVisible(a.fecha),a.diligencia||'Por diligenciar',a.folio].join(' · '),a.folio));
    sel.value=actual.folio;
  }
  function cargar(acta) {
    actual=acta; leerBorradores();
    for (const [k,id] of Object.entries(campos)) $(id).value=actual[k];
    const documental=esJaveriana();
    $('fecha').required=!documental;
    $('abrir-javeriana').hidden=documental;
    $('filtros-javeriana').hidden=!documental; $('filtros-javeriana').disabled=!documental;
    $('pista-inventario').textContent=documental
      ? 'Abre una pieza para consultar los ajustes o registrar una nueva recepción. Confirma las unidades antes de asignarlas.'
      : 'Las etiquetas iniciales se basan en el seguimiento del 28 de noviembre. Puedes ajustarlas al revisar cada objeto.';
    $('datos-acta').open=!documental && !actual.diligencia && window.matchMedia('(min-width: 850px)').matches; $('buscar').value=''; $('filtro-estado').value='';
    guardarCabecera(); listarActas(); fichasIniciales(); asignaciones?.cerrar(); asignaciones?.render();
    $('guardado').textContent=archivo.persistente ? 'Guardado en este dispositivo' : 'Solo en esta sesión. Descarga una copia antes de salir.';
  }
  function edicionesCerradas() {
    if (pendientes.size) {
      const id=pendientes.keys().next().value;
      cambiarPestana('inventario'); $('buscar').value=id; $('filtro-estado').value=''; filtrar();
      const c=tarjetas.get(id); c.open=true; c.scrollIntoView({block:'center'});
      avisar('Guarda o descarta la edición de '+id+' antes de continuar.'); return false;
    }
    if ($('editor-asignacion') && !$('editor-asignacion').hidden) { cambiarPestana('asignaciones'); avisar('Guarda o cancela la asignación abierta antes de continuar.'); return false; }
    return true;
  }
  function exportar(modo) {
    if (!(esJaveriana() ? guardarCabecera() : datosCompletos()) || !edicionesCerradas()) return;
    const vista={...actual,generado:new Date().toISOString(),partidas:catalogo.map(p=>({...p,...fila(p.id),etapa:etapaVisible(p,fila(p.id)),entregaDocumental:esJaveriana()?etiquetaCorte(p.id):''}))};
    try { window.InventarioExportar[modo](vista); } catch (e) { avisar(e.message); }
  }
  try { actual=archivo.abrir(); } catch(e) { avisar('No se pudo abrir el inventario. '+e.message); return; }
  const partidasCorte=Object.values(corte.partidas);
  for (const [clave,etiquetas] of Object.entries(entregasCorte)) {
    const contador=nodo('li');
    contador.append(nodo('strong',String(partidasCorte.filter(p=>p.entrega===clave).length)), ' '+etiquetas[1]);
    $('corte-conteos').append(contador);
  }
  $('corte-pendientes').textContent='De las entregadas, '+partidasCorte.filter(p=>p.conPendientes).length+' tienen ajustes pendientes.';
  asignaciones=window.InventarioAsignaciones.iniciar({catalogo,obtener:()=>actual,avisar,cambiarPestana,
    guardar(id,lista) {
      if (!datosCompletos()) return false;
      if (!fisica(fila(id).estado) || lista.reduce((s,a)=>s+a.cantidad,0)>fila(id).recibida) { avisar('Las asignaciones superan las unidades recibidas.'); return false; }
      const siguiente=clonar(actual); siguiente.partidas[id]={...fila(id),asignaciones:lista,revisadoPor:actual.diligencia,registrado:new Date().toISOString()};
      if (!guardar(siguiente)) return false;
      actualizarTarjeta(catalogo.find(p=>p.id===id),!pendientes.has(id)); filtrar(); return true;
    }
  });
  for (const [i,clave] of ['inventario','asignaciones'].entries()) {
    const tab=$('tab-'+clave); tab.addEventListener('click',()=>cambiarPestana(clave));
    tab.addEventListener('keydown',e=>{ if (!['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) return; e.preventDefault(); const otro=e.key==='Home'?'inventario':e.key==='End'?'asignaciones':(i?'inventario':'asignaciones'); cambiarPestana(otro); $('tab-'+otro).focus(); });
  }
  for (const id of Object.values(campos)) {
    $(id).addEventListener('input',()=>{clearTimeout(demora);demora=setTimeout(guardarCabecera,400);});
    $(id).addEventListener('change',guardarCabecera);
  }
  document.querySelector('a[href="#recepcion"]')?.addEventListener('click',()=>{ $('datos-acta').open=true; });
  window.addEventListener('pagehide',guardarCabecera);
  $('buscar').addEventListener('input',filtrar); $('filtro-estado').addEventListener('change',filtrar);
  $('excel').addEventListener('click',()=>exportar('excel')); $('acta').addEventListener('click',()=>exportar('imprimir'));
  $('abrir-javeriana').addEventListener('click',()=>{ if (!guardarCabecera() || !edicionesCerradas()) return; try { cargar(archivo.abrirJaveriana()); cambiarPestana('inventario'); avisar('Inventario de Javeriana abierto.'); } catch(err){avisar(err.message);} });
  $('respaldo').addEventListener('click',()=>{ if (guardarCabecera() && edicionesCerradas()) { try { archivo.descargar(actual); avisar('Copia descargada con los registros guardados.'); } catch (error) { avisar(error.message); } } });
  $('nueva-acta').addEventListener('click',()=>{ if (!guardarCabecera()) return; try { cargar(archivo.crear()); cambiarPestana('inventario'); $('datos-acta').open=true; $('diligencia').focus(); avisar('Acta nueva. Las anteriores siguen en Actas en este dispositivo.'); } catch(e){avisar(e.message);} });
  $('actas-guardadas').addEventListener('change',e=>{ const folio=e.target.value;if(!guardarCabecera())return; try { cargar(archivo.seleccionar(folio)); avisar('Acta abierta.'); } catch(err){avisar(err.message);} });
  $('restaurar').addEventListener('change',async e=>{ const f=e.target.files[0]; if(!f||!guardarCabecera())return; try { cargar(await archivo.importar(f)); avisar('Copia abierta en este dispositivo.'); } catch(err){avisar(err.message);} finally { e.target.value=''; } });
  cargar(actual);
})();
