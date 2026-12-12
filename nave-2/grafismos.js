// Propuestas para Contact. Cada motivo es un trazo editable y cabe en su pieza.
function shape(zone, color, points) {
  return { zone, type: 'shape', points, color, inkSlot: color, width: 18 };
}

function stripe(zone, color, width, a, b) {
  return { zone, type: 'line', points: [a, b], color, inkSlot: color, width };
}

function radial(zone, color, cx, cy, count, radius, inner = radius) {
  const points = Array.from({ length: count }, (_, i) => {
    const angle = Math.PI * 2 * i / count;
    const r = i % 2 ? inner : radius;
    return [Math.round(cx + r * Math.sin(angle)), Math.round(cy - r * Math.cos(angle))];
  });
  return shape(zone, color, points);
}

const base = { nariz: '#c74b44', orejas: '#e8e6d9', ventanas: '#e8e6d9', cola: '#e8e6d9', alerones: '#c74b44' };
const white = '#fff9eb', red = '#d9372c';
const teal = '#006d70', yellow = '#ffbf24', ink = '#19232f';

// Dos anchos de cinta bajo el ojo de buey. Se repiten a la misma
// altura en las tres piezas sin pasar por encima de las uniones.
const lineas = {
  name: 'Líneas',
  colors: { ...base },
  strokes: [
    ...[['orejas', 1000], ['ventanas', 2130], ['cola', 3230]].flatMap(([zone, x]) => [
      stripe(zone, red, 75, [x, 797], [x + 700, 797]),
      stripe(zone, red, 25, [x, 867], [x + 700, 867]),
    ]),
    // Tres cortes iguales para las marcas inclinadas de cada costado.
    ...[0, 1, 2].map(i => {
      const x = 1205 + 100 * i;
      return shape('orejas', red, [[x, 590], [x+50, 590], [x+150, 365], [x+100, 365]]);
    }),
    stripe('alerones', white, 75, [3490, 1810], [3880, 1810]),
    stripe('alerones', white, 25, [3520, 1880], [3880, 1880]),
  ],
};

const orbita = {
  name: 'Órbita',
  colors: { ...base },
  strokes: [
    radial('nariz', white, 508, 478, 8, 177, 55),
    radial('nariz', yellow, 789, 335, 8, 88, 30),
    radial('nariz', white, 758, 645, 8, 63, 22),
    stripe('orejas', teal, 80, [1000, 675], [1700, 370]),
    stripe('orejas', yellow, 35, [1000, 766], [1700, 461]),
    // Saturno se resuelve con un círculo y una sola tira.
    radial('ventanas', teal, 2480, 1095, 36, 216),
    stripe('ventanas', yellow, 70, [2195, 1219], [2765, 971]),
    radial('cola', teal, 3440, 654, 8, 159, 51),
    radial('cola', yellow, 3722, 577, 8, 99, 33),
    stripe('cola', teal, 112, [3230, 1350], [3930, 1085]),
    stripe('cola', yellow, 47, [3230, 1467], [3930, 1202]),
    radial('alerones', white, 3646, 1825, 8, 134, 45),
  ],
};

const rayo = {
  name: 'Rayo',
  colors: { ...base },
  strokes: [
    shape('nariz', yellow, [[396, 343], [784, 273], [571, 455], [862, 400],
      [343, 716], [474, 540], [187, 589]]),
    // Cintas diagonales de dos anchos. Los cristales quedan libres.
    stripe('orejas', ink, 92, [1000, 870], [1700, 375]),
    stripe('orejas', yellow, 42, [1080, 940], [1700, 501]),
    stripe('ventanas', teal, 166, [2130, 1330], [2830, 837]),
    stripe('ventanas', yellow, 72, [2130, 1495], [2830, 1002]),
    // Un único cuadrado repetido en dos filas alternadas.
    ...Array.from({ length: 6 }, (_, i) => {
      const x = 3280 + i * 100;
      const y = 554 + i % 2 * 100;
      return shape('cola', ink, [[x, y], [x + 100, y], [x + 100, y + 100], [x, y + 100]]);
    }),
    stripe('cola', teal, 110, [3230, 1320], [3930, 1090]),
    stripe('cola', yellow, 54, [3230, 1440], [3930, 1210]),
    stripe('alerones', yellow, 93, [3380, 1600], [3880, 1987]),
    stripe('alerones', ink, 39, [3580, 1600], [3880, 1832]),
  ],
};

export const looks = [lineas, orbita, rayo];
