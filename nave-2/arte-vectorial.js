import { arcRivets, borderPaths, rivetPoints } from './remaches.js?v=N20-7';

export const zones = ['nariz', 'orejas', 'ventanas', 'cola', 'alerones'];
const round = value => Math.round(value * 10) / 10;
function path(points, closed) {
  return 'M' + points.map(([x,y]) => round(x) + ' ' + round(y)).join('L') + (closed ? 'Z' : '');
}

// Las mismas primitivas se usan para el material 3D, la mesa plana y el SVG.
function dots(points, diameter, color) {
  return { dots: points, radius: diameter / 2, color };
}
export function strokeArt(stroke, rivets) {
  const { type, points, color, width } = stroke;
  if (type === 'rivet') {
    return dots(rivetPoints(points, rivets.spacing, stroke.closed), rivets.diameter, color);
  }
  if (points.length === 1) return dots(points, width, color);
  return { d: path(points, type === 'shape'), color, width: type === 'shape' ? 0 : width };
}

export function makeArt(design, geometry, extra = null) {
  const { rivets } = design;
  const strokes = extra ? [...design.strokes, extra] : design.strokes;
  const art = {};
  for (const zone of zones) {
    const d = borderPaths(zone, { ...geometry, inset: 0 }).map(p => path(p.points, true)).join(' ');
    const elements = strokes.filter(s => s.zone === zone).map(s => strokeArt(s, rivets));
    if (rivets.edges || rivets.portholes) {
      const borders = borderPaths(zone, { ...geometry, inset: 28, portholes: rivets.portholes });
      for (const border of borders) {
        if (!(border.window ? rivets.portholes : rivets.edges)) continue;
        if (border.arc) {
          const contours = arcRivets(border.arc, rivets.spacing, rivets.diameter);
          elements.push({ d: contours.map(points => path(points, true)).join(' '), color: rivets.color });
        } else {
          const points = rivetPoints(border.points, rivets.spacing, border.closed);
          elements.push(dots(points, rivets.diameter, rivets.color));
        }
      }
    }
    art[zone] = { color: design.colors[zone], outline: d, mask: new Path2D(d), elements };
  }
  return art;
}

export function drawArt(ctx, panel) {
  ctx.fillStyle = panel.color;
  ctx.fillRect(0, 0, 4000, 2300);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const item of panel.elements) {
    ctx.fillStyle = ctx.strokeStyle = item.color;
    if (item.dots) {
      ctx.beginPath();
      for (const [x,y] of item.dots) {
        ctx.moveTo(x + item.radius, y);
        ctx.arc(x, y, item.radius, 0, Math.PI * 2);
      }
      ctx.fill();
    } else if (item.width) {
      ctx.lineWidth = item.width;
      ctx.stroke(new Path2D(item.d));
    } else ctx.fill(new Path2D(item.d));
  }
}

export function flatArt(ctx, art) {
  for (const panel of Object.values(art)) {
    ctx.save();
    ctx.clip(panel.mask, 'evenodd');
    drawArt(ctx, panel);
    ctx.restore();
    ctx.strokeStyle = '#92acb7';
    ctx.lineWidth = 4;
    ctx.stroke(panel.mask);
  }
}

function svgElement(item) {
  if (item.dots) {
    return '<g fill="' + item.color + '">' + item.dots.map(([x, y]) =>
      `<circle cx="${round(x)}" cy="${round(y)}" r="${item.radius}"/>`).join('') + '</g>';
  }
  const style = item.width ? `fill="none" stroke="${item.color}" stroke-width="${item.width}"` : `fill="${item.color}"`;
  return `<path d="${item.d}" ${style}/>`;
}
export function profileSvg(art, prefix, preview = false) {
  const viewBox = preview ? '2070 350 820 1210' : '-50 -50 4100 2400';
  const parts = preview ? ['ventanas'] : zones;
  const sections = parts.map(zone => {
    const { outline, color, elements } = art[zone];
    const id = prefix + '-' + zone;
    return `<g id="${id}">
      <clipPath id="${id}-mask"><path clip-rule="evenodd" d="${outline}"/></clipPath>
      <path fill="${color}" fill-rule="evenodd" d="${outline}"/>
      <g clip-path="url(#${id}-mask)">${elements.map(svgElement).join('')}</g>
    </g>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" class="art-preview" viewBox="${viewBox}" stroke-linecap="round" stroke-linejoin="round">
    <title>Nave 2.0 · Boceto de color</title>
    <desc>Proyección de un costado y un alerón. Reflejar en el costado opuesto. Verificar las curvas sobre el material antes de cortar.</desc>
    ${sections.join('\n')}
  </svg>`;
}

// El molde es el motivo aislado en proyección, antes de ajustarlo al volumen.
export function paperPattern(stroke) {
  const xs = stroke.points.map(p => p[0]), ys = stroke.points.map(p => p[1]);
  const x = Math.min(...xs), y = Math.min(...ys);
  const w = round(Math.max(...xs) - x), h = round(Math.max(...ys) - y);
  const sheetW = Math.max(160, Math.ceil(w + 30)), sheetH = Math.ceil(h + 55);
  const motif = path(stroke.points.map(([u,v]) => [u - x + 15, v - y + 15]), true);
  const size = [w,h].map(n => (n / 10).toLocaleString('es-CO', {maximumFractionDigits:1})).join(' × ') + ' cm';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${sheetW}mm" height="${sheetH}mm" viewBox="0 0 ${sheetW} ${sheetH}">
    <title>Nave 2.0 · Molde de prueba · ${size}</title>
    <path d="${motif}" fill="none" stroke="black" stroke-width=".4" stroke-linejoin="round"/>
    <g transform="translate(15 ${sheetH-18})" font-family="Arial,sans-serif" font-size="4">
      <path d="M0 -3V3M0 0H100M100 -3V3" stroke="black" stroke-width=".35" fill="none"/>
      <text y="-6">Control de 100 mm · Imprimir al 100 %</text>
      <text y="10">Molde plano · ${size} · Invertir para el otro lado</text>
    </g>
  </svg>`;
  return { size, svg };
}

// Quitar muestras casi colineales facilita recolocar los nodos de una línea a mano.
export function simplify(points, tolerance = 4) {
  if (points.length < 3) return points;
  const keep = new Set([0, points.length - 1]);
  const ranges = [[0, points.length - 1]];
  while (ranges.length) {
    const [a,b] = ranges.pop();
    const [x,y] = points[a];
    const dx = points[b][0] - x, dy = points[b][1] - y;
    const length2 = dx * dx + dy * dy || 1;
    let max = tolerance, far = null;
    for (let i = a + 1; i < b; i++) {
      const u = points[i][0] - x, v = points[i][1] - y;
      const t = Math.max(0, Math.min(1, (u * dx + v * dy) / length2));
      const distance = Math.hypot(u - t * dx, v - t * dy);
      if (distance > max) { max = distance; far = i; }
    }
    if (far !== null) {
      keep.add(far);
      ranges.push([a, far], [far, b]);
    }
  }
  return points.filter((_, i) => keep.has(i));
}
