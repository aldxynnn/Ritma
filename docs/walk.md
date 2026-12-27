# RITMA web walkthrough

## Opening and guided playback

The first frame uses the existing athlete photograph. During the first 0.205 of the 0–2 journey, Flutter opens two diagonal panels over the live scene. The camera initially looks down the centre of the aisle. Keep its initial heading and lateral offset aligned with the entrance when editing `tour/dolly.mjs`. The glass starts moving at 0.132. Both the photo and the doors follow the same progress value on reverse scroll.

Explore spaces moves to the next stop. Play tour uses a slower pace and holds at the strength bay for three seconds before continuing to the studio. Pause, wheel, drag and manual navigation interrupt playback and cancel any pending transition. Reduced motion skips the animated cover and guided playback.

Flutter owns input, progress and navigation. The renderer in `tour/index.mjs` exposes `window.ritmaWalk(canvas)` and returns draw and dispose methods. The progress values 0, 1 and 2 correspond to the entrance, strength bay and reformer studio. The paused GSAP timeline in `tour/dolly.mjs` uses that progress directly. Three.js renders the camera path, sliding glass and timber doors, hardware and the changing reflection. Reduced motion uses still photographs. When WebGL2 is unavailable or the context is lost, the Flutter photo tour remains usable.

The compiled JS, compressed GLB and maps are checked into `web/walk`. A Flutter build requires neither Blender nor a local Node install. To edit the renderer, run these commands from the repository root.

```powershell
npm ci
npm run tour:test
npm run tour:build
```

The bundle carries GSAP licensing information in `club.js.LEGAL.txt`. Additional notices for Three.js and Meshoptimizer are in `THIRD_PARTY.txt`. Keep both alongside the compiled file.

## Lighting and geometry

`tour/geometry.mjs` generates the metre-scale shell, racks, equipment and light UVs for both the browser and Blender. The offline Python script imports this layout, constructs the extra bevelled hardware, exports the GLB, bakes static diffuse light with Blender Cycles (72 samples, direct and indirect, 2048 square) and renders a panoramic probe. The moving doors are excluded from the bake. The probe approximates the room's reflections on metal and glass. The browser adds tiled material maps, decals, shading and exterior foliage. The Blender scene is intended for lighting and geometry inspection.

Rebake after changing geometry, face ordering, lightmap packing, hardware or lights. Install the bake tools in an isolated environment once. These commands assume PowerShell, uv and the npm dependencies above.

```powershell
uv venv build/blender --python 3.13
uv pip install --python build/blender/Scripts/python.exe bpy==5.2.1 numpy==2.5.5
$env:BLENDER_PYTHON = "$PWD/build/blender/Scripts/python.exe"
npm run tour:bake
npm run tour:build
npm run tour:test
```

The intermediate scene and raw maps live in `build/maps`. The script uses gltfpack and sharp to generate `hardware.glb`, `cycles.webp` and `probe.webp`. To re-encode an existing bake, use `npm run tour:bake -- --encode`. For a quicker preview, set the CYCLES_SAMPLES environment variable to 12 and remove it before baking for release.

## Material sources

The material textures come from [Poly Haven under CC0](https://polyhaven.com/license). The layers in order are [American Walnut Veneer](https://polyhaven.com/a/american_walnut_veneer), [Rubber Tiles](https://polyhaven.com/a/rubber_tiles), [Marble 01](https://polyhaven.com/a/marble_01) and [Wood Floor](https://polyhaven.com/a/wood_floor).

To repack the maps, save each source's 1K JPEG diffuse, OpenGL normal and roughness maps in `build/maps` as `<asset_id>-Diffuse.jpg`, `<asset_id>-nor_gl.jpg` and `<asset_id>-Rough.jpg`. Use the asset ID from the link, for example `wood_floor-Diffuse.jpg`. Run `node scripts/walk_assets.cjs --materials` after npm ci. The script packs four independently tiled layers into `albedo.webp` and `surface.webp`. The latter stores the two tangent-space normal components and roughness.

## Performance and review

The tour draws on movement, asset arrival and resize. The 3D buffer is capped at 1.55 million pixels on large screens or 840,000 on small screens. Slow frames lower only the 3D resolution while moving. Small screens and slower devices skip the extra floor reflection pass during motion. A detailed frame is restored after 175 ms of inactivity. Flutter controls keep their native resolution.

To keep earlier previews in `build/web` and `build/hybrid`, build with `flutter build web --release --no-web-resources-cdn --dart-define=ENABLE_DEMO_MODE=true --output "$PWD/build/reveal"` and serve that separate folder on another local port.

Try the release build at desktop and phone widths. Scroll slowly, reverse partway, pass through the studio threshold and check that the reflections track the camera. Disable animations to check the static scenes. Browser emulation checks layout only. Measure GPU performance on the intended devices.
