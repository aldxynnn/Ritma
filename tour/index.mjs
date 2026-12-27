import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer/decoder';
import { makeDolly } from './dolly.mjs';
import { buildClub } from './geometry.mjs';
import { signage, plateFaces, noiseMap } from './decals.mjs';
import { vertexShader, fragmentShader } from './shaders.mjs';

const asset = (name) => new URL('walk/' + name, document.baseURI).href;
const uniform = (value) => ({ value });
function canvasTexture(source) {
  const tex = new T.CanvasTexture(source);
  tex.flipY = false;
  return tex;
}

function room(scene, material) {
  const { data, lightUV, ranges } = buildClub();
  const stream = new T.InterleavedBuffer(data, 13);
  const attributes = { lightUV: new T.BufferAttribute(lightUV, 2) };
  let offset = 0;
  for (const [name, size] of Object.entries({
    position: 3,
    normal: 3,
    color: 3,
    material: 1,
    uv: 2,
    sliding: 1,
  })) {
    attributes[name] = new T.InterleavedBufferAttribute(stream, size, offset);
    offset += size;
  }
  return ranges.map((range, i) => {
    const geometry = new T.BufferGeometry();
    for (const [name, attr] of Object.entries(attributes)) geometry.setAttribute(name, attr);
    geometry.setDrawRange(range.first, range.limit - range.first);
    const mesh = new T.Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = i;
    scene.add(mesh);
    return { mesh, ...range };
  });
}

// Blender's exporter already maps Z-up to Three's Y-up. Flatten the
// transforms once, preserving the authored smooth normals and indices.
function hardware(group, material) {
  const meshes = [];
  group.updateMatrixWorld(true);
  group.traverse((child) => {
    if (!child.isMesh) return;
    const g = child.geometry;
    const m = child.material;
    const n = g.attributes.position.count;
    const pos = new Float32Array(n * 3),
      norm = new Float32Array(n * 3),
      color = new Float32Array(n * 3);
    const temp = new T.Vector3();
    const normalMatrix = new T.Matrix3().getNormalMatrix(child.matrixWorld);
    const lamp = m.emissive.getHex() !== 0;
    const col = lamp ? new T.Color(1, 0.865, 0.65) : m.color.clone().convertLinearToSRGB();
    for (let i = 0; i < n; i++) {
      temp.fromBufferAttribute(g.attributes.position, i).applyMatrix4(child.matrixWorld);
      temp.z *= -1;
      temp.toArray(pos, i * 3);
      temp.fromBufferAttribute(g.attributes.normal, i).applyNormalMatrix(normalMatrix);
      temp.z *= -1;
      temp.toArray(norm, i * 3);
      col.toArray(color, i * 3);
    }
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    g.setAttribute('normal', new T.BufferAttribute(norm, 3));
    g.setAttribute('color', new T.BufferAttribute(color, 3));
    g.setAttribute(
      'material',
      new T.BufferAttribute(new Float32Array(n).fill(lamp ? 4 : m.metalness > 0.4 ? 5 : 0), 1),
    );
    g.setAttribute('sliding', new T.BufferAttribute(new Float32Array(n), 1));
    for (const name of ['uv', 'lightUV'])
      g.setAttribute(name, new T.BufferAttribute(new Float32Array(n * 2), 2));
    const mesh = new T.Mesh(g, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = 40;
    meshes.push(mesh);
    m.dispose();
  });
  return meshes;
}

function create(canvas, context) {
  const renderer = new T.WebGLRenderer({ canvas, context, antialias: true, alpha: false });
  renderer.setClearColor(0x292320);
  const scene = new T.Scene();
  const dolly = makeDolly();
  const { camera, pose } = dolly;
  const uniforms = {
    lettering: uniform(canvasTexture(signage())),
    plates: uniform(canvasTexture(plateFaces())),
    grain: uniform(canvasTexture(noiseMap())),
    probe: uniform(null),
    greenery: uniform(null),
    irradiance: uniform(null),
    albedo: uniform(null),
    detail: uniform(null),
    lit: uniform(false),
    textured: uniform(false),
    mirror: uniform(null),
    resolution: uniform(new T.Vector2()),
    mirrorPass: uniform(false),
    glossy: uniform(false),
    eye: uniform(new T.Vector3()),
    exposure: uniform(1),
    entry: uniform(0),
    studio: uniform(0),
  };
  uniforms.grain.value.wrapS = uniforms.grain.value.wrapT = T.RepeatWrapping;
  const material = new T.RawShaderMaterial({
    alphaToCoverage: true,
    uniforms,
    vertexShader,
    fragmentShader,
    side: T.DoubleSide,
    glslVersion: T.GLSL3,
  });
  const sections = room(scene, material);
  const reflection = new T.WebGLRenderTarget(1, 1, {
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  });
  const glass = new T.PlaneGeometry(1.21, 2.9);
  const glassMaterial = new T.ShaderMaterial({
    uniforms: { probe: uniforms.probe },
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec3 v;
   varying vec2 st;
   void main(){
     vec4 world=modelMatrix*vec4(position,1.);
     v=world.xyz-cameraPosition; st=uv;
     gl_Position=projectionMatrix*viewMatrix*world;
   }`,
    fragmentShader: `uniform sampler2D probe;
   varying vec3 v;
   varying vec2 st;
   void main(){
     vec3 r=normalize(v);
     vec3 sky=texture2D(probe,vec2(.5+atan(r.x,-r.z)*.159,.5-asin(r.y)*.318)).rgb;
     float rim=1.-smoothstep(.0,.035,min(st.x,1.-st.x));
     float frost=(1.-smoothstep(.001,.002,abs(st.y-.409)))*.66;
     float stripe=abs(fract(st.x*18.-st.y*12.)-.5);
     frost+=.39*(1.-smoothstep(.09,.16,stripe))*(1.-smoothstep(.007,.008,abs(st.y-.425)));
     vec3 col=mix(sky*vec3(.78,.94,1.1),vec3(.95,.87,.71),frost+rim*.46);
     gl_FragColor=vec4(col,.21+.22*pow(1.-abs(r.z),3.)+rim*.25+frost*.73);
   }`,
  });
  const doors = [-1, 1].map(() => new T.Mesh(glass, glassMaterial));
  scene.add(...doors);
  let released = false,
    position = 0,
    quality = 1,
    slow = 0,
    fast = 0,
    last = 0,
    settle,
    queued;
  const compact = () => Math.min(canvas.clientWidth, canvas.clientHeight) < 550;
  function invalidate() {
    if (!released && !queued)
      queued = requestAnimationFrame(() => {
        queued = 0;
        render(true);
      });
  }
  const textures = new T.TextureLoader();
  let layers = 0;
  for (const [key, name] of Object.entries({
    irradiance: 'cycles.webp',
    greenery: 'canopy.jpg',
    probe: 'probe.webp',
    albedo: 'albedo.webp',
    detail: 'surface.webp',
  })) {
    const texture = textures.load(asset(name), (tex) => {
      if (released) {
        tex.dispose();
        return;
      }
      if (key === 'irradiance') uniforms.lit.value = true;
      if (key === 'albedo' || key === 'detail') {
        if (compact()) {
          const small = document.createElement('canvas');
          small.width = 512;
          small.height = 2048;
          small.getContext('2d').drawImage(tex.image, 0, 0, 512, 2048);
          tex.image = small;
        }
        if (++layers === 2) uniforms.textured.value = true;
      }
      invalidate();
    });
    texture.flipY = false;
    if (key === 'irradiance') {
      texture.generateMipmaps = false;
      texture.minFilter = T.LinearFilter;
    }
    uniforms[key].value = texture;
  }
  new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(
    asset('hardware.glb'),
    ({ scene: group }) => {
      const parts = hardware(group, material);
      if (released) {
        parts.forEach((part) => part.geometry.dispose());
        return;
      }
      scene.add(...parts);
      invalidate();
    },
    undefined,
    (err) => console.warn('RITMA hardware unavailable', err),
  );

  function render(still) {
    const width = canvas.clientWidth,
      height = canvas.clientHeight;
    if (released || !width || !height || context.isContextLost()) return;
    const mobile = compact();
    const aspect = width / height;
    const budget = mobile ? 840000 : 1550000;
    const scale = (still ? 1 : quality) * Math.min(devicePixelRatio, Math.sqrt(budget / (width * height)));
    const w = Math.max(1, Math.round(width * scale)),
      h = Math.max(1, Math.round(height * scale));
    if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false);
    dolly.seek(position, aspect);
    const { x, y, z: back } = camera.position;
    const z = -back;
    uniforms.eye.value.set(x, y, z);
    uniforms.entry.value = pose.entry;
    uniforms.studio.value = pose.studio;
    uniforms.exposure.value = pose.exposure;
    uniforms.resolution.value.set(w, h);
    doors.forEach((d, i) => d.position.set((i ? 1 : -1) * (0.615 + pose.entry), 1.51, 0.082));
    const heading = -camera.rotation.y,
      sy = Math.sin(heading),
      cy = Math.cos(heading);
    const pitch = camera.rotation.x;
    const lens = camera.projectionMatrix.elements[5];
    for (const { mesh, end, studio, bounds } of sections) {
      mesh.visible = end >= z - 0.16 && (!studio || pose.studio > 0);
      if (!mesh.visible || !bounds) continue;
      const [cx, cz, hx, hz] = bounds;
      const dx = cx - x,
        dz = cz - z;
      const horizontal = Math.abs(cy * dx - sy * dz) - cy * hx - Math.abs(sy) * hz;
      const far =
        Math.cos(pitch) * (sy * dx + Math.abs(sy) * hx + cy * (dz + hz)) +
        Math.abs(Math.sin(pitch)) * (y + 2.5);
      mesh.visible = horizontal * lens <= aspect * far;
    }
    const glossy = still || (!mobile && quality > 0.98);
    uniforms.glossy.value = glossy;
    if (glossy) {
      reflection.setSize(
        Math.max(1, Math.round(Math.min(432, 432 * aspect))),
        Math.max(1, Math.round(Math.min(432, 432 / aspect))),
      );
      uniforms.mirror.value = null;
      uniforms.mirrorPass.value = true;
      sections[0].mesh.visible = false;
      doors.forEach((d) => (d.visible = false));
      renderer.setRenderTarget(reflection);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      uniforms.mirrorPass.value = false;
      uniforms.mirror.value = reflection.texture;
      sections[0].mesh.visible = true;
    }
    doors.forEach((d) => (d.visible = pose.entry < 1.32));
    renderer.render(scene, camera);
  }
  function draw(p) {
    if (released || !Number.isFinite(p)) return;
    const now = performance.now(),
      dt = now - last;
    last = now;
    if (dt > 230) {
      slow = fast = 0;
    } else if (dt > 24) {
      slow++;
      fast = 0;
    } else if (dt > 5) {
      fast++;
      slow = Math.max(0, slow - 0.4);
    }
    if (slow >= 4) {
      quality = Math.max(0.62, quality - 0.19);
      slow = 0;
    }
    if (fast > 100) {
      quality = Math.min(1, quality + 0.19);
      fast = 0;
    }
    position = T.MathUtils.clamp(p, 0, 2);
    clearTimeout(settle);
    render(false);
    if (compact() || quality < 1) settle = setTimeout(invalidate, 175);
  }
  const observer = new ResizeObserver(invalidate);
  observer.observe(canvas);
  return {
    draw,
    dispose() {
      released = true;
      clearTimeout(settle);
      cancelAnimationFrame(queued);
      observer.disconnect();
      dolly.dispose();
      scene.traverse((o) => o.geometry?.dispose());
      for (const { value } of Object.values(uniforms))
        if (value?.isTexture && value !== reflection.texture) value.dispose();
      material.dispose();
      glassMaterial.dispose();
      reflection.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

window.ritmaWalk = (canvas) => {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: true });
  if (!gl) return null;
  try {
    return create(canvas, gl);
  } catch (error) {
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    console.error(error);
    return null;
  }
};
