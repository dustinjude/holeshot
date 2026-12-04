#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# HOLESHOT 3D Studio — ComfyUI + Pixal3D & TRELLIS.2 Installer for Apple Silicon
# Tuned for M5 Max (128GB Unified Memory) + Metal 4 / MPS acceleration
# ==============================================================================
# Usage:
#   bash tools/mac-studio/setup-comfyui-3d.sh
# Optional env vars:
#   COMFY_DIR="$HOME/ComfyUI-3D"
#   DOWNLOAD_BF16=1   # Also download full unquantized BF16 checkpoints (~24GB extra)

COMFY_DIR="${COMFY_DIR:-$HOME/ComfyUI-3D}"
DOWNLOAD_BF16="${DOWNLOAD_BF16:-0}"

echo "============================================================"
echo " HOLESHOT 3D Studio Setup (Apple Silicon / M5 Max)"
echo " Target directory: $COMFY_DIR"
echo "============================================================"

if [[ "$(uname -s)" != "Darwin" || "$(uname -m)" != "arm64" ]]; then
  echo "ERROR: This installer is specifically for Apple Silicon Macs (arm64 macOS)." >&2
  exit 1
fi

# 1. Verify Xcode Command Line Tools (non-fatal note if offline xcrun metal compiler isn't present yet)
if ! xcode-select -p >/dev/null 2>&1; then
  echo "Installing Xcode Command Line Tools..."
  xcode-select --install || true
  echo "Re-run this script once Xcode Command Line Tools finishes installing."
  exit 1
fi
if xcrun --find metal >/dev/null 2>&1; then
  echo "[ok] Full Metal toolchain: $(xcrun --find metal)"
else
  echo "[note] Command Line Tools found (runtime Metal works; install Xcode later if you want full offline Metal 4.1 kernels)."
fi
[[ -x /opt/homebrew/bin/brew ]] && eval "$(/opt/homebrew/bin/brew shellenv)"

# 2. Pick Python 3.12 or 3.13 (Homebrew preferred; required for PyTorch 2.15 + ComfyUI)
PY_BIN=""
for cand in /opt/homebrew/bin/python3.12 /opt/homebrew/bin/python3.13 /opt/homebrew/bin/python3 python3.12 python3.13 python3; do
  if command -v "$cand" >/dev/null 2>&1; then
    VER="$("$cand" -c 'import sys; print(f"{sys.version_info.major}.{sys.version_info.minor}")')"
    if [[ "$VER" == "3.12" || "$VER" == "3.13" ]]; then
      PY_BIN="$(command -v "$cand")"
      break
    fi
  fi
done

if [[ -z "$PY_BIN" ]]; then
  if command -v brew >/dev/null 2>&1; then
    echo "Installing Python 3.12 via Homebrew..."
    brew install python@3.12
    PY_BIN="/opt/homebrew/bin/python3.12"
  else
    echo "ERROR: Install Homebrew (https://brew.sh) and run: brew install python@3.12 git" >&2
    exit 1
  fi
fi
echo "[ok] Using Python: $PY_BIN ($("$PY_BIN" --version))"

# 3. Clone or update official ComfyUI
if [[ ! -d "$COMFY_DIR/.git" ]]; then
  echo "Cloning Comfy-Org/ComfyUI into $COMFY_DIR..."
  git clone https://github.com/Comfy-Org/ComfyUI.git "$COMFY_DIR"
else
  echo "Updating existing ComfyUI repo in $COMFY_DIR..."
  git -C "$COMFY_DIR" pull --ff-only || true
fi

# 4. Create isolated virtual environment & install ComfyUI dependencies
if [[ ! -d "$COMFY_DIR/.venv" ]]; then
  echo "Creating Python virtual environment..."
  "$PY_BIN" -m venv "$COMFY_DIR/.venv"
fi

VENV_PY="$COMFY_DIR/.venv/bin/python"
VENV_PIP="$COMFY_DIR/.venv/bin/pip"

"$VENV_PY" -m pip install --upgrade pip wheel setuptools
"$VENV_PIP" install torch torchvision torchaudio
"$VENV_PIP" install -r "$COMFY_DIR/requirements.txt"

# 5. Install ComfyUI-Manager & M5 Apple Silicon Metal Optimizer (fixes stock MPS 3D bugs + 2.4x-2.5x speedup!)
mkdir -p "$COMFY_DIR/custom_nodes"

if [[ ! -d "$COMFY_DIR/custom_nodes/ComfyUI-Manager/.git" ]]; then
  echo "Installing ComfyUI-Manager..."
  git clone https://github.com/ltdrdata/ComfyUI-Manager.git "$COMFY_DIR/custom_nodes/ComfyUI-Manager"
fi

if [[ ! -d "$COMFY_DIR/custom_nodes/ComfyUI-AppleSilicon-Optimized/.git" ]]; then
  echo "Installing luix93/ComfyUI-AppleSilicon-Optimized (M5 Metal 3D kernels + Multi-View Pixal3D fix)..."
  git clone https://github.com/luix93/ComfyUI-AppleSilicon-Optimized.git \
    "$COMFY_DIR/custom_nodes/ComfyUI-AppleSilicon-Optimized"
else
  git -C "$COMFY_DIR/custom_nodes/ComfyUI-AppleSilicon-Optimized" pull --ff-only || true
fi

# 6. Download official Comfy-Org Pixal3D (Single + Multi-View) & TRELLIS.2 PBR weights (resumable!)
fetch_model() {
  local url="$1"
  local dest="$2"
  mkdir -p "$(dirname "$dest")"
  if [[ -f "$dest" ]]; then
    echo "[skip] Already present: ${dest#$COMFY_DIR/}"
  else
    echo "[download] ${dest#$COMFY_DIR/}..."
    curl -fL --retry 3 -C - "$url" -o "$dest.part"
    mv "$dest.part" "$dest"
  fi
}

echo ""
echo "Downloading open-license Pixal3D + TRELLIS.2 PBR model weights (~18 GB total)..."
fetch_model \
  "https://huggingface.co/Comfy-Org/Pixal3D/resolve/main/diffusion_models/pixal3d_int8_convrot.safetensors" \
  "$COMFY_DIR/models/diffusion_models/pixal3d_int8_convrot.safetensors"

fetch_model \
  "https://huggingface.co/Comfy-Org/Pixal3D/resolve/main/diffusion_models/pixal3d_multiview_int8_convrot.safetensors" \
  "$COMFY_DIR/models/diffusion_models/pixal3d_multiview_int8_convrot.safetensors"

fetch_model \
  "https://huggingface.co/Comfy-Org/TRELLIS.2/resolve/main/diffusion_models/trellis_2_int8_convrot.safetensors" \
  "$COMFY_DIR/models/diffusion_models/trellis_2_int8_convrot.safetensors"

fetch_model \
  "https://huggingface.co/Comfy-Org/Pixal3D/resolve/main/vae/trellis_2_shape_vae_bf16.safetensors" \
  "$COMFY_DIR/models/vae/trellis_2_shape_vae_bf16.safetensors"

fetch_model \
  "https://huggingface.co/Comfy-Org/Pixal3D/resolve/main/vae/trellis_2_texture_vae_bf16.safetensors" \
  "$COMFY_DIR/models/vae/trellis_2_texture_vae_bf16.safetensors"

fetch_model \
  "https://huggingface.co/Comfy-Org/Pixal3D/resolve/main/clip_vision/dino_v3_L_naf_fp32.safetensors" \
  "$COMFY_DIR/models/clip_vision/dino_v3_L_naf_fp32.safetensors"

fetch_model \
  "https://huggingface.co/Comfy-Org/MoGe/resolve/main/geometry_estimation/moge_2_vitl_normal_fp16.safetensors" \
  "$COMFY_DIR/models/geometry_estimation/moge_2_vitl_normal_fp16.safetensors"

fetch_model \
  "https://huggingface.co/Comfy-Org/BiRefNet/resolve/main/background_removal/birefnet.safetensors" \
  "$COMFY_DIR/models/background_removal/birefnet.safetensors"

if [[ "$DOWNLOAD_BF16" == "1" ]]; then
  echo "Downloading optional full-precision BF16 checkpoints (great for 128GB M5 Max)..."
  fetch_model \
    "https://huggingface.co/Comfy-Org/Pixal3D/resolve/main/diffusion_models/pixal3d_bf16.safetensors" \
    "$COMFY_DIR/models/diffusion_models/pixal3d_bf16.safetensors"
  fetch_model \
    "https://huggingface.co/Comfy-Org/Pixal3D/resolve/main/diffusion_models/pixal3d_multiview_bf16.safetensors" \
    "$COMFY_DIR/models/diffusion_models/pixal3d_multiview_bf16.safetensors"
  fetch_model \
    "https://huggingface.co/Comfy-Org/TRELLIS.2/resolve/main/diffusion_models/trellis_2_bf16.safetensors" \
    "$COMFY_DIR/models/diffusion_models/trellis_2_bf16.safetensors"
fi

# 7. Create double-clickable macOS launcher
LAUNCHER="$COMFY_DIR/start-holeshot-3d.command"
cat > "$LAUNCHER" <<'EOF'
#!/usr/bin/env bash
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$DIR"
export PYTORCH_ENABLE_MPS_FALLBACK=1
export PYTORCH_MPS_HIGH_WATERMARK_RATIO=0.0
echo "Starting HOLESHOT ComfyUI 3D Studio on http://127.0.0.1:8188 ..."
echo "(First launch installs tested PyTorch 2.15 + Metal kernels — wait for 'Setup verified'.)"
(sleep 4 && open "http://127.0.0.1:8188") &
exec "$DIR/.venv/bin/python" main.py --listen 127.0.0.1 --port 8188 --auto-launch
EOF
chmod +x "$LAUNCHER"

echo ""
echo "============================================================"
echo " DONE! Launch ComfyUI 3D Studio with:"
echo "   $LAUNCHER"
echo ""
echo " Inside ComfyUI:"
echo "   1. Click Templates (left sidebar) -> 3D"
echo "   2. Pick 'Pixal3D: Multi Views to 3D' (for 4-view turnaround sheets)"
echo "      OR 'Pixal3D & TRELLIS.2: Image to Model' (single image)"
echo "   3. Drop in your character sheet/image and hit Run!"
echo "   4. Saved GLBs appear in: $COMFY_DIR/output/3d/"
echo "   5. Drop straight into HOLESHOT:"
echo "      bash tools/mac-studio/import-from-comfyui.sh nico"
echo "============================================================"
