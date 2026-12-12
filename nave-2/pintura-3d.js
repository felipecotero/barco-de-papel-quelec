// Ambos costados comparten las coordenadas de la formación inicial, en milímetros.
// Al mover una pieza, el dibujo viaja con su malla. Las alas usan la planta bajo el perfil.
const wingTop = 1600;

// Reservar 0,05 mm para que el redondeo y el canto no tapen un nodo del borde.
function edgeCoordinate(value, min, max) {
  const epsilon = .00005;
  if (Math.abs(value - min) < epsilon) return min + epsilon;
  if (Math.abs(value - max) < epsilon) return max - epsilon;
  return value;
}

// Las superficies de la nave se subdividen en parches contiguos. Descartar parches
// completos permite arrastrar nodos sin recorrer las 400 000 caras en cada evento.
function meshIntersector(THREE) {
  const trees = new WeakMap();
  const inverse = new THREE.Matrix4();
  const ray = new THREE.Ray();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const point = new THREE.Vector3();

  function build(vertices, index, start, end) {
    const box = new THREE.Box3();
    if (end - start <= 48 * 3) {
      for (let i = start; i < end; i++) box.expandByPoint(a.fromBufferAttribute(vertices, index[i]));
      return { box, start, end };
    }
    const middle = start + 3 * Math.floor((end - start) / 6);
    const left = build(vertices, index, start, middle);
    const right = build(vertices, index, middle, end);
    box.union(left.box).union(right.box);
    return { box, left, right };
  }

  return function intersect(mesh, raycaster, hits) {
    const geometry = mesh.geometry;
    const index = geometry.index?.array;
    if (!index || index.length < 1500) {
      mesh.raycast(raycaster, hits);
      return;
    }
    const vertices = geometry.attributes.position;
    if (!trees.has(geometry)) trees.set(geometry, build(vertices, index, 0, index.length));
    ray.copy(raycaster.ray).applyMatrix4(inverse.copy(mesh.matrixWorld).invert());
    const cull = mesh.material.side !== THREE.DoubleSide;
    function visit(node) {
      if (!ray.intersectsBox(node.box)) return;
      if (node.left) {
        visit(node.left);
        visit(node.right);
        return;
      }
      for (let i = node.start; i < node.end; i += 3) {
        a.fromBufferAttribute(vertices, index[i]);
        b.fromBufferAttribute(vertices, index[i + 1]);
        c.fromBufferAttribute(vertices, index[i + 2]);
        if (!ray.intersectTriangle(a, b, c, cull, point)) continue;
        point.applyMatrix4(mesh.matrixWorld);
        const distance = point.distanceTo(raycaster.ray.origin);
        if (distance >= raycaster.near && distance <= raycaster.far) {
          hits.push({ object: mesh, point: point.clone(), distance });
        }
      }
    }
    visit(trees.get(geometry));
  };
}

export function createPaintSurfaces(THREE, ship, invalidate) {
  const tiles = new Map();
  const originalMaterial = new WeakMap();
  const surfaces = new Map();
  const preferred = new Map();
  const painted = new Set();
  const intersect = meshIntersector(THREE);
  const blockers = [];
  const axisRay = new THREE.Raycaster();
  const cameraRay = new THREE.Raycaster();
  const local = new THREE.Vector3();
  const worldBox = new THREE.Box3();
  const boxEntry = new THREE.Vector3();

  function coordinates(surface, point) {
    const { piece, mesh, zone } = surface;
    const [x, y] = piece.home.position;
    return {
      x: (point.x + x + 2) * 1000,
      y: zone === 'alerones'
        ? wingTop + (Math.abs(point.z) - mesh.userData.rootZ) * 1000
        : (1.9 - point.y - y) * 1000,
      zone,
    };
  }

  // Recortar cada textura a su zona evita subir un lienzo de 4000 × 2300 por pieza.
  function tileFor(surface) {
    const { mesh, zone } = surface;
    if (tiles.has(zone)) return tiles.get(zone);
    const bounds = new THREE.Box2();
    const vertices = mesh.geometry.attributes.position;
    for (let i = 0; i < vertices.count; i++) {
      bounds.expandByPoint(coordinates(surface, local.fromBufferAttribute(vertices, i)));
    }
    // Se reserva la envergadura mayor para alternar entre las dos versiones.
    if (zone === 'alerones') bounds.max.y = wingTop + 700;
    const left = Math.floor(bounds.min.x) - 2;
    const top = Math.floor(bounds.min.y) - 2;
    // Los círculos junto al lomo del cono se proyectan en menos de 1 mm
    // de alto. Reservar resolución vertical para que sobrevivan al filtrado.
    const height = Math.ceil(bounds.max.y) - top + 2;
    const densityY = zone === 'nariz' ? 3 : 1;
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(bounds.max.x) - left + 2;
    canvas.height = height * densityY;
    const ctx = canvas.getContext('2d');
    if (densityY !== 1) ctx.scale(1, densityY);
    ctx.translate(-left, -top);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    const material = mesh.material.clone();
    material.color.set(0xffffff);
    material.map = texture;
    const tile = { left, top, height, ctx, material, texture };
    tiles.set(zone, tile);
    return tile;
  }

  function attach(surface) {
    const { mesh } = surface;
    const { left, top, height, ctx, material } = tileFor(surface);
    if (!originalMaterial.has(mesh)) {
      originalMaterial.set(mesh, mesh.material);
      const positions = mesh.geometry.attributes.position;
      const uv = new THREE.BufferAttribute(new Float32Array(positions.count * 2), 2);
      for (let i = 0; i < positions.count; i++) {
        const { x, y } = coordinates(surface, local.fromBufferAttribute(positions, i));
        uv.setXY(i, (x - left) / ctx.canvas.width, 1 - (y - top) / height);
      }
      mesh.geometry.setAttribute('uv', uv);
    }
    mesh.material = material;
  }

  function refresh() {
    surfaces.clear();
    preferred.clear();
    blockers.length = 0;
    for (const piece of ship.pieces) {
      piece.group.updateWorldMatrix(true, true);
      for (const mesh of piece.group.children) {
        if (!mesh.isMesh) continue;
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
        blockers.push(mesh);
        const zone = mesh.userData.paintZone;
        if (!zone) continue;
        const surface = { piece, mesh, zone };
        surfaces.set(mesh, surface);
        if (painted.has(zone)) attach(surface);
      }
    }
    invalidate();
  }

  function paint(draw, zones) {
    const requested = zones && new Set(typeof zones === 'string' ? [zones] : zones);
    for (const surface of surfaces.values()) {
      if ((!requested || requested.has(surface.zone)) && !painted.has(surface.zone)) attach(surface);
    }
    for (const [zone, tile] of tiles) {
      if (requested && !requested.has(zone)) continue;
      const { ctx, left, top, texture } = tile;
      ctx.save();
      try {
        ctx.clearRect(left, top, ctx.canvas.width, ctx.canvas.height);
        draw(ctx, zone);
      } finally {
        ctx.restore();
      }
      texture.needsUpdate = true;
      painted.add(zone);
    }
    invalidate();
  }

  function clear() {
    painted.clear();
    for (const mesh of surfaces.keys()) {
      if (originalMaterial.has(mesh)) mesh.material = originalMaterial.get(mesh);
    }
    invalidate();
  }

  // Los huecos de ventana bloquean la pintura incluso si se ha quitado el plástico.
  function firstHit(raycaster) {
    const hits = [];
    const ray = raycaster.ray;
    let closest;
    for (const mesh of blockers) {
      if (!mesh.parent.visible || (!mesh.visible && mesh.userData.surface !== 'glazing')) continue;
      worldBox.copy(mesh.geometry.boundingBox).applyMatrix4(mesh.matrixWorld);
      if (!worldBox.containsPoint(ray.origin)) {
        if (!ray.intersectBox(worldBox, boxEntry)) continue;
        if (closest && boxEntry.distanceToSquared(ray.origin) > closest.distance ** 2) continue;
      }
      hits.length = 0;
      intersect(mesh, raycaster, hits);
      for (const hit of hits) if (!closest || hit.distance < closest.distance) closest = hit;
    }
    return closest;
  }

  function pick(raycaster) {
    const hit = firstHit(raycaster);
    const surface = hit && surfaces.get(hit.object);
    if (!surface) return null;
    preferred.set(surface.zone, surface);
    return coordinates(surface, hit.object.worldToLocal(local.copy(hit.point)));
  }

  // Invertir la proyección contra las caras reales incluye la curvatura y sus recortes.
  function projectSurface(x, y, { mesh, piece, zone }, camera) {
    if (!piece.group.visible || !mesh.visible) return null;
    const origin = axisRay.ray.origin;
    const direction = axisRay.ray.direction;
    const { min, max } = mesh.geometry.boundingBox;
    const localX = edgeCoordinate(x / 1000 - piece.home.position[0] - 2, min.x, max.x);
    if (zone === 'alerones') {
      const localZ = piece.sideSign * (mesh.userData.rootZ + (y - wingTop) / 1000);
      origin.set(localX, 1, edgeCoordinate(localZ, min.z, max.z));
      direction.set(0, -1, 0);
    } else {
      const localY = 1.9 - piece.home.position[1] - y / 1000;
      origin.set(localX, edgeCoordinate(localY, min.y, max.y), 1);
      direction.set(0, 0, -1);
    }
    axisRay.ray.applyMatrix4(mesh.matrixWorld);
    const hits = [];
    intersect(mesh, axisRay, hits);
    for (const hit of hits) {
      const ndc = local.copy(hit.point).project(camera);
      if (Math.abs(ndc.x) > 1 || Math.abs(ndc.y) > 1 || Math.abs(ndc.z) > 1) continue;
      cameraRay.setFromCamera(ndc, camera);
      const front = firstHit(cameraRay);
      if (front?.object === mesh && front.point.distanceToSquared(hit.point) < 1e-8) {
        return { x: ndc.x, y: ndc.y };
      }
    }
    return null;
  }

  function project(x, y, zone, camera) {
    // Si ambos lados son visibles, priorizar aquel donde se tomó el trazo.
    const current = preferred.get(zone);
    const projected = current && projectSurface(x, y, current, camera);
    if (projected) return projected;
    for (const surface of surfaces.values()) {
      if (surface.zone !== zone || surface === current) continue;
      const result = projectSurface(x, y, surface, camera);
      if (result) {
        preferred.set(zone, surface);
        return result;
      }
    }
    return null;
  }

  refresh();
  return { refresh, paint, clear, pick, project };
}
