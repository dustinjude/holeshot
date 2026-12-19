// HOLESHOT Genie 4 Live Mode session broker.
// Creates a Genie 4 live interaction server-side and mints a short-lived ephemeral
// browser auth token (auth_tokens/...) so GEMINI_API_KEY never reaches the browser.
// Also provides a server-side cancel fallback for navigator.sendBeacon on tab close.
import { GoogleGenAI } from "@google/genai";
import type { Config } from "@netlify/functions";

const env = (k: string): string | undefined =>
  (globalThis as any).Netlify?.env?.get(k) ?? process.env[k];

export const GENIE_MODEL = "genie-4";
export const GENIE_API_VERSION = "v1beta";
const TOKEN_TTL_MS = 5 * 60_000;

export class BadRequest extends Error {}

export interface GenieClientLike {
  interactions: {
    create(params: Record<string, unknown>): Promise<{ id: string }>;
    authTokens: {
      create(
        interactionId: string,
        params: Record<string, unknown>
      ): Promise<{ auth_token?: string; expires_at?: string }>;
    };
    cancel(interactionId: string, params?: Record<string, unknown>): Promise<unknown>;
  };
}

const DIRECT_GEMINI_BASE_URL = "https://generativelanguage.googleapis.com";

function cleanDirectKey(val: unknown): string {
  if (typeof val !== "string") return "";
  // If iOS copy-paste included surrounding label/whitespace/invisible chars around an AIza key, extract it cleanly
  const aiza = val.match(/AIza[A-Za-z0-9_\-]{20,80}/);
  if (aiza) return aiza[0];
  // Strip whitespace & invisible iOS paste characters (zero-width spaces, BOM, newlines)
  const clean = val.replace(/[\s\u200B-\u200D\uFEFF]+/g, "").replace(/^["'`]+|["'`]+$/g, "");
  if (clean.length >= 16 && clean.length <= 256 && /^[\x21-\x7E]+$/.test(clean)) {
    return clean;
  }
  return "";
}

function getDirectServerKey(): string {
  const explicit = cleanDirectKey(env("GENIE_API_KEY"));
  if (explicit) return explicit;
  const gemini = cleanDirectKey(env("GEMINI_API_KEY") || env("GOOGLE_API_KEY"));
  // Netlify AI Gateway auto-injects a non-AIza GEMINI_API_KEY alongside GOOGLE_GEMINI_BASE_URL.
  // Netlify AI Gateway does NOT support v1beta/interactions (genie-4) and returns an HTML 404.
  if (gemini && (gemini.startsWith("AIza") || !env("GOOGLE_GEMINI_BASE_URL"))) {
    return gemini;
  }
  return "";
}

function resolveApiKey(
  userSupplied?: unknown
): { key: string; source: "server" | "client"; direct: boolean } | null {
  if (typeof userSupplied === "string" && userSupplied.trim().length > 0) {
    const clientKey = cleanDirectKey(userSupplied);
    if (!clientKey) {
      throw new BadRequest("Invalid API key format. Paste only the AIza... key from Google AI Studio.");
    }
    return { key: clientKey, source: "client", direct: true };
  }

  const directServer = getDirectServerKey();
  if (directServer) return { key: directServer, source: "server", direct: true };

  // Never fall back to Netlify AI Gateway for genie-4 (it returns an HTML 404 for /v1beta/interactions).
  return null;
}

export function isServerKeyConfigured(): boolean {
  return Boolean(getDirectServerKey());
}

function defaultClientFactory(apiKey: string, direct = true): GenieClientLike {
  return new GoogleGenAI({
    apiKey,
    ...(direct ? { httpOptions: { baseUrl: DIRECT_GEMINI_BASE_URL } } : {}),
  }) as unknown as GenieClientLike;
}

export async function handleGenieAction(
  body: Record<string, unknown>,
  clientFactory: (apiKey: string, direct?: boolean) => GenieClientLike = defaultClientFactory
): Promise<{ status: number; payload: Record<string, unknown> }> {
  const disabled = env("HS_GENIE")?.trim().toLowerCase() === "off";
  const action = typeof body?.action === "string" ? body.action.trim().toLowerCase() : "status";

  if (action === "status") {
    const directServer = Boolean(getDirectServerKey());
    return {
      status: 200,
      payload: {
        ok: true,
        disabled,
        serverKeyConfigured: directServer,
        model: GENIE_MODEL,
        apiVersion: GENIE_API_VERSION,
      },
    };
  }

  if (disabled) {
    return { status: 503, payload: { error: "genie_disabled", message: "Genie 4 Live Mode is disabled on this server." } };
  }

  const resolved = resolveApiKey(body?.apiKey);
  if (!resolved) {
    return {
      status: 503,
      payload: {
        error: "missing_api_key",
        message: "Genie 4 requires a paid-tier Google AI Studio API key (AIza...). Paste it below or add GENIE_API_KEY in Netlify Site Env.",
      },
    };
  }

  const ai = clientFactory(resolved.key, resolved.direct);

  if (action === "create") {
    const interaction = await ai.interactions.create({
      model: GENIE_MODEL,
      api_version: GENIE_API_VERSION,
    });
    if (!interaction?.id) {
      return { status: 502, payload: { error: "no_interaction_id", message: "Genie 4 did not return an interaction ID." } };
    }
    const expireTime = new Date(Date.now() + TOKEN_TTL_MS).toISOString();
    const tokenRes = await ai.interactions.authTokens.create(interaction.id, {
      api_version: GENIE_API_VERSION,
      expire_time: expireTime,
    });
    if (!tokenRes?.auth_token) {
      try {
        await ai.interactions.cancel(interaction.id, { api_version: GENIE_API_VERSION });
      } catch {
        // Best-effort cleanup if token minting fails
      }
      return { status: 502, payload: { error: "no_auth_token", message: "Failed to mint ephemeral browser auth token." } };
    }
    return {
      status: 200,
      payload: {
        interactionId: interaction.id,
        authToken: tokenRes.auth_token,
        expiresAt: tokenRes.expires_at ?? expireTime,
        apiVersion: GENIE_API_VERSION,
        model: GENIE_MODEL,
        keySource: resolved.source,
      },
    };
  }

  if (action === "complete" || action === "cancel") {
    const interactionId = typeof body?.interactionId === "string" ? body.interactionId.trim() : "";
    if (!interactionId || interactionId.length > 200 || !/^[A-Za-z0-9_\-./]+$/.test(interactionId)) {
      throw new BadRequest("invalid interactionId");
    }
    try {
      await ai.interactions.cancel(interactionId, { api_version: GENIE_API_VERSION });
    } catch {
      // Already completed or canceled on server — treat as idempotent stop
    }
    return { status: 200, payload: { ok: true, interactionId, stopped: true } };
  }

  throw new BadRequest("unsupported action");
}

function extractReadableError(e: any): string {
  const candidates = [e?.body, e?.error?.message, e?.message];
  for (const c of candidates) {
    if (typeof c !== "string" || !c.trim()) continue;
    const trimmed = c.trim();
    if (trimmed.startsWith("{")) {
      try {
        const parsed = JSON.parse(trimmed);
        const m = parsed?.error?.message || parsed?.message;
        if (typeof m === "string" && m.trim()) return m.trim().slice(0, 260);
      } catch {
        // Not valid JSON
      }
    }
    if (!trimmed.includes("httpMeta")) return trimmed.slice(0, 260);
  }
  const status = e?.statusCode ?? e?.status;
  if (status === 400) return "Google rejected the API key or request (HTTP 400). Double-check your AIza... key from Google AI Studio.";
  if (status === 401 || status === 403) return "API key rejected or project is not on Google AI Studio Paid Tier (HTTP " + status + ").";
  return "Genie 4 session request failed.";
}

const json = (o: unknown, status = 200) =>
  Response.json(o, { status, headers: { "cache-control": "no-store" } });

export default async (req: Request) => {
  const origin = req.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).host !== new URL(req.url).host) {
        return json({ error: "forbidden" }, 403);
      }
    } catch {
      return json({ error: "forbidden" }, 403);
    }
  }

  let body: Record<string, unknown> = {};
  try {
    const raw = await req.text();
    if (raw.length > 4096) return json({ error: "too_long" }, 413);
    body = raw.trim() ? JSON.parse(raw) : { action: "status" };
  } catch {
    return json({ error: "bad_json" }, 400);
  }

  try {
    const { status, payload } = await handleGenieAction(body);
    return json(payload, status);
  } catch (e: any) {
    if (e instanceof BadRequest) return json({ error: "bad_request", message: e.message }, 400);
    const status = typeof e?.statusCode === "number" ? e.statusCode : typeof e?.status === "number" ? e.status : undefined;
    const msg = extractReadableError(e);
    console.error("genie-session failed:", status ?? msg);
    if (status === 400) return json({ error: "bad_request", message: msg }, 400);
    if (status === 401 || status === 403) return json({ error: "auth_failed", message: msg }, status);
    if (status === 429) return json({ error: "rate_limited", message: "Gemini API rate limit reached. Try again shortly." }, 429);
    return json({ error: "failed", message: msg }, 502);
  }
};

export const config: Config = {
  path: "/api/genie-session",
  method: "POST",
  rateLimit: { action: "rate_limit", aggregateBy: ["ip", "domain"], windowSize: 60, windowLimit: 12 },
};
