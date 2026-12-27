// Dimensions in metres. The aisle runs along +Z, with the windows to the east.

const black = 0x18191a,
  iron = 0x343437,
  chrome = 0xafaaa1,
  brass = 0xb58b53;
const oak = 0xae7951,
  espresso = 0x553326,
  stone = 0xbaa99b,
  leather = 0x251f1c;
const tube = 0xffe2ad,
  lime = 0xc0fa49;
const WOOD = 1,
  RUBBER = 2,
  PLASTER = 3,
  LIGHT = 4,
  STEEL = 5,
  GARDEN = 6,
  PLANKS = 7;
export const signs = [
  'R I T M A',
  'S T U D I O',
  '01',
  '02',
  '03',
  '04',
  'RITMA   /   STRENGTH',
  'RITMA   /   REFORMER',
  'RITMA',
  'RECEPTION',
];
// Shared deterministic layout for the offline ray tracer and the WebGL mesh.
// Leave a one texel gutter on each side for bilinear filtering.
function lightLayout(faces, count) {
  const coordinates = new Uint16Array(count * 2);
  let x = 0,
    y = 0,
    row = 0;
  faces.sort((a, b) => b.h - a.h);
  for (const face of faces) {
    const { start, w, h } = face;
    if (x + w + 2 > 2048) {
      x = 0;
      y += row;
      row = 0;
    }
    if (y + h + 2 > 2048) break;
    face.x = x + 1;
    face.y = y + 1;
    const l = x + 1.5,
      r = l + w - 1,
      b = y + 1.5,
      t = b + h - 1;
    coordinates.set(
      [l, b, r, b, r, t, l, b, r, t, l, t].map((v) => v * 2),
      start * 2,
    );
    x += w + 2;
    row = Math.max(row, h + 2);
  }
  return coordinates;
}

export function buildClub() {
  const faces = [];
  // Stream directly into a typed buffer. Keep ranges for rooms that
  // are behind the camera or fully hidden by the closed studio doors.
  let vertices = new Float32Array(13 * 228000),
    cursor = 0;
  const ranges = [];
  function section(end, studio = false, bounds = null) {
    const first = ranges.length ? ranges[ranges.length - 1].limit : 0;
    ranges.push({ first, limit: cursor / 13, end, studio, bounds });
  }
  let slide = 0;
  function vertex(p, n, color, mat, u, v) {
    if (cursor === vertices.length) {
      const larger = new Float32Array(cursor * 2);
      larger.set(vertices);
      vertices = larger;
    }
    vertices[cursor++] = p[0];
    vertices[cursor++] = p[1];
    vertices[cursor++] = p[2];
    vertices[cursor++] = n[0];
    vertices[cursor++] = n[1];
    vertices[cursor++] = n[2];
    vertices[cursor++] = (color >> 16) / 255;
    vertices[cursor++] = ((color >> 8) & 255) / 255;
    vertices[cursor++] = (color & 255) / 255;
    vertices[cursor++] = mat;
    vertices[cursor++] = u;
    vertices[cursor++] = v;
    vertices[cursor++] = slide;
  }
  function quad(a, b, c, d, n, color, mat) {
    if (!slide && mat < 8 && mat !== LIGHT && mat !== GARDEN && (n.includes(1) || n.includes(-1))) {
      const w = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const h = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]);
      const outside =
        (n[1] < 0 && a[1] <= 0) ||
        (n[1] > 0 && a[1] > 4.2) ||
        (n[0] < 0 && a[0] <= -5.01) ||
        (n[2] > 0 && a[2] > 27.55);
      if (!outside && w * h > 0.006 && Math.min(w, h) > 0.021) {
        const density = n[1] > 0 && a[1] === 0 ? 52 : w * h > 24 ? 20 : 26;
        faces.push({ start: cursor / 13, w: Math.ceil(w * density) + 1, h: Math.ceil(h * density) + 1 });
      }
    }
    vertex(a, n, color, mat, 0, 1);
    vertex(b, n, color, mat, 1, 1);
    vertex(c, n, color, mat, 1, 0);
    vertex(a, n, color, mat, 0, 1);
    vertex(c, n, color, mat, 1, 0);
    vertex(d, n, color, mat, 0, 0);
  }
  function box(x, y, z, w, h, d, color, mat = 0) {
    const l = x - w / 2,
      r = x + w / 2,
      b = y - h / 2,
      t = y + h / 2,
      f = z - d / 2,
      k = z + d / 2;
    quad([l, b, f], [r, b, f], [r, t, f], [l, t, f], [0, 0, -1], color, mat);
    quad([r, b, k], [l, b, k], [l, t, k], [r, t, k], [0, 0, 1], color, mat);
    quad([l, b, k], [l, b, f], [l, t, f], [l, t, k], [-1, 0, 0], color, mat);
    quad([r, b, f], [r, b, k], [r, t, k], [r, t, f], [1, 0, 0], color, mat);
    quad([l, t, f], [r, t, f], [r, t, k], [l, t, k], [0, 1, 0], color, mat);
    quad([l, b, k], [r, b, k], [r, b, f], [l, b, f], [0, -1, 0], color, mat);
  }
  function label(id, x, y, z, w, h, color = tube) {
    const l = x - w / 2,
      r = x + w / 2,
      b = y - h / 2,
      t = y + h / 2;
    quad([l, b, z], [r, b, z], [r, t, z], [l, t, z], [0, 0, -1], color, 10 + id);
  }
  // Oriented cylinder between arbitrary points for bars, collars and cable runs.
  function rod(a, b, r, color, mat = 0, count = 12) {
    const norm = (p) => {
      const len = Math.hypot(...p);
      return p.map((x) => x / len);
    };
    const cross = ([x, y, z], [u, v, w]) => [y * w - z * v, z * u - x * w, x * v - y * u];
    const dir = norm(b.map((p, i) => p - a[i]));
    const u = norm(cross(dir, Math.abs(dir[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])),
      v = cross(dir, u);
    const neg = dir.map((x) => -x);
    let last;
    for (let i = 0; i <= count; i++) {
      const angle = (i * 2 * Math.PI) / count;
      const normal = u.map((x, j) => Math.cos(angle) * x + Math.sin(angle) * v[j]);
      const point = (p) => p.map((x, j) => x + normal[j] * r);
      const p = point(a),
        q = point(b);
      if (last) {
        const add = (p, n) => vertex(p, n, color, mat, 0, 0);
        add(last.p, last.normal);
        add(p, normal);
        add(q, normal);
        add(last.p, last.normal);
        add(q, normal);
        add(last.q, last.normal);
        add(a, neg);
        add(last.p, neg);
        add(p, neg);
        add(b, dir);
        add(q, dir);
        add(last.q, dir);
      }
      last = { p, q, normal };
    }
  }
  function plate(x, y, z, r, w) {
    // Each bumper uses one rubber body with a printed, recessed face.
    rod([x - w / 2, y, z], [x + w / 2, y, z], r, black, 0, 32);
    const a = x - w / 2 - 0.001;
    quad(
      [a, y - r, z - r],
      [a, y - r, z + r],
      [a, y + r, z + r],
      [a, y + r, z - r],
      [-1, 0, 0],
      black,
      r > 0.21 ? 30 : r > 0.18 ? 31 : 32,
    );
  }
  function squatRack(x, z, index) {
    for (const side of [-1, 1]) {
      const a = x + side * 0.61;
      box(a, 0.053, z, 0.11, 0.105, 1.88, black);
      box(a, 2.38, z, 0.085, 0.095, 1.55, iron, STEEL);
      for (const end of [-1, 1]) {
        const k = z + end * 0.72;
        box(a, 1.22, k, 0.086, 2.4, 0.086, iron, STEEL);
        box(a, 0.09, k, 0.148, 0.18, 0.156, black);
        for (let i = 0; i < 23; i++) {
          const h = 0.53 + i * 0.077;
          quad(
            [a - 0.014, h - 0.014, k - 0.044],
            [a + 0.014, h - 0.014, k - 0.044],
            [a + 0.014, h + 0.014, k - 0.044],
            [a - 0.014, h + 0.014, k - 0.044],
            [0, 0, -1],
            black,
            8,
          );
          quad(
            [a - 0.044, h - 0.014, k - 0.014],
            [a - 0.044, h - 0.014, k + 0.014],
            [a - 0.044, h + 0.014, k + 0.014],
            [a - 0.044, h + 0.014, k - 0.014],
            [-1, 0, 0],
            black,
            8,
          );
        }
        for (const y of [0.18, 2.34]) box(a, y, k - 0.048, 0.024, 0.024, 0.012, chrome, STEEL);
      }
      for (let j = 0; j < 3; j++) {
        const y = 0.4 + 0.52 * j;
        rod([a, y, z + 0.72], [a + side * 0.34, y, z + 0.72], 0.025, chrome, STEEL);
        for (let i = 0; i < 2; i++)
          plate(a + side * (0.104 + i * 0.077), y, z + 0.72, 0.218 - j * 0.029, 0.065);
      }
      const end = x + side * 0.94;
      rod([end - 0.026, 1.46, z - 0.821], [end + 0.026, 1.46, z - 0.821], 0.049, brass, STEEL, 18);
      box(end, 1.508, z - 0.845, 0.042, 0.034, 0.09, black);
      box(a, 1.427, z - 0.88, 0.09, 0.105, 0.026, iron, STEEL);
      box(a, 0.777, z, 0.064, 0.075, 1.42, iron, STEEL);
      box(a, 0.82, z, 0.056, 0.014, 1.34, leather);
      box(a, 1.38, z - 0.8, 0.096, 0.09, 0.18, black);
      for (let j = 0; j < 2; j++) plate(x + side * (0.745 + j * 0.08), 1.46, z - 0.821, 0.225, 0.068);
      rod([x + side * 0.68, 1.46, z - 0.821], [x + side * 1.1, 1.46, z - 0.821], 0.025, chrome, STEEL);
    }
    rod([x - 0.66, 2.39, z - 0.73], [x + 0.66, 2.39, z - 0.73], 0.023, black);
    rod([x - 1.06, 1.46, z - 0.821], [x + 1.06, 1.46, z - 0.821], 0.016, chrome, STEEL);
    box(x, 2.3, z + 0.72, 1.3, 0.2, 0.09, iron);
    label(8, x, 2.3, z + 0.672, 0.52, 0.14);
    box(x, 2.38, z - 0.72, 0.32, 0.158, 0.06, iron);
    label(2 + index, x, 2.38, z - 0.765, 0.16, 0.115, lime);
    for (const foot of [-0.94, -0.05]) {
      box(x, 0.053, z + foot, 0.6, 0.088, 0.094, iron);
      box(x, 0.24, z + foot, 0.08, 0.36, 0.08, black);
    }
    for (const s of [-1, 1]) {
      box(x + s * 0.16, 0.506, z - 0.27, 0.006, 0.006, 0.88, brass);
      box(x + s * 0.16, 0.506, z - 0.98, 0.006, 0.006, 0.397, brass);
      for (const dz of [-0.94, -0.05]) box(x + s * 0.28, 0.039, z + dz, 0.09, 0.076, 0.124, black);
    }
    box(x, 0.423, z - 0.5, 0.36, 0.075, 1.39, black);
    box(x, 0.48, z - 0.27, 0.34, 0.088, 0.9, leather);
    box(x, 0.48, z - 0.98, 0.34, 0.088, 0.42, leather);
  }
  function reformer(x, z) {
    for (const s of [-1, 1]) {
      const a = x + s * 0.37;
      box(a, 0.32, z, 0.084, 0.177, 2.36, oak, WOOD);
      box(a, 0.413, z, 0.035, 0.018, 2.27, chrome, STEEL);
      for (const end of [-1, 1]) {
        box(a, 0.175, z + end * 1.08, 0.084, 0.35, 0.094, espresso, WOOD);
        box(x, 0.32, z + end * 1.14, 0.71, 0.17, 0.08, oak, WOOD);
        box(x, 0.32, z + end * 1.184, 0.26, 0.088, 0.01, iron);
      }
      rod([a - 0.035, 0.37, z - 0.88], [a + 0.035, 0.37, z - 0.88], 0.052, brass, STEEL);
      rod([a - 0.028, 0.72, z + 1.08], [a + 0.028, 0.72, z + 1.08], 0.049, chrome, STEEL);
      box(x + s * 0.324, 0.469, z + 0.11, 0.009, 0.006, 1.08, brass);
      rod([a, 0.36, z - 0.88], [a, 0.78, z - 1.05], 0.02, chrome, STEEL);
      rod([a, 0.36, z + 1.08], [a, 0.72, z + 1.08], 0.025, black);
      rod([a, 0.72, z + 1.08], [x + s * 0.28, 0.5, z + 0.56], 0.008, iron);
      box(x + s * 0.23, 0.55, z + 0.58, 0.091, 0.17, 0.21, leather);
    }
    label(8, x, 0.32, z - 1.192, 0.203, 0.053);
    rod([x - 0.39, 0.79, z - 1.05], [x + 0.39, 0.79, z - 1.05], 0.041, leather);
    box(x, 0.435, z + 0.11, 0.63, 0.09, 1.1, leather);
    box(x, 0.452, z + 0.81, 0.28, 0.075, 0.3, leather);
    for (let j = -2; j <= 2; j++)
      box(
        x + j * 0.091,
        0.33,
        z - 0.98,
        0.036,
        0.042,
        0.1,
        [0x5e8491, 0x97351f, brass, 0x97351f, 0x5e8491][j + 2],
      );
    for (let j = -2; j <= 2; j++)
      rod([x + j * 0.091, 0.33, z - 1.07], [x + j * 0.091, 0.33, z - 0.42], 0.016, chrome, STEEL);
  }
  function plant(x, z, scale = 1) {
    rod([x, 0, z], [x, 0.64 * scale, z], 0.27 * scale, 0x383732, 0, 28);
    rod([x, 0.603 * scale, z], [x, 0.625 * scale, z], 0.277 * scale, brass, STEEL, 28);
    rod([x, 0.64 * scale, z], [x, 0.648 * scale, z], 0.245 * scale, 0x140d0a, 0, 24);
    // Split each frond at the midrib so the two halves catch light
    // at different angles. Vary the silhouette between planters.
    for (let i = 0; i < 23; i++) {
      const t = i * 2.4 + x * 3.8 + z,
        cos = Math.cos(t),
        sin = Math.sin(t);
      const reach = 0.24 + 0.51 * (i / 23) + 0.066 * Math.sin(37 * i);
      const height = 2.27 - 0.93 * (i / 23) + 0.15 * Math.cos(i * 5);
      const tip = 0.115 + 0.26 * (i / 23);
      const leaf = (u, side) => {
        const along = reach * (0.32 + 0.76 * u);
        const across = side * (0.054 + 0.05 * Math.abs(cos)) * Math.sin(Math.PI * u) ** 0.72;
        return [
          x + scale * (cos * along + sin * across),
          scale *
            (height - 0.64 * (1 - u) ** 2 - u ** 4 * tip + across * sin * 0.47 - Math.abs(across) * 0.41),
          z + scale * (sin * along - cos * across),
        ];
      };
      rod([x, 0.57 * scale, z], leaf(0, 0), 0.006, 0x485327, 0, 5);
      for (const side of [-1, 1]) {
        const tint = cos > 0.25 ? 0x687234 : 0x354721;
        for (let j = 0; j < 10; j++) {
          const u = j / 10,
            v = (j + 1) / 10;
          const normal = (u) => [
            cos * (u - 0.65) + side * sin * 0.34,
            0.47,
            sin * (u - 0.65) - side * cos * 0.34,
          ];
          const emit = (a, b) => vertex(leaf(a, b * side), normal(a), tint, 40, a, b);
          emit(u, 0);
          emit(u, 1);
          emit(v, 1);
          emit(u, 0);
          emit(v, 1);
          emit(v, 0);
        }
      }
    }
  }
  // Rubber training lane, oak studio floor, tall east-facing atrium.
  box(0, -0.06, -3, 11, 0.12, 6, 0x625752, PLASTER);
  box(0, -0.06, 8, 11, 0.12, 16, 0x49494b, RUBBER);
  box(0, -0.06, 22, 11, 0.12, 12, oak, PLANKS);
  section(Infinity);
  box(0, 4.32, 11, 11, 0.2, 34, iron);
  box(-5.15, 2.1, 12, 0.3, 4.3, 32, stone, PLASTER);
  for (let i = 0; i < 21; i++) {
    const z = -3 + i * 1.5;
    box(5, 2.13, z, 0.14, 4.26, 0.085, iron, STEEL);
    if (i % 2 === 0) {
      box(0, 4.115, z, 10.2, 0.23, 0.143, black);
      for (const s of [-1, 1]) {
        box(s * 1.08, 3.98, z, 0.065, 0.08, 2.98, iron);
        box(s * 1.08, 3.93, z, 0.043, 0.025, 2.93, tube, LIGHT);
      }
    }
  }
  for (const side of [-1, 1]) {
    for (let j = 0; j < 10; j++) box(side * (1.42 + j * 0.118), 4.01, 12, 0.074, 0.083, 31.9, espresso, WOOD);
    for (let j = 0; j < 10; j++) {
      const x = 3.55 * side,
        z = 1.5 + j * 2.8;
      rod([x, 3.82, z], [x, 4.21, z], 0.115, black);
      rod([x, 3.815, z], [x, 3.83, z], 0.085, tube, LIGHT);
    }
  }
  for (const y of [0.12, 1, 3.38, 4.12]) box(5, y, 12, 0.14, 0.076, 32, iron);
  box(5, 0.15, 12, 0.29, 0.3, 32, iron);
  for (let j = 0; j < 4; j++) {
    const z = j * 19 - 12;
    quad([10, -3, z], [10, -3, z + 19], [10, 7, z + 19], [10, 7, z], [0, 1, 0], 0xffffff, GARDEN);
  }
  section(Infinity);
  // Suspended reception lights with a turned brass fitting and opal glass.
  for (let j = 0; j < 3; j++) {
    const x = -4.19 + j * 0.91,
      h = 2.43 + 0.19 * Math.sin(j * 2.4);
    rod([x, 4.2, 3.32], [x, h + 0.12, 3.32], 0.008, iron, 0, 6);
    rod([x, h + 0.09, 3.32], [x, h + 0.24, 3.32], 0.054, brass, STEEL, 16);
    rod([x, h - 0.17, 3.32], [x, h + 0.1, 3.32], 0.114, tube, 9, 24);
    rod([x, h - 0.16, 3.32], [x, h - 0.14, 3.32], 0.119, brass, STEEL, 24);
  }
  // Entrance and the automatic partition to the reformer room.
  for (const z of [0, 16]) {
    const studio = z > 0;
    for (const s of [-1, 1]) {
      box(s * 3.18, 2.12, z, 3.77, 4.24, 0.42, studio ? stone : 0x332d2c, PLASTER);
      for (let i = 0; i < 31; i++) {
        box(s * (1.47 + i * 0.114), 2.12, z - 0.232, 0.052, 4.24, 0.07, studio ? espresso : 0x65412e, WOOD);
      }
      box(s * 1.3, 1.53, z, 0.124, 3.06, 0.61, black);
      box(s * 1.304, 1.48, z - 0.31, 0.028, 2.88, 0.02, tube, LIGHT);
      box(s * 1.227, 1.49, z, 0.02, 2.95, 0.47, brass, STEEL);
      plant(s * 2.12, z - 1, 0.94);
      if (!studio) {
        // Brushed edge rails, pull bars and low kick plates on the entry glass.
        slide = 2 * s;
        box(s * 0.618, 0.115, z - 0.09, 1.228, 0.22, 0.08, iron, STEEL);
        for (const dx of [0.022, 1.21]) box(s * dx, 1.49, z - 0.09, 0.044, 2.98, 0.068, brass, STEEL);
        rod([s * 0.122, 0.82, z - 0.217], [s * 0.122, 2.11, z - 0.217], 0.021, brass, STEEL, 18);
        for (const y of [0.99, 1.94])
          rod([s * 0.122, y, z - 0.217], [s * 0.122, y, z - 0.084], 0.014, brass, STEEL);
        slide = 0;
        box(s * 1.22, 0.004, -3, 0.016, 0.007, 6, brass, STEEL);
        for (let j = 0; j < 3; j++) box(s * (2.83 + j * 0.105), 2.1, -0.28, 0.025, 4.2, 0.042, tube, LIGHT);
      }
      if (studio) {
        slide = s;
        box(s * 0.62, 1.5, z, 1.24, 3, 0.096, espresso, WOOD);
        box(s * 0.023, 1.5, z - 0.053, 0.04, 3, 0.021, brass, STEEL);
        box(s * 0.086, 1.47, z - 0.102, 0.033, 0.83, 0.09, chrome, STEEL);
        for (let i = 1; i < 15; i++) box(s * (0.12 + i * 0.076), 1.5, z - 0.052, 0.014, 3, 0.02, oak, WOOD);
        slide = 0;
      }
    }
    box(0, 3.61, z, 2.69, 1.25, 0.58, black);
    label(studio ? 1 : 0, 0, 3.48, z - 0.296, studio ? 1.82 : 2.03, 0.38, studio ? tube : 0xffebbf);
    box(0, 3.009, z - 0.31, 2.64, 0.034, 0.01, tube, LIGHT);
  }
  for (const s of [-1, 1]) {
    box(s * 0.99, 0.005, 7.9, 0.025, 0.008, 15.8, brass, STEEL);
    for (let i = 0; i < 12; i++) box(s * 0.89, 0.006, 0.84 + i * 1.22, 0.16, 0.008, 0.025, 0xbda780);
  }
  section(16.5);
  // Reception counter, oak fins, wall lettering, lockers and free weights.
  box(-3.23, 0.57, 3.45, 3.2, 1.14, 0.88, black, PLASTER);
  box(-3.23, 1.155, 3.32, 3.32, 0.085, 1.15, stone, PLASTER);
  box(-3.23, 1.085, 2.94, 3.18, 0.02, 0.035, tube, LIGHT);
  for (let i = 0; i < 47; i++) box(-4.78 + i * 0.067, 0.524, 2.983, 0.034, 1.02, 0.079, espresso, WOOD);
  box(-3.18, 0.59, 2.9, 1.92, 0.39, 0.084, black);
  label(9, -3.18, 0.59, 2.851, 1.44, 0.211);
  box(-2.64, 1.36, 3.22, 0.06, 0.35, 0.06, black);
  box(-2.64, 1.52, 3.22, 0.75, 0.44, 0.05, black);
  box(-3.6, 2.12, 6, 2.8, 4.25, 0.4, stone, PLASTER);
  label(0, -3.48, 2.065, 5.79, 1.95, 0.44);
  // Backlit reception plinth and a row of brushed metal water bottles.
  box(-3.23, 0.071, 2.943, 3.19, 0.033, 0.027, tube, LIGHT);
  box(-2.64, 1.21, 3.22, 0.36, 0.022, 0.22, iron, STEEL);
  for (let j = 0; j < 3; j++) {
    const x = -4.32 + 0.155 * j;
    rod([x, 1.2, 3.21], [x, 1.47, 3.21], 0.047, j === 1 ? brass : iron, STEEL, 20);
    rod([x, 1.47, 3.21], [x, 1.5, 3.21], 0.038, black, 0, 16);
  }
  plant(-4.31, 4.97);
  section(6.3);
  for (let j = 0; j < 3; j++) {
    const x = -2.21,
      z = 7.7 + j * 2.78;
    for (const s of [-1, 1]) {
      box(x, 0.066, z + s * 1.11, 0.99, 0.13, 0.095, iron);
      rod([x + 0.34, 0.09, z + s * 1.11], [x - 0.2, 1.13, z + s * 1.11], 0.053, black);
    }
    for (let i = 0; i < 3; i++) {
      const y = 0.32 + i * 0.36,
        a = x + 0.25 - i * 0.201;
      box(a, y, z, 0.426, 0.062, 2.49, iron);
      for (let k = 0; k < 8; k++) {
        const b = z - 1.05 + k * 0.3;
        rod([a - 0.183, y + 0.147, b], [a + 0.183, y + 0.147, b], 0.019, chrome, STEEL, 8);
        for (const s of [-1, 1]) {
          const dx = a + s * 0.133;
          rod([dx - 0.059, y + 0.147, b], [dx + 0.059, y + 0.147, b], 0.129, black, 0, 8);
          rod([dx - 0.063, y + 0.147, b], [dx + 0.063, y + 0.147, b], 0.085, iron, 0, 8);
        }
      }
    }
    section(z + 1.26, false, [x, z, 0.52, 1.26]);
  }
  for (let i = 0; i < 20; i++) {
    const z = 6.49 + i * 0.465;
    for (const y of [0.74, 2.14]) {
      box(-4.73, y, z, 0.62, 1.388, 0.455, espresso, WOOD);
      box(-4.404, y, z - 0.14, 0.03, 0.127, 0.042, brass, STEEL);
    }
  }
  for (const y of [0.07, 2.875]) {
    box(-4.41, y, 11, 0.045, 0.046, 9.6, brass, STEEL);
    box(-4.385, y, 11, 0.012, 0.013, 9.6, tube, LIGHT);
  }
  // Numbered locker vents and the bronze reveal below the ceiling.
  for (let i = 0; i < 20; i++) {
    for (const y of [1.3, 2.7]) {
      for (let k = 0; k < 3; k++) box(-4.415, y - 0.033 * k, 6.49 + i * 0.465, 0.012, 0.012, 0.19, black);
    }
  }
  section(16);
  for (let i = 0; i < 4; i++) {
    const z = 3.21 + 3.12 * i;
    squatRack(2.61, z, i);
    section(z + 1.35, false, [2.61, z, 1.15, 1.35]);
  }
  {
    const z = 17.37;
    box(0, 3.09, z, 2.77, 0.36, 0.085, black);
    label(7, 0, 3.09, z - 0.052, 2.32, 0.184, tube);
    for (const s of [-1, 1]) rod([s, 3.25, z], [s, 4.2, z], 0.012, brass);
  }
  for (let i = 0; i < 3; i++) {
    if (i === 0) section(17.5);
    const z = 19 + i * 3.18;
    for (const s of [-1, 1]) {
      reformer(1.58 * s, z);
      section(z + 1.25, true, [1.58 * s, z, 0.45, 1.25]);
      reformer(3.37 * s, z);
      section(z + 1.25, true, [3.37 * s, z, 0.45, 1.25]);
    }
  }
  box(0, 2.1, 27.7, 10.2, 4.24, 0.28, stone, PLASTER);
  for (let i = -1; i <= 1; i++) {
    const x = i * 3.22;
    box(x, 1.18, 27.53, 2.77, 2.36, 0.09, espresso, WOOD);
    rod([x, 2.36, 27.49], [x, 2.36, 27.56], 1.386, espresso, WOOD, 48);
    box(x, 0.86, 27.31, 2.83, 0.107, 0.58, oak, WOOD);
    box(x, 0.785, 27.24, 2.76, 0.028, 0.032, tube, LIGHT);
    if (i !== 0) plant(x, 26.91, 1.05);
  }
  // Rolled towels, a rail and a thin brass lip on the timber shelves.
  for (const side of [-1, 1]) {
    box(side * 3.22, 0.875, 27.013, 2.78, 0.024, 0.025, brass, STEEL);
    for (const [offset, y] of [
      [0, 1],
      [0.18, 1],
      [0.09, 1.15],
    ]) {
      const x = side * (2.36 + offset);
      rod([x, y, 27.04], [x, y, 27.45], 0.085, 0xeee2cf, 0, 20);
      rod([x, y, 27.034], [x, y, 27.04], 0.036, 0x968873, 0, 16);
    }
  }
  label(0, 0, 2.38, 27.46, 2.24, 0.48);
  for (let j = 0; j < 4; j++) {
    const z = 17.75 + j * 2.89;
    for (const s of [-1, 1]) {
      rod([s * 2.45, 3, z], [s * 2.45, 4.24, z], 0.009, iron);
      rod([s * 2.45, 2.84, z], [s * 2.45, 3.13, z], 0.285, tube, 9, 32);
      rod([s * 2.45, 3.13, z], [s * 2.45, 3.18, z], 0.15, brass);
      for (const y of [2.846, 3.125])
        rod([s * 2.45, y, z], [s * 2.45, y + 0.012, z], 0.291, brass, STEEL, 32);
    }
    plant(-4.3, z);
  }
  section(Infinity, true);
  return { data: vertices.subarray(0, cursor), ranges, lightUV: lightLayout(faces, cursor / 13), faces };
}
