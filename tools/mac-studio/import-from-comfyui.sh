#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# Import the latest ComfyUI 3D GLB (or a specific GLB path) straight into HOLESHOT
# Usage:
#   bash tools/mac-studio/import-from-comfyui.sh <character-id> [optional-path-to.glb]
# Example:
#   bash tools/mac-studio/import-from-comfyui.sh nico
#   bash tools/mac-studio/import-from-comfyui.sh sienna ~/ComfyUI-3D/output/3d/ComfyUI_00001_.glb
# ==============================================================================

CHAR_ID="${1:-}"
GLB_PATH="${2:-}"
COMFY_DIR="${COMFY_DIR:-$HOME/ComfyUI-3D}"

if [[ -z "$CHAR_ID" ]]; then
  echo "Usage: bash tools/mac-studio/import-from-comfyui.sh <char-id> [path/to/model.glb]"
  echo "Example char IDs: camille, nico, sienna, mateo, lux, boyd, hero-miami"
  exit 1
fi

if [[ -z "$GLB_PATH" ]]; then
  GLB_PATH="$(find "$COMFY_DIR/output" -type f -name '*.glb' -print0 2>/dev/null | xargs -0 ls -t 2>/dev/null | head -n 1 || true)"
  if [[ -z "$GLB_PATH" ]]; then
    echo "ERROR: No .glb files found under $COMFY_DIR/output. Generate a model in ComfyUI first or pass the .glb path explicitly." >&2
    exit 1
  fi
  echo "Found newest ComfyUI export: $GLB_PATH"
fi

REPO_ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$REPO_ROOT"

node tools/import-tripo.mjs "$GLB_PATH" "$CHAR_ID"

echo ""
echo "Imported '$CHAR_ID' into models/people/$CHAR_ID/model.json!"
echo "Next step: run 'npm run build' to bundle into dist/."
