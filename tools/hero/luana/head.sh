#!/bin/bash
cd /tmp/claude-0/-home-user-holeshot/59e2e5d6-71cb-5bae-ba22-1413c0f8b7bf/scratchpad/red; export OMP_NUM_THREADS=3; PY=./ve2/bin/python; ( set -e; $PY scripts/smile.py w/head2.npz w/fm.npz w/headf.npz; $PY scripts/eyes.py w/headf.npz pics/m-face.png w/eyes.npz; $PY scripts/level.py w/headfe.npz w/head3.npz ) 2>&1 | grep -E "rror|Trace"
