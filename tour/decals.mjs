import { signs } from './geometry.mjs';
function surface(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas.getContext('2d');
}
export function plateFaces() {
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
export function signage() {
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
export function noiseMap() {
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
