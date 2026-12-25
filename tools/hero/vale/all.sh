#!/bin/bash
# head to picture: all.sh  (each step's log in w/)
cd /tmp/claude-0/-home-user-holeshot/59e2e5d6-71cb-5bae-ba22-1413c0f8b7bf/scratchpad/vale; export OMP_NUM_THREADS=1; PY=./ve2/bin/python; P=pics/m-face.png; set -e
$PY scripts/unfold.py w/head1.npz w/head2.npz > w/unfold.log; $PY scripts/eyes.py w/head2.npz $P w/eyes.npz > w/eyes.log 2>&1; $PY scripts/level.py w/head2e.npz w/head3.npz
$PY scripts/skin.py w/head2e.npz $P ${1:-1024} > w/skin.log 2>&1 & A=$!
$PY scripts/manf.py w/head3.npz w/man1.npz > w/manf.log 2>&1; wait $A
$PY scripts/cloth.py w/man1.npz > w/cloth.log 2>&1 & A=$!; $PY scripts/curls.py w/head2e.npz w/man1.npz > w/curls.log 2>&1; wait $A
$PY scripts/look.py w/head2e.npz w/man1.npz out/look
