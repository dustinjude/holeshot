#!/bin/sh
# Makes everything in public/skis again: sh make.sh <scratch folder> <python> <python with Blender's module>
# The ski is built from numbers in hull.py. The two riders are cut down from models-source/hero-race.glb and racer-45.glb, with every maker's mark painted out.
set -e
T=$(cd "$(dirname "$0")" && pwd); M=$T/../../../models-source; W=$1; P=$2; B=$3; OUT=$T/../../public/skis
mkdir -p "$W/pics" "$W/hero" "$W/racer-45"; cd "$W"
g++ -O3 -march=native -shared -fPIC -o libbvh.so "$T/bvh.cpp" -lpthread; g++ -O3 -march=native -shared -fPIC -o libras.so "$T/ras.cpp"
"$P" "$T/paint.py" "$W"; node "$T/pack.mjs" ski.glb "$OUT/ski.glb"
rider() { # name, source, full size triangles, their share kept in the head, colour picture, normal picture, rough picture, rounds of smoothing
  "$P" "$T/rider_bind.py" "$2" "$1" 1.80; "$P" "$T/rider_smooth.py" "$1" "$8"
  HEAD=$4 HAND=.9 nice "$B" "$T/rider_cut.py" "$1" "$3" "$1-l0.npz"; nice "$B" "$T/rider_cut.py" "$1" 1800 "$1-l2.npz"
  nice "$P" "$T/rider_bake.py" "$1" 2048 "$5" "$6" "$7"; }
"$P" "$T/extract.py" "$M/people/hero-race.glb" hero; "$P" "$T/extract.py" "$M/racer-45.glb" racer-45
rider hero "$M/people/hero-race.glb" 24000 .45 hero/img1.png hero/img0.png hero/img2.png 14
"$P" "$T/hero_paint.py"; "$P" "$T/hero_pack.py" hero 2048 2048; "$P" "$T/rider_open.py" hero; node "$T/pack.mjs" hero.glb "$OUT/hero.glb"
rider racer "$M/racer-45.glb" 9000 .8 racer-45/img1.jpeg racer-45/img0.png racer-45/img2.png 6
"$P" "$T/racer.py"; "$P" "$T/rider_open.py" racer; node "$T/pack.mjs" racer.glb "$OUT/racer.glb"
