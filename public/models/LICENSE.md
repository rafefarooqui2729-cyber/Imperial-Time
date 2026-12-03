# 3D model licence and usage

## Bundled asset

- **File:** `public/models/imperial-chronograph.glb`
- **Description:** A generic, unbranded stainless-steel chronograph wristwatch with a
  silver dial, three blue counters, applied hour indices, steel case, pushers, crown
  and a three-link bracelet. It carries no brand marks and is not a model of any
  Rolex, Omega, Seiko, Jacob & Co. or other commercial product.
- **Source:** Innerscene 3D Parts Library — “Chronograph”
  <https://www.innerscene.com/tools/library/3d-parts/chronograph-7d3b072b>
- **Download:** <https://www.innerscene.com/api/library/chronograph-7d3b072b/download>
- **Licence:** **CC0 1.0 Universal (Public Domain Dedication)**
- **Licence text (as published on the source page):** “Public domain (CC0). Free to
  use, modify and redistribute for any purpose, including commercially, with no
  credit required.”
- **Licence reference:** <https://creativecommons.org/publicdomain/zero/1.0/>

Attribution is not required under CC0. The site nevertheless credits the source in
the viewer and in `src/lib/watch-assets.ts` because it is the honest thing to do.

## What was changed

The original download is kept at `public/models/chronograph-cc0.glb` (7.87 MB) for
provenance. The runtime asset was produced with:

```sh
npx @gltf-transform/cli optimize public/models/chronograph-cc0.glb public/models/imperial-chronograph.glb --texture-compress webp --texture-size 1024
```

The optimised file is 638 KB. It uses `EXT_texture_webp` and
`KHR_mesh_quantization`, both supported natively by three.js — no Draco or Meshopt
decoder is required at runtime. Geometry, materials, UVs, the dial, hands, indices,
bracelet and crystal are preserved. No animation or skin data is present.

## How it may be used

- The model may be presented as a generic studio/chronograph study.
- It must **not** be labelled as, or sold as, a specific branded watch, and it must
  not be used to illustrate a real catalogue piece it does not represent.
- The seeded “The Steel Chronograph” product is explicitly marked as a studio
  sample that is not for sale, and uses the same generated render as its photograph
  so that the photograph and the 3D view show the same object.
- Product photographs remain the primary representation on product pages. The 3D
  viewer is optional and only appears for products whose `model_3d` points at a
  real `.glb`/`.gltf` asset.

## Generated images

The codebase includes poster assets used as immediate fallbacks before the GLB
loads:

- `public/images/hero-watch-poster.webp` — hero fallback poster
- `public/images/steel-chronograph-render.webp` — sample product fallback image

**Environment limitation:** in this execution environment, headless Chrome/SwiftShader
could not reliably capture a same-model WebGL render, so the committed files are
temporary fallback images rather than renders produced from the GLB. The
viewer code still treats them only as pre-load/fallback imagery; the real 3D
model is the authoritative interactive asset. For a production-quality same-model
poster, render `/models/imperial-chronograph.glb` in a browser-capable environment
and replace these files.
