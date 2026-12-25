#!/bin/bash
# everything after the head: all.sh <skin size>
cd /tmp/claude-0/-home-user-holeshot/59e2e5d6-71cb-5bae-ba22-1413c0f8b7bf/scratchpad/red; export OMP_NUM_THREADS=2; PY=./ve2/bin/python; rm -f w/fail
( $PY scripts/skin.py w/head2.npz pics/m-face.png ${1:-1024} > w/skin.log 2>&1 || echo skin >> w/fail ) & SK=$!
$PY scripts/manf.py w/head3.npz w/man1.npz > w/manf.log 2>&1 || echo manf >> w/fail
$PY scripts/kitr.py w/man1.npz w/head3.npz > w/kit.log 2>&1 || echo kit >> w/fail
wait $SK
( $PY scripts/kitpaintr.py > w/kp.log 2>&1 || echo kitpaint >> w/fail ) & ( $PY scripts/bodyskin.py w/man1.npz > w/bs.log 2>&1 || echo bodyskin >> w/fail ) & ( $PY scripts/waves.py w/headfe.npz w/man1.npz w/kit.npz > w/hair.log 2>&1 || echo hair >> w/fail ) & wait
$PY scripts/look.py w/headfe.npz w/man1.npz out/look > w/look.log 2>&1 || echo look >> w/fail
if [ -f w/fail ]; then cat w/fail; for f in skin manf kit kp bs hair look; do grep -A3 -B3 rror w/$f.log 2>/dev/null | tail -6; done; else tail -1 w/look.log; tail -1 w/hair.log; fi
