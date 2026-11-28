'use strict';

window.InventarioAsignaciones = (() => {
  const grupos = ['Actores y actrices', 'Bailarines', 'Acróbatas', 'Coristas', 'Manipuladores de objetos'];
  const fisicos = new Set(['recibido', 'con_detalles', 'parcial']);

  function nodo(etiqueta, texto, clase) {
    const el = document.createElement(etiqueta);
    if (texto !== undefined) el.textContent = texto;
    if (clase) el.className = clase;
    return el;
  }

  function limpio(valor) {
    return String(valor ?? '').trim().replace(/\s+/g, ' ');
  }

  function buscarTexto(valor) {
    return limpio(valor).toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  function unidades(valor) {
    const n = Number(valor);
    return Number.isSafeInteger(n) && n > 0 ? n : 0;
  }

  function iniciar({catalogo, obtener, guardar, avisar, cambiarPestana}) {
    const piezas = new Map(catalogo.map(p => [p.id, p]));
    const porGrupo = document.querySelector('#grupo-interprete');
    const busqueda = document.querySelector('#buscar-interprete');
    const lista = document.querySelector('#asignacion-lista');
    const editor = document.querySelector('#editor-asignacion');
    const agregar = document.querySelector('#agregar-asignacion');
    const nombres = document.querySelector('#interpretes');
    let sesion = null;

    function fila(id) {
      return obtener().partidas[id] || {};
    }

    function asignaciones(id) {
      return fila(id).asignaciones || [];
    }

    function coincide(a, b) {
      return a && b && ['grupo', 'interprete', 'cantidad', 'pieza'].every(k => a[k] === b[k]);
    }

    function disponibilidad(id, editada = -1) {
      const r = fila(id);
      if (!fisicos.has(r.estado)) return 0;
      const asignado = (r.asignaciones || []).reduce((total, a, i) => total + (i === editada ? 0 : unidades(a.cantidad)), 0);
      return Math.max(0, unidades(r.recibida) - asignado);
    }

    function cerrar() {
      sesion = null;
      editor.hidden = true;
      editor.replaceChildren();
    }

    function boton(texto, accion) {
      const el = nodo('button', texto);
      el.type = 'button';
      el.addEventListener('click', accion);
      return el;
    }

    function campo(form, identificador, etiqueta, control, ancho = false) {
      const label = nodo('label', etiqueta, ancho ? 'ancho' : undefined);
      control.id = identificador;
      label.htmlFor = identificador;
      label.append(control);
      form.append(label);
      return control;
    }

    function editar(id, indice = -1) {
      if (sesion?.cambio && !window.confirm('¿Descartar los cambios de la asignación abierta?')) return;
      const anterior = indice >= 0 ? asignaciones(id)[indice] : null;
      if (indice >= 0 && !anterior) return;
      const original = anterior ? {...anterior} : null;
      const opciones = catalogo.filter(p => indice >= 0 ? p.id === id : disponibilidad(p.id) > 0);
      if (!opciones.length || (id && !opciones.some(p => p.id === id))) {
        const mensaje = id
          ? 'Esta partida no tiene más unidades recibidas disponibles para asignar.'
          : 'Para asignar una pieza, registra primero su cantidad recibida en Inventario.';
        avisar(mensaje);
        return;
      }
      cerrar();
      sesion = {id, indice, cambio:false};
      editor.hidden = false;
      editor.append(nodo('h3', original ? 'Editar asignación' : 'Asignar pieza'));
      const form = nodo('form', undefined, 'campos');
      editor.append(form);

      const seleccionarPieza = campo(form, 'asignar-partida', 'Partida recibida', nodo('select'), true);
      seleccionarPieza.required = true;
      if (!id) seleccionarPieza.append(new Option('Seleccionar pieza', ''));
      for (const p of opciones) seleccionarPieza.append(new Option(p.id + ' · ' + p.elemento, p.id));
      seleccionarPieza.value = id || '';
      seleccionarPieza.disabled = Boolean(original);

      const grupo = campo(form, 'asignar-grupo', 'Grupo del intérprete', nodo('select'));
      grupo.required = true;
      grupo.append(new Option('Seleccionar grupo', ''));
      for (const g of grupos) grupo.append(new Option(g, g));
      grupo.value = original?.grupo || porGrupo.value;
      const nombre = campo(form, 'asignar-nombre', 'Nombre del intérprete', nodo('input'));
      nombre.type = 'text';
      nombre.required = true;
      nombre.maxLength = 120;
      nombre.setAttribute('list', 'interpretes');
      nombre.autocomplete = 'off';
      nombre.value = original?.interprete || '';
      const cantidad = campo(form, 'asignar-cantidad', 'Cantidad asignada', nodo('input'));
      cantidad.type = 'number';
      cantidad.inputMode = 'numeric';
      cantidad.required = true;
      cantidad.min = '1';
      cantidad.step = '1';
      cantidad.value = String(original?.cantidad || 1);
      const detalle = campo(form, 'asignar-pieza', 'Identificación de la pieza (opcional)', nodo('input'));
      detalle.type = 'text';
      detalle.maxLength = 200;
      detalle.placeholder = 'Ej. casco 2, sombrero azul';
      detalle.value = original?.pieza || '';

      const saldo = nodo('p', '', 'pista ancho');
      saldo.setAttribute('aria-live', 'polite');
      saldo.id = 'asignar-saldo';
      cantidad.setAttribute('aria-describedby', saldo.id);
      form.append(saldo);
      function mostrarSaldo() {
        const actual = seleccionarPieza.value;
        const disponibles = disponibilidad(actual, indice);
        cantidad.max = String(disponibles);
        saldo.textContent = actual
          ? ('Disponible para esta asignación: ' + disponibles + (disponibles === 1 ? ' unidad.' : ' unidades.'))
          : 'Selecciona una partida para consultar sus unidades disponibles.';
      }
      sesion.actualizarSaldo = mostrarSaldo;
      seleccionarPieza.addEventListener('change', mostrarSaldo);
      form.addEventListener('input', () => {
        if (sesion) sesion.cambio = true;
        nombre.setCustomValidity('');
        cantidad.setCustomValidity('');
      });
      mostrarSaldo();

      const acciones = nodo('div', undefined, 'acciones ancho');
      const salvar = nodo('button', 'Guardar asignación', 'principal');
      salvar.type = 'submit';
      salvar.id = 'asignar-guardar';
      acciones.append(salvar);
      const cancelar = boton('Cancelar', () => { cerrar(); agregar.focus(); });
      cancelar.id = 'asignar-cancelar';
      acciones.append(cancelar);
      form.append(acciones);
      form.addEventListener('submit', evento => {
        evento.preventDefault();
        const actual = seleccionarPieza.value;
        const anteriores = asignaciones(actual);
        if (original && !coincide(anteriores[indice], original)) {
          avisar('Esta asignación cambió. Cierra el editor y vuelve a abrirla.');
          return;
        }
        const cuantas = unidades(cantidad.value);
        const quien = limpio(nombre.value);
        mostrarSaldo();
        if (!grupos.includes(grupo.value) || !piezas.has(actual)) return;
        if (!quien) {
          nombre.setCustomValidity('Escribe el nombre del intérprete.');
          nombre.reportValidity();
          return;
        }
        if (!cuantas || cuantas > disponibilidad(actual, indice)) {
          cantidad.setCustomValidity('Revisa la cantidad recibida disponible.');
          cantidad.reportValidity();
          return;
        }
        const nueva = {grupo: grupo.value, interprete: quien, cantidad: cuantas, pieza: limpio(detalle.value)};
        const nuevas = anteriores.slice();
        if (original) nuevas[indice] = nueva;
        else nuevas.push(nueva);
        if (!guardar(actual, nuevas)) return;
        cerrar();
        porGrupo.value = '';
        busqueda.value = '';
        render();
        avisar('Asignación guardada.');
        agregar.focus();
      });
      (id ? grupo : seleccionarPieza).focus();
    }

    function quitar(id, indice, original) {
      const previas = asignaciones(id);
      if (!coincide(previas[indice], original)) { render(); return; }
      if (!window.confirm('¿Quitar la asignación de ' + piezas.get(id).elemento + ' a ' + original.interprete + '?')) return;
      if (!guardar(id, previas.filter((a, i) => i !== indice))) return;
      if (sesion && sesion.id === id && sesion.indice >= indice) cerrar();
      render();
      avisar('Asignación retirada. Las unidades quedan disponibles.');
      agregar.focus();
    }

    function render() {
      const agrupados = new Map(grupos.map(g => [g, new Map()]));
      const conocidos = new Map();
      const criterio = buscarTexto(busqueda.value);
      for (const p of catalogo) {
        asignaciones(p.id).forEach((a, indice) => {
          const persona = limpio(a.interprete);
          const clave = persona.toLocaleLowerCase('es');
          conocidos.set(clave, persona);
          if ((porGrupo.value && porGrupo.value !== a.grupo) || !buscarTexto(persona).includes(criterio)) return;
          const categoria = agrupados.get(a.grupo);
          if (!categoria) return;
          if (!categoria.has(clave)) categoria.set(clave, {nombre:persona, piezas:[]});
          categoria.get(clave).piezas.push({p, a, indice});
        });
      }
      nombres.replaceChildren(...[...conocidos.values()].sort((a,b) => a.localeCompare(b, 'es')).map(nombre => new Option(nombre, nombre)));
      const hayDisponibles = catalogo.some(p => disponibilidad(p.id) > 0);
      agregar.textContent = hayDisponibles ? 'Asignar pieza' : 'Registrar una pieza recibida';
      lista.replaceChildren();
      for (const [grupo, personas] of agrupados) {
        if (!personas.size) continue;
        const seccion = nodo('section', undefined, 'grupo-asignaciones');
        seccion.append(nodo('h3', grupo));
        for (const persona of [...personas.values()].sort((a,b) => a.nombre.localeCompare(b.nombre, 'es'))) {
          const ficha = nodo('article', undefined, 'responsable');
          ficha.append(nodo('h4', persona.nombre));
          for (const {p, a, indice} of persona.piezas) {
            const reg = nodo('div', undefined, 'asignacion');
            const cuerpo = nodo('div');
            cuerpo.append(nodo('strong', p.elemento), nodo('p', p.id + ' · ' + a.cantidad + (Number(a.cantidad) === 1 ? ' unidad' : ' unidades') + (a.pieza ? ' · ' + a.pieza : ''), 'pista'));
            cuerpo.append(nodo('span', 'Asignada', 'etiqueta-asignada'));
            const acciones = nodo('div', undefined, 'acciones');
            acciones.append(boton('Editar', () => editar(p.id, indice)), boton('Quitar', () => quitar(p.id, indice, a)));
            reg.append(cuerpo, acciones);
            ficha.append(reg);
          }
          seccion.append(ficha);
        }
        lista.append(seccion);
      }
      if (!lista.childElementCount) {
        const ayuda = hayDisponibles ? 'Toca «Asignar pieza», elige el grupo y escribe el nombre del intérprete.'
          : 'Primero registra en Inventario qué pieza llegó y cuántas unidades recibiste. Desde esa ficha puedes asignarlas a un intérprete.';
        lista.append(nodo('p', criterio || porGrupo.value ? 'No hay asignaciones que coincidan con este filtro.' : ayuda, 'pista'));
      }
      sesion?.actualizarSaldo();
    }

    function abrir(id) {
      cambiarPestana('asignaciones');
      editar(id || '');
    }

    busqueda.addEventListener('input', render);
    porGrupo.addEventListener('change', render);
    agregar.addEventListener('click', () => {
      if (catalogo.some(p => disponibilidad(p.id) > 0)) { abrir(); return; }
      cambiarPestana('inventario');
      const filtro = document.querySelector('#filtro-estado');
      filtro.value = '';
      filtro.dispatchEvent(new Event('change'));
      const buscar = document.querySelector('#buscar');
      buscar.value = '';
      buscar.dispatchEvent(new Event('input'));
      buscar.focus();
      avisar('Busca el objeto, registra la cantidad recibida y toca «Guardar y asignar a intérprete».');
    });
    render();
    return {render, abrir, cerrar};
  }

  return {iniciar};
})();
