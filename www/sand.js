// One letter made of sand. Every grain has a place in the drawing before and in the drawing after;
// the scroll position is the wind between them. No library.
'use strict';
function sand() {
  const root = document.documentElement, canvas = document.getElementById('sand');
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('This browser has no WebGL 2: the page shows its plain drawings.');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const small = Math.min(innerWidth, innerHeight) < 600;
  const COUNT = small ? 38000 : 80000;

  // ---- Drawings to points --------------------------------------------------------------------
  let seed = 7;
  const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  // Paint(c) on a box of w by h units; return COUNT points around (0,0), sorted so that near grains stay near.
  function sample(paint, w = 100, h = 100, unit = 100, turn = 0) {
    const scale = Math.min(6, 1500 / Math.max(w, h)), pad = 8;
    const box = new OffscreenCanvas(Math.ceil((w + 2 * pad) * scale), Math.ceil((h + 2 * pad) * scale));
    const c = box.getContext('2d', { willReadFrequently: true });
    c.setTransform(scale, 0, 0, scale, pad * scale, pad * scale);
    c.lineCap = c.lineJoin = 'round';
    paint(c);
    const { data, width, height } = c.getImageData(0, 0, box.width, box.height), inside = [];
    for (let i = 3, n = 0; i < data.length; i += 4, n++) if (data[i] > 127) inside.push(n);
    const points = [];
    for (let i = 0; i < COUNT; i++) {
      const n = inside[Math.floor((i + random()) / COUNT * inside.length)] ?? 0;
      const x = ((n % width) + random()) / scale - pad - w / 2, y = (Math.floor(n / width) + random()) / scale - pad - h / 2;
      points.push([x / unit, -y / unit]);
    }
    return order(points, turn);
  }

  // Order the points along a Hilbert curve, seen after a rotation by -turn. Two drawings in this order
  // exchange their grains between similar places, so the letter flows and does not explode.
  function order(points, turn) {
    const cos = Math.cos(-turn), sin = Math.sin(-turn);
    let size = 0;
    for (const [x, y] of points) size = Math.max(size, Math.abs(x), Math.abs(y));
    size *= 1.42;
    const keyed = points.map(([x, y]) => {
      let a = Math.floor(((x * cos - y * sin) / size + 1) * 511.5), b = Math.floor(((x * sin + y * cos) / size + 1) * 511.5), key = 0;
      for (let s = 512; s > 0; s >>= 1) {
        const p = (a & s) ? 1 : 0, q = (b & s) ? 1 : 0;
        key += s * s * ((3 * p) ^ q);
        if (!q) { if (p) { a = 1023 - a; b = 1023 - b; } [a, b] = [b, a]; }
      }
      return [key, x, y];
    }).sort((p, q) => p[0] - q[0]);
    const out = new Float32Array(COUNT * 2);
    keyed.forEach(([, x, y], i) => { out[2 * i] = x; out[2 * i + 1] = y; });
    return out;
  }

  // Clusters joined by thin threads, over the whole screen: a drawing of many places, not a real map.
  function field() {
    const gauss = () => Math.sqrt(-2 * Math.log(random() || 1e-9)) * Math.cos(6.2832 * random());
    const wide = Math.max(1, innerWidth / innerHeight), centres = [];
    for (let i = 0; i < 46; i++) centres.push([(random() - .5) * 2.4 * wide, (random() - .5) * 2.3, .02 + .1 * random() ** 2]);
    const points = [], low = tall();
    // The words need a quiet place: few grains stay behind them.
    const edge = 1 - 2 * wordsTop();
    const quiet = ([x, y]) => low ? smooth(edge + .18, edge - .02, y)
      : Math.max(smooth(-.74, -.86, y), smooth(.12, -.03, x / wide) * smooth(.98, .5, Math.abs(y)));
    while (points.length < COUNT) {
      const a = centres[Math.floor(random() ** 1.5 * centres.length)];
      if (random() < .3) {
        const b = centres[(centres.indexOf(a) + 1 + Math.floor(random() * 3)) % centres.length], t = random(), bend = Math.sin(t * Math.PI) * .12;
        points.push([a[0] + (b[0] - a[0]) * t + bend + gauss() * .012, a[1] + (b[1] - a[1]) * t + bend + gauss() * .012]);
      } else points.push([a[0] + gauss() * a[2], a[1] + gauss() * a[2]]);
      if (random() < quiet(points.at(-1)) - .02) points.pop();
    }
    return order(points, 0);
  }

  // The last drawing keeps some grains for the eyes.
  const EYES = Math.floor(COUNT * .035);
  function withEyes() {
    const body = sample(FORMS.both), eyes = sample(FORMS.eyes);
    for (let i = 0; i < EYES; i++) {
      const at = Math.floor(i / EYES * COUNT), from = Math.floor(random() * COUNT);
      body[2 * at] = eyes[2 * from]; body[2 * at + 1] = eyes[2 * from + 1];
    }
    return body;
  }
  const isEye = new Float32Array(COUNT);
  for (let i = 0; i < EYES; i++) isEye[Math.floor(i / EYES * COUNT)] = 1;

  // ---- The scenes ----------------------------------------------------------------------------
  const PI = Math.PI;
  // turn: the rotation that leads INTO this drawing. sizes are relative to the letter box.
  const SCENES = {
    now:    { draw: () => sample(FORMS.roman), grains: ['#f4e6cb', '#d9b683', '#fff8e8'] },
    turned: { same: true, turn: PI, grains: ['#f4e6cb', '#d9b683', '#fff8e8'] },
    sinai:  { draw: () => sample(FORMS.ox), grains: ['#0a6f70', '#0b4a4d', '#1f9a93'] },
    sea:    { draw: () => sample(FORMS.aleph, 100, 100, 100, PI / 2), turn: PI / 2, grains: ['#f6ecd6', '#ffffff', '#b9d9d6'] },
    greece: { draw: () => sample(FORMS.greek, 100, 100, 100, PI / 2), turn: PI / 2, grains: ['#160d09', '#2c1710', '#000000'] },
    rome:   { draw: () => sample(FORMS.roman), grains: ['#b8261a', '#d13a22', '#861710'] },
    vellum: { draw: () => sample(FORMS.minuscule), grains: ['#e9b949', '#fbe39a', '#b9812a'] },
    tape:   { draw: () => sample(c => { c.translate(10, 14); FORMS.tape(c); }, 128, 128, 126), grains: ['#14120c', '#2b2614', '#000000'] },
    field:  { draw: field, wide: 1, glyphs: 1, grains: ['#f4e6cb', '#35a79f', '#e58f62'] },
    ox:     { draw: withEyes, eyes: 1, grains: ['#f4e6cb', '#d9b683', '#fff8e8'] },
    name:   { draw: write, grains: ['#0a6f70', '#0b4a4d', '#1f9a93'] },
  };
  const scenes = [...document.querySelectorAll('.scene')].map(element => {
    const style = getComputedStyle(element), scene = SCENES[element.id];
    return { ...scene, element, words: element.querySelector('.words'), year: +element.dataset.year,
      ground: colour(style.getPropertyValue('--ground')), ink: style.getPropertyValue('--ink').trim(), grains: scene.grains.map(colour).flat() };
  });
  function colour(hex) {
    const n = parseInt(hex.trim().slice(1), 16);
    return [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => v / 255);
  }

  // ---- The name ------------------------------------------------------------------------------
  const input = document.getElementById('yours'), meaning = document.getElementById('meaning');
  function pictures(text) {
    return [...text.normalize('NFD').toUpperCase()].filter(c => /[A-Z ]/.test(c)).slice(0, 14)
      .map(letter => letter === ' ' ? null : { letter, form: PICTURES[FROM[letter] || letter], from: FROM[letter] });
  }
  function write() {
    const letters = pictures(input.value), shown = letters.filter(Boolean);
    const list = shown.length ? letters : [];
    // As many rows as give the largest pictures in the space for them.
    const room = placement().room;
    let best = { size: 0, columns: 1 };
    for (let columns = 1; columns <= Math.max(1, list.length); columns++) {
      const rows = Math.ceil(list.length / columns), size = Math.min(room / columns, 1 / rows, .62);
      if (size > best.size + 1e-6) best = { size, columns, rows };
    }
    const { columns, rows = 1 } = best, cell = 128;
    const points = sample(c => {
      list.forEach((item, i) => {
        if (!item) return;
        const row = Math.floor(i / columns), inRow = Math.min(columns, list.length - row * columns);
        c.save(); c.translate((columns - inRow) * cell / 2 + (i % columns) * cell + 14, row * cell + 14); item.form[0](c); c.restore();
      });
      if (!shown.length) FORMS.ox(c);
    }, columns * cell, rows * cell, cell / (best.size || .62));
    meaning.replaceChildren(...describe(shown));
    return points;
  }
  function describe(shown) {
    if (!shown.length) return [document.createTextNode(input.value.trim() ? 'This page knows only the Latin letters A to Z.' : 'Type a name.')];
    const seen = new Set(), nodes = [];
    for (const { letter, form: [, name, picture, sure], from } of shown) {
      if (seen.has(letter)) continue;
      seen.add(letter);
      const span = document.createElement('span'), strong = document.createElement('b');
      strong.textContent = letter;
      span.append(strong, ` ${sure || !name ? '' : 'perhaps '}${picture}`);
      if (from) { const note = document.createElement('i'); note.textContent = ` (from ${from})`; span.append(note); }
      if (nodes.length) nodes.push(document.createTextNode(', '));
      nodes.push(span);
    }
    nodes.push(document.createTextNode('.'));
    return nodes;
  }

  // ---- WebGL ---------------------------------------------------------------------------------
  const NOISE = `
    vec2 swirl(vec2 p, float t) {
      vec2 v = vec2(0.);
      float a = 1.;
      for (int i = 0; i < 3; i++) {
        v += a * vec2(sin(p.y * 2.1 + t + 1.7 * float(i)) + cos(p.x * 1.3 - t * .7), cos(p.x * 1.9 - t * .8) - sin(p.y * 1.1 + t * .6 + float(i)));
        p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; a *= .5;
      }
      return v;
    }`;
  const VERTEX = `#version 300 es
    precision highp float;
    layout(location=0) in vec2 a; layout(location=1) in vec2 b; layout(location=2) in vec4 r; layout(location=3) in float eye;
    uniform vec2 size, centreA, centreB, scaleA, scaleB, mouse, tilt; uniform vec4 shade;
    uniform float t, turn, time, wind, dpr, push, glyphs, eyesA, eyesB, shadow, intro; uniform vec3 colA[3], colB[3];
    out vec4 colour; flat out float letter; out float angle;
    ${NOISE}
    mat2 rot(float x) { float c = cos(x), s = sin(x); return mat2(c, s, -s, c); }
    void main() {
      // The wind takes the letter from one side: each grain has its own start.
      float from = clamp(.5 + .42 * (a.x * .8 + a.y * .35) + (r.x - .5) * .34, 0., 1.);
      float k = smoothstep(from * .52, from * .52 + .48, t);
      vec2 pa = rot(turn * k) * a, pb = rot(turn * (k - 1.)) * b;
      float air = sin(3.14159 * k);
      vec2 p = mix(centreA + pa * scaleA, centreB + pb * scaleB, k);
      float s = mix(scaleA.y, scaleB.y, k);
      vec2 blow = swirl(p / size.y * 2.6 + r.xy * .5, time * .25 + t * 3.) * (.10 + .34 * r.y * r.y) + vec2(.24 * r.z, .05);
      p += blow * air * wind * size.y * .62;
      // Some grains never settle.
      float loose = step(.962, r.w);
      vec2 dust = (fract(r.xy * 7.31 + vec2(time * .006 * (.4 + r.z), time * .003 * (r.y - .3))) * 2. - 1.) * size * .54;
      p = mix(p, dust, loose * .985);
      // Relief: the letter has a thickness and leans a little toward the pointer.
      float z = (r.z - .5) * .1 * s;
      p += tilt * z + swirl(p / size.y * 7. + r.zw * 6., time * .5) * size.y * .0011;
      // The pointer pushes the sand away.
      vec2 d = p - mouse; float reach = size.y * .13, l = length(d);
      p += d / max(l, 1.) * push * reach * (.35 + .9 * r.y) * exp(-l * l / (reach * reach));
      // At the first view the grains come in from the dark.
      p += (1. - intro) * swirl(p / size.y * 3. + r.xy, 2.) * size.y * (.2 + r.y);
      p += shadow * vec2(.011, -.014) * s;
      gl_Position = vec4(p / size * 2., 0., 1.);
      int c = r.y < .62 ? 0 : (r.y < .88 ? 1 : 2);
      vec3 from3 = colA[c], to3 = colB[c];
      vec3 rgb = mix(from3, to3, smoothstep(.3, .7, k));
      float look = eye * mix(eyesA, eyesB, k);
      rgb = mix(rgb, vec3(.21, .76, .71), look * (1. - loose));
      float isLetter = step(.93, r.z) * glyphs * (1. - loose);
      float grain = (.9 + 1.5 * r.x * r.x) * (size.y / dpr < 700. ? .82 : 1.) * dpr;
      gl_PointSize = mix(grain * (1. + look * .5), (9. + 26. * r.x * r.x * r.x) * dpr, isLetter);
      letter = isLetter > .01 ? floor(r.w / .962 * 16.) : -1.;
      angle = (r.y - .5) * .9;
      colour = vec4(rgb, mix(.93, .42, loose) * mix(1., .35 + .5 * r.x, isLetter) * intro);
      if (glyphs > 0. && isLetter < .5) colour.a *= mix(1., .62, glyphs);
      if (shadow > 0.) colour = vec4(shade.rgb, shade.a * (1. - loose) * (1. - air) * intro);
    }`;
  const FRAGMENT = `#version 300 es
    precision mediump float;
    in vec4 colour; flat in float letter; in float angle; uniform sampler2D atlas; out vec4 o;
    void main() {
      vec2 q = gl_PointCoord - .5; float a;
      if (letter < 0.) a = 1. - smoothstep(.34, .52, length(q));
      else {
        float c = cos(angle), s = sin(angle); q = mat2(c, s, -s, c) * q * 1.25;
        if (max(abs(q.x), abs(q.y)) > .5) discard;
        a = texture(atlas, (vec2(mod(letter, 4.), floor(letter / 4.)) + q + .5) / 4.).a;
      }
      a *= colour.a; if (a < .01) discard;
      o = vec4(colour.rgb * a, a);
    }`;
  // The next ground comes in as a front of sand, from the side of the letter.
  const GROUND_VERTEX = `#version 300 es
    void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`;
  const GROUND = `#version 300 es
    precision highp float;
    uniform vec2 size; uniform vec3 colA, colB; uniform float tone, time, dpr; out vec4 o;
    ${NOISE}
    float hash(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
    void main() {
      vec2 p = (gl_FragCoord.xy - size * .5) / size.y; float wide = size.x / size.y;
      vec2 bend = swirl(p * 1.5, time * .12 + tone * 2.);
      float away = .5 - (p.x / wide * .8 + p.y * .3) + bend.x * .055 + bend.y * .03;
      float front = tone * 1.9 - .45, depth = (front - away) / .16;
      float speck = hash(floor(gl_FragCoord.xy / dpr) + 7.);
      o = vec4(mix(colA, colB, step(speck, clamp(depth + .5, 0., 1.))), 1.);
    }`;
  function program(vertex, fragment) {
    const p = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return p;
  }
  const uniforms = p => Object.fromEntries(Array.from({ length: gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) }, (_, i) => {
    const { name } = gl.getActiveUniform(p, i); return [name.replace('[0]', ''), gl.getUniformLocation(p, name)];
  }));
  const grounds = program(GROUND_VERTEX, GROUND), under = uniforms(grounds), sand = program(VERTEX, FRAGMENT), at = uniforms(sand);
  const buffer = (data, use = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, use); return b; };
  const attribute = (index, b, n) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(index); gl.vertexAttribPointer(index, n, gl.FLOAT, false, 0, 0); };
  attribute(2, buffer(Float32Array.from({ length: COUNT * 4 }, random)), 4);
  attribute(3, buffer(isEye), 1);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  // The grains of the field: the descendants of the ox, in the fonts of the visitor.
  function atlas() {
    const box = new OffscreenCanvas(512, 512), c = box.getContext('2d');
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    [...'AאاАaΑAαאAаاaAאα'].forEach((letter, i) => {
      c.font = `${i % 3 ? 600 : 800} 84px "Frank Ruhl Libre", Georgia, serif`;
      c.fillText(letter, 64 + i % 4 * 128, 70 + Math.floor(i / 4) * 128);
    });
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, box);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  }

  // ---- Layout and drawing --------------------------------------------------------------------
  let width = root.clientWidth, height = innerHeight, dpr = 1, anchors = [];
  const tall = () => width <= height || width <= 760;
  const wordsTop = () => height <= 740 ? .4 : .49;  // The same numbers as in style.css.
  // Where the letter stands, in CSS pixels from the middle of the screen, y up.
  function placement() {
    if (tall()) {
      const top = wordsTop(), size = Math.min(width * .74, height * (top - .1));
      return { x: 0, y: height * (.5 - (top + .035) / 2), size, room: width * .9 / size };
    }
    const size = Math.min(height * .68, width * .4);
    return { x: width * .215, y: height * .035, size, room: width * .5 / size };
  }
  // A drawing is made when it is needed, or before that in a quiet moment.
  function make(scene) {
    if (scene.buffer) return;
    if (scene.same) {
      // The letter turned over: the same points on the way in, points of their own on the way out.
      const before = scenes[scenes.indexOf(scene) - 1].points;
      scene.points = before; scene.buffer = buffer(before); scene.onward = buffer(before.map(v => -v));
    } else scene.buffer = buffer(scene.points = scene.draw());
  }
  function makeNext() {
    const scene = scenes.find(s => !s.buffer);
    if (scene) { make(scene); setTimeout(makeNext, 60); }
  }

  function measure() {
    width = root.clientWidth; height = innerHeight;
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    anchors = scenes.map(({ element }) => element.offsetTop + Math.max(0, element.offsetHeight - height) / 2);
    anchors[0] = 0;
  }
  function position(y) {
    let i = 0;
    while (i < anchors.length - 2 && y >= anchors[i + 1]) i++;
    return i + Math.min(1, Math.max(0, (y - anchors[i]) / (anchors[i + 1] - anchors[i])));
  }

  const yearText = document.getElementById('year'), years = document.getElementById('years'), ruler = document.getElementById('ruler');
  const FIRST = -1850, LAST = 2026, along = year => (year - FIRST) / (LAST - FIRST);
  const names = { '-1850': 'sinai', '-1000': 'sea', '-740': 'greece', 113: 'rome', 781: 'vellum', 1963: 'tape', 2026: 'field' };
  for (const [year, id] of Object.entries(names).sort((a, b) => a[0] - b[0])) {
    const item = document.createElement('li'), link = document.createElement('a');
    link.href = '#' + id; link.title = label(+year); link.setAttribute('aria-label', label(+year));
    link.addEventListener('click', event => {
      event.preventDefault();
      scrollTo({ top: anchors[scenes.findIndex(s => s.element.id === id)], behavior: still.matches ? 'auto' : 'smooth' });
    });
    item.style.left = along(+year) * 100 + '%'; item.append(link); ruler.append(item);
  }
  function label(year) { year = Math.round(year); return year <= 0 ? `${1 - Math.min(year, 0) - (year < 0 ? 1 : 0)} BCE` : `${year} CE`; }

  const mouse = { x: 1e5, y: 1e5, push: 0, want: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    if (mouse.want === 0) { mouse.x = e.clientX - width / 2; mouse.y = height / 2 - e.clientY; }
    mouse.want = 1; mouse.cx = e.clientX - width / 2; mouse.cy = height / 2 - e.clientY;
  }, { passive: true });
  document.addEventListener('pointerleave', () => { mouse.want = 0; });

  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  let shown = -1, started = performance.now(), swap = null, last = 0;

  function frame(now) {
    const y = scrollY, exact = position(y);
    // The sand follows the hand with a little weight.
    const step = Math.min(.1, (now - last) / 1000); last = now;
    if (shown < 0 || still.matches) shown = exact; else shown += (exact - shown) * (1 - Math.exp(-step * 9));
    if (Math.abs(exact - shown) < 1e-4) shown = exact;
    draw(now, y);
    requestAnimationFrame(frame);
  }

  function draw(now, y) {
    let i = Math.min(scenes.length - 2, Math.floor(shown)), part = shown - i;
    const a = scenes[i], b = scenes[i + 1];
    make(a); make(b);
    let t = still.matches ? +(part > .5) : smooth(.27, .73, part);
    const tone = smooth(.34, .66, part), ground = mix(a.ground, b.ground, tone), time = still.matches ? 0 : (now - started) / 1000;

    scenes.forEach((scene, n) => {
      const seen = 1 - smooth(.2, .36, Math.abs(shown - n));
      const value = seen.toFixed(3);
      if (scene.opacity !== value) {
        scene.opacity = value; scene.words.style.opacity = value;
        scene.words.style.visibility = seen < .01 ? 'hidden' : 'visible';
      }
    });
    const year = a.year + (b.year - a.year) * smooth(.3, .7, part), place = along(year);
    yearText.textContent = label(year);
    yearText.style.transform = `translateX(${place * (years.clientWidth - yearText.offsetWidth)}px)`;
    // The new ground is at the year when its front is there (the same line as in GROUND).
    years.style.setProperty('--now-ink', tone * 1.9 - .45 < 1.04 - place * .8 ? a.ink : b.ink);
    years.classList.toggle('away', shown > scenes.length - 1.5 || y > anchors.at(-1) + 40);
    if (y > anchors.at(-1) + height * 1.7) return;  // The footer covers the canvas.

    mouse.push += (mouse.want * (still.matches ? 0 : 1) - mouse.push) * .08;
    if (mouse.cx !== undefined) { mouse.x += (mouse.cx - mouse.x) * .16; mouse.y += (mouse.cy - mouse.y) * .16; }
    mouse.tx += (((mouse.cx ?? 0) / width) * mouse.want * 1.6 - mouse.tx) * .05; mouse.ty += (((mouse.cy ?? 0) / height) * mouse.want * 1.6 - mouse.ty) * .05;

    // While a new name forms, the wind blows inside the last scene.
    let first = a.onward || a.buffer, second = b.buffer, blow = 1;
    const spot = placement(), base = [spot.x * dpr, spot.y * dpr], unit = [spot.size * dpr, spot.size * dpr], whole = [height * dpr / 2, height * dpr / 2];
    let from = a, to = b;
    if (swap && part > .73 && i === scenes.length - 2) {
      const k = Math.min(1, (now - swap.start) / (still.matches ? 1 : 1500));
      first = swap.old; second = b.buffer; t = k; from = to = b; blow = .55;
      if (k >= 1) swap = null;
    }
    attribute(0, first, 2); attribute(1, second, 2);
    const w = canvas.width, h = canvas.height;
    gl.useProgram(grounds);
    gl.uniform2f(under.size, w, h); gl.uniform3fv(under.colA, a.ground); gl.uniform3fv(under.colB, b.ground);
    gl.uniform1f(under.tone, tone); gl.uniform1f(under.time, time % 5000); gl.uniform1f(under.dpr, dpr);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.useProgram(sand);
    gl.uniform2f(at.size, w, h);
    gl.uniform2fv(at.centreA, from.wide ? [0, 0] : base); gl.uniform2fv(at.centreB, to.wide ? [0, 0] : base);
    gl.uniform2fv(at.scaleA, from.wide ? whole : unit); gl.uniform2fv(at.scaleB, to.wide ? whole : unit);
    gl.uniform2f(at.mouse, mouse.x * dpr, mouse.y * dpr); gl.uniform2f(at.tilt, mouse.tx, mouse.ty);
    gl.uniform1f(at.t, t); gl.uniform1f(at.turn, to === from ? 0 : (b.turn || 0)); gl.uniform1f(at.time, time % 5000);
    gl.uniform1f(at.wind, b.same ? .16 : blow); gl.uniform1f(at.dpr, dpr); gl.uniform1f(at.push, mouse.push);
    gl.uniform1f(at.glyphs, from === to ? 0 : a.glyphs ? 1 - smooth(.25, .6, part) : b.glyphs ? smooth(.4, .75, part) : 0);
    gl.uniform1f(at.eyesA, from.eyes ? 1 : 0); gl.uniform1f(at.eyesB, to.eyes ? 1 : 0);
    gl.uniform1f(at.intro, still.matches ? 1 : smooth(0, 2.2, time));
    gl.uniform3fv(at.colA, from.grains); gl.uniform3fv(at.colB, to.grains);
    // On a light ground the letter throws a shadow.
    const light = ground[0] * .3 + ground[1] * .6 + ground[2] * .1;
    if (light > .3) {
      gl.uniform1f(at.shadow, 1); gl.uniform4f(at.shade, ground[0] * .35, ground[1] * .3, ground[2] * .3, .34 * smooth(.3, .6, light));
      gl.drawArrays(gl.POINTS, 0, COUNT);
    }
    gl.uniform1f(at.shadow, 0);
    gl.drawArrays(gl.POINTS, 0, COUNT);
  }

  // ---- Start ---------------------------------------------------------------------------------
  let waiting;
  function rewrite() {
    const scene = scenes.at(-1);
    make(scene);
    swap = { old: scene.buffer, start: performance.now() };
    scene.buffer = buffer(write());
  }
  // The field has the shape of the screen.
  function reshape() {
    const scene = scenes.find(s => s.glyphs);
    scene.buffer = null; make(scene); rewrite();
  }
  input.addEventListener('input', () => { clearTimeout(waiting); waiting = setTimeout(rewrite, 260); });
  document.getElementById('writer').addEventListener('submit', e => { e.preventDefault(); input.blur(); });
  measure();
  make(scenes[0]); make(scenes[1]);
  setTimeout(makeNext, 900);
  let resize;
  addEventListener('resize', () => {
    const before = width;
    measure();
    if (width !== before) { clearTimeout(resize); resize = setTimeout(reshape, 300); }
  });
  canvas.addEventListener('webglcontextlost', plain);
  atlas();
  document.fonts.load('800 84px "Frank Ruhl Libre"', 'Aא').then(atlas, () => {});
  requestAnimationFrame(frame);
}

// Without WebGL each scene gets its drawing in plain ink.
function plain() {
  document.documentElement.classList.remove('live');
  for (const element of document.querySelectorAll('.scene')) {
    const form = { now: 'roman', turned: 'both', sinai: 'ox', sea: 'aleph', greece: 'greek', rome: 'roman', vellum: 'minuscule', ox: 'both' }[element.id];
    if (!form) continue;
    const picture = document.createElement('canvas'), c = picture.getContext('2d');
    picture.width = picture.height = 920; picture.className = 'plain'; picture.setAttribute('aria-hidden', 'true');
    c.setTransform(8, 0, 0, 8, 60, 60); c.lineCap = c.lineJoin = 'round';
    c.fillStyle = c.strokeStyle = getComputedStyle(element).color;
    FORMS[form](c); element.append(picture);
  }
}

// First the words, then the sand.
requestAnimationFrame(() => setTimeout(() => {
  try { sand(); } catch (error) { console.warn(error); plain(); }
}));
