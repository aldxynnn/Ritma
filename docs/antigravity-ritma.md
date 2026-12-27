# RITMA • Brief for Antigravity

Act as the creative director, architectural visualization artist and senior graphics engineer for RITMA, an existing Flutter fitness platform. Implement a production-quality, scroll-controlled first-person tour of a premium urban wellness club. The goal is a place a real person would pay to train in. Deliver working code, original production assets, verification and a local preview.

## Protect the product

Read repository guidance and inspect the current app, tour renderer, Flutter bridge, navigation, auth, demo, booking and accessibility flows. Record the starting branch and commit. Create a new branch from this baseline before editing, preserving all existing work. Leave main, the baseline branch, running previews and their build directories intact. Use a unique local port and build directory. No publishing, pushing, merging or deployment until I review the local result and explicitly approve. Keep credentials, backend, data and business rules untouched.

## Study the visual references

- [Reference 1](https://www.instagram.com/reel/DgLEEL7NQKh/)
- [Reference 2](https://www.instagram.com/reel/DhVZbtboDYK/)
- [Reference 3](https://www.instagram.com/reel/Dg5Pe_kAS6x/)

Inspect accessible footage before designing. Describe the specific camera moves, perspective changes, lighting and pacing you actually observed and translate those principles into an original RITMA space. If access fails, say what was inaccessible and continue from this written direction. Do not reuse footage or third-party branding. Show me a concise shot plan, then implement and iterate in this session.

## Mandatory production pipeline

1. Author a coherent scene in Blender at real-world scale. Use Cycles to compute diffuse global illumination, contact shadows and bounced sunlight offline. Bake a separate UV set with padding, verify normals and seams, render local environment probes, and produce offline reference frames for the three main views. Supply an editable .blend file, reproducible build scripts and the exported maps. Specify the actual renderer, samples, dimensions and output files. Installing a package or supplying an unexecuted script does not complete this step.
2. Use Three.js for a live perspective camera, real depth, occlusion, glass doors, parallax, model rendering and restrained view-dependent reflections. Load optimized glTF/GLB assets exported from Blender, using Meshopt or Draco and compressed textures. Pack materials efficiently. Match the offline reference in browser color, light direction, shadow weight and exposure. Confirm the running page loads and uses each export.
3. Drive one paused, reversible GSAP timeline from the existing Flutter tour progress. Use a smooth 3D camera spline, physically plausible heading and gentle acceleration. Tie door travel, the camera turn and subtle exposure shifts to the same clock. Keep one input owner for wheel, trackpad, touch, keyboard and navigation. Use ScrollTrigger only if a real DOM scroll container owns progress. No double smoothing, forced scroll lock, autoplay takeover, frame sequence, background slideshow, image scaling or crossfades pretending to be a walk.
4. If a required tool is missing, attempt a local isolated installation from its official distribution. If still blocked, report the specific uncompleted step and deliver independent work. Never claim a bake, visual match or device test without evidence.

## Direct one continuous shot

- Start outside a pair of brass-edged glass doors at human eye height. Give the viewer a clear sightline through the entrance. Camera movement should make the nearby door jambs move faster than the distant rack. Preserve breathing room for the headline and one unmistakable primary action.
- Approach slowly. Catch the changing reflection on the glass, part both doors before the lens reaches them and pass under the lintel without a cut. Glance toward the reception desk, then settle on a working strength bay by sunlit windows.
- Reveal a quieter reformer studio through a second opening. Land on a recognizable machine with a tactile foreground, a midground subject and a layered background. Compose a separate portrait view with the subject above the copy and out of the navigation area. Reverse the entire shot at any speed with no pop or clipping.

## Art direction and rejection criteria

Use restrained hospitality design, warm walnut with correct grain direction, honed stone, brass reveals, dark powder-coated steel, matte flecked rubber flooring and warm indirect fixtures against cooler daylight. Let real light shape the space. Use physically sized texture repetition, roughness variation, normal detail, bevels, tight joints and careful contact shadows. Make reflections respond differently on rubber, glass, chrome and stone.

Model the equipment at plausible scale with actual supports, adjustment holes, J-hooks, collars, knurling, branded plates with readable weights, stitched padding, knurled grips, cable routing, pulley wheels, reformer springs, foot bars and neatly stored props. Vary placement purposefully. Inspect hero objects up close. Reject floating hardware, intersecting upholstery, stretched decals, sterile repeated boxes, lighting leaks, blown highlights, dark crushed corners and shiny plastic surfaces.

Keep RITMA recognizable. Use its existing typography and lime accent with editorial restraint. Copy should describe an actual product benefit and lead to an existing action. Reject generic AI landing-page patterns including purple gradients, floating glass cards, particle fields, ornamental badges, generic marketing claims, fake stats and gratuitous motion. Remove decoration that competes with the architecture or the sign-in and demo paths.

## Performance and delivery

- Target 60 fps on a mainstream laptop and 45–60 fps on a midrange phone. Aim for under 4 MB of additional compressed tour assets at startup. Report measured bytes separately from Flutter. Cap pixel ratio, batch repeated geometry, cull hidden rooms, simplify reflections while moving and restore a detailed still. Render only on demand. Avoid work on hidden tabs and dispose of all GPU resources and listeners.
- Keep text and controls responsive from first paint. Provide a well-composed static or lightweight accessible alternative for reduced motion, unavailable WebGL2, context loss or failed assets. Keep sign-in and demo usable throughout.
- Test a release build at 1366×768, 1440×900, 390×844 and 360×800, plus landscape. Check slow scrolling, rapid reversal mid-door, touch swipes, keyboard, tab navigation, direct jumps, resizing, repeated entry and exit, reduced motion, sign-in and demo. Capture the entrance, threshold, strength and studio views. Inspect the screenshots against the offline references. Correct the most visible differences and retest before presenting.
- Report device, browser, resolution, cold load, average and p95 frame intervals during motion, console errors, and any gaps. Separate emulation from real-device measurements. Run the repository's analyzer, test suite, renderer tests and production build. Keep the preview free of diagnostic overlays.
- Return baseline and new preview links, branch and local commit, screenshots, source and license provenance, generated file sizes, bake and build commands, measured results and remaining limitations. Explain exactly which visual improvements are live in the browser. Wait for my approval before changing main.
