import {
  captureLiveSeedJpeg,
  fetchGenieStatus,
  GENIE_WORLDS,
  Genie4Controller,
  type GenieActionKey,
  type GenieServerStatus,
  type GenieStatusSnapshot,
  type GenieWorldPreset,
  type LiveSeedImage,
} from "../engine/genie4";

const SESSION_KEY_STORAGE = "holeshot_genie_apikey_v1";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

function fmtTimer(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, "0")}`;
}

export interface GenieModalCallbacks {
  getCanvas: () => HTMLCanvasElement;
  renderFreshFrame: () => void;
  onActiveChange: (active: boolean) => void;
  onToast: (msg: string, sec?: number) => void;
  onSfx: (kind: "ui" | "alert" | "boost") => void;
}

export class GenieModalUI {
  public isOpen = false;
  private readonly cb: GenieModalCallbacks;
  private readonly controller: Genie4Controller;

  private selectedPreset: GenieWorldPreset = GENIE_WORLDS[0];
  private useSeedFrame = false;
  private seedImage: LiveSeedImage | null = null;
  private serverStatus: GenieServerStatus | null = null;
  private talkMode = false;
  private muted = false;

  constructor(cb: GenieModalCallbacks) {
    this.cb = cb;
    this.controller = new Genie4Controller(snap => this.renderStatus(snap));
    this.bindUI();
    this.renderPresets();
    this.syncPromptToPreset(this.selectedPreset);
  }

  public get isStreaming(): boolean {
    return this.controller.isActive;
  }

  public async open() {
    this.isOpen = true;
    this.cb.onActiveChange(true);
    $<HTMLDivElement>("genie-modal").hidden = false;
    $<HTMLDivElement>("genie-setup").hidden = false;
    $<HTMLDivElement>("genie-stage").hidden = true;
    this.setError("");

    // Pre-fill saved session API key if present
    const keyInput = $<HTMLInputElement>("genie-apikey");
    try {
      const saved = sessionStorage.getItem(SESSION_KEY_STORAGE) || "";
      if (saved && !keyInput.value) keyInput.value = saved;
    } catch {
      // Ignore storage errors
    }

    // Refresh current 3D frame preview if seed toggle is enabled
    if (this.useSeedFrame) this.captureSeed();

    // Check server status
    this.updateServerStatusBadge(null);
    this.serverStatus = await fetchGenieStatus();
    this.updateServerStatusBadge(this.serverStatus);
  }

  public async close() {
    if (this.controller.isActive) {
      await this.controller.stop("Session closed. Billing stopped.");
    }
    this.isOpen = false;
    $<HTMLDivElement>("genie-modal").hidden = true;
    this.cb.onActiveChange(false);
  }

  private setError(msg: string) {
    const el = $<HTMLDivElement>("genie-err");
    if (!msg) {
      el.hidden = true;
      el.textContent = "";
    } else {
      el.hidden = false;
      el.textContent = msg;
    }
  }

  private updateServerStatusBadge(st: GenieServerStatus | null) {
    const badge = $<HTMLDivElement>("genie-key-status");
    const keyRow = $<HTMLDivElement>("genie-key-row");
    if (!st) {
      badge.className = "genie-key-status checking";
      badge.textContent = "Checking Genie 4 session broker...";
      return;
    }
    if (st.disabled) {
      badge.className = "genie-key-status warn";
      badge.textContent = "Genie 4 Live Mode is disabled (HS_GENIE=off).";
      keyRow.hidden = true;
      return;
    }
    if (st.serverKeyConfigured) {
      badge.className = "genie-key-status ok";
      badge.textContent = "✓ Server GEMINI_API_KEY configured · Mints ephemeral WebRTC auth tokens";
      keyRow.hidden = true;
    } else {
      badge.className = "genie-key-status warn";
      badge.textContent = "Paid-tier GEMINI_API_KEY not set on Netlify yet — enter key below (or add GEMINI_API_KEY in Netlify Site Env)";
      keyRow.hidden = false;
    }
  }

  private renderPresets() {
    const grid = $<HTMLDivElement>("genie-presets");
    grid.innerHTML = "";
    for (const preset of GENIE_WORLDS) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `genie-preset${preset.id === this.selectedPreset.id ? " active" : ""}`;
      btn.dataset.presetId = preset.id;
      btn.innerHTML = `
        <div class="gp-top">
          <b>${preset.title}</b>
          <span>${preset.badge}</span>
        </div>
        <div class="gp-sub">${preset.subtitle}</div>
      `;
      btn.onclick = () => {
        this.cb.onSfx("ui");
        this.selectedPreset = preset;
        this.syncPromptToPreset(preset);
        grid.querySelectorAll(".genie-preset").forEach(el => {
          el.classList.toggle("active", (el as HTMLElement).dataset.presetId === preset.id);
        });
      };
      grid.appendChild(btn);
    }
  }

  private syncPromptToPreset(preset: GenieWorldPreset) {
    $<HTMLTextAreaElement>("genie-prompt").value = preset.prompt;
    const bar = $<HTMLDivElement>("genie-action-chips");
    bar.innerHTML = "";
    for (const act of preset.actions) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "genie-act-chip";
      b.dataset.key = act.key;
      b.innerHTML = `<kbd>${act.key}</kbd><span>${act.label}</span>`;
      b.onclick = () => this.fireQuickAction(act.key);
      bar.appendChild(b);
    }
  }

  private captureSeed() {
    const img = captureLiveSeedJpeg(this.cb.getCanvas(), this.cb.renderFreshFrame);
    this.seedImage = img;
    const wrap = $<HTMLDivElement>("genie-seed-preview");
    const pic = $<HTMLImageElement>("genie-seed-img");
    const meta = $<HTMLSpanElement>("genie-seed-meta");
    if (img) {
      pic.src = img.dataUrl;
      meta.textContent = `${img.width}×${img.height} · ${(img.bytes / 1024).toFixed(1)} KB JPEG (< 48 KB WebRTC limit ✓)`;
      wrap.hidden = false;
    } else {
      wrap.hidden = true;
    }
  }

  private async launch() {
    this.setError("");
    const prompt = $<HTMLTextAreaElement>("genie-prompt").value.trim();
    if (prompt.length < 12) {
      this.setError("Write a short first-person world description before launching.");
      return;
    }

    const keyInput = $<HTMLInputElement>("genie-apikey");
    const userApiKey = keyInput.value.trim();
    if (!this.serverStatus?.serverKeyConfigured && !userApiKey) {
      this.setError("Enter a paid-tier Gemini API key (or set GEMINI_API_KEY on Netlify) to launch Genie 4.");
      keyInput.focus();
      return;
    }

    if (userApiKey) {
      try {
        sessionStorage.setItem(SESSION_KEY_STORAGE, userApiKey);
      } catch {
        // Ignore storage errors
      }
    }

    if (this.useSeedFrame && !this.seedImage) {
      this.captureSeed();
    }

    this.cb.onSfx("boost");
    $<HTMLDivElement>("genie-setup").hidden = true;
    $<HTMLDivElement>("genie-stage").hidden = false;
    $<HTMLDivElement>("genie-loading").hidden = false;

    const video = $<HTMLVideoElement>("genie-video");
    video.muted = this.muted;

    const ok = await this.controller.start({
      videoElement: video,
      prompt,
      seedImage: this.useSeedFrame ? this.seedImage : null,
      userApiKey: userApiKey || undefined,
    });

    if (!ok) {
      $<HTMLDivElement>("genie-setup").hidden = false;
      $<HTMLDivElement>("genie-stage").hidden = true;
      $<HTMLDivElement>("genie-key-row").hidden = false;
    }
  }

  private fireQuickAction(key: "E" | "Q" | "R") {
    const act = this.selectedPreset.actions.find(a => a.key === key);
    if (!act) return;
    const sent = this.controller.sendImpulse(act.prompt, Boolean(act.dialogue));
    if (sent) this.cb.onSfx("ui");
  }

  private renderStatus(snap: GenieStatusSnapshot) {
    const badge = $<HTMLDivElement>("genie-live-pill");
    const costEl = $<HTMLSpanElement>("genie-cost");
    const capEl = $<HTMLDivElement>("genie-caption");
    const loadingEl = $<HTMLDivElement>("genie-loading");
    const loadingText = $<HTMLDivElement>("genie-loading-text");
    const chips = $<HTMLDivElement>("genie-action-chips");

    const tStr = `${fmtTimer(snap.elapsedSec)} / ${fmtTimer(snap.maxSec)}`;
    costEl.textContent = `~$${snap.estCostUsd.toFixed(2)}`;

    if (snap.state === "connecting" || snap.state === "seeding") {
      badge.className = "genie-live-pill connecting";
      badge.textContent = snap.state === "connecting" ? "● CONNECTING" : "● SEEDING WORLD";
      loadingEl.hidden = false;
      loadingText.textContent = snap.message;
    } else if (snap.state === "live") {
      badge.className = snap.driftWarn ? "genie-live-pill warn" : "genie-live-pill live";
      badge.textContent = snap.driftWarn ? `● DRIFT ZONE · ${tStr}` : `● LIVE 24FPS · ${tStr}`;
      loadingEl.hidden = true;
    } else if (snap.state === "stopping") {
      badge.className = "genie-live-pill connecting";
      badge.textContent = "● STOPPING...";
    } else if (snap.state === "error") {
      loadingEl.hidden = true;
      $<HTMLDivElement>("genie-setup").hidden = false;
      $<HTMLDivElement>("genie-stage").hidden = true;
      this.setError(snap.message);
    } else {
      loadingEl.hidden = true;
      if (this.isOpen && !$<HTMLDivElement>("genie-stage").hidden) {
        $<HTMLDivElement>("genie-setup").hidden = false;
        $<HTMLDivElement>("genie-stage").hidden = true;
        if (snap.message) this.cb.onToast(snap.message, 3.0);
      }
    }

    capEl.textContent = snap.hiddenCountdownSec !== null
      ? `Tab hidden · auto-ending in ${snap.hiddenCountdownSec}s to stop billing`
      : snap.driftWarn && snap.state === "live"
        ? `Past 90s coherence window · auto-stopping at ${fmtTimer(snap.maxSec)}`
        : snap.message;

    // Update cooldown state on E/Q/R chips
    const onCd = snap.cooldownSec > 0.05;
    chips.querySelectorAll("button").forEach(b => {
      b.classList.toggle("cooldown", onCd);
      (b as HTMLButtonElement).disabled = onCd || snap.state !== "live";
    });
  }

  private bindUI() {
    $<HTMLButtonElement>("genie-close").addEventListener("click", () => {
      this.cb.onSfx("ui");
      void this.close();
    });

    $<HTMLButtonElement>("genie-launch").addEventListener("click", () => {
      void this.launch();
    });

    $<HTMLButtonElement>("genie-stop").addEventListener("click", () => {
      this.cb.onSfx("alert");
      void this.controller.stop("Genie 4 session stopped. Billing ended.");
    });

    $<HTMLButtonElement>("genie-mute").addEventListener("click", () => {
      this.muted = !this.muted;
      const v = $<HTMLVideoElement>("genie-video");
      v.muted = this.muted;
      $<HTMLButtonElement>("genie-mute").textContent = this.muted ? "🔇" : "🔊";
    });

    const seedToggle = $<HTMLInputElement>("genie-seed-chk");
    seedToggle.addEventListener("change", () => {
      this.useSeedFrame = seedToggle.checked;
      if (this.useSeedFrame) {
        this.captureSeed();
      } else {
        this.seedImage = null;
        $<HTMLDivElement>("genie-seed-preview").hidden = true;
      }
    });

    $<HTMLButtonElement>("genie-seed-refresh").addEventListener("click", () => {
      this.cb.onSfx("ui");
      this.captureSeed();
    });

    const modeBtn = $<HTMLButtonElement>("genie-talk-mode");
    const steerIn = $<HTMLInputElement>("genie-steer-in");
    modeBtn.addEventListener("click", () => {
      this.talkMode = !this.talkMode;
      modeBtn.classList.toggle("talk", this.talkMode);
      modeBtn.textContent = this.talkMode ? "💬 TALK" : "⚡ STEER";
      steerIn.placeholder = this.talkMode
        ? 'Speak to characters ("Ready to race?")...'
        : "Steer world (e.g. 'Roll in golden sunset waves')...";
    });

    $<HTMLFormElement>("genie-steer-form").addEventListener("submit", e => {
      e.preventDefault();
      const text = steerIn.value.trim();
      if (!text) return;
      if (this.controller.sendImpulse(text, this.talkMode)) {
        steerIn.value = "";
        steerIn.blur();
        this.cb.onSfx("ui");
      }
    });

    // Touch / pointer D-pads (Move WASD + Look Arrows)
    document.querySelectorAll<HTMLButtonElement>("[data-genie-key]").forEach(btn => {
      const key = btn.dataset.genieKey as GenieActionKey;
      const press = (e: Event) => {
        e.preventDefault();
        btn.classList.add("pressed");
        this.controller.sendKey(key, true);
      };
      const release = (e: Event) => {
        e.preventDefault();
        btn.classList.remove("pressed");
        this.controller.sendKey(key, false);
      };
      btn.addEventListener("pointerdown", press);
      btn.addEventListener("pointerup", release);
      btn.addEventListener("pointercancel", release);
      btn.addEventListener("pointerleave", release);
    });

    // Desktop keyboard capture when Genie 4 Live Stage is active
    const codeMap: Record<string, GenieActionKey> = {
      KeyW: "key_w",
      KeyA: "key_a",
      KeyS: "key_s",
      KeyD: "key_d",
      ArrowUp: "arrow_up",
      ArrowDown: "arrow_down",
      ArrowLeft: "arrow_left",
      ArrowRight: "arrow_right",
    };

    window.addEventListener("keydown", e => {
      if (!this.isOpen || !this.controller.isActive) return;
      const typing =
        document.activeElement instanceof HTMLInputElement ||
        document.activeElement instanceof HTMLTextAreaElement;
      if (typing) return;

      if (e.code === "Escape") {
        e.preventDefault();
        void this.controller.stop("Genie 4 session ended (Esc). Billing stopped.");
        return;
      }

      const mapped = codeMap[e.code];
      if (mapped) {
        e.preventDefault();
        if (!e.repeat) {
          this.controller.sendKey(mapped, true);
          this.highlightPadKey(mapped, true);
        }
        return;
      }

      if (!e.repeat && (e.code === "KeyE" || e.code === "KeyQ" || e.code === "KeyR")) {
        e.preventDefault();
        const k = e.code.slice(3) as "E" | "Q" | "R";
        this.fireQuickAction(k);
      }
    });

    window.addEventListener("keyup", e => {
      if (!this.isOpen) return;
      const mapped = codeMap[e.code];
      if (mapped) {
        this.controller.sendKey(mapped, false);
        this.highlightPadKey(mapped, false);
      }
    });
  }

  private highlightPadKey(key: GenieActionKey, on: boolean) {
    const el = document.querySelector<HTMLButtonElement>(`[data-genie-key="${key}"]`);
    if (el) el.classList.toggle("pressed", on);
  }
}
