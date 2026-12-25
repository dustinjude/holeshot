#!/bin/bash
cd /tmp/claude-0/-home-user-holeshot/59e2e5d6-71cb-5bae-ba22-1413c0f8b7bf/scratchpad/vale; export OMP_NUM_THREADS=2; PY=./ve2/bin/python; set -e
$PY scripts/curls.py w/head2e.npz w/man1.npz | tail -1; $PY scripts/look.py w/head2e.npz w/man1.npz out/look > /dev/null; ../hero/ve/bin/python scripts/exportv.py 2>&1 | grep -E "rror|total|keys"
cp w/atlas.png tex/skin.png; cp w/body_base.png tex/body.png; cp w/body_nrm.png tex/; cp w/kit_base.png tex/kit.png; cp w/kit_nrm.png w/kit_rm.png w/eye.png tex/; cp w/hairtex.png tex/hair.png; cd /home/user/holeshot; node tools/hero/pack.mjs $OLDPWD/gl $OLDPWD/tex vale-miami 2>&1 | grep vale | cut -c1-60
