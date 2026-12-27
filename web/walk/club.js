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

  function buildClub() {
    // Stream directly into a typed buffer. Keep ranges for rooms that
    // are behind the camera or fully hidden by the closed studio doors.
    let vertices = new Float32Array(13 * 196608),
      cursor = 0;
    const contacts = [],
      ranges = [];
    function section(end, studio = false) {
      const first = ranges.length ? ranges[ranges.length - 1].limit : 0;
      ranges.push({ first, limit: cursor / 13, end, studio });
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
      contacts.push([x, z, 2.1, 2.25]);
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
      label(2 + index, x, 2.38, z - 0.754, 0.16, 0.115, lime);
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
      contacts.push([x, z, 0.92, 2.58]);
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
      contacts.push([x, z, 0.68, 0.68]);
      rod([x, 0, z], [x, 0.64 * scale, z], 0.27 * scale, iron, 0, 20);
      for (let i = 0; i < 31; i++) {
        const t = i * 2.4,
          r = (0.45 + 0.31 * Math.sin(i * 37)) * scale;
        const p = (d, h, w = 0) => [
          x + r * d * Math.cos(t) + w * Math.sin(t),
          scale * h,
          z + r * d * Math.sin(t) - w * Math.cos(t),
        ];
        const h = 2.55 - r * 1.5;
        rod(p(0, 0.6), p(0.48, h - 0.43), 0.008, 0x465324, 0, 5);
        for (const s of [-1, 1]) {
          const color = s === 1 ? 0x738439 : 0x485728;
          const leaf = (u, edge) =>
            p(
              0.48 + 0.68 * u,
              h - 0.43 + 0.68 * u - 0.39 * u * u + edge * 0.027,
              0.094 * edge * s * Math.sin(u * Math.PI),
            );
          for (let j = 0; j < 5; j++) {
            const u = j / 5,
              v = (j + 1) / 5;
            quad(
              leaf(u, 0),
              leaf(u, 1),
              leaf(v, 1),
              leaf(v, 0),
              [Math.cos(t), u + 0.25, Math.sin(t)],
              color,
              0,
            );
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
    label(0, -3.6, 2.5, 5.79, 2.13, 0.52);
    plant(-4.31, 4.97);
    section(6.3);
    for (let j = 0; j < 3; j++) {
      const x = -2.21,
        z = 7.7 + j * 2.78;
      contacts.push([x, z, 1.19, 2.6]);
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
    }
    for (let i = 0; i < 20; i++) {
      const z = 6.49 + i * 0.465;
      for (const y of [0.74, 2.14]) {
        box(-4.73, y, z, 0.62, 1.388, 0.455, espresso, WOOD);
        box(-4.404, y, z - 0.14, 0.03, 0.127, 0.042, brass, STEEL);
      }
    }
    section(16);
    for (let i = 0; i < 4; i++) {
      const z = 3.21 + 3.12 * i;
      squatRack(2.61, z, i);
      section(z + 1.35);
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
        reformer(3.37 * s, z);
      }
      section(z + 1.25, true);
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
    return { data: vertices.subarray(0, cursor), contacts, ranges };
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
  uniform bool shadow;
  out vec3 P,N,C;
  out vec2 U;
  flat out float M;
  void main() {
    P = position + vec3(sliding*opening,0.,0.);
    N = normal; C=color; U=uv; M=material;
    if(shadow) {
      gl_Position=vec4((P.z-.68*P.x-12.)/21.,(P.y-.54*P.x-2.)/6.,-P.x/7.,1.);
      if(M==6. || M>=10. || sliding!=0.) gl_Position=vec4(2.,0.,0.,1.);
    } else {
      vec3 dir=P-eye;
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
  uniform sampler2D plates, greenery, lettering, contacts, grain;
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
      outColor=vec4(leaves*vec3(1.12,1.,.79)+vec3(.21,.13,.08),1.);
      return;
    }
    if(M>=30.){
      vec2 d=U*2.-1.;
      float r=length(d);
      if(r>.991)discard;
      vec3 ink=texture(plates,vec2(U.x,(U.y+M-30.)/3.)).rgb;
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
    vec2 uv=abs(n.y)>.8?P.xz:vec2(abs(n.x)>.8?P.z:P.x,P.y);
    float direct=lightAt(P+n*.012);
    float facing=max(dot(n,sun),0.);
    float noise=texture(grain,uv*.98).r-.5;
    float variation=texture(grain,uv*.22).g-.5;
    vec3 base=C;
    if(M==1.||M==7.){
      vec2 wood=vec2(uv.x*1.31+.065*variation,uv.y*.088);
      float grainLine=texture(grain,wood*vec2(2.,.6)).g;
      base*=.83+.34*grainLine+.046*sin(wood.x*85.+grainLine*8.);
      base*=.79+.34*texture(grain,wood).g+.26*variation+.26*noise;
      if(M==7.) {
        float board=floor(uv.x*5.);
        float seam=min(fract(uv.x*5.),fract(uv.y*.375+sin(board)*6.4)*12.);
        base*=(.94+.06*sin(board*5.17))*(.66+.34*smoothstep(0.,.018,seam));
      }
    } else if(M==2.) {
      base=base*vec3(.76,.84,.93)+.23*smoothstep(.39,.50,noise);
      vec2 tile=abs(fract(uv)-.5);
      base*=(.95+.42*noise+.26*variation)*(1.-.41*smoothstep(.494,.5,max(tile.x,tile.y)));
    } else if(M==3.) {
      float vein=texture(grain,vec2(uv.x*.38,uv.y*.85-uv.x*.38)+variation*.23).g;
      base*=.94+.41*variation+.24*noise+.21*vein-.11*smoothstep(.69,.8,vein);
    }
    float ambient=.48+.13*n.y+.16*max(n.x,0.)+.09*smoothstep(-3.,4.,P.x);
    float studio=smoothstep(15.8,17.,P.z);
    float occlusion=.63+.37*smoothstep(0.,.41,P.y);
    if(n.y>.85 && P.y<.02) {
      occlusion=texture(contacts,vec2(P.x/11.+.5,(P.z+5.)/33.)).r;
      occlusion*=.77+.23*smoothstep(0.,.48,5.-abs(P.x));
    }
    vec3 rgb=base*ambient*vec3(1.09,1.,.91)*occlusion;
    rgb+=base*vec3(1.38,1.13,.75)*direct*sqrt(facing);
    // Reflected window and overhead strip highlights on brushed metal.
    vec3 reflected=reflect(-view,n);
    float strip=abs(abs(P.x+reflected.x*(3.94-P.y)/max(.01,reflected.y))-1.08);
    if(M==5.){
      float band=.5+.5*sin(reflected.y*9.+reflected.x*4.);
      rgb=rgb*(.52+.73*band+.18*noise)+vec3(.84,.79,.69)*(.54*pow(band,8.)+.38*smoothstep(.3,.97,reflected.x));
    }
    if(reflected.y>.02){
      float width=M==5.?.044:.26;
      rgb+=vec3(1.,.86,.66)*(1.-smoothstep(.0,width,strip))*(M==5.?.54:M==7.?.15:.043);
    }
    if(M==0.){
      vec2 edge=min(U,1.-U);
      float bevel=1.-smoothstep(0.,.032,min(edge.x,edge.y));
      if(U.x>0. && U.y>0.)rgb+=vec3(.096,.084,.071)*bevel*(1.-U.y*.85);
      rgb*=1.+noise*.24;
    }
    // Wash the fluted walls and ceiling in pools from the downlights.
    float spacing=mod(P.z-.1,2.8)-1.4;
    vec2 lamp=vec2(abs(P.x)-3.55,spacing);
    float pool=exp(-dot(lamp,lamp)*.96);
    rgb+=base*vec3(.55,.38,.22)*pool;
    rgb+=vec3(.24,.154,.075)*exp(-abs(abs(P.x)-1.08)*5.-abs(P.y-3.96)*4.);
    if(P.z>26.7){
      float arch=length(vec2(mod(P.x+1.61,3.22)-1.61,max(P.y-2.36,0.)));
      rgb+=vec3(.54,.29,.11)*exp(-abs(arch-1.4)*9.);
    }
    if(P.z>16.){
      float lampZ=mod(P.z-16.305,2.89)-1.445;
      vec2 shade=vec2(abs(P.x)-2.45,lampZ);
      rgb+=vec3(.19,.115,.05)*exp(-dot(shade,shade)*.9);
    }
    float spec=pow(max(0.,dot(reflected,sun)),M==5.?56.:15.);
    float shine=M==5.?.54:(M==2.?.12:.085);
    float rim=pow(1.-max(dot(n,view),0.),4.);
    rgb+=vec3(1.,.78,.52)*(spec*direct*(shine+.12)+
        (shine*rim+.24*shine)*smoothstep(.17,.88,reflected.x)*(.32+direct));
    if(n.y>.88 && P.y<.025) {
      float glare=pow(max(dot(reflected,normalize(vec3(.8,.24,.66))),0.),6.);
      rgb+=vec3(.23,.15,.073)*glare*(.27+direct)*occlusion*(.84+noise*.4);
    }
    // Warm bounce along each doorway and the edge of the studio alcoves.
    vec2 edge=vec2(abs(P.x)-1.3,min(abs(P.z),abs(P.z-16.)));
    rgb+=vec3(.27,.146,.055)*exp(-length(edge)*4.)*(1.-smoothstep(2.5,3.7,P.y));
    rgb+=vec3(.16,.098,.036)*exp(-abs(P.y-.81)*4.-abs(P.z-27.32)*1.8);
    float dist=length(eye-P);
    vec3 haze=vec3(.67,.49,.31);
    rgb=mix(rgb,haze,min(.34,dist*.008+studio*.034));
    float shafts=pow(max(dot(-view,sun),0.),5.);
    rgb+=vec3(.17,.09,.026)*shafts*min(dist*.38,1.);
    rgb+=vec3(.07,.085,.12)*max(0.,n.y)*(1.-direct);
    outColor=vec4(max(vec3(0.),(rgb-.06)*1.08+.038),1.);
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
  function contactMap(shapes) {
    const ctx = surface(512, 1536);
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, 512, 1536);
    ctx.scale(512 / 11, 1536 / 33);
    ctx.translate(5.5, 5);
    for (const [x, z, w, d] of shapes) {
      ctx.fillStyle = 'rgba(0,0,0,.57)';
      ctx.filter = 'blur(12px)';
      ctx.fillRect(x - w / 2, z - d / 2, w, d);
      ctx.filter = 'blur(4px)';
      ctx.fillRect(x - w * 0.37, z - d * 0.45, w * 0.74, d * 0.9);
    }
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
    for (let f = 4; f <= 128; f *= 2) {
      const grid = Float32Array.from({ length: f * f }, () => rand() - 0.5);
      const read = (a, b) => grid[(a % f) + (b % f) * f];
      for (let y = 0; y < 512; y++)
        for (let x = 0; x < 512; x++) {
          const i = (x * f) / 512,
            j = (y * f) / 512;

          const a = Math.floor(i),
            b = Math.floor(j),
            u = i - a,
            v = j - b;
          img.data[(x + y * 512) * 4 + 1] +=
            65 *
            ((1 - v) * ((1 - u) * read(a, b) + u * read(a + 1, b)) +
              v * ((1 - u) * read(a, b + 1) + u * read(a + 1, b + 1)));
        }
    }
    ctx.putImageData(img, 0, 0);
    return ctx.canvas;
  }
  // One static mesh, one precomputed sunlight pass. Nothing renders while still.
  function createRenderer(canvas, gl) {
    const { data, contacts, ranges } = buildClub();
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
    texture('contacts');
    upload(contactMap(contacts));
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
    texture('greenery');
    const sky = surface(8, 8);
    sky.fillStyle = '#e1b177';
    sky.fillRect(0, 0, 8, 8);
    upload(sky.canvas);
    const uniforms = Object.fromEntries(
      ['eye', 'lens', 'up', 'forward', 'right', 'opening'].map((n) => [n, uniform(n)]),
    );
    // Reduce only the moving 3D layer on sustained slow frames.
    // Flutter text stays native and the still frame returns to full detail.
    let last = 0,
      slow = 0,
      fast = 0,
      quality = 1,
      settled;
    let progress = 0,
      released = false;
    function draw(p) {
      if (released) return;
      const now = performance.now(),
        dt = now - last;
      last = now;
      if (dt > 120) {
        slow = fast = 0;
      } else if (dt > 25) {
        slow++;
        fast = 0;
      } else if (dt > 5) {
        fast++;
        slow = Math.max(0, slow - 1);
      }
      if (slow >= 5) {
        quality = Math.max(0.62, quality - 0.19);
        slow = 0;
      }
      if (fast >= 90) {
        quality = Math.min(1, quality + 0.19);
        fast = 0;
      }
      clearTimeout(settled);
      if (quality < 1) settled = setTimeout(() => render(progress, 1), 220);
      render(p, quality);
    }
    function render(p, quality) {
      progress = p;
      if (released || !canvas.clientWidth || !canvas.clientHeight) return;
      const width = canvas.clientWidth,
        height = canvas.clientHeight;
      const scale = quality * Math.min(devicePixelRatio, Math.sqrt(1550000 / (width * height)));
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
      const yaw = (0.55 + 0.125 * portrait) * turn + (0.13 + 0.12 * portrait) * smooth(1.58, 2, p);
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
      gl.clearColor(0.19, 0.15, 0.12, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      for (const range of ranges) {
        if (range.end < z - 0.1 || (range.studio && p <= 1.23)) continue;
        gl.drawArrays(gl.TRIANGLES, range.first, range.limit - range.first);
      }
    }
    const picture = new Image();
    picture.onload = () => {
      if (!released) {
        upload(picture);
        draw(progress);
      }
    };
    picture.src = new URL('walk/canopy.jpg', document.baseURI);
    const observer = new ResizeObserver(() => draw(progress));
    observer.observe(canvas);
    return {
      draw,
      dispose() {
        released = true;
        clearTimeout(settled);
        picture.onload = null;
        observer.disconnect();
        textures.forEach((t) => gl.deleteTexture(t));
        gl.deleteBuffer(buffer);
        gl.deleteProgram(program);
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      },
    };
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
