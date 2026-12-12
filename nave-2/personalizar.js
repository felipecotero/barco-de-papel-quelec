import { createPaintSurfaces } from './pintura-3d.js?v=N20-7';
import { looks } from './grafismos.js?v=N20-7';
import { makeArt, drawArt, flatArt, paperPattern, profileSvg, simplify, strokeArt, zones } from './arte-vectorial.js?v=N20-7';
import { printRivetGuide } from './plantilla-remaches.js?v=N20-7';

const $ = selector => document.querySelector(selector);
const all = selector => document.querySelectorAll(selector);
const storeKey = 'quelec-nave2-disenos-v1';
const palette = [
  ['Marfil','#fff9eb'], ['Rojo','#d9372c'], ['Azul marino','#142e58'], ['Amarillo','#ffbf24'],
  ['Petróleo','#006d70'], ['Negro','#19232f'], ['Plateado','#a4b5bb'], ['Fucsia','#d6467e'],
];
const defaultRivets = { diameter: 22, spacing: 85, edges: true, portholes: true, color: '#19232f' };
const clone = value => structuredClone(value);
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const pressed = (button, value) => button.setAttribute('aria-pressed', String(value));
const messages = {
  camera: 'Arrastra para girar y usa la rueda para acercarte. Elige una herramienta para dibujar.',
  edit: 'Toca un dibujo para cambiarlo. Arrastra el motivo o mueve sus puntos.',
  base: 'Elige un color y toca la superficie que quieres cubrir en ambos lados.',
  line: 'Arrastra sobre una pieza para trazar una franja recta.',
  pen: 'Dibuja sobre una pieza. Con Editar puedes ajustar sus puntos o convertir el trazo en remaches.',
  shape: 'Marca las esquinas del recorte en una pieza y toca el primer punto para cerrar.',
  rivet: 'Arrastra para crear una fila de remaches o toca para marcar uno solo.',
};
function fromLook(look) {
  return { ...clone(look), rivets: { ...defaultRivets }, preset: look.name };
}
function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(storeKey));
    if (saved?.designs?.[saved.index]) {
      // Sólo renovar plantillas intactas. Conservar las copias y trazos propios.
      if (!saved.colorVersion) {
        for (const d of [...saved.designs, saved.applied]) {
          if (!d?.preset || d.renamed) continue;
          const look = d.preset === 'Estelar' ? looks[0] : looks.find(item => item.name === d.preset);
          if (look) Object.assign(d, clone(look), { preset: look.name });
        }
        // Si se estaba retocando Estelar, abrir Líneas en otra entrada.
        const last = saved.designs[saved.index];
        if (last.name === 'Estelar' || last.preset === 'Estelar') {
          saved.index = saved.designs.push(fromLook(looks[0])) - 1;
        }
        saved.applied ??= fromLook(looks[0]);
        saved.colorVersion = 1;
      }
      return saved;
    }
  } catch { /* El estudio también funciona sin almacenamiento local. */ }
  return { colorVersion: 1, designs: [fromLook(looks[0])], index: 0, applied: fromLook(looks[0]) };
}

export function createStudio({ THREE, ship, camera, controls, host, canvas, invalidate, enterStudio, leaveStudio }) {
  const library = load();
  const current = () => library.designs[library.index];
  const mesh = createPaintSurfaces(THREE, ship, invalidate);
  const geometry = () => ({ span: Math.round(ship.specs.fins.span * 1000) });
  const ray = new THREE.Raycaster();
  const flat = document.createElement('canvas');
  const overlay = document.createElement('canvas');
  flat.id = 'flat-canvas';
  overlay.id = 'vector-nodes';
  flat.setAttribute('aria-label', 'Perfil del fuselaje y planta del alerón');
  overlay.setAttribute('aria-hidden', 'true');
  flat.hidden = overlay.hidden = true;
  const ctx = flat.getContext('2d');
  const nodes = overlay.getContext('2d');
  const hitTest = document.createElement('canvas').getContext('2d');
  const undo = [], redo = [];
  const plane = { x: 0, y: 0, zoom: 1 };
  let active = false, planar = false, tool = 'camera', side = 1;
  let selection = -1, drag = null, draft = null, sliderStart = null, art;
  let ink = '#d9372c', medium = 'contact', width = 55;
  let recolor = null;
  let scheduled = false, nodePositions = [];
  const selected = () => current().strokes[selection];
  const hint = text => { $('#studio-hint').textContent = text; };

  function persist() {
    try {
      localStorage.setItem(storeKey, JSON.stringify(library));
      $('#save-note').textContent = 'Guardado en este navegador';
    } catch {
      $('#save-note').textContent = 'Almacenamiento lleno o bloqueado. Descarga el SVG antes de salir.';
    }
  }
  function record(previous) {
    if (JSON.stringify(previous) === JSON.stringify(current())) return;
    undo.push(previous);
    if (undo.length > 50) undo.shift();
    redo.length = 0;
    persist();
  }
  function change(action) {
    const before = clone(current());
    action(current());
    record(before);
    update();
  }
  function travel(from, to) {
    if (draft) { cancelDraft(); return; }
    if (!from.length || drag) return;
    recolor = null;
    to.push(current());
    library.designs[library.index] = from.pop();
    selection = -1;
    persist();
    update();
  }

  // El perfil usa los mismos milímetros que las coordenadas de textura.
  function transform() {
    const w = host.clientWidth, h = host.clientHeight;
    const scale = Math.min((w - 26) / 4000, (h - 78) / 2300) * plane.zoom;
    return { scale, x: w / 2 - 2000 * scale + plane.x, y: h / 2 + 20 - 1150 * scale + plane.y };
  }
  function renderPlane() {
    const t = transform();
    ctx.clearRect(0, 0, host.clientWidth, host.clientHeight);
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.scale(t.scale, t.scale);
    ctx.lineWidth = .7 / t.scale;
    ctx.strokeStyle = '#2b404b';
    ctx.beginPath();
    for (let i = 0; i <= 4000; i += 100) {
      ctx.moveTo(i, 0); ctx.lineTo(i, 2300);
      if (i <= 2300) { ctx.moveTo(0, i); ctx.lineTo(4000, i); }
    }
    ctx.stroke();
    flatArt(ctx, art);
    ctx.restore();
  }
  function screenPoint(point, zone) {
    const [x,y] = point;
    if (planar) {
      const t = transform();
      return [t.x + x * t.scale, t.y + y * t.scale];
    }
    const p = mesh.project(x,y,zone,camera);
    return p ? [(p.x + 1) * host.clientWidth / 2, (1 - p.y) * host.clientHeight / 2] : null;
  }
  function drawNodes() {
    nodes.clearRect(0, 0, host.clientWidth, host.clientHeight);
    nodePositions = [];
    const stroke = draft || selected();
    if (!stroke || (tool !== 'edit' && !draft) || (drag && drag.kind === 'new')) return;
    const stride = planar ? 1 : Math.ceil(stroke.points.length / 24);
    stroke.points.forEach((p, i) => {
      if (i % stride && i !== stroke.points.length - 1) return;
      const loc = screenPoint(p, stroke.zone);
      if (!loc) return;
      nodePositions.push({ loc, i });
      nodes.beginPath();
      nodes.arc(...loc, i === 0 ? 5.5 : 4, 0, Math.PI * 2);
      nodes.fillStyle = i === 0 ? '#c9fa8b' : 'white';
      nodes.fill();
      nodes.strokeStyle = '#153343';
      nodes.lineWidth = 1.8;
      nodes.stroke();
    });
  }
  function draw(zone) {
    const design = active ? current() : library.applied;
    if (!design) { mesh.clear(); return; }
    art = makeArt(design, geometry(), draft);
    if (active && planar) renderPlane();
    else mesh.paint((context, key) => drawArt(context, art[key]), zone ? [zone] : undefined);
    if (active) drawNodes();
  }
  function preview() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      draw(draft?.zone || selected()?.zone);
    });
  }
  function resetCamera() {
    // Aproximación de tres cuartos con suficiente margen para ver la punta de ambas alas.
    const aspect = host.clientWidth / host.clientHeight;
    const distance = Math.max(4.65, 8.25 / aspect);
    controls.target.set(.08, 1.09, 0);
    camera.position.set(-.25, .19, side).normalize().multiplyScalar(distance).add(controls.target);
    controls.update();
    invalidate();
  }
  function fit() {
    if (planar) {
      Object.assign(plane, { x:0, y:0, zoom:1 });
      renderPlane();
      drawNodes();
    } else resetCamera();
  }
  function resize() {
    if (!active) return;
    const ratio = Math.min(devicePixelRatio, 2);
    for (const surface of [flat, overlay]) {
      surface.width = Math.round(host.clientWidth * ratio);
      surface.height = Math.round(host.clientHeight * ratio);
      surface.getContext('2d').scale(ratio,ratio);
    }
    fit();
  }
  function zoom(factor, x = host.clientWidth / 2, y = host.clientHeight / 2 + 20) {
    if (planar) {
      const next = clamp(plane.zoom * factor, 1, 12);
      const delta = next / plane.zoom;
      plane.x = (x - host.clientWidth / 2) * (1 - delta) + plane.x * delta;
      plane.y = (y - host.clientHeight / 2 - 20) * (1 - delta) + plane.y * delta;
      plane.zoom = next;
      if (next === 1) plane.x = plane.y = 0;
      renderPlane(); drawNodes();
    } else {
      const offset = camera.position.clone().sub(controls.target);
      offset.setLength(clamp(offset.length() / factor, .5, 25));
      camera.position.copy(controls.target).add(offset);
      controls.update();
      invalidate();
    }
  }
  controls.addEventListener('change', () => {
    if (active && !planar) { camera.updateMatrixWorld(); drawNodes(); }
  });
  function updateMode() {
    flat.hidden = !planar;
    controls.enabled = !active || (tool === 'camera' && !planar);
    host.dataset.active = tool;
    $('#switch-side').hidden = planar;
    $('[data-tool=camera] span').textContent = planar ? 'Mover' : 'Girar';
    all('[data-view]').forEach(b => pressed(b, (b.dataset.view === 'flat') === planar));
    all('[data-tool]').forEach(b => pressed(b, b.dataset.tool === tool));
    hint(planar && tool === 'camera' ? 'Arrastra para desplazar el perfil. La cuadrícula representa 10 cm.' : messages[tool]);
  }
  // Agrupar por tinta mantiene las franjas independientes del color del
  // fuselaje. Cada grupo guarda los índices del dibujo, nunca referencias
  // a los objetos de otra versión o de un paso anterior del historial.
  function designGroups() {
    const d = current(), groups = [];
    const names = { nariz:'Cono', alerones:'Alerones', orejas:'Orejas', ventanas:'Ventanas', cola:'Cola' };
    function groupByColor(keys, read, label, base) {
      const colors = new Map();
      for (const k of keys) {
        const color = read(k);
        // Dos tintas originales pueden coincidir temporalmente sin fusionarse.
        const group = base ? color : (d.strokes[k].inkSlot || '') + color;
        if (!colors.has(group)) colors.set(group, []);
        colors.get(group).push(k);
      }
      for (const ids of colors.values()) {
        const color = read(ids[0]);
        const title = base ? (ids.length === keys.length ? label : ids.map(k => names[k]).join(' + '))
          : (colors.size === 1 ? 'Trazos' : 'Tinta ' + (groups.length + 1));
        groups.push({ base, ids, title, color, key: (base ? 'base-' : 'tinta-') + ids[0] });
      }
    }
    groupByColor(d.strokes.keys(), i => d.strokes[i].color, '', false);
    groupByColor(['nariz','alerones'], k => d.colors[k], 'Cono y alas', true);
    groupByColor(['orejas','ventanas','cola'], k => d.colors[k], 'Paneles', true);
    return groups;
  }
  function updateGroups() {
    const groups = designGroups();
    recolor = groups.find(g => g.key === recolor?.key) || null;
    $('#design-colors').replaceChildren(...groups.map(group => {
      const b = document.createElement('button');
      b.dataset.colorGroup = group.key;
      b.textContent = group.title;
      b.style.setProperty('--chip', group.color);
      b.title = group.title + ' · ' + group.color.toUpperCase();
      pressed(b, recolor === group);
      b.onclick = () => {
        if (draft) { hint('Cierra el recorte o cancélalo antes de cambiar de grupo.'); return; }
        if (drag) return;
        selection = -1;
        tool = 'camera';
        recolor = recolor === group ? null : group;
        update();
      };
      return b;
    }));
    $('#restore-colors').hidden = !current().tints?.[current().preset];
    $('#end-recolor').hidden = !recolor;
    $('#color-hint').textContent = recolor
      ? 'Elige un color abajo. Para cambiar un solo motivo usa Editar.'
      : 'Elige un grupo para cambiar su color en ambos lados.';
  }
  $('#end-recolor').onclick = () => { recolor = null; update(); };
  function updateInk() {
    const stroke = selected();
    const kind = stroke?.type || tool;
    const color = recolor?.color || stroke?.color || ink;
    $('#ink-controls').hidden = !recolor && (tool === 'camera' || (tool === 'edit' && !stroke));
    $('#ink-title').textContent = recolor?.title || ({shape:'Recorte de Contact', base:'Color de fondo', rivet:'Hilera de remaches'})[kind] || 'Color del trazo';
    $('#ink-value').textContent = $('#custom-ink').value = color;
    all('[data-ink]').forEach(b => pressed(b, b.dataset.ink === color));
    $('#stroke-options').hidden = !['line','pen'].includes(kind);
    $('#selected-stroke').hidden = !stroke;
    $('#cut-info').hidden = stroke?.type !== 'shape';
    if (stroke?.type === 'shape') $('#cut-size').textContent = 'Motivo completo · ' + paperPattern(stroke).size;
    $('#make-rivets').textContent = kind === 'rivet' ? 'Recuperar trazo' : 'Convertir en remaches';
    const lineWidth = stroke?.width || width;
    const material = stroke ? (stroke.medium || 'contact') : medium;
    all('[data-medium]').forEach(b => pressed(b, b.dataset.medium === material));
    const range = $('#stroke-width');
    range.min = material === 'marker' ? 2 : 15;
    range.max = material === 'marker' ? 16 : 180;
    range.value = lineWidth;
    $('#width-value').textContent = lineWidth + ' mm';
  }
  function updateRivets() {
    const r = current().rivets;
    $('#edges').checked = r.edges;
    $('#portholes').checked = r.portholes;
    $('#border-swatch').style.background = $('#rivet-ink').value = r.color;
    for (const name of ['diameter','spacing']) {
      $('#' + name).value = r[name];
      $('#' + name + '-value').textContent = r[name] + ' mm';
    }
    const sample = $('#rivet-preview');
    sample.style.background = current().colors.ventanas;
    sample.style.gap = (r.spacing - r.diameter) * .48 + 'px';
    sample.replaceChildren(...Array.from({length:19}, () => {
      const dot = document.createElement('i');
      dot.style.width = dot.style.height = r.diameter * .48 + 'px';
      dot.style.background = r.color;
      return dot;
    }));
  }
  function update() {
    const design = current();
    $('#drawings').replaceChildren(...library.designs.map((d,i) => new Option(d.name,i,false,i === library.index)));
    $('#art-undo').disabled = !undo.length && !draft;
    $('#art-redo').disabled = !redo.length || !!draft;
    $('#finish-path').hidden = $('#cancel-path').hidden = !draft || tool !== 'shape';
    $('#finish-path').disabled = !draft || draft.points.length < 3;
    all('[data-look]').forEach(b => pressed(b, b.dataset.look === design.preset));
    updateGroups();
    updateInk();
    updateRivets();
    updateMode();
    draw();
  }
  function selectTool(next) {
    recolor = null;
    drag = draft = null;
    selection = -1;
    tool = next;
    update();
  }
  function cancelDraft() {
    draft = drag = null;
    update();
  }
  function open() {
    if (active) return;
    enterStudio();
    active = true;
    host.append(flat, overlay);
    document.body.classList.add('designing');
    $('#customize').setAttribute('aria-expanded','true');
    overlay.hidden = false;
    update();
    resize();
    $('#leave-studio').focus({ preventScroll:true, focusVisible:false });
  }
  function close(apply) {
    if (draft && tool === 'shape') { hint('Cierra el recorte o cancélalo antes de salir.'); return; }
    if (apply) { library.applied = clone(current()); persist(); }
    active = planar = false;
    recolor = null;
    draft = drag = null;
    selection = -1;
    tool = 'camera';
    document.body.classList.remove('designing');
    $('#customize').setAttribute('aria-expanded','false');
    overlay.remove();
    flat.remove();
    controls.enabled = true;
    draw();
    leaveStudio();
    const link = new URL(location.href);
    if (link.searchParams.has('personalizar')) {
      link.searchParams.delete('personalizar');
      history.replaceState(history.state,'',link);
    }
    $('#customize').focus({ preventScroll:true });
  }
  function pointAt(x, y) {
    if (planar) {
      const t = transform();
      const p = [(x - t.x) / t.scale, (y - t.y) / t.scale];
      const zone = zones.find(key => hitTest.isPointInPath(art[key].mask, ...p, 'evenodd'));
      return zone ? { zone, p } : null;
    }
    ray.setFromCamera({ x: x / host.clientWidth * 2 - 1, y: 1 - y / host.clientHeight * 2 }, camera);
    const hit = mesh.pick(ray);
    return hit ? { zone:hit.zone, p:[hit.x,hit.y] } : null;
  }
  function coords(event) {
    const rect = host.getBoundingClientRect();
    return [event.clientX - rect.left, event.clientY - rect.top];
  }
  function matchStroke({ zone, p }) {
    const strokes = current().strokes;
    for (let i = strokes.length - 1; i >= 0; i--) {
      const s = strokes[i];
      if (s.zone !== zone) continue;
      const element = strokeArt(s, current().rivets);
      if (element.dots) {
        if (element.dots.some(([x,y]) => Math.hypot(x - p[0], y - p[1]) < element.radius + 18)) return i;
      } else {
        const path = new Path2D(element.d);
        hitTest.lineWidth = Math.max(s.width, 38);
        hitTest.lineCap = 'round';
        if (s.type === 'shape' ? hitTest.isPointInPath(path,...p) : hitTest.isPointInStroke(path,...p)) return i;
      }
    }
    return -1;
  }
  function newStroke(hit) {
    return { type:tool, medium, zone:hit.zone, color:ink, width, points:[hit.p] };
  }
  function finishPath() {
    if (!draft || (tool === 'shape' && draft.points.length < 3)) return;
    if (draft.type === 'pen') draft.points = simplify(draft.points);
    const complete = draft;
    draft = null;
    change(d => {
      d.strokes.push(complete);
      selection = d.strokes.length - 1;
      d.preset = null;
    });
  }
  function start(event) {
    if (!active || drag || event.button !== 0 || (tool === 'camera' && !planar)) return;
    event.preventDefault();
    event.stopPropagation();
    const [x,y] = coords(event);
    const target = event.currentTarget;
    if (tool === 'camera') {
      drag = { kind:'pan', x, y, dx:plane.x, dy:plane.y };
    } else {
      const node = nodePositions.find(n => Math.hypot(n.loc[0]-x,n.loc[1]-y) <= 12);
      if (tool === 'shape' && node?.i === 0 && draft?.points.length >= 3) { finishPath(); return; }
      const hit = pointAt(x,y);
      if (tool === 'edit' && node) {
        drag = { kind:'node', index:node.i, before:clone(current()) };
      } else if (!hit) {
        if (tool === 'edit') { selection = -1; update(); }
        hint('Toca la cara exterior de una pieza o usa Dibujo plano.');
        return;
      } else if (tool === 'edit') {
        selection = matchStroke(hit);
        update();
        if (!selected()) { hint('Elige una línea o una figura. Para cambiar la base, usa Fondo.'); return; }
        drag = { kind:'move', start:hit.p, before:clone(current()) };
      } else if (tool === 'base') {
        change(d => { d.colors[hit.zone] = ink; d.preset = null; });
        return;
      } else if (tool === 'shape') {
        selection = -1;
        if (!draft) draft = newStroke(hit);
        else if (draft.zone === hit.zone) draft.points.push(hit.p);
        else { hint('Termina el recorte en la misma pieza.'); return; }
        update();
        return;
      } else {
        selection = -1;
        draft = newStroke(hit);
        drag = { kind:'new' };
        updateInk();
        preview();
      }
    }
    drag.pointer = event.pointerId;
    target.setPointerCapture(event.pointerId);
  }
  function move(event) {
    if (!drag || event.pointerId !== drag.pointer) return;
    const [x,y] = coords(event);
    if (drag.kind === 'pan') {
      plane.x = drag.dx + x - drag.x;
      plane.y = drag.dy + y - drag.y;
      renderPlane(); drawNodes(); return;
    }
    const hit = pointAt(x,y);
    const stroke = draft || selected();
    if (!hit || hit.zone !== stroke.zone) return;
    if (drag.kind === 'node') stroke.points[drag.index] = hit.p;
    else if (drag.kind === 'move') {
      const dx = hit.p[0] - drag.start[0], dy = hit.p[1] - drag.start[1];
      stroke.points = drag.before.strokes[selection].points.map(([u,v]) => [u+dx,v+dy]);
    } else if (tool === 'pen') {
      const last = stroke.points.at(-1);
      if (Math.hypot(last[0] - hit.p[0],last[1] - hit.p[1]) < 3) return;
      stroke.points.push(hit.p);
    } else stroke.points[1] = hit.p;
    preview();
  }
  function end(event) {
    if (!drag || event.pointerId !== drag.pointer) return;
    if (event.type === 'pointerup' && drag.kind !== 'node') move(event);
    const finished = drag;
    drag = null;
    if (event.type !== 'pointerup') {
      if (finished.before) library.designs[library.index] = finished.before;
      cancelDraft();
    } else if (finished.kind === 'new') finishPath();
    else if (finished.before) {
      if (JSON.stringify(finished.before.strokes[selection]) !== JSON.stringify(selected())) current().preset = null;
      record(finished.before);
      update();
    }
  }
  for (const layer of [flat,canvas]) {
    layer.addEventListener('pointerdown',start,true);
    layer.addEventListener('pointermove',move);
    for (const name of ['pointerup','pointercancel','lostpointercapture']) layer.addEventListener(name,end);
  }
  flat.addEventListener('wheel',event => {
    event.preventDefault();
    zoom(Math.exp(-event.deltaY * .0015), ...coords(event));
  },{passive:false});

  $('#customize').onclick = open;
  $('#leave-studio').onclick = () => close(false);
  $('#apply-art').onclick = () => close(true);
  $('#switch-side').onclick = () => { side = camera.position.z >= 0 ? -1 : 1; fit(); };
  $('#zoom-in').onclick = () => zoom(1.25);
  $('#zoom-out').onclick = () => zoom(.8);
  $('#center-art').onclick = fit;
  all('[data-view]').forEach(b => b.onclick = () => {
    planar = b.dataset.view === 'flat';
    update();
  });
  all('[data-tool]').forEach(b => b.onclick = () => selectTool(b.dataset.tool));
  $('#finish-path').onclick = finishPath;
  $('#cancel-path').onclick = cancelDraft;
  $('#art-undo').onclick = () => travel(undo,redo);
  $('#art-redo').onclick = () => travel(redo,undo);
  $('#erase-stroke').onclick = () => {
    if (!selected()) return;
    change(d => { d.strokes.splice(selection,1); d.preset = null; selection = -1; });
  };
  $('#make-rivets').onclick = () => {
    const s = selected();
    if (!s) return;
    change(d => {
      if (s.type === 'rivet') {
        s.type = s.sourceType || 'line';
        delete s.sourceType;
        delete s.closed;
      } else {
        s.sourceType = s.type;
        s.closed = s.type === 'shape';
        s.type = 'rivet';
      }
      d.preset = null;
      tool = 'edit';
    });
  };
  function setColor(color) {
    if (recolor) {
      const d = current();
      for (const i of recolor.ids) {
        if (recolor.base) d.colors[i] = color;
        else d.strokes[i].color = color;
      }
      recolor.color = color;
      if (d.preset) {
        d.tints ??= {};
        d.tints[d.preset] = { colors: { ...d.colors }, inks: d.strokes.map(s => s.color) };
      }
      $('[data-color-group][aria-pressed=true]').style.setProperty('--chip',color);
      updateInk();
      preview();
      return;
    }
    ink = color;
    if (draft) draft.color = color;
    if (selected()) { selected().color = color; current().preset = null; }
    updateInk();
    preview();
  }
  for (const [name,color] of palette) {
    const b = document.createElement('button');
    b.title = name;
    b.setAttribute('aria-label',name);
    b.style.background = b.dataset.ink = color;
    b.onclick = () => change(() => setColor(color));
    $('#swatches').insertBefore(b,$('#swatches label'));
  }
  function setWidth(next) {
    width = next;
    if (selected()) {
      selected().width = width;
      selected().medium = medium;
      current().preset = null;
    }
    updateInk();
    preview();
  }
  all('[data-medium]').forEach(b => b.onclick = () => {
    medium = b.dataset.medium;
    change(() => setWidth(medium === 'marker' ? 10 : 55));
  });
  function continuous(selector, onInput) {
    const el = $(selector);
    el.oninput = () => {
      sliderStart ??= clone(current());
      onInput(el.value);
    };
    el.onchange = () => {
      if (sliderStart) record(sliderStart);
      sliderStart = null;
      update();
    };
  }
  continuous('#custom-ink', setColor);
  continuous('#stroke-width', value => {
    medium = $('[data-medium][aria-pressed=true]').dataset.medium;
    setWidth(Number(value));
  });
  for (const property of ['diameter','spacing','rivet-ink']) {
    continuous('#' + property, value => {
      if (property === 'rivet-ink') current().rivets.color = value;
      else current().rivets[property] = Number(value);
      updateRivets();
      draw();
    });
  }
  for (const key of ['edges','portholes']) {
    $('#' + key).onchange = e => change(d => { d.rivets[key] = e.target.checked; });
  }
  $('#print-rivets').onclick = () => {
    const { diameter, spacing } = current().rivets;
    printRivetGuide(diameter,spacing);
  };
  // Cada copia recuerda su propia combinación de colores por propuesta.
  function chooseLook(look, restore = false) {
    recolor = null;
    draft = null;
    selection = -1;
    change(d => {
      d.colors = clone(look.colors);
      d.strokes = clone(look.strokes);
      d.preset = look.name;
      if (restore) delete d.tints[look.name];
      const tints = d.tints?.[look.name];
      if (tints) {
        Object.assign(d.colors, tints.colors);
        d.strokes.forEach((s, i) => { s.color = tints.inks[i] || s.color; });
      }
      if (!d.renamed) d.name = look.name || 'Sin decorar';
      if (!look.name) d.rivets.edges = d.rivets.portholes = false;
    });
  }
  looks.forEach((look, i) => {
    const b = document.createElement('button');
    b.dataset.look = look.name;
    const sample = fromLook(look);
    sample.rivets.edges = sample.rivets.portholes = false;
    b.innerHTML = profileSvg(makeArt(sample,geometry()),'look'+i,true);
    b.append(document.createTextNode(look.name));
    b.onclick = () => chooseLook(look);
    $('#looks').append(b);
  });
  $('#restore-colors').onclick = () => {
    const look = looks.find(l => l.name === current().preset);
    if (look && current().tints?.[look.name]) chooseLook(look, true);
  };
  $('#bare').onclick = () => chooseLook({name:null, colors:looks[0].colors, strokes:[]});
  function chooseDesign(index) {
    library.index = index;
    undo.length = redo.length = 0;
    selectTool('camera');
    persist();
  }
  $('#copy-design').onclick = () => {
    const copy = clone(current());
    copy.name = 'Diseño ' + (library.designs.length + 1);
    copy.renamed = true;
    library.designs.push(copy);
    chooseDesign(library.designs.length - 1);
  };
  $('#drawings').onchange = event => chooseDesign(Number(event.target.value));
  $('#name-design').onclick = () => {
    const name = window.prompt('Nombre de este diseño',current().name)?.trim();
    if (name) change(d => { d.name = name.slice(0,60); d.renamed = true; });
  };
  function downloadSvg(svg, kind) {
    const file = new Blob([svg], {type:'image/svg+xml;charset=utf-8'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = 'Nave-2-' + kind + '-' + current().name.replace(/[^\p{L}\d-]+/gu,'-') + '.svg';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href),10000);
  }
  $('#cut-svg').onclick = () => {
    if (selected()?.type === 'shape') downloadSvg(paperPattern(selected()).svg, 'Molde');
  };
  $('#download-art').onclick = () => {
    if (draft) { hint('Cierra el recorte o cancélalo antes de descargar.'); return; }
    downloadSvg(profileSvg(art,'nave'), 'Perfil');
  };
  window.addEventListener('keydown', e => {
    if (!active || e.target.closest('input,select,textarea,dialog') || drag) return;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      $(e.shiftKey ? '#art-redo' : '#art-undo').click();
    } else if (e.key === 'Escape') selectTool('camera');
    else if (e.key === 'Enter' && draft && tool === 'shape') {
      e.preventDefault(); finishPath();
    } else if (['Delete','Backspace'].includes(e.key) && selected()) {
      e.preventDefault(); $('#erase-stroke').click();
    }
  });
  function refresh() { mesh.refresh(); draw(); }
  if (library.applied) draw();
  return { open, resize, refresh };
}
