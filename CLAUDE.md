# Thrum of the Land

A LoFi, no-stress, first-person forest game for a 5-day jam (Phaser 3 in the browser, published on itch.io). The goal is to ship it and keep building after the jam, so the foundation matters.

## Source of truth
- **SPEC.md**: every design and scope decision. Read it before building, and update it when a decision changes.
- **LATER.md**: features deliberately cut. Don't build them without asking.

## Where we are (2026-12-16)
- **The greybox is built and the user has played it** on desktop and iPhone: the whole journey from the opening wisp to the star ending, in grey shapes. Area 1's gathering and 5-step fire are fully playable, and the other mini-games are one-tap stubs.
- **Known from playtesting:** at the first clearing the fire ring doesn't read as tappable and the wisp's lean toward it is easy to miss. The user expects art to help (the fire ring will be built from rocks); recheck it once art is in.
- **The fire was tuned from the Progression Atlas labs** (the first spark window is now 18%, and extra kindling widens the catch band). The labs and the user's atlas picks are in SPEC.md, "Progression design".
- **The full-game direction is decided but not built:** see SPEC.md, "Full game direction" (a teaching game; three fires, two shelters, nine tracked animals; materials used up and re-gathered; a hatchet; tea over the Swedish torch). The only open question is game length.
- **Palette v2 is chosen (2026-12-16):** "Mood board at night" with a blue wisp; see SPEC.md, "Art direction". The wisp and star colours in `src/config/palette.js` follow it; the rest of the greybox is still grey. The fire (deep red-orange) and the skill marks (Aspen gold) are chosen too. The art style is decided too: the user's photos restyled by AI as gouache (Adobe Firefly), cut into layers; see `docs/art-direction/art-process.md`.
- **Art style key chosen (2026-12-16):** the user's forest edge photo restyled with Firefly + Gemini 3.1; recipe and night-grade picks in `docs/art-direction/art-process.md`, "Style recipe".
- **The first clearing has painted art (2026-12-16, branch `first-clearing-art`):** night-graded, firelit once the fire is lit; every other view is still greybox. How it works: `docs/greybox-architecture.md`, "Art views". Phone-tested 2026-12-16 (results in `docs/art-direction/art-process.md`).
- **The first fire is built (2026-12-16, plan `docs/superpowers/plans/2026-12-16-first-fire.md`, design in `docs/superpowers/specs/2026-12-16-first-fire-design.md`):** the five steps play in the painted ring, with stand-in pieces and flames. Putting the fire out works (dirt and water, stir, feel, two rounds); while it burns, the clearing has no exits. The jam game is three fires and tea (SPEC.md, "Jam priority"). Dev URLs: `&skills=flame` is now lit and burning, `&out=1` is put out, `?start=Fire&mode=putOut` jumps to putting it out. Details: `docs/greybox-architecture.md`, "The fire in the ring".
- **First fire phone test done (2026-12-17), fixes built** (plan `docs/superpowers/plans/2026-12-17-first-fire-playtest-fixes.md`): a blue ring marker (glow and outline together, the user's pick), the wisp kept out of the flames, the cold ring back to the painted ash (no embers or hand outline: the user removed them after a browser check; the hint text carries warm/cold), an Aspen leaf glow on the way on, and a shovel standing in the painted dirt (no dirt pile). On painted views there's no grey tinder stand-in until the photo arrives. Picks made: firelight 0.8, flame frames 1.5/2/3/5/6/6.5 s (the user's painted flames are in; 2 and 5 prepared a little smaller; frames at 450/585 ms (the user's pick) with a soft, stretching handover and a swell, `FIRE.view.ring`; in-betweens `flame-7..9` (2.5/3.5/4.5 s) are with the user to cut out), way-on green `#8FCB7E`, jam walk = first forest only.
- **The forest edge has painted art (2026-12-17):** the style key, night-graded, on `a1-edge` (the first view after the opening); its way forward sits on the painted path and the wisp waits on it (`art.wisp`). On painted views exits glow faintly green (no grey boxes); the way on glows stronger. The forest edge has only the way forward; the fir is reached from the worn path's left (loop path-fir-glade). The opening's black screen now fades up into this painting behind the wisp, and the tap hands straight over to the walk. The title is Josefin Sans in Aspen leaf green, full brightness with a soft glow (`TITLE_COLOR`, `LAYOUT.title`; the font ships in `public/fonts/`). Single paintings can be prepared with `/dev/art.html?key=<name>`.
- **Next (2026-12-18; pickup notes in `notes/2026-12-18-pickup.md`):** the fire is smoother (flames 7-9 in, the user's mix of blending, order, wobble and 700 ms) and dies down into a small glowing heart when put out. **Waiting on the user:** the seven first fire cut-outs (photo picks in `docs/art-direction/shot-list.md`), a pebble photo, and the phone checks.
- **The game is named "Thrum of the Land"** (decided 2026-12-16, replacing "The Deeping Way"). The ending's star seed in `src/config/tuning.js` is still `'deeping'` on purpose: changing it would rearrange the stars.
- How the code fits together, and the dev URL shortcuts for jumping to any scene: **docs/greybox-architecture.md**. Run it with `npm run dev` (add `-- --host` for phone testing); test with `npm test`.
- `prototypes/core-loop/` is a throwaway single-scene test with a lose state and an R key, which the spec doesn't have. Don't build on it.
- **After that:** continue the user's gameplay list, then initialize OpenSpec and turn SPEC.md plus the working greybox into baseline specs. After that, every new feature goes through an OpenSpec change.

## How to build it
- Each area and mini-game is its own Phaser scene. Views are defined as data, not hard-coded. Navigation, the wisp, the satchel and the HUD are shared code, so final art can replace the grey shapes without rewrites.
- One pointer input covers both mouse and touch. Landscape is 16:9, scaled with letterbox bars, with a "turn your phone sideways" hint when a phone is held upright.

## Working agreements
- **Estimate scope in tokens, never in days or hours.** Use the token ranges in SPEC.md's build budget, compare them with actual usage after each phase, and re-estimate if a phase runs more than 25% over.
- Any new look-and-feel choice (fonts, skill-mark icons, sounds and so on) goes to the user as a shortlist with reasons. The user picks.
- Commits are local only. The user does every push.
- **Credits as you go:** whenever an asset, library, font, sound or AI tool goes into the game, add it to `CREDITS.md` in the same commit (source, licence, AI use).
