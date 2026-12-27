// Offline only. See docs/walk.md for the source maps and rebuild instructions.
const fs = require('node:fs');
const { join } = require('node:path');
const { execFileSync } = require('node:child_process');
const sharp = require('sharp');
fs.mkdirSync('build/maps', { recursive: true });
const folder = 'build/maps';
const output = 'web/walk';
const layers = ['american_walnut_veneer', 'rubber_tiles', 'marble_01', 'wood_floor'];
const size = 768;

async function materials() {
  const color = [],
    surface = [];
  for (const layer of layers) {
    const source = (map) =>
      sharp(join(folder, layer + '-' + map + '.jpg')).resize(size, size, { fit: 'fill' });
    color.push(await source('Diffuse').removeAlpha().raw().toBuffer());
    const normals = await source('nor_gl').removeAlpha().raw().toBuffer();
    const rough = await source('Rough').greyscale().raw().toBuffer();
    for (let i = 0; i < rough.length; i++) normals[i * 3 + 2] = rough[i];
    surface.push(normals);
  }
  const raw = { width: size, height: size * layers.length, channels: 3 };
  for (const [name, layers] of [
    ['albedo', color],
    ['surface', surface],
  ]) {
    await sharp(Buffer.concat(layers), { raw })
      .webp({ quality: 84, smartSubsample: true })
      .toFile(join(output, name + '.webp'));
  }
}

async function lighting() {
  if (!process.argv.includes('--encode')) {
    const { buildClub } = await import('../tour/geometry.mjs');
    const { data, faces, lightUV } = buildClub();
    if (faces.some((face) => !face.x)) throw Error('Overflow in walk light atlas');
    fs.writeFileSync(join(folder, 'vertices.bin'), data);
    fs.writeFileSync(join(folder, 'uv.bin'), lightUV);
    execFileSync(process.env.BLENDER_PYTHON || 'python', ['scripts/walk_cycles.py'], { stdio: 'inherit' });
  }
  execFileSync(process.execPath, [
    'node_modules/gltfpack/cli.js',
    '-i',
    join(folder, 'hardware.glb'),
    '-o',
    join(output, 'hardware.glb'),
    '-cc',
    '-vp',
    '16',
  ]);
  await sharp(join(folder, 'probe.png')).webp({ quality: 87 }).toFile(join(output, 'probe.webp'));
  const raw = { width: 2048, height: 2048, channels: 3 };
  await sharp(fs.readFileSync(join(folder, 'cycles.bin')), { raw })
    .blur(0.65)
    .webp({ quality: 93 })
    .toFile(join(output, 'cycles.webp'));
}

(async () => {
  if (!process.argv.includes('--lighting')) await materials();
  if (!process.argv.includes('--materials')) await lighting();
})();
