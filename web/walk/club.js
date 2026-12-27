// Dimensions in metres. The aisle runs along +Z, with the windows to the east.
(() => {
  'use strict';

  const black = 0x18191a,
    iron = 0x292829,
    chrome = 0xafaaa1,
    brass = 0xb58b53;
  const oak = 0xb38053,
    espresso = 0x613d29,
    stone = 0x978676,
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
  const signs = [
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
  const smooth = (a, b, t) => {
    const f = Math.max(0, Math.min(1, (t - a) / (b - a)));
    return f * f * (3 - 2 * f);
  };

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

  function buildClub() {
    const faces = [];
    // Stream directly into a typed buffer. Keep ranges for rooms that
    // are behind the camera or fully hidden by the closed studio doors.
    let vertices = new Float32Array(13 * 215040),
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
          const density = n[1] > 0 && a[1] === 0 ? 42 : w * h > 24 ? 20 : 26;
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
        box(x + s * 0.23, 0.55, z + 0.58, 0.099, 0.2, 0.22, leather);
      }
      label(8, x, 0.32, z - 1.192, 0.203, 0.053);
      rod([x - 0.39, 0.79, z - 1.05], [x + 0.39, 0.79, z - 1.05], 0.041, leather);
      box(x, 0.435, z + 0.11, 0.68, 0.11, 1.14, leather);
      box(x, 0.452, z + 0.81, 0.3, 0.085, 0.32, leather);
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
          for (let j = 0; j < 6; j++) {
            const u = j / 6,
              v = (j + 1) / 6;
            const normal = [cos * (u - 0.65) + side * sin * 0.34, 0.47, sin * (u - 0.65) - side * cos * 0.34];
            const emit = (a, b) => vertex(leaf(a, b * side), normal, tint, 40, a, b);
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
    box(0, -0.06, 5, 11, 0.12, 22, 0x514b44, RUBBER);
    box(0, -0.06, 22, 11, 0.12, 12, oak, PLANKS);
    box(0, 4.32, 12, 11, 0.2, 32, iron);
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
      for (let j = 0; j < 10; j++)
        box(side * (1.42 + j * 0.118), 4.01, 12, 0.074, 0.083, 31.9, espresso, WOOD);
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
        box(s * 3.18, 2.12, z, 3.77, 4.24, 0.42, studio ? stone : espresso, studio ? PLASTER : WOOD);
        for (let i = 0; i < 31; i++) {
          box(s * (1.47 + i * 0.114), 2.12, z - 0.232, 0.052, 4.24, 0.07, studio ? oak : espresso, WOOD);
        }
        box(s * 1.3, 1.53, z, 0.124, 3.06, 0.61, black);
        box(s * 1.304, 1.48, z - 0.31, 0.028, 2.88, 0.02, tube, LIGHT);
        box(s * 1.227, 1.49, z, 0.02, 2.95, 0.47, brass, STEEL);
        plant(s * 2.12, z - 1, 0.94);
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
      label(studio ? 1 : 0, 0, 3.48, z - 0.296, studio ? 1.82 : 1.56, 0.38, studio ? tube : lime);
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
    for (const [z, id] of [
      [1.46, 6],
      [17.37, 7],
    ]) {
      box(0, 3.09, z, 2.77, 0.36, 0.085, black);
      label(id, 0, 3.09, z - 0.052, 2.32, 0.184, id === 6 ? lime : tube);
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
  const vertexShader = `#version 300 es
  precision highp float;
  layout(location=0) in vec3 position;
  layout(location=1) in vec3 normal;
  layout(location=2) in vec3 color;
  layout(location=3) in float material;
  layout(location=4) in vec2 uv;
  layout(location=5) in float sliding;
  uniform vec3 eye, forward, right, up;
  uniform vec2 lens;
  uniform float opening;
  layout(location=6) in vec2 lightUV;
  uniform bool shadow, mirrorPass;
  out vec2 H;
  out vec3 P,N,C;
  out vec2 U;
  flat out float M;
  void main() {
    P = position + vec3(sliding*opening,0.,0.);
    H = lightUV / 4096.;
    N = normal; C=color; U=uv; M=material;
    if(shadow) {
      gl_Position=vec4((P.z-.68*P.x-12.)/21.,(P.y-.54*P.x-2.)/6.,-P.x/7.,1.);
      if(M==6. || (M>=10. && M<40.) || sliding!=0.) gl_Position=vec4(2.,0.,0.,1.);
    } else {
      vec3 dir=P-eye;
      if(mirrorPass)dir.y=-P.y-eye.y;
      float d=dot(dir,forward);
      gl_Position=vec4(lens*vec2(dot(dir,right),dot(dir,up)),d*1.002-.091,d);
    }
  }`;

  const fragmentShader = `#version 300 es
  precision highp float;
  in vec3 P,N,C;
  in vec2 U;
  flat in float M;
  uniform vec3 eye;
  in vec2 H;
  uniform sampler2D plates, greenery, lettering, grain, mirror, bounce;
  uniform highp sampler2DArray albedo, surfaceData;
  uniform bool materialsReady, lightReady, mirrorPass, reflections;
  uniform vec2 viewport;
  uniform highp sampler2DShadow sunDepth;
  out vec4 outColor;
  float lightAt(vec3 pos) {
    vec2 st=vec2((pos.z-.68*pos.x-12.)/42.,(pos.y-.54*pos.x-2.)/12.)+.5;
    float depth=.5-pos.x/14.-.0017;
    vec2 px=vec2(.00036,.00063);
    return .25*(texture(sunDepth,vec3(st+px,depth))+texture(sunDepth,vec3(st-px,depth))+
      texture(sunDepth,vec3(st+vec2(px.x,-px.y),depth))+texture(sunDepth,vec3(st+vec2(-px.x,px.y),depth)));
  }
  void main(){
    if(M==6.){
      vec3 leaves=texture(greenery,U).rgb;
      outColor=vec4(leaves*vec3(1.04,.99,.86)+vec3(.155,.109,.07),1.);
      return;
    }
    if(M==40.){
      vec3 n=normalize(N);
      float fleck=.055*sin(U.x*166.-U.y*13.);
      float s=lightAt(P+n*.012)*max(.0,dot(n,normalize(vec3(1.,.54,.68))));
      vec3 color=C*(.29+.32*U.x+.14*n.x+fleck)+s*vec3(.46,.44,.08);
      color+=vec3(.11,.11,.04)*(1.-smoothstep(0.,.042,U.y));
      outColor=vec4(color,1.);return;
    }
    if(M>=30.){
      vec2 d=U*2.-1.;
      float r=length(d);
      if(r>.991)discard;
      vec3 ink=texture(plates,vec2(1.-U.x,(U.y+M-30.)/3.)).rgb;
      float glint=max(0.,dot(d,vec2(.62,-.78)));
      outColor=vec4(ink*(.67+.47*glint)+vec3(.28,.23,.16)*glint*smoothstep(.9,.99,r),1.);
      return;
    }
    if(M>=10.){
      float a=texture(lettering,vec2(U.x,(U.y+M-10.)/12.)).a;
      if(a<.4) discard;
      outColor=vec4(C,1.); return;
    }
    if(M==8.){
      float r=length(U-.5);
      if(r>.49) discard;
      outColor=vec4(vec3(.023+smoothstep(.37,.47,r)*U.y*.52),1.);return;
    }
    if(M==9.){
      float glow=1.-smoothstep(2.84,3.14,P.y);
      float pleat=abs(N.y)>.9?0.:.04*sin(atan(N.x,N.z)*96.);
      outColor=vec4(vec3(1.,.83,.57)*(.75+.42*glow+pleat),1.);return;
    }
    if(M==4.) {outColor=vec4(C,1.);return;}
    vec3 n=normalize(N), view=normalize(eye-P), sun=normalize(vec3(1.,.54,.68));
    if(mirrorPass){
      // The reflected image is blurred. Avoid evaluating the full material
      // and shadow filter a second time for subpixel reflected detail.
      vec3 ambient=(lightReady && H.x>0.)?texture(bounce,H).rgb*1.555:vec3(.55);
      float light=max(dot(n,sun),0.)*lightAt(P+n*.012);
      outColor=vec4(C*(ambient+vec3(1.45,1.2,.8)*light),1.);
      return;
    }
    bool floorSurface=n.y>.99 && abs(P.y)<.001;
    vec3 tangent=abs(n.x)>.8?vec3(0,0,1):vec3(1,0,0);
    vec3 bitangent=abs(n.y)>.8?vec3(0,0,1):vec3(0,1,0);
    vec2 uv=vec2(dot(tangent,P),dot(bitangent,P));
    float direct=lightAt(P+n*.012);
    vec3 base=C;
    float rough=.59;
    float noise=texture(grain,uv*1.25).r-.5;
    if(M==1.||M==2.||M==3.||M==7.){
      float layer=M==7.?3.:M-1.;
      vec2 tile=uv/(M==2.?2.:M==7.?2.2:M==3.?3.6:1.6);
      bool vertical=M==1. && abs(n.y)<.9 && (abs(n.z)>.8 || P.y>1.);
      if(vertical)tile=tile.yx;
      vec3 coord=vec3(tile,layer);
      vec3 data=texture(surfaceData,coord).rgb;
      vec3 diffuse=texture(albedo,coord).rgb;
      vec2 slope=data.rg*2.-1.;
      if(vertical)slope=slope.yx;
      n=normalize(n+(slope.x*tangent-slope.y*bitangent)*(M==2.?.68:1.4));
      rough=clamp(data.b,.18,.93);
      if(M==1.) base=C*(diffuse*2.32);
      if(M==2.) {
        base=diffuse*1.43+.032+noise*.047;
        base+=.16*smoothstep(.414,.49,noise);
      }
      if(M==3.) base=C*mix(vec3(1.),diffuse*vec3(1.45,1.58,1.93),.94);
      if(M==7.) base=diffuse*vec3(1.07,1.11,1.18);
      if(!materialsReady)base=C;
    }
    // Filtered canopy shadows in world space keep the sunlight anchored
    // to the same spot on the floor when the camera turns.
    vec2 projected=P.zy-vec2(.68,.54)*P.x;
    float foliage=textureLod(greenery,abs(fract(projected*vec2(.026,.052)+.25)*2.-1.),4.7).g;
    direct*=.53+.52*smoothstep(.12,.87,foliage);
    float facing=max(dot(n,sun),0.);
    vec3 baked=vec3(.53,.53,.54)+.09*n.y+.11*max(n.x,0.);
    if(H.x>0. && lightReady) baked=texture(bounce,H).rgb*1.555;
    // The round arch caps and the rectangular panels share one finish.
    if(P.z>27.43 && M==1. && n.z<-.9) baked=vec3(.62,.58,.54)+vec3(.12)*P.x/5.;
    float ao=clamp(baked.g*1.8,0.,1.);
    if(floorSurface)baked*=.46+.54*ao;
    float dist=length(eye-P);
    vec3 rgb=base*baked*vec3(1.16,1.08,1.02);
    // Sunlight through the glazed wall. Work in display space with a
    // soft shoulder to keep the pale oak from clipping in full sunlight.
    rgb+=base*vec3(1.52,1.26,.89)*direct*sqrt(facing);
    vec3 reflected=reflect(-view,n);
    float rim=pow(clamp(1.-dot(n,view),0.,1.),4.);
    float windowLight=smoothstep(.1,.89,reflected.x);
    vec3 warm=vec3(1.,.81,.56);
    if(M==5.){
      // Project the room's window grid into the reflected ray.
      vec2 pane=P.yz+reflected.yz*(5.-P.x)/max(.01,reflected.x);
      float glazing=smoothstep(0.,.3,pane.x)*(1.-smoothstep(3.75,4.2,pane.x));
      glazing*=smoothstep(.0,.09,abs(fract(pane.y/1.5+.5)-.5));
      vec3 sky=textureLod(greenery,vec2(fract(pane.y/19.),.79-pane.x*.10),4.).rgb;
      float band=smoothstep(.0,.16,reflected.y)*(1.-smoothstep(.31,.83,reflected.y));
      float steel=step(.4,C.g);
      float reflection=smoothstep(.74,.93,reflected.y);
      rgb=rgb*(.54+.52*band+.15*noise)+(.075+.88*steel)*
          (warm*(.35*band+.13*rim+.22*reflection)+windowLight*glazing*sky);
      rgb+=vec3(.053,.074,.104)*steel*(1.-band);
    }
    if(M==0.){
      vec2 edge=min(U,1.-U);
      float bevel=1.-smoothstep(0.,.017,min(edge.x,edge.y));
      if(C.r>.13 && C.r<.15 && C.b<.13) {
        // Dark stitched upholstery catches soft light on the radius.
        float piping=1.-smoothstep(.001,.005,abs(min(edge.x,edge.y)-.031));
        rgb+=vec3(.14,.115,.09)*piping*step(.42,fract((U.x+U.y)*63.));
        rgb+=vec3(.11,.096,.079)*rim;
      }
      if(U.x>0. && U.y>0.)rgb+=vec3(.092,.085,.072)*bevel*(1.-U.y*.9)*ao;
      rgb*=1.+noise*.27;
    }
    float spacing=mod(P.z-.1,2.8)-1.4;
    vec2 lamp=vec2(abs(P.x)-3.55,spacing);
    rgb+=base*vec3(.61,.41,.22)*exp(-dot(lamp,lamp)*.96)*ao;
    rgb+=vec3(.34,.21,.089)*exp(-abs(abs(P.x)-1.08)*5.-abs(P.y-3.96)*4.);
    if(P.z>26.7){
      float arch=length(vec2(mod(P.x+1.61,3.22)-1.61,max(P.y-2.36,0.)));
      rgb+=vec3(.68,.36,.15)*exp(-abs(arch-1.4)*10.);
    }
    if(P.z>16.){
      float lampZ=mod(P.z-16.305,2.89)-1.445;
      vec2 shade=vec2(abs(P.x)-2.45,lampZ);
      rgb+=vec3(.23,.132,.06)*exp(-dot(shade,shade)*.94)*ao;
    }
    float spec=pow(max(0.,dot(reflected,sun)),M==5.?56.:12.+rough*8.);
    float shine=M==5.?.49:(M==2.?.16:.085);
    rgb+=warm*(spec*direct*(shine+.15)+(shine*rim+.19*shine)*windowLight*(.35+direct));
    if(floorSurface && !mirrorPass && reflections){
      vec2 sampleAt=gl_FragCoord.xy/viewport+n.xz*.014;
      float lod=(M==7.?1.0:1.65)+rough*.8+.48*min(3.,dist*.22);
      vec3 reflectedRoom=textureLod(mirror,sampleAt,lod).rgb;
      float fresnel=(M==7.?.145:.051)+rim*(M==7.?.43:.17);
      rgb=mix(rgb,reflectedRoom*(.8+.6*ao),fresnel*ao);
    }
    vec2 edge=vec2(abs(P.x)-1.3,min(abs(P.z),abs(P.z-16.)));
    rgb+=vec3(.38,.196,.075)*exp(-length(edge)*4.)*(1.-smoothstep(2.5,3.7,P.y));
    rgb+=vec3(.22,.125,.045)*exp(-abs(P.y-.81)*4.-abs(P.z-27.32)*1.8);
    float shafts=pow(max(dot(-view,sun),0.),6.);
    rgb+=vec3(.34,.189,.082)*shafts*min(dist*.39,1.);
    rgb+=vec3(.039,.072,.107)*max(n.y,0.)*(1.-direct)*baked;
    if(abs(P.z-5.8)<.01){
      vec2 sign=P.xy-vec2(-3.48,2.065);
      rgb+=vec3(.25,.15,.046)*exp(-dot(sign*vec2(1.31,4.1),sign*vec2(1.31,4.1)));
    }
    rgb=mix(rgb,vec3(.74,.56,.37),min(.34,dist*.005));
    vec3 excess=max(rgb-.74,0.);
    rgb=min(rgb,vec3(.74))+.26*(1.-exp(-excess*3.85));
    outColor=vec4(max(vec3(0.),(rgb-.05)*1.04+.029),1.);
  }`;

  function surface(w, h) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    return canvas.getContext('2d');
  }
  function plateFaces() {
    const ctx = surface(512, 1536);
    [20, 15, 10].forEach((kg, i) => {
      ctx.save();
      ctx.translate(256, i * 512 + 256);
      const ring = (r, w, c) => {
        ctx.strokeStyle = c;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
      };
      ctx.fillStyle = '#242528';
      ctx.fillRect(-256, -256, 512, 512);
      for (const [r, w, c] of [
        [246, 17, '#16171a'],
        [236, 3, '#645f55'],
        [217, 7, '#101112'],
        [210, 3, '#49494a'],
        [135, 3, '#5c564d'],
        [127, 9, '#141518'],
        [92, 47, '#1a1c1e'],
        [67, 3, '#766a57'],
        [43, 29, '#aea798'],
      ])
        ring(r, w, c);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#f8ecd5';
      for (let j = 0; j < 2; j++) {
        ctx.font = '900 51px Arial';
        for (let k = 0; k < 5; k++) {
          ctx.save();
          ctx.rotate((k - 2) * 0.257);
          ctx.fillText('RITMA'[k], 0, -173);
          ctx.restore();
        }
        ctx.font = 'bold 45px Arial';
        ctx.fillText(kg, 172, -10);
        ctx.font = 'bold 19px Arial';
        ctx.fillText('KG', 172, 20);
        ctx.rotate(Math.PI);
      }
      ctx.restore();
    });
    return ctx.canvas;
  }
  function signage() {
    const ctx = surface(1024, 1536);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 108px Arial, sans-serif';
    signs.forEach((name, i) => {
      ctx.save();
      ctx.translate(512, i * 128 + 66);
      ctx.scale(980 / ctx.measureText(name).width, 1.2);
      ctx.fillText(name, 0, 0);
      ctx.restore();
    });
    return ctx.canvas;
  }
  function noiseMap() {
    const ctx = surface(512, 512),
      img = ctx.createImageData(512, 512);
    let seed = 67;
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (let j = 0; j < img.data.length; j += 4) {
      img.data[j] = 255 * rand();
      img.data[j + 1] = 128;
      img.data[j + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return ctx.canvas;
  }
  // One static mesh, one precomputed sunlight pass. Nothing renders while still.
  function createRenderer(canvas, gl) {
    const { data, lightUV, ranges } = buildClub();
    const program = gl.createProgram();
    for (const [kind, source] of [
      [gl.VERTEX_SHADER, vertexShader],
      [gl.FRAGMENT_SHADER, fragmentShader],
    ]) {
      const shader = gl.createShader(kind);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const uniform = (key) => gl.getUniformLocation(program, key);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    let offset = 0;
    [3, 3, 3, 1, 2, 1].forEach((width, i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, width, gl.FLOAT, false, 52, offset);
      offset += 4 * width;
    });
    const uvBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, lightUV, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(6);
    gl.vertexAttribPointer(6, 2, gl.UNSIGNED_SHORT, false, 0, 0);
    gl.enable(gl.DEPTH_TEST);
    const textures = [];
    function texture(name) {
      const unit = textures.length;
      const tex = gl.createTexture();
      textures.push(tex);
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(uniform(name), unit);
      for (const dir of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) {
        gl.texParameteri(gl.TEXTURE_2D, dir, name === 'grain' ? gl.REPEAT : gl.CLAMP_TO_EDGE);
      }
      return tex;
    }
    function upload(input) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, input);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    }
    texture('plates');
    upload(plateFaces());
    texture('lettering');
    upload(signage());

    texture('grain');
    upload(noiseMap());
    const depth = texture('sunDepth');
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.DEPTH_COMPONENT24,
      2048,
      1024,
      0,
      gl.DEPTH_COMPONENT,
      gl.UNSIGNED_INT,
      null,
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    // Depth-only program must not sample its own framebuffer.
    const pass = gl.createProgram();
    gl.attachShader(
      pass,
      gl
        .getAttachedShaders(program)
        .find((s) => gl.getShaderParameter(s, gl.SHADER_TYPE) === gl.VERTEX_SHADER),
    );
    const empty = gl.createShader(gl.FRAGMENT_SHADER);
    gl.shaderSource(empty, '#version 300 es\nprecision highp float; void main(){}');
    gl.compileShader(empty);
    gl.attachShader(pass, empty);
    gl.linkProgram(pass);
    if (!gl.getProgramParameter(pass, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pass));
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
      throw Error('Sunlight buffer unavailable');
    gl.useProgram(pass);
    gl.uniform1i(gl.getUniformLocation(pass, 'shadow'), 1);
    gl.viewport(0, 0, 2048, 1024);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    const count = data.length / 13;
    gl.drawArrays(gl.TRIANGLES, 0, count);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteProgram(pass);
    gl.deleteShader(empty);
    gl.deleteFramebuffer(fb);
    gl.useProgram(program);
    // Keep the packs resident. Each material layer wraps and filters independently.
    const pending = new Set();
    let loaded = 0,
      repaint;
    function image(name, onReady) {
      const picture = new Image();
      pending.add(picture);
      picture.onload = () => {
        if (released) return;
        onReady(picture);
        pending.delete(picture);
        if (!repaint && progress > 0)
          repaint = requestAnimationFrame(() => {
            repaint = 0;
            render(progress, quality);
          });
      };
      picture.onerror = () => pending.delete(picture);
      picture.src = new URL('walk/' + name, document.baseURI);
    }
    function bind(tex, target = gl.TEXTURE_2D) {
      gl.activeTexture(gl.TEXTURE0 + textures.indexOf(tex));
      gl.bindTexture(target, tex);
    }
    const garden = texture('greenery');
    const sky = surface(8, 8);
    sky.fillStyle = '#e1b177';
    sky.fillRect(0, 0, 8, 8);
    upload(sky.canvas);
    image('canopy.jpg', (picture) => {
      bind(garden);
      upload(picture);
    });
    const bounce = texture('bounce');
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([95, 95, 95]));
    image('bounce.webp', (picture) => {
      bind(bounce);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, picture);
      gl.uniform1i(uniform('lightReady'), 1);
    });
    for (const name of ['albedo', 'surfaceData']) {
      const target = gl.TEXTURE_2D_ARRAY;
      const tex = gl.createTexture();
      gl.uniform1i(uniform(name), textures.length);
      textures.push(tex);
      bind(tex, target);
      gl.texImage3D(target, 0, gl.RGBA8, 1, 1, 4, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(16).fill(128));
      gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      image(name === 'albedo' ? 'albedo.webp' : 'surface.webp', (picture) => {
        if (picture.height !== picture.width * 4) return;
        // Four 512px layers instead of 768px save about 13 MiB across both
        // mip chains. Keep the UV layout identical on rotation.
        if (Math.min(window.innerWidth, window.innerHeight) < 550) {
          const smaller = surface(512, 2048);
          smaller.drawImage(picture, 0, 0, 512, 2048);
          picture = smaller.canvas;
        }
        bind(tex, target);
        gl.texImage3D(
          target,
          0,
          gl.RGBA8,
          picture.width,
          picture.width,
          4,
          0,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          picture,
        );
        gl.generateMipmap(target);
        if (++loaded === 2) gl.uniform1i(uniform('materialsReady'), 1);
      });
    }

    // Reflect the scene across y=0 at a fraction of the main resolution.
    // A rough floor only needs the lower mip levels. Drop this pass first
    // when frames slow down, before reducing the resolution of the main view.
    const floorReflection = texture('mirror');
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    // A complete placeholder is required even when reflections start disabled.
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const mirrorUnit = gl.TEXTURE0 + textures.indexOf(floorReflection);
    const mirrorBuffer = gl.createFramebuffer();
    const mirrorDepth = gl.createRenderbuffer();
    let mirrorW = 0,
      mirrorH = 0,
      available = true;
    function prepareMirror(aspect) {
      const w = Math.max(1, Math.round(Math.min(416, 416 * aspect)));
      const h = Math.max(1, Math.round(Math.min(416, 416 / aspect)));
      if (w === mirrorW && h === mirrorH) return;
      mirrorW = w;
      mirrorH = h;
      bind(floorReflection);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.bindFramebuffer(gl.FRAMEBUFFER, mirrorBuffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, floorReflection, 0);
      gl.bindRenderbuffer(gl.RENDERBUFFER, mirrorDepth);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, mirrorDepth);
      available = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    const uniforms = Object.fromEntries(
      ['eye', 'lens', 'up', 'forward', 'right', 'opening', 'mirrorPass', 'reflections', 'viewport'].map(
        (n) => [n, uniform(n)],
      ),
    );
    // Reduce only the moving 3D layer on sustained slow frames.
    // Flutter text stays native and the still frame returns to full detail.
    let last = 0,
      slow = 0,
      fast = 0,
      quality = 1,
      settled;
    let warmed = false;
    let progress = 0,
      released = false;
    function draw(p) {
      if (released) return;
      const now = performance.now(),
        dt = now - last;
      last = now;
      if (dt > 250) {
        slow = fast = 0;
      } else if (dt > 25) {
        slow++;
        fast = 0;
      } else if (dt > 5) {
        fast++;
        slow = Math.max(0, slow - 1);
      }
      if (slow >= 4) {
        quality = Math.max(0.62, quality - 0.19);
        slow = 0;
      }
      if (fast >= 90) {
        quality = Math.min(1, quality + 0.19);
        fast = 0;
      }
      clearTimeout(settled);
      if (quality < 1 || Math.min(canvas.clientWidth, canvas.clientHeight) < 550)
        settled = setTimeout(() => render(progress, 1, true), 220);
      render(p, quality);
    }
    function render(p, quality, still = false) {
      progress = p;
      if (released || !canvas.clientWidth || !canvas.clientHeight || (p === 0 && warmed)) return;
      warmed = true;
      const width = canvas.clientWidth,
        height = canvas.clientHeight;
      // Limit fill rate on high-DPI mobile displays while retaining native text.
      const budget = Math.min(width, height) < 550 ? 860000 : 1550000;
      const scale = quality * Math.min(devicePixelRatio, Math.sqrt(budget / (width * height)));
      const w = Math.round(width * scale),
        h = Math.round(height * scale);
      if (w !== canvas.width || h !== canvas.height) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      const aspect = w / h;
      // Derive the entire pose from distance so that a reversed gesture retraces
      // the same footsteps, turn toward the rack and slide of the studio doors.
      const z = -5.5 + 12.5 * p + 1.8 * smooth(1, 2, p);
      const steps = smooth(0.07, 0.32, p) * (1 - smooth(1.8, 2, p));
      const x =
        0.018 * Math.sin(z * 4.16) * steps - 0.39 * smooth(0.48, 0.94, p) + 0.39 * smooth(1.08, 1.5, p);
      const y = 1.54 + 0.01 * Math.sin(z * 8.32) * steps - 0.15 * smooth(1.52, 2, p);
      const turn = smooth(0.46, 1, p) * (1 - smooth(1.01, 1.51, p));
      const portrait = 1 - smooth(0.5, 1, aspect);
      const yaw = (0.55 + 0.125 * portrait) * turn + (0.13 - 0.11 * portrait) * smooth(1.58, 2, p);
      const pitch =
        -portrait * (0.23 * turn + 0.21 * smooth(1.62, 2, p)) +
        0.065 * (1 - smooth(0.05, 0.41, p)) -
        0.099 * turn -
        0.156 * smooth(1.52, 2, p);
      const sy = Math.sin(yaw),
        cy = Math.cos(yaw),
        sp = Math.sin(pitch),
        cp = Math.cos(pitch);
      gl.uniform3f(uniforms.eye, x, y, z);
      gl.uniform3f(uniforms.forward, sy * cp, sp, cy * cp);
      gl.uniform3f(uniforms.right, cy, 0, -sy);
      gl.uniform3f(uniforms.up, -sp * sy, cp, -sp * cy);
      const focal = Math.min(1.62, Math.max(1.06, 1.08 * aspect + 0.26)) * (0.96 + 0.04 * turn);
      gl.uniform2f(uniforms.lens, focal / aspect, focal);
      gl.uniform1f(uniforms.opening, 1.34 * smooth(1.23, 1.55, p));
      // Reject a complete rack or reformer only when its nearest horizontal
      // edge falls outside even the widest part of the camera frustum.
      const visible = ranges.filter(({ end, studio, bounds }) => {
        if (end < z - 0.1 || (studio && p <= 1.23)) return false;
        if (!bounds) return true;
        const [cx, cz, hx, hz] = bounds;
        const dx = cx - x,
          dz = cz - z;
        const horizontal = Math.abs(cy * dx - sy * dz) - cy * hx - sy * hz;
        const far = cp * (sy * (dx + hx) + cy * (dz + hz)) + Math.abs(sp) * (y + 2.5);
        return horizontal * focal <= aspect * far;
      });
      const drawRoom = (mirror) => {
        for (const range of visible) {
          // First two boxes are the floors themselves.
          const first = mirror ? Math.max(72, range.first) : range.first;
          gl.drawArrays(gl.TRIANGLES, first, range.limit - first);
        }
      };
      gl.clearColor(0.19, 0.15, 0.12, 1);
      // During mobile swipes spend the frame budget on the main scene.
      // A static view restores the glossy pass without an ongoing render loop.
      const glossy = quality >= 0.99 && (still || Math.min(width, height) >= 550);
      if (glossy) prepareMirror(width / height);
      const reflect = available && glossy;
      gl.uniform1i(uniforms.reflections, reflect);
      gl.uniform2f(uniforms.viewport, w, h);
      if (reflect) {
        gl.activeTexture(mirrorUnit);
        gl.bindTexture(gl.TEXTURE_2D, garden);
        gl.bindFramebuffer(gl.FRAMEBUFFER, mirrorBuffer);
        gl.viewport(0, 0, mirrorW, mirrorH);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.uniform1i(uniforms.mirrorPass, 1);
        drawRoom(true);
        gl.uniform1i(uniforms.mirrorPass, 0);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        bind(floorReflection);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.viewport(0, 0, w, h);
      }
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      drawRoom(false);
    }
    const observer = new ResizeObserver(() => draw(progress));
    observer.observe(canvas);
    return {
      draw,
      dispose() {
        released = true;
        clearTimeout(settled);
        if (repaint) cancelAnimationFrame(repaint);
        for (const picture of pending) picture.onload = picture.onerror = null;
        pending.clear();
        gl.deleteBuffer(uvBuffer);
        gl.deleteFramebuffer(mirrorBuffer);
        gl.deleteRenderbuffer(mirrorDepth);
        observer.disconnect();
        textures.forEach((t) => gl.deleteTexture(t));
        gl.deleteBuffer(buffer);
        gl.deleteProgram(program);
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      },
    };
  }

  if (typeof window === 'undefined') {
    module.exports = buildClub;
    return;
  }

  window.ritmaWalk = (canvas) => {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, preserveDrawingBuffer: false });
    if (!gl) return null;
    try {
      return createRenderer(canvas, gl);
    } catch (e) {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      console.error('RITMA walk', e);
      return null;
    }
  };
})();
