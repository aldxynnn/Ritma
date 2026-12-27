import test from 'node:test';
import assert from 'node:assert/strict';
import { makeDolly } from './dolly.mjs';
import { buildClub } from './geometry.mjs';

test('light atlas has a gutter and never includes a sliding door', () => {
  const { data, lightUV, faces, ranges } = buildClub();
  assert.equal(data.length / 13, ranges.at(-1).limit);
  assert.equal(lightUV.length, (data.length / 13) * 2);
  assert.ok(faces.length > 0);
  let last = 0;
  for (const { first, limit } of ranges) {
    assert.equal(first, last);
    assert.ok(limit > first && limit % 3 === 0);
    last = limit;
  }
  for (const { start, x, y, w, h } of faces) {
    assert.ok(x > 0 && y > 0 && x + w < 2048 && y + h < 2048);
    assert.equal(data[start * 13 + 12], 0);
    assert.equal(lightUV[start * 2], 2 * x + 1);
    assert.equal(lightUV[start * 2 + 1], 2 * y + 1);
  }
});

for (const aspect of [16 / 9, 390 / 844]) {
  test('seek is reversible and both doorways are clear at aspect ' + aspect, () => {
    const dolly = makeDolly();
    try {
      const { camera, pose, seek } = dolly;
      const frame = () => [
        ...camera.position,
        ...camera.quaternion,
        camera.fov,
        pose.entry,
        pose.studio,
        pose.exposure,
      ];
      const path = [];
      // At the centre of the photo split the entry must be framed head-on.
      seek(0.105, aspect);
      assert.ok(Math.abs(camera.position.x) < 0.025);
      assert.equal(Math.abs(camera.rotation.y), 0);
      assert.equal(pose.entry, 0);
      let previous = -Infinity;
      for (let i = 0; i <= 400; i++) {
        seek(i / 200, aspect);
        const depth = -camera.position.z;
        assert.ok(depth > previous);
        previous = depth;
        if (Math.abs(depth) < 0.5 || Math.abs(depth - 16) < 0.5) {
          assert.ok(Math.abs(camera.position.x) < 0.35);
          assert.ok((depth < 1 ? pose.entry : pose.studio) > 1.3);
        }
        assert.ok(frame().every(Number.isFinite));
        path.push(frame());
      }
      for (let i = 400; i >= 0; i--) {
        seek(i / 200, aspect);
        assert.ok(frame().every((v, j) => Math.abs(v - path[i][j]) < 1e-5));
      }
      assert.equal(pose.entry, 0);
      assert.equal(pose.studio, 0);
    } finally {
      dolly.dispose();
    }
  });
}
