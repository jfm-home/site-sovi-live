// The drawings. Each one paints itself on a canvas context in a box of 100 by 100.
// They are drawn by hand after published signs; none is a tracing of an inscription.
'use strict';

const stroke = (width, ...paths) => c => {
  c.lineWidth = width;
  for (const d of paths) c.stroke(new Path2D(d));
};
const fill = (...paths) => c => { for (const d of paths) c.fill(new Path2D(d)); };
const dot = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const all = (...parts) => c => { for (const part of parts) part(c); };

const FORMS = {
  // A Roman capital: thin left leg, thick right leg, small flared feet.
  roman: fill(
    'M47 5 L55 5 L88 90 C89 92.5 91 94 96 94.4 L96 96 L63 96 L63 94.4 C69 94 71 92.6 70 90 L46 24 L22.4 86 C20.4 91.6 22 94 29 94.4 L29 96 L4 96 L4 94.4 C10 94 13.4 91.4 16 85 Z',
    'M27 61 L64 61 L66 67 L25 67 Z'),
  // The ox of the first alphabet: two horns, a brow, a long muzzle, eyes and ears.
  ox: all(
    stroke(7.5, 'M10 6 C6 26 18 39 34 40 L66 40 C82 39 94 26 90 6',
      'M31 40 C30 58 38 74 42 88 C44 95 56 95 58 88 C62 74 70 58 69 40'),
    stroke(5.5, 'M27 45 C20 45 14 49 11 55', 'M73 45 C80 45 86 49 89 55'),
    fill(dot(42, 54, 3.7), dot(58, 54, 3.7))),
  // Phoenician: the same three strokes, lying on their side.
  aleph: stroke(8.5, 'M88 14 L12 47 L90 82', 'M61 4 L55 97'),
  greek: stroke(9, 'M15 95 L49 6 L87 95', 'M25 66 L77 60'),
  // The Carolingian a: two pen strokes and a bowl.
  minuscule: fill(
    'M25 30 C33 14 49 8 61 13 C73 18 75 30 75 42 L75 78 C75 86 80 88 90 83 L91 86 C82 95 63 99 60 82 C50 96 33 99 22 91 C10 82 12 62 28 54 C38 49 50 48 60 47 L60 41 C60 26 55 20 46 21 C38 22 33 27 30 35 Z M60 53 C46 54 36 57 32 66 C28 77 34 86 44 85 C52 84 58 79 60 74 Z'),
  // One character is a row across the tape. 1000001: a hole for 1, a ring where 0 leaves the paper whole,
  // and the small holes that feed the tape, between the fourth bit and the fifth.
  tape: c => {
    [6, 20.5, 35, 49.5, 73.5, 88, 102.5].forEach((x, i) => {
      if (i === 0 || i === 6) return c.fill(new Path2D(dot(x, 50, 6.4)));
      c.lineWidth = 1.3; c.stroke(new Path2D(dot(x, 50, 5.6)));
    });
    for (let y = -10; y <= 110; y += 15) c.fill(new Path2D(dot(61.5, y, 2.4)));
    c.lineWidth = 1.5;
    c.stroke(new Path2D('M-6 -14 L-6 114 M114.5 -14 L114.5 114'));
  },
  // The end: the Roman capital upside down, with the eyes and ears of the ox.
  both: c => {
    c.save(); c.translate(100, 101); c.rotate(Math.PI); FORMS.roman(c); c.restore();
    all(stroke(4.6, 'M24 44 C16 43 9 47 5 54', 'M76 44 C84 43 91 47 95 54'))(c);
  },
  eyes: fill(dot(50.2, 48, 3.3), dot(60.6, 48, 3.3)),
};

// The pictures behind the Latin letters: [drawing, old name, picture, sure].
const W = 9;
const PICTURES = {
  A: [FORMS.ox, 'ʾalp', 'ox', true],
  B: [stroke(W, 'M34 82 L14 82 L14 18 L86 18 L86 82 L58 82', 'M58 82 L58 52'), 'bayt', 'house', true],
  C: [stroke(W, 'M22 92 C26 60 34 34 46 14 C58 22 72 34 88 44'), 'gaml', 'throwing stick', false],
  D: [stroke(W, 'M24 8 L24 94', 'M24 18 L80 18 L80 84 L24 84', 'M24 51 L80 51'), 'dalt', 'door', false],
  E: [all(stroke(W, 'M50 38 L50 66 L28 94 M50 66 L72 94', 'M16 14 L20 44 L80 44 L84 14'), fill(dot(50, 18, 12))), 'hē', 'someone calling out', true],
  F: [stroke(W, 'M50 96 L50 44', dot(50, 26, 17)), 'waw', 'hook', true],
  H: [stroke(W, 'M26 8 L26 92', 'M74 8 L74 92', 'M26 24 L74 24', 'M26 50 L74 50', 'M26 76 L74 76'), 'ḥēt', 'fence', false],
  I: [stroke(W, 'M10 92 L22 58 L60 58', 'M60 58 L88 34', 'M60 58 L94 54', 'M60 58 L90 76', 'M60 58 L66 30'), 'yad', 'arm and hand', true],
  K: [stroke(W, 'M50 94 L50 60', 'M50 62 L16 28', 'M50 62 L37 10', 'M50 62 L63 10', 'M50 62 L84 28'), 'kapp', 'palm of the hand', true],
  L: [stroke(W, 'M36 94 L36 36 C36 4 80 4 78 34 C77 54 54 54 56 38'), 'lamd', 'ox goad', false],
  M: [stroke(W, 'M4 60 L19 36 L35 64 L50 36 L65 64 L81 36 L96 60'), 'mēm', 'water', true],
  N: [all(stroke(W, 'M12 30 C30 6 48 22 42 46 C36 74 58 86 70 66 C78 52 90 58 90 80'), fill(dot(14, 30, 8))), 'naḥaš', 'snake', true],
  O: [all(stroke(W, 'M6 50 C26 18 74 18 94 50 C74 82 26 82 6 50 Z'), fill(dot(50, 50, 11))), 'ʿayn', 'eye', true],
  P: [stroke(W, 'M6 50 C24 22 40 26 50 34 C60 26 76 22 94 50 C76 80 24 80 6 50 Z', 'M20 50 C38 56 62 56 80 50'), 'pē', 'mouth', false],
  Q: [stroke(W, 'M50 96 L50 8', dot(50, 34, 22)), 'qōp', 'cord on a stick', false],
  R: [all(stroke(W, 'M36 94 L36 74 C14 62 14 14 50 10 C74 8 82 28 76 40 L88 56 L75 58 C76 72 68 76 58 74 L58 94'), fill(dot(60, 36, 5))), 'raʾš', 'head', true],
  S: [stroke(W, 'M8 30 C12 74 40 76 50 42 C60 76 88 74 92 30'), 'šin', 'bow, or teeth', false],
  T: [stroke(W, 'M50 10 L50 90', 'M12 50 L88 50'), 'taw', 'mark', true],
  X: [stroke(W, 'M16 12 L84 88', 'M84 12 L16 88'), '', 'a Greek addition, no picture known', false],
  Z: [stroke(W, 'M14 34 L86 34', 'M14 66 L86 66'), 'zayin', 'weapon', false],
};
// Letters that split off later, long after the pictures.
const FROM = { G: 'C', J: 'I', U: 'F', V: 'F', W: 'F', Y: 'F' };
