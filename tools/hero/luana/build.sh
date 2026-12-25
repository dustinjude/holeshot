#!/bin/bash
# skeleton, clips and packing: build.sh
cd /tmp/claude-0/-home-user-holeshot/59e2e5d6-71cb-5bae-ba22-1413c0f8b7bf/scratchpad/red; R=$PWD; export OMP_NUM_THREADS=3; mkdir -p tex gl; ../hero/ve/bin/python scripts/exportv.py > w/export.log 2>&1; grep -E "rror|total|joints" w/export.log
cp w/atlas.png tex/skin.png; cp w/body_base.png tex/body.png; cp w/body_nrm.png w/kit_nrm.png w/kit_rm.png w/hair_nrm.png w/eye.png tex/; cp w/kit_base.png tex/kit.png; cp w/hairtex.png tex/hair.png
./ve2/bin/python -c "
from PIL import Image
Image.new('RGB',(16,16),(255,150,0)).save('tex/skin_rm.png'); Image.new('RGB',(16,16),(255,175,0)).save('tex/strand_rm.png')"
cd /home/user/holeshot && node tools/hero/pack.mjs $R/gl $R/tex luana 2>&1 | tail -3 | cut -c1-160
