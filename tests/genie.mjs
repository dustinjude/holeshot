// Checks netlify/functions/genie-session.mts without hitting live Gemini servers:
// status check, missing-key 503, server-key ephemeral token minting (without leaking
// GEMINI_API_KEY), client BYOK fallback, server-side cancel fallback, HS_GENIE=off,
// and same-origin enforcement.
import handler, {
  BadRequest,
  GENIE_API_VERSION,
  GENIE_MODEL,
  handleGenieAction,
} from "../netlify/functions/genie-session.mts";

const fail = [];
const check = (ok, what) => {
  if (!ok) fail.push(what);
  console.log((ok ? "  ok   " : "  FAIL ") + what);
};

const savedGemini = process.env.GEMINI_API_KEY;
const savedGoogle = process.env.GOOGLE_API_KEY;
const savedOff = process.env.HS_GENIE;

function resetEnv() {
  delete process.env.GEMINI_API_KEY;
  delete process.env.GOOGLE_API_KEY;
  delete process.env.HS_GENIE;
}

console.log("Genie 4 session broker");
resetEnv();

// 1. Status with no key
const stNoKey = await handleGenieAction({ action: "status" });
check(
  stNoKey.status === 200 &&
    stNoKey.payload.ok === true &&
    stNoKey.payload.serverKeyConfigured === false &&
    stNoKey.payload.model === GENIE_MODEL &&
    stNoKey.payload.apiVersion === GENIE_API_VERSION,
  "status reports serverKeyConfigured=false when no server key is set"
);

// 2. Create with no key returns 503 missing_api_key
const noKeyCreate = await handleGenieAction({ action: "create" });
check(
  noKeyCreate.status === 503 && noKeyCreate.payload.error === "missing_api_key",
  "create returns 503 missing_api_key when neither server nor client key is supplied"
);

// 3. Create with server GEMINI_API_KEY mints ephemeral token without leaking key
process.env.GEMINI_API_KEY = "AIzaSySecretServerKeyNeverLeak123456";
const calls = [];
const mockFactory = apiKey => {
  calls.push({ factoryKey: apiKey });
  return {
    interactions: {
      async create(params) {
        calls.push({ op: "create", params });
        return { id: "interactions/genie-live-001" };
      },
      authTokens: {
        async create(id, params) {
          calls.push({ op: "authTokens.create", id, params });
          return {
            auth_token: "auth_tokens/ephemeral_tok_xyz",
            expires_at: "2026-12-05T06:00:00.000Z",
          };
        },
      },
      async cancel(id, params) {
        calls.push({ op: "cancel", id, params });
        return { id, status: "cancelled" };
      },
    },
  };
};

const stWithKey = await handleGenieAction({ action: "status" });
check(
  stWithKey.status === 200 && stWithKey.payload.serverKeyConfigured === true,
  "status reports serverKeyConfigured=true when GEMINI_API_KEY is set"
);

const created = await handleGenieAction({ action: "create" }, mockFactory);
const createdJson = JSON.stringify(created.payload);
check(
  created.status === 200 &&
    created.payload.interactionId === "interactions/genie-live-001" &&
    created.payload.authToken === "auth_tokens/ephemeral_tok_xyz" &&
    created.payload.apiVersion === "v1beta" &&
    created.payload.keySource === "server" &&
    !createdJson.includes("AIzaSySecretServerKeyNeverLeak123456"),
  "create mints genie-4 interaction + ephemeral auth_tokens/... and never leaks GEMINI_API_KEY"
);
check(
  calls[1]?.op === "create" &&
    calls[1]?.params?.model === "genie-4" &&
    calls[1]?.params?.api_version === "v1beta" &&
    calls[2]?.op === "authTokens.create" &&
    calls[2]?.id === "interactions/genie-live-001" &&
    typeof calls[2]?.params?.expire_time === "string",
  "create calls interactions.create(genie-4, v1beta) and interactions.authTokens.create with expire_time"
);

// 4. Complete/cancel safety fallback
const stopped = await handleGenieAction(
  { action: "complete", interactionId: "interactions/genie-live-001" },
  mockFactory
);
check(
  stopped.status === 200 &&
    stopped.payload.stopped === true &&
    calls.some(c => c.op === "cancel" && c.id === "interactions/genie-live-001"),
  "complete invokes server-side interactions.cancel as unload billing-stop fallback"
);

// 5. Invalid interactionId throws BadRequest
let badIdThrown = false;
try {
  await handleGenieAction({ action: "complete", interactionId: "bad id with spaces!" }, mockFactory);
} catch (e) {
  badIdThrown = e instanceof BadRequest;
}
check(badIdThrown, "complete rejects malformed interactionId with BadRequest");

// 6. Client BYOK fallback when server key is absent
resetEnv();
const byokCalls = [];
const byokRes = await handleGenieAction(
  { action: "create", apiKey: "AIzaSyClientProvidedPaidTierKey98765" },
  key => {
    byokCalls.push(key);
    return mockFactory(key);
  }
);
check(
  byokRes.status === 200 &&
    byokRes.payload.keySource === "client" &&
    byokCalls[0] === "AIzaSyClientProvidedPaidTierKey98765" &&
    !JSON.stringify(byokRes.payload).includes("AIzaSyClientProvidedPaidTierKey98765"),
  "client BYOK key mints ephemeral token cleanly when server key is not set"
);

// 6b. Netlify AI Gateway non-AIza key reports serverKeyConfigured=false and prefers direct client key
process.env.GEMINI_API_KEY = "nf_gateway_token_not_aiza_123456";
process.env.GOOGLE_GEMINI_BASE_URL = "https://gateway.netlify.app/gemini";
const stGateway = await handleGenieAction({ action: "status" });
let sawDirect = false;
const directOverride = await handleGenieAction(
  { action: "create", apiKey: "AIzaSyDirectPaidTierKeyOverride1234" },
  (key, direct) => {
    sawDirect = Boolean(direct) && key === "AIzaSyDirectPaidTierKeyOverride1234";
    return mockFactory(key);
  }
);
check(
  stGateway.payload.serverKeyConfigured === false &&
    directOverride.status === 200 &&
    directOverride.payload.keySource === "client" &&
    sawDirect,
  "Netlify AI Gateway non-AIza key is distinguished from direct paid-tier key and client AIza key routes directly"
);
delete process.env.GOOGLE_GEMINI_BASE_URL;

// 7. HS_GENIE=off kill switch
process.env.HS_GENIE = "off";
const offRes = await handleGenieAction({ action: "create", apiKey: "AIzaSyClientProvidedPaidTierKey98765" }, mockFactory);
check(offRes.status === 503 && offRes.payload.error === "genie_disabled", "HS_GENIE=off disables session creation");

// 8. HTTP handler enforces same-origin check and handles status cleanly
resetEnv();
const badOrigin = await handler(
  new Request("https://holeshotgame.netlify.app/api/genie-session", {
    method: "POST",
    headers: { origin: "https://evil.example.com", "content-type": "application/json" },
    body: JSON.stringify({ action: "status" }),
  })
);
check(badOrigin.status === 403, "cross-origin POST is rejected with 403");

const goodStatus = await handler(
  new Request("https://holeshotgame.netlify.app/api/genie-session", {
    method: "POST",
    headers: { origin: "https://holeshotgame.netlify.app", "content-type": "application/json" },
    body: JSON.stringify({ action: "status" }),
  })
);
const goodStatusBody = await goodStatus.json();
check(goodStatus.status === 200 && goodStatusBody.model === "genie-4", "same-origin status request succeeds");

// Restore env
resetEnv();
if (savedGemini !== undefined) process.env.GEMINI_API_KEY = savedGemini;
if (savedGoogle !== undefined) process.env.GOOGLE_API_KEY = savedGoogle;
if (savedOff !== undefined) process.env.HS_GENIE = savedOff;

if (fail.length) {
  console.error(`\n${fail.length} Genie 4 test(s) failed:\n- ` + fail.join("\n- "));
  process.exit(1);
}
console.log("\nAll Genie 4 session broker tests passed.");
