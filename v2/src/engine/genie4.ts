import { GoogleGenAI, InteractionWebRTCTransport, type InteractionWebRTCConnection } from "@google/genai";

export type GenieActionKey =
  | "key_w"
  | "key_a"
  | "key_s"
  | "key_d"
  | "arrow_up"
  | "arrow_down"
  | "arrow_left"
  | "arrow_right";

export interface GenieQuickAction {
  key: "E" | "Q" | "R";
  label: string;
  prompt: string;
  dialogue?: boolean;
}

export interface GenieWorldPreset {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  prompt: string;
  actions: [GenieQuickAction, GenieQuickAction, GenieQuickAction];
}

// Handcrafted Miami Pro Tour Genie 4 presets following official prompting patterns:
// 1) Visible frame-0 physical propulsion anchor (handlebars / walking pier / skiff bow)
// 2) Broadband physical Foley audio ONLY (zero music / synth / low drone words)
// 3) Key-bound E/Q/R action verbs + quoted spoken dialogue
export const GENIE_WORLDS: GenieWorldPreset[] = [
  {
    id: "bay_jetski",
    title: "Biscayne Bay Jet Ski Run",
    subtitle: "Cockpit POV · Handlebars, turquoise wakes & pro turn arches",
    badge: "PRO TOUR",
    prompt:
      "Immersive first-person POV gripping the black rubber handlebars and thumb throttle of a sleek teal-and-white racing jet ski gliding fast across sunlit turquoise Biscayne Bay in Miami. Towering red and yellow inflatable turn-gate arches float ahead along an open-water race course with white yachts and the bright glass downtown Miami skyline on the horizon. Crisp ocean spray hits the bow, water slaps loudly against the fiberglass hull, wind rushes past my ears, and gulls call overhead.",
    actions: [
      {
        key: "E",
        label: "WAKE JUMP",
        prompt: "Surge forward over a steep turquoise boat wake, lifting the bow and throwing crisp white ocean spray",
      },
      {
        key: "Q",
        label: "SQUALL",
        prompt: "Roll in a dramatic dark tropical squall with heavy rain pattering loudly across the bay water",
      },
      {
        key: "R",
        label: "DOLPHINS",
        prompt: "Send a pod of glossy grey dolphins leaping gracefully through the waves right beside the bow",
      },
    ],
  },
  {
    id: "marina_walk",
    title: "Bayfront Marina Sunset Walk",
    subtitle: "Walk-First POV · Best latency, golden hour yachts & pier talk",
    badge: "BEST LATENCY",
    prompt:
      "Immersive first-person walking POV stepping steadily down weathered wooden planks of a sunlit Miami Bayfront marina pier at golden hour. Sleek white motor yachts and teal racing jet skis bob in turquoise slips beside swaying palm fronds and warm amber dock lanterns. Far ahead near a fuel dock cleat, a friendly jet ski racer in a neoprene vest waits patiently until spoken to. Footsteps tap on weathered timber planks, gentle waves lap wooden pilings, rigging clinks in the warm breeze, and gulls call.",
    actions: [
      {
        key: "E",
        label: "NEON NIGHT",
        prompt: "Deepen the sky into glowing Miami twilight as bright cyan and pink pier lanterns flicker on along the boardwalk",
      },
      {
        key: "Q",
        label: "FIREWORKS",
        prompt: "Launch crackling golden and magenta fireworks bursting high over the Miami bay skyline",
      },
      {
        key: "R",
        label: "TALK RACER",
        prompt: "Ready to line up at the sunset qualifier gantry?",
        dialogue: true,
      },
    ],
  },
  {
    id: "sandbar_reef",
    title: "Stiltsville & Sandbar Reef",
    subtitle: "Shallow-water POV · Crystal shoals, stilt houses & bonfire",
    badge: "OPEN BAY",
    prompt:
      "Immersive first-person POV standing at the helm of a nimble shallow-draft skiff gliding smoothly across crystal-clear turquoise Miami sandbar shoals. Weathered wooden Stiltsville stilt houses stand over the glowing reef on timber pilings ahead, with a crackling driftwood beach bonfire and palm trees on a sandy cay. Clear shallow water ripples against the hull, palm leaves rustle in the sea breeze, driftwood embers pop, and white pelicans swoop low.",
    actions: [
      {
        key: "E",
        label: "BONFIRE",
        prompt: "Send a bright swirl of warm golden embers and crackling sparks rising high from the driftwood bonfire",
      },
      {
        key: "Q",
        label: "BIOLUM",
        prompt: "Shift into twilight as bright electric turquoise bioluminescent ripples glow across the shallow reef water",
      },
      {
        key: "R",
        label: "PELICANS",
        prompt: "Send white pelicans gliding low in formation right over the turquoise reef water",
      },
    ],
  },
  {
    id: "custom",
    title: "Custom Miami World",
    subtitle: "Write your own world prompt + optional 3D frame seed",
    badge: "CUSTOM",
    prompt:
      "Immersive first-person POV gripping the handlebars of a racing jet ski idling beside a sunlit neon-lit Miami marina dock at sunset. Warm palm trees sway above calm turquoise water reflecting coral clouds. Water laps against the fiberglass hull, wind brushes past, and gulls call in the distance.",
    actions: [
      {
        key: "E",
        label: "BOOST SPRAY",
        prompt: "Accelerate hard forward across open turquoise waves, throwing bright white water spray",
      },
      {
        key: "Q",
        label: "SUNSET GLOW",
        prompt: "Shift the sky into dramatic magenta and gold Miami sunset reflections shimmering across the water",
      },
      {
        key: "R",
        label: "GREET CREW",
        prompt: "Hey, how is the water looking out by the turn buoys?",
        dialogue: true,
      },
    ],
  },
];

export type GenieState = "idle" | "connecting" | "seeding" | "live" | "stopping" | "error";

export interface GenieStatusSnapshot {
  state: GenieState;
  elapsedSec: number;
  maxSec: number;
  driftWarn: boolean;
  estCostUsd: number;
  message: string;
  cooldownSec: number;
  hiddenCountdownSec: number | null;
}

export interface GenieServerStatus {
  ok: boolean;
  disabled: boolean;
  serverKeyConfigured: boolean;
  model: string;
  apiVersion: string;
}

export interface LiveSeedImage {
  data: string; // base64 JPEG (no data: prefix)
  dataUrl: string;
  bytes: number;
  width: number;
  height: number;
}

const MAX_SESSION_SEC = 115; // Safe margin inside Genie 4's 120s max
const DRIFT_WARN_SEC = 90;
const HIDDEN_AUTO_STOP_SEC = 10;
const IMPULSE_REPEATS = 10;
const IMPULSE_INTERVAL_MS = 150;
const IMPULSE_COOLDOWN_MS = 2000;
const COST_PER_SEC_USD = 0.1008; // 5,760 video tokens/sec @ $17.50/1M

export async function fetchGenieStatus(): Promise<GenieServerStatus> {
  try {
    const res = await fetch("/api/genie-session", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "status" }),
    });
    if (!res.ok) {
      return { ok: false, disabled: false, serverKeyConfigured: false, model: "genie-4", apiVersion: "v1beta" };
    }
    const data = await res.json();
    return {
      ok: Boolean(data?.ok),
      disabled: Boolean(data?.disabled),
      serverKeyConfigured: Boolean(data?.serverKeyConfigured),
      model: String(data?.model || "genie-4"),
      apiVersion: String(data?.apiVersion || "v1beta"),
    };
  } catch {
    return { ok: false, disabled: false, serverKeyConfigured: false, model: "genie-4", apiVersion: "v1beta" };
  }
}

/**
 * Captures a 16:9 landscape JPEG snapshot of the active Three.js WebGL canvas
 * strictly compressed under 44 KB raw bytes so the base64 JSON payload stays
 * comfortably under Genie 4's 64 KB WebRTC SCTP data channel cap.
 */
export function captureLiveSeedJpeg(
  glCanvas: HTMLCanvasElement,
  renderNow?: () => void
): LiveSeedImage | null {
  try {
    if (renderNow) renderNow();
    const srcW = glCanvas.width || glCanvas.clientWidth;
    const srcH = glCanvas.height || glCanvas.clientHeight;
    if (!srcW || !srcH) return null;

    // Center-crop source to 16:9 landscape so Genie 4 never invents padded side walls
    const targetAspect = 16 / 9;
    const srcAspect = srcW / srcH;
    let sx = 0;
    let sy = 0;
    let sw = srcW;
    let sh = srcH;
    if (srcAspect > targetAspect) {
      sw = Math.round(srcH * targetAspect);
      sx = Math.round((srcW - sw) / 2);
    } else {
      sh = Math.round(srcW / targetAspect);
      sy = Math.round((srcH - sh) / 2);
    }

    const attempts: [number, number, number][] = [
      [960, 540, 0.72],
      [960, 540, 0.56],
      [960, 540, 0.42],
      [640, 360, 0.68],
      [640, 360, 0.52],
      [640, 360, 0.38],
    ];

    const off = document.createElement("canvas");
    const ctx = off.getContext("2d");
    if (!ctx) return null;

    for (const [w, h, q] of attempts) {
      off.width = w;
      off.height = h;
      ctx.drawImage(glCanvas, sx, sy, sw, sh, 0, 0, w, h);
      const dataUrl = off.toDataURL("image/jpeg", q);
      const comma = dataUrl.indexOf(",");
      if (comma < 0) continue;
      const b64 = dataUrl.slice(comma + 1);
      const rawBytes = Math.floor((b64.length * 3) / 4);
      if (rawBytes <= 44_000 || (w === 640 && q === 0.38)) {
        return { data: b64, dataUrl, bytes: rawBytes, width: w, height: h };
      }
    }
    return null;
  } catch {
    return null;
  }
}

export class Genie4Controller {
  private session: InteractionWebRTCConnection | null = null;
  private transport: InteractionWebRTCTransport | null = null;
  private interactionId: string | null = null;
  private activeApiKey: string | undefined;
  private videoEl: HTMLVideoElement | null = null;

  private state: GenieState = "idle";
  private message = "Ready to launch";
  private startedAt = 0;
  private elapsedSec = 0;
  private tickTimer: number | null = null;
  private hiddenSince: number | null = null;
  private heldKeys = new Set<GenieActionKey>();
  private impulseTimer: number | null = null;
  private lastImpulseAt = 0;
  private stopping = false;

  private readonly onUpdate: (snap: GenieStatusSnapshot) => void;

  constructor(onUpdate: (snap: GenieStatusSnapshot) => void) {
    this.onUpdate = onUpdate;
    document.addEventListener("visibilitychange", this.handleVisibility);
    window.addEventListener("pagehide", this.handleUnload);
    window.addEventListener("beforeunload", this.handleUnload);
    window.addEventListener("blur", this.handleWindowBlur);
  }

  public get isActive(): boolean {
    return this.state === "connecting" || this.state === "seeding" || this.state === "live";
  }

  public get currentState(): GenieState {
    return this.state;
  }

  private emit() {
    const cdLeft = Math.max(0, (this.lastImpulseAt + IMPULSE_COOLDOWN_MS - Date.now()) / 1000);
    const hiddenLeft =
      this.hiddenSince !== null
        ? Math.max(0, Math.ceil(HIDDEN_AUTO_STOP_SEC - (Date.now() - this.hiddenSince) / 1000))
        : null;
    this.onUpdate({
      state: this.state,
      elapsedSec: this.elapsedSec,
      maxSec: MAX_SESSION_SEC,
      driftWarn: this.elapsedSec >= DRIFT_WARN_SEC,
      estCostUsd: this.elapsedSec * COST_PER_SEC_USD,
      message: this.message,
      cooldownSec: cdLeft,
      hiddenCountdownSec: hiddenLeft,
    });
  }

  public async start(opts: {
    videoElement: HTMLVideoElement;
    prompt: string;
    seedImage?: LiveSeedImage | null;
    userApiKey?: string;
  }): Promise<boolean> {
    if (this.isActive || this.stopping) return false;
    this.videoEl = opts.videoElement;
    this.activeApiKey = opts.userApiKey?.replace(/[\s\u200B-\u200D\uFEFF]+/g, "") || undefined;
    this.elapsedSec = 0;
    this.startedAt = 0;
    this.hiddenSince = null;
    this.heldKeys.clear();

    this.state = "connecting";
    this.message = "Creating Genie 4 session & minting ephemeral token...";
    this.emit();

    try {
      const res = await fetch("/api/genie-session", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "create",
          ...(this.activeApiKey ? { apiKey: this.activeApiKey } : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.interactionId || !data?.authToken) {
        throw new Error(data?.message || data?.error || `Session broker returned HTTP ${res.status}`);
      }

      this.interactionId = String(data.interactionId);
      const authToken = String(data.authToken);
      const apiVersion = String(data.apiVersion || "v1beta");

      this.message = "Negotiating WebRTC 24fps video + 48kHz audio stream...";
      this.emit();

      const ai = new GoogleGenAI({
        apiKey: authToken,
        httpOptions: { baseUrl: "https://generativelanguage.googleapis.com" },
      });
      const transport = new InteractionWebRTCTransport({
        videoElement: opts.videoElement,
      });
      this.transport = transport;

      const session = await ai.interactions.connect(this.interactionId, {
        transport,
        api_version: apiVersion,
      });
      this.session = session;

      this.state = "seeding";
      this.message = "Initializing Genie 4 world (~5–10s to first frame)...";
      this.emit();

      const worldPrompt = opts.prompt.trim().slice(0, 1200);
      await session.send({
        event_type: "world_setup",
        world_prompt: { text: worldPrompt },
        ...(opts.seedImage
          ? {
              reference_image: {
                data: opts.seedImage.data,
                mime_type: "image/jpeg",
              },
            }
          : {}),
      });

      // Wait for first video frame on <video> to anchor live timer (or promote after 8s fallback)
      const markLive = () => {
        if (this.state !== "seeding") return;
        this.state = "live";
        this.startedAt = Date.now();
        this.message = "LIVE · 24 FPS · 48 kHz STEREO FOLEY";
        opts.videoElement.play().catch(() => {});
        this.emit();
      };
      opts.videoElement.addEventListener("playing", markLive, { once: true });
      opts.videoElement.addEventListener("loadeddata", markLive, { once: true });
      window.setTimeout(() => {
        if (this.state === "seeding") markLive();
      }, 12_000);

      // Start 250ms lifecycle & billing-safety tick
      this.startTicker();

      // Consume server events in background until terminal event
      void this.consumeServerEvents(session);
      return true;
    } catch (e: any) {
      const msg = typeof e?.message === "string" ? e.message : "Unable to start Genie 4 live session.";
      await this.cleanupLocal();
      this.state = "error";
      this.message = msg;
      this.emit();
      return false;
    }
  }

  private async consumeServerEvents(session: InteractionWebRTCConnection) {
    try {
      for await (const ev of session.receive()) {
        const type = String((ev as any)?.event_type || "");
        if (type === "interaction.completed" || type === "interaction.canceled" || type === "reconnection_required") {
          if (!this.stopping) {
            await this.cleanupLocal();
            this.state = "idle";
            this.message =
              type === "reconnection_required"
                ? "Session ended (reconnection required)."
                : "Genie 4 session completed. Billing stopped.";
            this.emit();
          }
          break;
        }
        if (type === "error") {
          const errMsg = String((ev as any)?.error?.message || (ev as any)?.message || "Genie 4 stream error.");
          await this.stop(errMsg);
          break;
        }
      }
    } catch (e: any) {
      if (!this.stopping && this.isActive) {
        const errMsg = typeof e?.message === "string" ? e.message : "Genie 4 stream disconnected.";
        await this.stop(errMsg);
      }
    }
  }

  private startTicker() {
    this.stopTicker();
    this.tickTimer = window.setInterval(() => {
      if (!this.isActive) return;
      if (this.startedAt > 0) {
        this.elapsedSec = Math.floor((Date.now() - this.startedAt) / 1000);
        if (this.elapsedSec >= MAX_SESSION_SEC) {
          void this.stop("Auto-ended at 1:55 safety cap (billing stopped).");
          return;
        }
      }
      if (this.hiddenSince !== null) {
        const hiddenSec = (Date.now() - this.hiddenSince) / 1000;
        if (hiddenSec >= HIDDEN_AUTO_STOP_SEC) {
          void this.stop("Auto-ended because tab was hidden > 10s (billing stopped).");
          return;
        }
      }
      this.emit();
    }, 250);
  }

  private stopTicker() {
    if (this.tickTimer !== null) {
      window.clearInterval(this.tickTimer);
      this.tickTimer = null;
    }
  }

  public sendKey(key: GenieActionKey, down: boolean) {
    if (!this.session || (this.state !== "live" && this.state !== "seeding")) return;
    if (down) {
      if (this.heldKeys.has(key)) return; // Suppress OS key repeat
      this.heldKeys.add(key);
    } else {
      if (!this.heldKeys.has(key)) return;
      this.heldKeys.delete(key);
    }
    void this.session
      .send({
        event_type: "user_action",
        action: down ? "key_down" : "key_up",
        input: key,
      })
      .catch(() => {});
  }

  public releaseAllKeys() {
    if (!this.heldKeys.size) return;
    const keys = [...this.heldKeys];
    this.heldKeys.clear();
    if (!this.session) return;
    for (const k of keys) {
      void this.session.send({ event_type: "user_action", action: "key_up", input: k }).catch(() => {});
    }
  }

  /**
   * Sends a mid-session world-steering action or quoted spoken dialogue line.
   * Per official Genie 4 docs, repeats the impulse 10x every 150ms (~1.5s)
   * so step boundaries (4 frames/step @ 24fps) reliably pick it up, with a 2s cooldown.
   */
  public sendImpulse(rawText: string, asDialogue = false): boolean {
    if (!this.session || (this.state !== "live" && this.state !== "seeding")) return false;
    const now = Date.now();
    if (now - this.lastImpulseAt < IMPULSE_COOLDOWN_MS) return false;
    const clean = rawText.trim().slice(0, 220);
    if (!clean) return false;

    const text = asDialogue
      ? `"${clean.replace(/^["“]+|["”]+$/g, "")}"`
      : clean;

    this.lastImpulseAt = now;
    this.clearImpulseTimer();
    this.message = asDialogue ? `💬 Speaking: ${text}` : `⚡ Steering: ${clean.slice(0, 64)}`;
    this.emit();

    let sent = 0;
    const fire = () => {
      if (!this.session || !this.isActive || sent >= IMPULSE_REPEATS) {
        this.clearImpulseTimer();
        return;
      }
      sent++;
      void this.session
        .send({
          event_type: "input",
          content: [{ type: "text", text }],
        })
        .catch(() => {});
      if (sent < IMPULSE_REPEATS) {
        this.impulseTimer = window.setTimeout(fire, IMPULSE_INTERVAL_MS);
      } else {
        this.impulseTimer = null;
      }
    };
    fire();
    return true;
  }

  private clearImpulseTimer() {
    if (this.impulseTimer !== null) {
      window.clearTimeout(this.impulseTimer);
      this.impulseTimer = null;
    }
  }

  /**
   * ALWAYS calls session.complete() (with cancel() fallback) to stop server-side
   * generation & token billing immediately — never relies on detach() alone.
   */
  public async stop(reason?: string): Promise<void> {
    if (this.stopping) return;
    this.stopping = true;
    const wasActive = this.isActive || Boolean(this.session);
    const id = this.interactionId;
    const session = this.session;

    if (wasActive) {
      this.state = "stopping";
      this.message = "Stopping Genie 4 & ending server billing...";
      this.emit();
    }

    this.clearImpulseTimer();
    this.stopTicker();
    this.releaseAllKeys();

    if (session) {
      try {
        await Promise.race([
          session.complete(),
          new Promise((_, rej) => window.setTimeout(() => rej(new Error("complete_timeout")), 3500)),
        ]);
      } catch {
        try {
          await session.cancel();
        } catch {
          // Fallback to server-side cancel
          if (id) this.sendServerStopBeacon(id);
        }
      }
    } else if (id) {
      this.sendServerStopBeacon(id);
    }

    await this.cleanupLocal();
    this.stopping = false;
    this.state = reason && reason.toLowerCase().includes("error") ? "error" : "idle";
    this.message = reason || "Genie 4 session ended. Billing stopped.";
    this.emit();
  }

  private async cleanupLocal() {
    this.clearImpulseTimer();
    this.stopTicker();
    this.heldKeys.clear();
    try {
      this.transport?.close();
    } catch {
      // Ignore close errors
    }
    if (this.videoEl) {
      this.videoEl.pause();
      this.videoEl.srcObject = null;
    }
    this.session = null;
    this.transport = null;
    this.interactionId = null;
    this.hiddenSince = null;
  }

  private sendServerStopBeacon(interactionId: string) {
    try {
      const payload = JSON.stringify({
        action: "complete",
        interactionId,
        ...(this.activeApiKey ? { apiKey: this.activeApiKey } : {}),
      });
      if (navigator.sendBeacon) {
        navigator.sendBeacon("/api/genie-session", new Blob([payload], { type: "application/json" }));
      } else {
        void fetch("/api/genie-session", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: payload,
          keepalive: true,
        });
      }
    } catch {
      // Best-effort unload stop
    }
  }

  private handleVisibility = () => {
    if (!this.isActive) {
      this.hiddenSince = null;
      return;
    }
    if (document.visibilityState === "hidden") {
      this.releaseAllKeys();
      this.hiddenSince = Date.now();
    } else {
      this.hiddenSince = null;
    }
    this.emit();
  };

  private handleWindowBlur = () => {
    this.releaseAllKeys();
  };

  private handleUnload = () => {
    if (!this.interactionId) return;
    this.releaseAllKeys();
    const id = this.interactionId;
    this.sendServerStopBeacon(id);
    if (this.session) {
      try {
        void this.session.complete();
      } catch {
        // Ignore synchronous unload errors
      }
    }
  };
}
