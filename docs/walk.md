# RITMA web walkthrough

Flutter drives the WebGL 2 camera in `web/walk/club.js` from the tour position. The renderer draws on movement, resize or texture arrival. While stationary it uses no ongoing animation loop. The initial poster hides the first render. Small screens use an 860,000 pixel budget for the 3D layer. On small screens the floor reflection is restored once the camera rests. After repeated slow frames the renderer suspends floor reflections and scales that layer down. Flutter still draws the controls at the display resolution. After motion settles, the renderer restores a detailed frame.

The checked-in WebP assets are sufficient to run or build the app. The following tools are only for changing those assets.

## Lighting

`bounce.webp` stores indirect illumination and contact shadows for static rectangular surfaces. The client and offline baker share one deterministic surface layout. Rebuild this file after changing geometry, material identifiers, face order or packing. The moving doors use separate lighting.

From the repository root, install the offline dependencies in isolated directories and run the baker. These examples use PowerShell.

```powershell
New-Item -ItemType Directory -Force build/maps
npm install --prefix build/materials sharp@0.35.6
python -m pip install --target build/bake-tools numpy embreex
$env:NODE_PATH = (Resolve-Path build/materials/node_modules).Path
$env:PYTHONPATH = (Resolve-Path build/bake-tools).Path
node scripts/walk_assets.cjs --lighting
```

The bake uses Embree to trace a cosine-weighted hemisphere at each sample point and a secondary visibility ray toward the sun. Slatted walls, shelving and individual machines occlude those rays. Rendering uses a separate depth map for direct sunlight.

## Material sources

The material textures come from [Poly Haven under CC0](https://polyhaven.com/license). The layers in order are [American Walnut Veneer](https://polyhaven.com/a/american_walnut_veneer), [Rubber Tiles](https://polyhaven.com/a/rubber_tiles), [Marble 01](https://polyhaven.com/a/marble_01) and [Wood Floor](https://polyhaven.com/a/wood_floor).

To repack the maps, save each source's 1K JPEG diffuse, OpenGL normal and roughness maps in `build/maps` as `<asset_id>-Diffuse.jpg`, `<asset_id>-nor_gl.jpg` and `<asset_id>-Rough.jpg`. Use the asset ID from the link, for example `wood_floor-Diffuse.jpg`. Run `node scripts/walk_assets.cjs --materials` with the Node path above. The script packs four independently tiled layers into `albedo.webp` and `surface.webp`. The latter stores the two tangent-space normal components and roughness.

## Review

Try the release build at desktop and phone widths. Scroll slowly, reverse partway, pass through the studio threshold and check that the reflections track the camera. Disable animations to check the static scenes. Browser emulation checks layout only. Measure GPU performance on the intended devices.
