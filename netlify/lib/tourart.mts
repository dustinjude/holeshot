// Plate One's photographs: the tour's configuration of the picture machinery in art.mts (tech.md §5).
//
// tools/packs.mjs compiles the packs into netlify/lib/catalog/<c>.json, one file per pack (and epi.json for the endings'
// pictures), plus index.json with the calendar order, the look texts and each pack's world line. Each entry there is a
// structured spec (what the picture is, where, who, the writer's shot), never a prompt. This file turns those specs into
// prompts (§5.4), checks them (PROMPTBAN and REALPEOPLE: a hit throws when the catalog is loaded), and hands the result to
// artMachine with the tour's store (tour-art), version (t1) and daily-cap default (0, no limit: decision 11).
//
// What only the tour has:
// - 3:4 for places, sets, inserts, kits, panels and race moments; 1:1 for anchors and moods
// - reference renders read from files (netlify/lib/refs, copied there by the build from src/tour/refs) for the anchors
//   that list them as imgs: the woman casting of a person made from Dustin's 3D models
// - pins (§5.5): nothing made from an anchor or a mood edit of one is made until that picture is pinned at its current tag
// - lazy pictures (the other casting's chain), made only when a player asks, never by the fill
// - the fill order in tiers (§5.6), and the answer for one town (manifest scoped to <c>, tr, mia and epi)
//
// A caption, a spoken line or a text variant is never in the catalog, so it can never reach a prompt or a tag (S15).
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { artMachine, type Spec, type Status, type Img } from "./art.mts";
import TOUR from "../../src/tour/packs/tour.json" with { type: "json" };

export const STORE = "tour-art", VER = "t1", DAILY = 0;
export const KEY_RE = /^[a-z0-9-]{3,24}$/;

// ---- what the compiler writes ----
type Ref = [string, string] | [string, string, string];   // [person, mood] or [person, casting, mood]
export type CatSpec = {
  t: string; ar: "3:4" | "1:1"; ord?: number; lazy?: boolean; world?: string; light?: string;
  p?: string; from?: string; of?: string; edit?: string; ev?: string;
  n?: string; age?: number; look?: string; wear?: string; cast?: string; imgs?: string[];
  mood?: string; refs?: Ref[]; shot?: string; who?: [string, string | null, string]; doing?: string;
  dress?: string | Record<string, string>;            // a kit's outfit, or a panel's by person, when not the usual (wear.byLeg)
  moment?: string; ri?: number; gear?: string; ski?: string;
};
export type Index = { v?: number; look?: Record<string, string>; worlds?: Record<string, string>; packs?: { c: string; budget?: number | null; count?: number; lazy?: number }[] };
export type Source = {
  index: Index;
  files: Record<string, Record<string, CatSpec>>;   // catalog file (pack code or epi) to its specs
  ban?: string[];                                    // PROMPTBAN: tour.json ban.prompt
  real?: string[];                                   // REALPEOPLE: the roster's names
  refsRoot?: string;                                 // the folder an imgs path ("refs/x.jpg") is relative to
  root?: string[];                                   // the packs the root switch waits for (default: through doh)
};

// The core of GDD 8.5's never-in-a-prompt list, checked even if tour.json's ban.prompt leaves a word out (as pack-check does).
const PROMPT_CORE = ["sexy", "sultry", "seductive", "lingerie", "nude", "gore", "corpse", "in the style of"];
// The real riders (RACERS in src/game/core.js), by first name and surname. tests/art.mjs checks this list against core.js.
// Dustin is on it: the player is never photographed, and his name is the player's default.
export const REALPEOPLE = ["Vanjae", "Vaylon", "Ramgeet", "Deven", "Garrett", "Loftin", "Tory", "Andre", "JJ", "McLean", "GJ", "Chris", "Macclugage", "Dustin", "Charrier"];

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// The same matching as pack-check's banRe: words in capitals match as written, everything else in any case, whole words only.
function banRe(list: string[]) {
  const caps = list.filter(w => w && w === w.toUpperCase() && /[A-Z]/.test(w)), rest = list.filter(w => w && !caps.includes(w));
  const mk = (ws: string[], f: string) => ws.length ? new RegExp(`(?<![A-Za-z0-9])(${ws.map(esc).sort((a, b) => b.length - a.length).join("|")})(?![A-Za-z0-9])`, f) : null;
  const a = mk(caps, ""), b = mk(rest, "i");
  return (s: string) => { const m = (a && a.exec(s)) || (b && b.exec(s)); return m ? m[1] : null; };
}
const caseRe = (list: string[]) => { const r = list.length ? new RegExp(`(?<![A-Za-z0-9])(${list.map(esc).join("|")})(?![A-Za-z0-9])`) : null; return (s: string) => (r && r.exec(s)?.[1]) || null; };

// ---- the words ----
// Fallbacks for the look texts and the guard clause, used only if tour.json leaves one out. The guard clause is GDD 8.5's.
const GUARD = "Everyone in the picture is an invented adult (romance characters 25 or older), fully clothed, and nothing in it is sexual or suggestive. Not a real person and not a lookalike of anyone. No brand names, logos, licence plates, police insignia or readable text. Nobody stands where the camera is.";
const PLACE_RULES = "The town is real, so its landscape, light and architecture are true to it; every business, sign, vehicle, uniform and foreground person in it is invented, and every hull is plain and unbranded.";
const SET_RULES = "Every business, sign, vehicle, uniform and person in it is invented, and every hull is plain and unbranded.";
const PORTRAIT_RULES = "Square head-and-shoulders frame, eyes about two fifths of the way down, both shoulders inside the frame.";
const LIGHT: Record<string, string> = { day: "By day.", night: "At night." };
// How a person looks in a picture made from their flat portrait, and the expression a mood edit asks for.
const FEEL: Record<string, string> = { up: "warm and smiling", flat: "calm, a little guarded", down: "worried and worn out", cold: "cold and hostile" };
export const MOODS: Record<string, string> = {
  up: "a warm, easy smile that reaches the eyes, as if a friend has just walked in",
  down: "worried and worn out: brow drawn, lips pressed together, tired eyes",
  cold: "cold and unwelcoming: a hard flat stare, jaw set, no trace of a smile",
  flat: "calm and a little guarded, mouth closed",
};
// Race moments at a venue (GDD 8.4): the result changes the words and the mood, never the shot. Nobody on a podium step can
// be made out, because the real riders are never photographed.
const MOMENT: Record<string, string> = {
  pov: "Point of view from the start pontoon: bare black handlebars across the bottom of the frame, the course and its buoys ahead on the water, other skis lined up far off to the sides and out of focus.",
  pits: "The pits on race day: canopies, skis on stands, tool carts and fuel cans, mechanics at work far off and turned away.",
  pod: "The view from the top step of a podium: the crowd below with raised arms, small and out of focus, confetti in the air; nobody else on the steps is in frame.",
  crowd: "A race podium seen from the back of the crowd, far off: three small figures on the steps, too far away for any face to be made out, arms raised.",
  press: "A small race press room: a table with microphones and bottles of water in front of a plain backdrop with no logos, rows of chairs, the seats at the table empty.",
};
const ORD = ["first", "second", "third"];
const cap1 = (s: string) => s ? s[0].toUpperCase() + s.slice(1) : s;
const dot = (s: string) => /[.!?]$/.test(s.trim()) ? s.trim() : s.trim() + ".";

// ---- loading ----
const HERE = dirname(fileURLToPath(import.meta.url));
// Where the compiled catalog is: beside this file in the repo; in a deployed function, wherever included_files put it.
export function catalogDir(): string {
  for (const d of [join(HERE, "catalog"), join(process.cwd(), "netlify/lib/catalog")]) if (existsSync(join(d, "index.json"))) return d;
  return join(HERE, "catalog");
}
// Reads a compiled catalog folder: index.json and every <c>.json in it (pins.json is the pins' export, not a catalog file).
export function loadDir(dir = catalogDir(), more: Partial<Source> = {}): Source {
  const index = JSON.parse(readFileSync(join(dir, "index.json"), "utf8"));
  const files: Source["files"] = {};
  for (const f of readdirSync(dir).sort()) if (f.endsWith(".json") && f !== "index.json" && f !== "pins.json") files[f.slice(0, -5)] = JSON.parse(readFileSync(join(dir, f), "utf8"));
  const tb = (TOUR as { ban?: { prompt?: string[] } }).ban;
  return { index, files, ban: tb?.prompt || [], refsRoot: resolve(dir, ".."), ...more };
}

// ---- composing ----
export type Meta = { c: string; t: string; ord: number; lazy: boolean; depth: number };
export function tourArt(src: Source) {
  const look = src.index.look || {}, worlds = src.index.worlds || {};
  const guard = look.guard || GUARD;
  const order = (src.index.packs || []).map(p => p.c);
  for (const c of Object.keys(src.files)) if (!order.includes(c)) order.push(c);
  const all: Record<string, CatSpec> = {}, home: Record<string, string> = {};
  for (const [c, specs] of Object.entries(src.files)) for (const [k, s] of Object.entries(specs)) {
    if (Object.hasOwn(all, k)) throw new Error(`picture ${k} is in two catalog files (${home[k]} and ${c})`);
    if (!KEY_RE.test(k)) throw new Error(`picture key "${k}" does not match ${KEY_RE}`);
    all[k] = s; home[k] = c;
  }
  // The anchors by person and casting, so a reference [person, casting?, mood] finds its -flat picture.
  const anchors: Record<string, string> = {};
  for (const [k, s] of Object.entries(all)) if (s.t === "anchor") {
    const m = /^[a-z]{2,3}-([a-z][a-z0-9]*)-(?:([mw])-)?flat$/.exec(k);
    if (!m) throw new Error(`anchor ${k} is not named <c>-<id>[-<m|w>]-flat`);
    anchors[`${m[1]}|${s.cast || m[2] || ""}`] = k;
  }
  const anchorOf = (r: Ref, key: string) => {
    const a = anchors[`${r[0]}|${r.length === 3 ? r[1] : ""}`];
    if (!a) throw new Error(`${key}: no anchor for ${JSON.stringify(r)}`);
    return a;
  };
  // A picture that names someone with no anchor in the catalog (a person whose pack is not written yet), or that is made
  // from such a picture, cannot be made: it is left out of the catalog and listed in skipped, rather than failing the load.
  const skipped: Record<string, string> = {};
  const why = (k: string, seen = 0): string | null => {
    if (Object.hasOwn(skipped, k)) return skipped[k];
    const s = all[k];
    if (!s) return "not in the catalog";
    for (const r of s.refs || []) if (!anchors[`${r[0]}|${r.length === 3 ? r[1] : ""}`]) return `no anchor for ${r[0]}${r.length === 3 ? " (" + r[1] + ")" : ""}`;
    const from = s.t === "mood" ? s.of : s.from || s.of;
    if (from && seen < 50) { const w = why(from, seen + 1); if (w) return `made from ${from}: ${w}`; }
    return null;
  };
  for (const k of Object.keys(all)) { const w = why(k); if (w) skipped[k] = w; }
  for (const k of Object.keys(skipped)) delete all[k];
  const moodOf = (r: Ref) => r[r.length - 1];
  // Everyone a picture names is introduced by name, as the one in picture n, dressed as their anchor is, or as the picture's
  // own dress says for them (wear.byLeg), or not at all when the picture says what they wear.
  const named = (refs: Ref[], key: string, first: number, dress = true, by?: Record<string, string>) => refs.map((r, i) => {
    const a = all[anchorOf(r, key)];
    const wear = by?.[r[0]] || a.wear;
    return `The ${refs.length > 1 ? ORD[i] + " person" : "person"}, ${a.n}, is the one in picture ${first + i}: keep exactly the same face, age, skin and hair${dress && wear ? `, wearing ${wear}` : ""}; here looking ${FEEL[moodOf(r)] || FEEL.flat}.`;
  }).join(" ");
  const world = (s: CatSpec) => s.world && worlds[s.world] ? dot(worlds[s.world]) : "";
  const words = (...xs: (string | undefined | false)[]) => xs.filter(Boolean).map(x => String(x).trim()).filter(Boolean).join(" ");
  const gearOf: Record<string, string> = {};
  for (const s of Object.values(all)) if (s.t === "gear" && s.gear && s.refs?.[0]) gearOf[s.refs[0][0]] = s.gear;
  const edit = (what: string, change: string, rules: string) =>
    words(`Edit this photograph. Keep the same ${what}, the same camera position and framing, and every fixed thing exactly where it is.`, change, "Keep it photorealistic, like a second photo taken from the same spot.", rules, guard);

  function prompt(key: string, s: CatSpec): string {
    const refs = s.refs || [];
    switch (s.t) {
      case "place":
        return s.from ? edit("place", words(world(s), dot(s.edit || ""), s.light && LIGHT[s.light]), PLACE_RULES)
          : words(look.place, world(s), dot(s.p || ""), s.light && LIGHT[s.light], PLACE_RULES);
      case "set":
        return s.from ? edit("place", words(dot(s.edit || ""), s.light && LIGHT[s.light]), SET_RULES)
          : words(look.place, dot(s.p || ""), s.light && LIGHT[s.light], SET_RULES);
      case "insert":
        return words(look.cut, "A close detail shot with no people in it:", dot(s.p || ""), guard);
      case "anchor": {
        const imgs = s.imgs?.length ? `The ${s.imgs.length === 1 ? "reference picture is a render" : "reference pictures are renders"} of this same invented person, made for this game: keep exactly the face, hair, skin tone and build ${s.imgs.length === 1 ? "it shows" : "they show"}, as a real photograph of a real-looking person, not a render.` : "";
        // Any look reads well after "Name, an invented adult, N years old:". A look written as a whole sentence that
        // already names the person ("Vale, an invented 29-year-old ...") is used as it stands, with the age still stated.
        const own = typeof s.look === "string" && s.n && s.look.trim().startsWith(s.n + ",");
        const who = own ? `${s.look.trim().replace(/\.$/, "")} (an invented adult, ${s.age} years old)` : `${s.n}, an invented adult, ${s.age} years old: ${s.look}`;
        return words(look.portrait, `${who}${s.wear ? `; wearing ${s.wear}` : ""}.`, imgs, PORTRAIT_RULES, guard);
      }
      case "mood":
        return words(`Edit this portrait. It must stay the same invented person: the same face, age, skin, hair, clothes, background, framing and light. Change only the expression: ${MOODS[s.mood || "up"] || MOODS.up}.`, "Keep it photorealistic, like the next frame from the same camera.", PORTRAIT_RULES, guard);
      case "vc":
        return words(look.cut, named(refs, key, 1), "A video call seen on the phone screen: they hold the phone at arm's length at home at night, lit by a lamp and the screen, looking into the lens.", guard);
      case "gear":
        return words(look.cut, named(refs, key, 1, false), `In the pits on race day, in full race gear with a helmet under one arm: ${dot(s.gear || "")}`, guard);
      case "ski":
        return words(look.cut, `A racing personal watercraft on a stand in the pits, nobody in frame: ${dot(s.ski || "")}`, SET_RULES);
      case "rm":
        return words(look.cut, world(s), "The place is the one in the first picture, on race day.", MOMENT[s.moment || "pits"] || MOMENT.pits, look.broadcast, look.eyes, guard);
      case "kiss":
        return words(look.cut, named(refs, key, 1), "A moment before a kiss: their face and shoulders close to the lens, eyes half closed, warm low light, fully dressed.", look.eyes, guard);
      case "morning":
        return words(look.cut, named(refs, key, 1), "The morning after: they sit across a small table on a balcony in soft morning light, dressed, a cup of coffee in their hands and a second cup on the table nearest the camera, smiling at the lens.", look.eyes, guard);
      case "rail":
        return words(look.cut, named(refs, key, 1), "Race day: they lean on the rail below the podium, looking up at the lens with a big smile, the crowd blurred behind them.", look.eyes, guard);
      case "kit": {
        if (s.edit) return words(`Edit this photograph. It must stay the same place and the same invented person: the same face, age, skin, hair, clothes, pose, framing and light. Change only the expression: ${MOODS[s.edit] || MOODS.up}.`, "Keep it photorealistic, like the next frame from the same camera.", guard);
        const who = s.who?.[0] || refs[0]?.[0] || "";
        const a = refs[0] ? all[anchorOf(refs[0], key)] : undefined;
        const wear = typeof s.dress === "string" ? s.dress : s.wear === "race" ? (gearOf[who] || "plain race-day team clothes with blank panels") : a?.wear;
        return words(look.cut, world(s), `The place is the one in the first picture: keep it the same place, seen from a natural angle, ${s.light === "night" ? "at night" : "by day"}.`,
          refs[0] ? `The person, ${a!.n}, is the one in picture 2: keep exactly the same face, age, skin and hair${wear ? `, wearing ${wear}` : ""}; here looking ${FEEL.flat}.` : "",
          dot(cap1(s.doing || "")), "Seen from the waist up a few steps away.", look.eyes, guard);
      }
      case "panel": {
        const start = s.of
          ? "Another shot from the same scene as the first picture, a little later: the same place, the same time of day and light, and anyone who is in both wearing the same clothes. Change the camera distance or angle."
          : "The place is the one in the first picture, seen from a natural angle.";
        return words(look.cut, world(s), start, named(refs, key, 2, true, typeof s.dress === "object" ? s.dress : undefined), look.eyes, `What the picture shows: ${dot(s.shot || "")}`, s.light && LIGHT[s.light], guard);
      }
    }
    throw new Error(`${key}: no prompt for a picture of kind "${s.t}"`);
  }

  // The machine's catalog: the prompt, the shape, what it is made from (from, or of for a later panel, or the anchor a mood
  // edits), and its references as -flat anchor keys (the mood a panel asks for goes into the words, as today).
  const CATALOG: Record<string, Spec> = {}, META: Record<string, Meta> = {};
  const ban = banRe([...PROMPT_CORE, ...(src.ban || [])]), real = caseRe(src.real || REALPEOPLE);
  for (const t of [...Object.values(look), ...Object.values(worlds)]) { const b = ban(t); if (b) throw new Error(`PROMPTBAN: "${b}" is in a look or world text`); }
  const fileHash: Record<string, string> = {};
  for (const [k, s] of Object.entries(all)) {
    for (const f of ["p", "edit", "look", "wear", "shot", "doing", "gear", "ski"] as const) {
      const v = s[f]; if (typeof v === "string") { const b = ban(v); if (b) throw new Error(`PROMPTBAN: ${k} ${f} says "${b}"`); }
    }
    for (const v of typeof s.dress === "string" ? [s.dress] : Object.values(s.dress || {})) { const b = ban(String(v)); if (b) throw new Error(`PROMPTBAN: ${k} dress says "${b}"`); }
    if (s.ar !== "3:4" && s.ar !== "1:1") throw new Error(`${k}: shape ${s.ar} is neither 3:4 nor 1:1`);
    if ((s.refs || []).length > 3) throw new Error(`${k}: more than 3 named references`);
    if (s.t === "anchor" && !(typeof s.age === "number" && s.age >= 18 && s.n && s.look)) throw new Error(`${k}: an anchor needs a name, a look and an adult age`);
    const from = s.t === "mood" ? s.of : s.from || s.of;
    if (from && !Object.hasOwn(all, from)) throw new Error(`${k}: made from ${from}, which is not in the catalog`);
    const p = prompt(k, s);
    const r = real(p); if (r) throw new Error(`REALPEOPLE: ${k} names "${r}", a real rider`);
    const spec: Spec = { ar: s.ar, p, c: home[k] };
    if (from) spec.from = from;
    // Only what is made with the people in it carries their anchors; a mood edit and an up kit carry them through what they edit.
    const refKeys = s.t === "mood" || s.edit ? [] : (s.refs || []).map(r => anchorOf(r, k));
    if (refKeys.length) spec.refs = [...new Set(refKeys)];
    if (s.imgs?.length) {
      spec.imgs = s.imgs.slice();
      for (const f of s.imgs) {
        const path = join(src.refsRoot || HERE, f);
        if (!existsSync(path)) throw new Error(`${k}: reference render ${f} is not in ${src.refsRoot}`);
        fileHash[f] ||= createHash("sha256").update(readFileSync(path)).digest("hex").slice(0, 16);
      }
    }
    if (s.lazy) spec.lazy = true;
    CATALOG[k] = spec;
    META[k] = { c: home[k], t: s.t, ord: s.ord || 0, lazy: !!s.lazy, depth: 0 };
  }
  const depthOf = (k: string, n = 0): number => n > 50 || !CATALOG[k]?.from ? 0 : 1 + depthOf(CATALOG[k].from!, n + 1);
  for (const k of Object.keys(META)) META[k].depth = depthOf(k);

  // The packs the root switch waits for (S13): the calendar through Doha, or tr and mia and the first town without one.
  const towns = order.filter(c => c !== "tr" && c !== "mia" && c !== "epi");
  const root = new Set(src.root || (order.includes("doh") ? order.slice(0, order.indexOf("doh") + 1) : ["tr", "mia", ...towns.slice(0, 1)]));
  const early = ["tr", "mia", "doh"].filter(c => order.includes(c));
  const packAt = (c: string) => { const i = order.indexOf(c); return i < 0 ? order.length : i; };
  // Within a pack: places, then the venue and race moments, then anchors, then kits, then panels (§5.6).
  const RANK: Record<string, number> = { place: 0, set: 0, rm: 1, anchor: 2, gear: 2, ski: 2, mood: 3, vc: 3, kit: 4, panel: 5, kiss: 5, morning: 5, rail: 5, insert: 6 };
  const within = (a: string, b: string) => (RANK[META[a].t] ?? 9) - (RANK[META[b].t] ?? 9) || META[a].ord - META[b].ord || META[a].depth - META[b].depth;
  const byPack = (a: string, b: string) => packAt(META[a].c) - packAt(META[b].c) || within(a, b);

  // The fill's order (§5.6). Tier 0: the anchors of tr, mia and doh, then the rivals' gear and skis. Tier 1: the travel sets,
  // Miami's places and Doha's, then everything else the root switch waits for. Tier 2: kits and panels of the packs players
  // asked for in the last 24 hours (want/<c>), most recent first. Tier 3: every later pack's anchors, then the rest in
  // calendar order. Lazy pictures are never in it.
  async function fillOrder(status: Status, store: any, now: number): Promise<string[]> {
    const rest = status.rest.filter(k => !META[k].lazy);
    const wants: Record<string, number> = {};
    try {
      const { blobs } = await store.list({ prefix: "want/" });
      for (const b of blobs) { const w = await store.get(String(b.key), { type: "json" }); const t = Number(w?.t); if (t && now - t < 864e5) wants[String(b.key).slice(5)] = t; }
    } catch { /* no wants: tier 2 is empty */ }
    const tierOf = (k: string): [number, number] => {
      const m = META[k];
      if (m.t === "anchor" && early.includes(m.c)) return [0, 0];
      if (m.t === "gear" || m.t === "ski") return [0, 1];
      if ((m.t === "place" || m.t === "set") && early.includes(m.c)) return [1, early.indexOf(m.c)];
      if (root.has(m.c)) return [1, 9];
      if ((m.t === "kit" || m.t === "panel") && wants[m.c]) return [2, 0];
      if (m.t === "anchor") return [3, 0];
      return [3, 1];
    };
    const tiers = Object.fromEntries(rest.map(k => [k, tierOf(k)]));
    const sorted = rest.sort((a, b) => {
      const [ta, sa] = tiers[a], [tb, sb] = tiers[b];
      if (ta !== tb) return ta - tb;
      if (sa !== sb) return sa - sb;
      if (ta === 2) return wants[META[b].c] - wants[META[a].c] || within(a, b);
      if (ta === 1 && sa < 9) return within(a, b);
      return byPack(a, b);
    });
    // What a picture is made from comes before it, even from a later tier: a traveller's panel in a race town is made of
    // that town's establishing shot, so the shot is pulled forward to where the panel is wanted.
    const pend = new Set(sorted), done = new Set<string>(), out: string[] = [];
    const emit = (k: string, n = 0) => {
      if (done.has(k) || !pend.has(k) || n > 60) return;
      done.add(k);
      for (const d of [CATALOG[k].from, ...(CATALOG[k].refs || [])]) if (d) emit(d, n + 1);
      out.push(k);
    };
    for (const k of sorted) emit(k);
    return out;
  }

  const m = artMachine({
    store: STORE, ver: VER, catalog: CATALOG, dailyDefault: DAILY,
    tagExtra: (_k, s) => (s.imgs || []).map(f => f + ":" + fileHash[f]),
    files: async (_k, s) => (s.imgs || []).map(f => ({ type: /\.png$/i.test(f) ? "image/png" : "image/jpeg", data: new Uint8Array(readFileSync(join(src.refsRoot || HERE, f))) })) as Img[],
    needsPin: k => META[k]?.t === "anchor" || META[k]?.t === "mood",
    order: fillOrder,
  });
  // The answer for one town: its own pictures, the shared ones (tr), Miami's and the endings' (epi).
  const scope = (c?: string) => !c ? undefined : (k: string) => [c, "tr", "mia", "epi"].includes(META[k].c);
  return {
    ...m, CATALOG, META, specs: all, skipped, order, root, prompt,
    manifest: (store: any, on: boolean, now = Date.now(), cap = 0, c?: string) => m.manifest(store, on, now, cap, scope(c)),
    fillOrder,
  };
}
export type TourArt = ReturnType<typeof tourArt>;

// Records that a player's screen asked for a town's pictures, for the fill's tier 2. tour-art.mts calls it at most every
// ten minutes per town.
export async function noteWant(store: any, c: string, now = Date.now()) {
  if (!/^[a-z]{2,3}$/.test(c)) return;
  await store.setJSON("want/" + c, { t: now });
}

// The tour's machine on the committed catalog, made on first use (reading it checks every prompt, and throws on a ban).
let cached: TourArt | undefined;
export const tour = (): TourArt => cached ||= tourArt(loadDir());
