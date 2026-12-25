# Luana (models/people/luana)

A new woman, not in the story yet and not used by the game: nothing loads her. Luana is a working name. Her face comes from a
picture of an invented woman Dustin made in Tripo; the picture's swimwear was replaced with a red summer dress.

Order: clean (the portrait with the hair off her cheek and the lips closed), fit, warp, unfold, then `head.sh` (smile: evens the
halves, opens the smile and cuts out the teeth; eyes; level), `all.sh <skin size>` (skin, manf, kitr and kitpaintr for the clothes,
bodyskin, waves for the hair, look to assemble), `build.sh` (exportv for the skeleton and clips, then `tools/hero/pack.mjs`), and
`node tools/next/lod.mjs luana --head-err .012`.

`waves.py` is the better hair method: two solid sheets a side with the strands drawn on, instead of the thin strips in
`../vale/curls.py`. It works on Vale's head too (`waves.py <head> <man> <kit>`).

The scripts were written for a scratch folder, so their paths need changing. They share `../vale/`'s helpers (headlib, ras, tilt,
hairreg, noise3, lmk, g), and the base body, the face library (ICT-FaceKit) and the fitted data are not kept here. The finished
model before packing is in `models-source/people/luana/`; Blender opens `hero.gltf` directly.
