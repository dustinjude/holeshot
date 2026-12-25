# Vale (models/people/vale-miami)

Her head is fitted to a picture (an invented woman, from Dustin's own Meshy model), joined to a CC0 base body, dressed, and
put on the skeleton and clips of the old model in `models/people/vale/`.

Order: fit, warp, unfold, eyes, level, skin, manf (head and body joined), kitv and kitpaint (clothes), bodyskin, curls
(hair), look (assembles it), exportv (skeleton and clips), then `tools/hero/pack.mjs`, then
`node tools/next/lod.mjs vale-miami --head-err .012`. `build.sh` runs the last part.

The scripts were written for a scratch folder, so their paths need changing, and the base body, the face library
(ICT-FaceKit) and the fitted head and body data are not kept here. The finished model before packing is in
`models-source/people/vale-miami/`: change that for small edits.
