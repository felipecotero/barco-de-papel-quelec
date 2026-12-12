// Coordenadas de la proyección lateral en mm. La planta de los alerones
// ocupa su propia franja del dibujo, a partir de y = 1600.
function path(points, closed = true, window = false) {
  return { points, closed, window };
}

function circle(cx, cy, radius) {
  return Array.from({ length: 72 }, (_, i) => {
    const angle = i * Math.PI / 36;
    return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)];
  });
}

function panel(x, y, width, height, radius, inset) {
  // Las esquinas de model.js son Bézier cuadráticas. Desplazar a lo largo
  // de la normal conserva la misma distancia al borde también en los giros.
  const left = x + radius, right = x + width - radius;
  const top = y + radius, bottom = y + height - radius;
  const corners = [[], [], [], []];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const offset = inset / Math.hypot(t, 1 - t);
    const u = radius * (2 * t - t * t) - offset * t;
    const v = radius * (t * t - 1) + offset * (1 - t);
    corners[0].push([right + u, top + v]);
    corners[1].push([right - v, bottom + u]);
    corners[2].push([left - u, bottom - v]);
    corners[3].push([left + v, top - u]);
  }
  return corners.flat();
}

// Misma discretización que la piel en model.js. La abertura inferior del
// cono deja 22 sectores por costado, desde el lomo hasta el borde libre.
const rings = 30, halfSectors = 22, angle = .74 * Math.PI / halfSectors;
const ringRadius = j => 500 * Math.sin(j * Math.PI / (2 * rings)) ** .82;
function radiusAt(x) {
  const j = x * rings / 1000;
  const i = Math.floor(j);
  return ringRadius(i) + (j - i) * (ringRadius(i + 1) - ringRadius(i));
}

function nosePaths(inset) {
  const bottomFactor = -Math.cos(halfSectors * angle);
  if (inset) {
    const x = 1000 - inset, r = radiusAt(x);
    const seam = [[x, 540 - r], [x, 540 + r * bottomFactor]];
    return [{ ...path(seam, false), arc: { x, inset } }];
  }
  const top = [], bottom = [];
  for (let i = 0; i <= rings; i++) {
    const radius = ringRadius(i), x = 1000 * i / rings;
    top.push([x, 540 - radius]);
    bottom.push([x, 540 + radius * bottomFactor]);
  }
  return [path(top.concat(bottom.slice(1).reverse()))];
}

// Medir sobre el arco, no en su proyección vertical. Medio paso desde
// el lomo deja un paso completo entre los primeros puntos de ambos lados.
// Proyectar también el contorno mantiene los círculos redondos vistos desde arriba.
export function arcRivets({ x, inset }, spacing, diameter) {
  const segment = 2 * radiusAt(x) * Math.sin(angle / 2);
  const step = spacing > 0 ? spacing : 70;
  const count = Math.floor((halfSectors * segment - inset) / step + .5);
  return Array.from({ length: count }, (_, i) => {
    const distance = (i + .5) * step;
    return Array.from({ length: 32 }, (_, k) => {
      const a = k * Math.PI / 16;
      const u = x + diameter / 2 * Math.cos(a);
      const sector = (distance + diameter / 2 * Math.sin(a)) / segment;
      const j = Math.floor(sector), f = sector - j;
      const height = (1 - f) * Math.cos(j * angle) + f * Math.cos((j + 1) * angle);
      return [u, 540 - radiusAt(u) * height];
    });
  });
}

export function borderPaths(zone, { span = 700, inset = 28, portholes = true } = {}) {
  // Con inset = 0 se obtienen los contornos cerrados para el recorte SVG.
  if (zone === 'nariz') return nosePaths(inset);
  if (zone === 'orejas') return inset ? [] : [path(panel(1000, 140, 700, 800, 140, 0))];
  if (zone === 'ventanas') {
    // La mitad del puente sobre el hueco marca el retiro máximo.
    inset = Math.min(inset, 30);
    const outer = panel(2130, 400, 700, 1100, 115, inset);
    const hole = circle(2480, 590, 130 + inset);
    // Los 60 mm de franja superior sólo admiten una fila. En esa franja
    // se conserva el anillo de la ventana y se interrumpe la fila exterior.
    if (inset && portholes) {
      const halfGap = 110 + inset;
      outer.unshift([2480 + halfGap, 400 + inset]);
      outer.push([2480 - halfGap, 400 + inset]);
    }
    return [path(outer, !inset || !portholes), path(hole, true, true)];
  }
  if (zone === 'cola') return [path(panel(3230, 400, 700, 1100, 115, inset))];
  if (zone === 'alerones') {
    const slope = 300 / span;
    const leadingX = distance => 3280 + distance * slope + inset * Math.hypot(1, slope);
    return [path([
      [leadingX(inset), 1600 + inset], [3880 - inset, 1600 + inset],
      [3880 - inset, 1600 + span - inset], [leadingX(span - inset), 1600 + span - inset],
    ])];
  }
  return [];
}

export function rivetPoints(points, spacing = 70, closed = false) {
  if (points.length < 2) return points.slice();
  const first = points[0], last = points.at(-1);
  if (first[0] === last[0] && first[1] === last[1]) closed = true;
  const sections = [];
  let length = 0;
  const edges = closed ? points.length : points.length - 1;
  for (let i = 0; i < edges; i++) {
    const [x, y] = points[i];
    const [nextX, nextY] = points[(i + 1) % points.length];
    const dx = nextX - x, dy = nextY - y;
    const size = Math.hypot(dx, dy);
    if (!size) continue;
    sections.push({ x, y, dx, dy, start: length, size });
    length += size;
  }
  if (!length) return [points[0]];
  // En líneas abiertas el paso coincide con la guía 1:1. En un perímetro
  // cerrado se reparte la diferencia para evitar un salto en la unión.
  const step = spacing > 0 ? spacing : 70;
  const count = closed ? Math.max(1, Math.round(length / step)) : Math.floor(length / step);
  const start = closed ? 0 : (length - count * step) / 2;
  let segment = 0;
  return Array.from({ length: closed ? count : count + 1 }, (_, i) => {
    const distance = closed ? length * i / count : start + i * step;
    while (segment + 1 < sections.length && sections[segment + 1].start <= distance) segment++;
    const edge = sections[segment];
    const t = (distance - edge.start) / edge.size;
    return [edge.x + t * edge.dx, edge.y + t * edge.dy];
  });
}
