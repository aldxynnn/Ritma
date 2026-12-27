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
    const vertices = [],
      contacts = [];
    let slide = 0;
    function vertex(p, n, color, mat, u, v) {
      vertices.push(
        ...p,
        ...n,
        (color >> 16) / 255,
        ((color >> 8) & 255) / 255,
        (color & 255) / 255,
        mat,
        u,
        v,
        slide,
      );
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
      const disk = (offset, size, radius, color, mat = 0) =>
        rod([x + offset - size / 2, y, z], [x + offset + size / 2, y, z], radius, color, mat, 32);
      disk(0, w, r, black);
      disk(0, w + 0.006, r * 0.94, iron);
      disk(0, w + 0.009, r * 0.83, black);
      disk(0, w + 0.013, r * 0.43, iron);
      disk(0, w + 0.016, r * 0.24, chrome, STEEL);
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
          for (let i = 0; i < 23; i++) box(a, 0.53 + i * 0.077, k - 0.044, 0.022, 0.023, 0.004, 0x070607);
          for (const y of [0.18, 2.34]) box(a, y, k - 0.048, 0.024, 0.024, 0.012, chrome, STEEL);
        }
        for (let j = 0; j < 3; j++) {
          const y = 0.4 + 0.52 * j;
          rod([a, y, z + 0.72], [a + side * 0.34, y, z + 0.72], 0.025, chrome, STEEL);
          for (let i = 0; i < 2; i++)
            plate(a + side * (0.104 + i * 0.077), y, z + 0.72, 0.218 - j * 0.029, 0.065);
        }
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
        rod([x + j * 0.091, 0.33, z - 1.07], [x + j * 0.091, 0.33, z - 0.42], 0.016, chrome, STEEL);
    }
    function plant(x, z, scale = 1) {
      contacts.push([x, z, 0.68, 0.68]);
      rod([x, 0, z], [x, 0.64 * scale, z], 0.27 * scale, iron, 0, 20);
      for (let i = 0; i < 24; i++) {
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
          const color = s === 1 ? 0x4f612c : 0x303f20;
          quad(
            p(0.48, h - 0.43),
            p(0.72, h - 0.17, 0.117 * s),
            p(1, h - 0.08),
            p(0.74, h),
            [Math.cos(t), 0.45, Math.sin(t)],
            color,
            0,
          );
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
    for (const y of [0.12, 1, 3.38, 4.12]) box(5, y, 12, 0.14, 0.076, 32, iron);
    box(5, 0.15, 12, 0.29, 0.3, 32, iron);
    for (let j = 0; j < 4; j++) {
      const z = j * 19 - 12;
      quad([10, -3, z], [10, -3, z + 19], [10, 7, z + 19], [10, 7, z], [0, 1, 0], 0xffffff, GARDEN);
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
    for (let i = 0; i < 4; i++) squatRack(2.61, 3.21 + 3.12 * i, i);
    for (const [z, id] of [
      [1.46, 6],
      [17.37, 7],
    ]) {
      box(0, 3.09, z, 2.77, 0.36, 0.085, black);
      label(id, 0, 3.09, z - 0.052, 2.32, 0.184, id === 6 ? lime : tube);
      for (const s of [-1, 1]) rod([s, 3.25, z], [s, 4.2, z], 0.012, brass);
    }
    for (let i = 0; i < 3; i++) {
      const z = 19 + i * 3.18;
      for (const s of [-1, 1]) {
        reformer(1.58 * s, z);
        reformer(3.37 * s, z);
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
    label(0, 0, 2.38, 27.46, 2.24, 0.48);
    for (let j = 0; j < 4; j++) {
      const z = 17.75 + j * 2.89;
      for (const s of [-1, 1]) {
        rod([s * 2.45, 3, z], [s * 2.45, 4.24, z], 0.009, iron);
        rod([s * 2.45, 2.84, z], [s * 2.45, 3.13, z], 0.285, tube, LIGHT, 32);
        rod([s * 2.45, 3.13, z], [s * 2.45, 3.18, z], 0.15, brass);
      }
      plant(-4.3, z);
    }
    return { data: new Float32Array(vertices), contacts };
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
  uniform sampler2D greenery, lettering, contacts, grain;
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
    if(M>=10.){
      float a=texture(lettering,vec2(U.x,(U.y+M-10.)/12.)).a;
      if(a<.4) discard;
      outColor=vec4(C,1.); return;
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
      vec2 wood=vec2(uv.x*1.31,uv.y*.056);
      base*=.79+.34*texture(grain,wood).g+.26*variation+.26*noise;
      if(M==7.) {
        float board=floor(uv.x*5.);
        float seam=min(fract(uv.x*5.),fract(uv.y*.375+sin(board)*6.4)*12.);
        base*=(.94+.06*sin(board*5.17))*(.66+.34*smoothstep(0.,.018,seam));
      }
    } else if(M==2.) {
      vec2 tile=abs(fract(uv)-.5);
      base*=(.95+.42*noise+.26*variation)*(1.-.41*smoothstep(.494,.5,max(tile.x,tile.y)));
    } else if(M==3.) {
      base*=.98+.43*variation+.27*noise;
    }
    float ambient=.42+.13*n.y+.16*max(n.x,0.)+.09*smoothstep(-3.,4.,P.x);
    float studio=smoothstep(15.8,17.,P.z);
    float occlusion=.63+.37*smoothstep(0.,.41,P.y);
    if(n.y>.85 && P.y<.02) {
      occlusion=texture(contacts,vec2(P.x/11.+.5,(P.z+5.)/33.)).r;
      occlusion*=.77+.23*smoothstep(0.,.48,5.-abs(P.x));
    }
    vec3 rgb=base*ambient*vec3(1.09,1.,.91)*occlusion;
    rgb+=base*vec3(1.38,1.13,.75)*direct*sqrt(facing);
    vec3 reflected=reflect(-view,n);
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
    outColor=vec4(rgb,1.);
  }`;

  function surface(w, h) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    return canvas.getContext('2d');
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
    for (let f = 4; f <= 256; f *= 2) {
      const grid = Float32Array.from({ length: f * f }, () => rand() - 0.5);
      for (let y = 0; y < 512; y++)
        for (let x = 0; x < 512; x++) {
          const i = (x * f) / 512,
            j = (y * f) / 512;
          const read = (a, b) => grid[(a % f) + (b % f) * f];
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
    const { data, contacts } = buildClub();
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
    let progress = 0,
      released = false;
    function draw(p) {
      progress = p;
      if (released || !canvas.clientWidth || !canvas.clientHeight) return;
      const width = canvas.clientWidth,
        height = canvas.clientHeight;
      const scale = Math.min(devicePixelRatio, Math.sqrt(1550000 / (width * height)));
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
        0.026 * Math.sin(z * 4.16) * steps - 0.39 * smooth(0.48, 0.94, p) + 0.39 * smooth(1.08, 1.5, p);
      const y = 1.54 + 0.018 * Math.sin(z * 8.32) * steps - 0.15 * smooth(1.52, 2, p);
      const turn = smooth(0.46, 1, p) * (1 - smooth(1.01, 1.51, p));
      const yaw = 0.55 * turn + 0.13 * smooth(1.58, 2, p);
      const pitch = 0.065 * (1 - smooth(0.05, 0.41, p)) - 0.099 * turn - 0.156 * smooth(1.52, 2, p);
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
      gl.drawArrays(gl.TRIANGLES, 0, count);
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
