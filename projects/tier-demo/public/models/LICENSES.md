# Bundled 3D models: licences

| File | What | Source | Licence |
|---|---|---|---|
| m1.glb, m1_lod.glb | Male base mesh, rigged (163-bone MakeHuman-style rig), A-pose | Innerscene library, "Male base mesh - 3D Person, Rigged A-pose": https://www.innerscene.com/tools/library/3d-parts/male-base-mesh-3d-person-rigged-a-pose-380e6d89 | CC0 1.0 (public domain). Page text: "Public domain (CC0). Free to use, modify and redistribute for any purpose, including commercially, with no credit required." Built from MakeHuman CC0 assets. |
| f1.glb, f1_lod.glb | Female base mesh, same rig | Innerscene library, "Female base mesh - 3D Person, Rigged A-pose": https://www.innerscene.com/tools/library/3d-parts/female-base-mesh-3d-person-rigged-a-pose-dba97ed5 | CC0 1.0 (same wording). |

CC0 deed: https://creativecommons.org/publicdomain/zero/1.0/ . Licence text verified on both pages 2026-12-21.

Modifications (allowed under CC0): eye/teeth/eyebrow/nail sub-meshes removed, UVs dropped, decimated with meshoptimizer via
glTF-Transform (m1/f1 about 28.9k triangles; *_lod about 4.8k triangles). Clothing, shoes, hair and eyes are generated in
code (src/kit/Human.tsx) from the body mesh at load time.

## Adding a model
1. Only CC0, or CC-BY with the credit line added here and on an end card. CC BY-SA (e.g. BodyParts3D) makes the film's
   derivative assets share-alike too: allowed, but record it here and credit it on screen. Never NC/ND/"editorial only"
   models in a film you may monetise, and never a model whose page does not state a licence.
2. Record: file, source page URL, the licence sentence quoted from the page, date checked, and what you changed.
3. Keep GLBs small (< 5 MB each): `npx @gltf-transform/cli optimize in.glb out.glb --compress meshopt` (or draco).
