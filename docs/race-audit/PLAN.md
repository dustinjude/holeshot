# Racing plan

18 work packages, ranked by value to Dustin against effort and risk. The plan merges 32 kept findings: five separate "automatic holeshot" findings become one, the three AI/buoy fixes become one, the six audio findings become two, and so on.

Package 1 comes first even though it is not the most valuable. It is the regression net: a working npm test and a wider sim harness, with the baselines saved before any core.js change.

Top five by value:
1. Holeshot reaction start (value 5).
2. Race sound on by default, and kept alive on iPhone.
3. Rivals round the buoys and stay on course. This removes the buoy slingshot and a buoy/bank wedge that can pump a player to 344 mph.
4. Rivals get no horsepower edge.
5. The 3D view keeps the turn buoy in frame.

Build order. Packages that edit the same file go one at a time:
- **core.js:** P4 buoys/AI, then P11 contact, then P9 missed buoy, then P5 rival fairness, then P16 speeds (only if Dustin wants it), then P17 start points, then P18 setup.
- **shell.js:** P2 start, then P3 sound, then P8 timing, then P13 grid draw/countback, then P12 Auto (after P4 and P5), then P15 governor, then P10 engine sounds.
- **r3.js:** P6 race view, then P7 pack look, then P14 guide.
- **Small cross-edits:** P2 also changes one line in r3.js (line 893), plus build.mjs, style.css and index.html. P6 changes resize() in shell.js. P9, P13 and P17 also edit shell.js. Coordinate these.

Guard rails for every package:
- core.js is touched only where a package says so.
- tools/sim.mjs must give 0 rescues and 0 DNF. Off-course steps must be no worse than baseline (the six courses with off-course steps today get better in P4).
- tools/chase.mjs must be byte-identical, except in P16 step B. Patrol skis (s.hunt or s.cop) are exempted from every AI and contact change.
- After shell.js or bridge.js changes, run npm run test:city and npm run test:season, plus a free-play check.
- No rider ratings are invented anywhere.

Difficulty knobs are set last, after Dustin plays on the phone: RIV_REACT (P2), the Pro grip/skill knob (P5) and AUTO_AIM (P12). P4, P5, P11 and P16 each move Pro difficulty a little.

Questions for Dustin before or while building:
- The start: the band window, the jump penalty, and tap-to-go versus hold-and-release.
- What a bare stock ski should read on the HUD, and whether to soften acceleration. (Answered in part on Dec 2 2026: "Stock class skis go up to 85mph." The game already reads 77 to 82 for a Stock-class build and 83 to 88 at full flow, so P16's readout cut is cancelled; see the note at the top of P16.md. Acceleration is still open.)
- The missed-buoy penalty.
- The Havasu turn-1 reshape (only if P4 still needs it).
- Which ski each real racer rides.
- Whether city records stay separate from free play.

Not yet tested together, so measure after each step:
- P4's three steps (buoy push, AI clamp margin, AI braking) have only been measured one at a time.
- Everything about feel, sound and readability depends on Dustin's iPhone.
- The verifiers' scratch scripts are in /tmp/claude-0/-home-user-holeshot/59e2e5d6-71cb-5bae-ba22-1413c0f8b7bf/scratchpad/race/. They are referenced as checks, but a reboot can clear that folder, so copy any you rely on into tools/ or tests/scratch/.

Nothing in this plan came from memory.

## Not doing
Proposals the verifiers measured as harmful:
- **GRIP 150 (handling#3 second half):** constant heavy spray and full lean, through lean=w*sp/GRIP. Off course spreads to Arena and Glacier, races run about 15% longer, and the chase gets much harder.
- **A restitution impulse in collide (handling#5 as first written):** it doubles the free tow, removes every bust in the chase and adds a rescue. The widened aiDrive dodge was untested.
- **Rivals earning flow, and Math.min(0, band) without a hunt exemption (rivals#1 as first written):** the first gives every rival flow 5 at every level and makes Easy harder for a beginner. The second kills every bust in the chase.
- **The fair4 rivalSpec:** Pro becomes processional.
- **The auditor's place-based Auto table (rivals#2):** it gives about one win in two, not the one in three it claims.
- **The outward camera orbit (camera#1):** it turns the ski sideways on screen and raises yaw peaks.
- **The 'larger bell wins' guide (camera#2):** 50-88 unit jumps at slaloms.
- **Hip slide 2.6 with no hull lift (camera#4):** gloves float off the grips and the hull breaks through the water.
- **Suspending audio at the results plate or on pause (audio#2):** the ceremony goes silent.
- **pointerdown as the iOS audio wake:** a touch pointerdown is not a user gesture on iOS.

Not yet, or only if Dustin asks:
- **Hand reshapes:** Daytona's slalom did nothing on its own. Pattaya, Bayou, Red Rock and Stormhead are untested, and Bayou and Stormhead would change the city's runs.
- **A free-play Reverse toggle on every course:** the reverse grid is 24-75 m from the first buoy on 5 courses, including Havasu.
- **Stormhead forward start:** it changes the city's runs.
- **Glacier forward reshape:** a design call for Dustin.
- **BARE .85 with a front-loaded ECU limiter, and capping flow's top speed:** this slows the whole game by 10%. The readout recalibration in P16 covers the believability.
- **Rival mistakes, form rolls and the 'Vaylon wide' callout:** they changed nothing measurable without the grid draw. Revisit if Dustin wants rivals to visibly err.
- **Rival engine voices, Doppler, supercharger whine and carve or chop layers:** only after Dustin has heard P10. Doppler is inaudible at pack closing speeds.
- **Crowd swell and a firework crackle:** invented, low value.
- **Place-change ticks:** they chatter in a pack.
- **iPhone haptics:** a web page cannot vibrate on iOS.
- **Lap clock in the centre slot, and a solo time trial with ghost:** both Dustin's call, after P8.
- **Penalising a jump with time at the flag:** P2 uses a hold for now; the rule book decides.

Dropped findings, not built:
- **Aids-off throttle control:** cornering never pays for lifting, so the control would not matter until the physics changes.
- **Drawing the ski at true scale:** it hurts pack readability and is coupled to the contact radii and the chase.
- **A new sim-bot tuning claim:** a realistic thumb is still 8-14 s back at Pro. P1 adds --line as a measuring option instead.
- **Demoting gentle buoys:** every buoy can already be taken flat out, so a metric for which ones need a lift predicts nothing.
- **Camera speed kick, chop buzz and an FOV change:** about 1-1.5 px, invisible.
- **Finer water mesh:** about 1 CSS px at the waterline.
- **Projecting the turn cue onto the buoy:** the buoy is off screen for most of the approach.
- **City purse, class promotion and a championship purse:** the season ends at the finale, and Auto cancels position pay.
- **Aligning test:season's purse stub:** test accuracy only.
- **A mid-race reload marker:** it punishes honest iOS reloads and has three design bugs.
- **Texture recompression and dropping unused models:** worth doing for first-install download size, not racing; a separate task.
- **Rider LOD and turning off MSAA:** the swaps are visible at 3x, and there is no phone evidence that 3x drops frames. The real leak is frustumCulled=false on every rigged rider; consider it if Dustin's screen recording shows drops.

Rules for every package:
- Never invent rider stats. Ask Dustin which ski each racer rides.
- Never change tour13 or other save keys in a way that wipes a live city season.
- Never touch the r128 three.js pin.