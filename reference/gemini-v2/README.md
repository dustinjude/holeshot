# Gemini's version of Holeshot, kept for reference (5 Dec 2026)

Dustin had another assistant build a third-person, open-world take on the game while this project was out of usage. This is
its source as he sent it (`holeshot-v2-source.zip` from holeshot-v2-preview.netlify.app). Nothing here is built or shipped by
this repo: `build.mjs` does not read this folder. It is here so the next game can borrow from it. See docs/next/DESIGN.md.

It is TypeScript on Vite with three.js 0.187. `v2/src/engine/`: `renderer.ts` (sky, time of day, weather, shadows),
`world.ts` (the Miami bayfront built in code: marina, skyline, lounge, sandbar, yacht, bridge, Stiltsville, lighthouse,
courses as arches), `jetski.ts` (its own ski physics, rival racers and patrol boats), `characters.ts` (rigged people, portraits
snapped from the 3D models), `dialogue.ts` (save, speech, microphone, live talk), `genie4.ts` (a streamed "live world"),
`wardrobe.ts`, `audio.ts`, `waves.ts`. `v2/src/ui/hud.ts` is the whole screen. `v2/src/data/`: twelve missions, the cast, six
written scenes, skis and outfits. `netlify/functions/`: live talk and the live-world broker, both through Google's models.
It loads models this repo does not hold (`hero-m2`, `hero-f1`, `hero-f2`, `ski-apex`, `ski-viper`).
