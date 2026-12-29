# BMW M4 Competition · 3D Studio

[Open the GitHub Pages preview](https://mahin98250.github.io/bmw-m4-3d-experience/)

The scroll tour moves from a three-quarter view to the side, grille and rear. Select **Configure** to rotate the car by dragging, use the camera presets, or focus the car and press the arrow keys. Home and End jump to the ends of the rotation range. Escape leaves the studio. Paint and lighting choices carry through the tour.

## Run locally

Serve the repository root with a static server. For example, run `python3 -m http.server 8000` and open [localhost](http://localhost:8000/). No build or network dependency is required. Serving over HTTP keeps canvas pixel access available for the turntable.

## How it works

- `js/main.js` manages navigation, input, the camera path and the render loop. It stops requesting frames when idle and honours reduced motion.
- `js/scene.js` sets up the studio lights, contact shadows and blurred floor reflection. `js/camera.js` fits the car to the viewport.
- `js/car.js` defines materials, body sections and mesh helpers. `js/parts.js` sets the load order of the bonnet, cabin, front and rear assemblies, wheels, tyres, batching and camera scripts.
- `js/batch.js` combines fixed geometry by material while allowing the wheel assemblies to turn independently.
- `js/frames.js` uses 36 views rendered from the same model if WebGL is unavailable. Rotation advances in 10° steps. Each WebP includes a mask for changing paint and lights. Colours are approximate in this mode.
- The Three.js r128 distribution and its MIT license are in `vendor/`.

## Checks and optional regeneration

Run `node --test tests/*.cjs` for resource, script, mask and turntable checks.

To render the model offline, use Node 24 with EGL support. Install the optional renderer with `npm install --prefix tools --no-save --package-lock=false @napi-rs/canvas@1.2.1 webgl-node@1.7.1`. On headless Linux with Mesa, set `EGL_PLATFORM=surfaceless`.

- `node tools/turntable.mjs --check` renders five key views and checks framing, pixels and graphics errors without writing assets.
- `node tools/turntable.mjs --keyframes` writes the five main views and poster.
- `node tools/turntable.mjs --intermediate` writes the remaining 31 views. If the silhouette changes, update the projected spans in `js/frames.js` using the values printed by the renderer.

## Publishing

The `gh-pages` branch serves the static files from its root. Its contents are `index.html`, `styles.css`, `.nojekyll`, `assets/`, `js/` and `vendor/`. Keep those files together when updating the preview.

Independent concept, unaffiliated with BMW AG. The model and finishes are artistic approximations. BMW and M are trademarks of BMW AG.
