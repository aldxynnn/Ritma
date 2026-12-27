"""Offline diffuse transport for the walk. Only numerical ray queries, no runtime Python."""
import json
from pathlib import Path
import sys

from embreex import mesh_construction, rtcore_scene
import numpy as np

folder = Path(sys.argv[1])
vertices = np.fromfile(folder / 'vertices.bin', '<f4').reshape(-1, 13)
faces = json.loads((folder / 'faces.json').read_text())
triangles = vertices.reshape(-1, 3, 13)
# Decals, the canopy panorama and the moving partition are not occluders.
triangles = triangles[((triangles[:, 0, 9] < 8) | (triangles[:, 0, 9] == 40)) & (triangles[:, 0, 9] != 6)
                      & (triangles[:, 0, 12] == 0)]
scene = rtcore_scene.EmbreeScene()
mesh = mesh_construction.TriangleMesh(scene, triangles[:, :, :3].copy())
atlas = np.zeros((2048, 2048, 3), np.uint8)
sun = np.array([1, .54, .68], 'f')
sun /= np.linalg.norm(sun)
samples = 72


def trace(origins, normals):
    # Cosine weighted Fibonacci hemisphere in each axis-aligned face's frame.
    tangent = normals[:, [2, 0, 1]]
    bitangent = np.cross(normals, tangent)
    light = np.zeros_like(origins)
    for i in range(samples):
        u = (i + .5) / samples
        angle = i * 2.399963
        direction = (tangent * float(np.cos(angle) * u**.5)
                     + bitangent * float(np.sin(angle) * u**.5)
                     + normals * (1-u)**.5)
        hit = scene.run(origins, direction, output=1)
        dist = hit['tfar']
        ids = hit['primID']
        # The open window contributes cool diffuse skylight.
        light += np.minimum(dist[:, None] * 1.7, 1.) * .30
        light += (ids < 0)[:, None] * np.array([.89, 1.02, 1.19], 'f')
        ok = (ids >= 0) & (dist > .005)
        if not ok.any():
            continue
        indices = ids[ok]
        surfaces = triangles[indices, 0, 3:10]
        light[ok] += (surfaces[:, 6:] == 4) * np.array([2.7, 1.92, 1.22], 'f')
        facing = (surfaces[:, :3] * sun).sum(axis=1)
        valid = facing > 0
        point = origins[ok] + direction[ok] * dist[ok, None]
        rays = point[valid] + .004 * surfaces[valid, :3]
        if not rays.size:
            continue
        clear = scene.run(rays, np.broadcast_to(sun, rays.shape).copy()) < 0
        bounced = surfaces[valid, 3:6] ** 1.7 * facing[valid, None] * clear[:, None]
        light[np.flatnonzero(ok)[valid]] += bounced * np.array([3.6, 2.68, 1.63], 'f')
    return np.sqrt(.012 + light / samples)


def bake(batch):
    coords, normals, dst = [], [], []
    for f in batch:
        w, h, x, y = (f[k] for k in ('w','h','x','y'))
        a, b, _, _, _, d = vertices[f['start']:f['start']+6]
        j, i = np.indices((h, w), dtype='f')
        uv = lambda t, n: (t.reshape(-1, 1) + .16) / (n - .68)
        coords.append(a[:3] + (b[:3]-a[:3])*uv(i,w) + (d[:3]-a[:3])*uv(j,h) + a[3:6]*.003)
        normals.append(np.broadcast_to(a[3:6], (w*h, 3)))
        dst.append((w,h,x,y))
    result = trace(np.concatenate(coords), np.concatenate(normals))
    offset = 0
    for w,h,x,y in dst:
        lit = result[offset:offset+w*h].reshape(h,w,3)
        # Filter only within the face to avoid bleeding across thin walls.
        padded = np.pad(lit, ((1,1),(1,1),(0,0)), mode='edge')
        lit = .4*lit + .15*(padded[1:-1,:-2]+padded[1:-1,2:]+padded[:-2,1:-1]+padded[2:,1:-1])
        atlas[y-1:y+h+1,x-1:x+w+1] = np.clip(
            np.pad(lit, ((1,1),(1,1),(0,0)),mode='edge')*164,0,255)
        offset += w*h


batch = []
size = 0
for f in faces:
    batch.append(f)
    size += f['w']*f['h']
    if size >= 130000:
        bake(batch)
        print('Baked', size, 'samples', flush=True)
        batch, size = [], 0
if batch:
    bake(batch)
atlas.tofile(folder/'bounce.bin')
