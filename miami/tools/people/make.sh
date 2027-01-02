#!/bin/sh
# Makes everything in public/people again, and the plan of the decks: sh make.sh <scratch folder> <folder of the assets> <python> <python with Blender's module>
# The first python needs numpy, scipy, pillow and mediapipe (which wants the libraries libegl1 and libgles2), and TASK has to name Google's face_landmarker.task, the model its
# face finder runs on. All of it takes about five minutes.
#
# The people are built from MakeHuman's assets, which their makers put under CC0 in September 2020; the head of every file says so. The folder of the assets holds
#   sys/        clothes, hair, skins and eyebrows: makehuman_system_assets_cc0.zip from files.makehumancommunity.org/asset_packs/makehuman_system_assets
#   mpfb/data/  the base mesh, the targets that shape it and its weights, as they come with MakeHuman's add-on for Blender (MPFB 2). Its program code is under another
#               licence, and nothing of that is used or copied here.
# Every body is a grown-up: only the targets for adults are ever read (mh.py). Pictures on tops are never used, because some of them carry a sign or a name (cloth.py).
#
# people.py  who there is: build, skin type, hair, clothes            mh.py    reads the assets                form.py, rays.py  small helpers
# body.py    shapes and dresses them, and stands them at ease         lod.py   cuts them down to four levels
# cloth.py   the picture of folds, seams and faces                    faces.py the faces as the simpler levels wear them
# The four of the story have faces of their own, made from pictures of people who do not exist (art/faces): front/ holds each of them from straight ahead in even light.
# marks.py   where a face finder's marks lie on the base mesh     likeness.py shapes a head after a picture        cast.py   their faces, hair and jackets in one picture
# pack.py    slopes, shade, weights, and the file                     decks.ts where one can stand on every boat; run that again whenever a boat has changed
set -e
T=$(cd "$(dirname "$0")" && pwd); OUT=${OUT:-$T/../../public/people}; W=$1; export MH=$2; P=$3; B=$4
export PYTHONPATH=$T/../skis PYTHONDONTWRITEBYTECODE=1
mkdir -p "$W/w" "$OUT"; cd "$W"
nice "$P" "$T/marks.py" w/marks.npz
for n in kesia linwood philomene renan; do nice "$P" "$T/likeness.py" w $n "$T/../../art/faces/front/$n.jpg" || [ -s w/$n-like.npz ]; done
nice "$P" "$T/body.py" w; nice "$B" "$T/lod.py" w
nice "$P" "$T/cloth.py" cloth.png; nice "$P" "$T/faces.py" w cloth.png folk.png
"$P" -c "from PIL import Image; Image.open('folk.png').save('folk.webp', 'WEBP', quality=80, method=6)"
nice "$P" "$T/cast.py" w cast.png; "$P" -c "from PIL import Image; Image.open('cast.png').save('cast.webp', 'WEBP', quality=88, method=5)"
nice "$P" "$T/pack.py" w folk.glb; node "$T/../skis/pack.mjs" folk.glb folk-small.glb 8 14
cp folk.webp cast.webp "$OUT/"; cp folk-small.glb "$OUT/folk.glb"
cd "$T/../.."; node --experimental-strip-types --no-warnings tools/people/decks.ts
