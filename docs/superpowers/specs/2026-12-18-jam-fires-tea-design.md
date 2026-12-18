# The jam game: three fires, tea and the stars (design, 2026-12-18)

The user approved this plan on 2026-12-18 ("the plan is good to go"), choosing the options below in conversation. It covers the rest of the jam game: the first fire reworked, the log cabin, the Swedish torch, the tea, the walk's items, the backgrounds and the ending under the stars. SPEC.md, "Jam priority", is the source; this adds the detail.

## Why
The jam game must be really good, not broad: the walk and the fire. It's a teaching game, so each fire shows how real bushcraft works, in a calm, no-fail way. Playtesting showed the pieces were too small, too dark and blurry, the walk's sticks stood upright and were almost invisible, and the first fire's order didn't match how you really build one.

## The flow
Walk the first forest, gather, build the **teepee** in the clearing, put it out. Gather more (the long straight sticks are new), build the **log cabin**, put it out. Find the hatchet, build the **Swedish torch** (not put out). Hang the kettle over it, make **tea**, then **look up at the stars**: Cygnus, the swan. All three fires are built in the same painted ring, always in this order.

## 1. The first fire (teepee), reworked
Steps, in the user's words:
1. **Tinder:** a grass pile that fills the middle of the ring, with the pine cone and the twigs packed close in it.
2. **Kindling:** the bigger sticks lean in over it, into a cone. Each is sized to reach just past the apex, so they always meet whatever their shape (forks are fine).
3. **Spark** (as today).
4. **Blow** (as today) until it catches.
5. **Bigger sticks** go on (today's feed step).
6. **Blow more:** a second breath, and the big flame.
- Every piece must be crisp and easy to see: prepare cut-outs at about twice the size they're drawn (phones have dense screens) and lift dark pieces, as the shovel was (`lift`).
- The pine cone counts as **tinder** when gathered (it was kindling).

**Changed (playtest, 2026-12-18):** the kindling is small (48 of the bigger sticks' 120 ring units, `FIRE.view.kindling`), its feet in the grass pile and tips meeting just above it; only the bigger sticks stand at full height, and their feet now sit inside the stones (`FIRE.view.ashBed`, `ring.fuel.slots`).

## 2. The log cabin
- **Stack in layers:** a quick tinder-and-kindling core, then about 6 taps lay straight sticks in crossing layers (across, crossways, across), leaving gaps for air. One straight-stick cut-out, turned for the crossways layers.
- **Shorter spark window** than the first fire.
- **More blows:** you struggle to get air in. Several blows are needed before it takes (the exact count and feel are tuning, for the user to try).
- Put out the same way as the first fire (dirt, water, stir, feel).
- The long straight sticks are found at the **root hollow** (a dead end, so exploring pays off).
- It uses up only the straight sticks; leftovers carry over (SPEC).

**Changed (playtest, 2026-12-18):** rebuilt as a real log cabin seen corner-on: a diamond inside the stones, two parallel logs per layer, the next layer on the other two sides, three layers (six taps), thicker logs at the bottom, each layer resting higher (`src/core/cabinLayout.js`, `FIRE.view.cabin`). A small teepee core (tinder 0.3 of its size, kindling 0.7). Logs use the `cabin-stick` cut-out once it exists; until then a drawn log (the plain `stick` is too thin to stretch into a log). The round smoke puffs on each early catch are gone: the kindling ember's own wisp of smoke swells instead (`kindle.smoke.swell`).

## 3. The Swedish torch
- The log stands on end in the ring. Tap the hatchet, then the log: 2–3 cuts, each about three-quarters down (the log stays one piece). *(Superseded below.)*
- **Tinder goes into the crack at the top** of the split log.
- **A very short spark window:** you're lighting a tiny bit of tinder.
- **A good blow**, then it burns by itself: no feed step.
- Not put out: the game ends beside it.
- The **hatchet** is found at the **dry stream bed** (now the creek, 2026-12-18) (a dead end). It's a tool: it stays in the satchel and is never used up. Safe use is a hint line, not a step.

**Changed 2026-12-18 (user):** the log is split into **four even-ish pieces**: two cuts that cross in the middle of the top (a cross), **split all the way down** into four separate pieces. Then the pieces are **bound back together with twine**, one wide bundle round the middle in a natural, not-yellow jute colour (a step: tap to tie it; drawn twine until the user's photo of a spool of twine arrives, `twine.png`).

**Changed (playtest, 2026-12-18):** the log lies beside the ring (left) and a first step, `stand`, taps it to set it on end in the ring; it isn't gathered. The breath takes 3 blows: after the first catch a small flame holds, each blow kicks it up (`breath.roundFlames` [0.25, 0.45]), the last makes it roar. The spark window stays very short.

## 4. The tea
- A kettle (or teapot) with **a tea bag already in it, its tag hanging out**. Plain water; nothing to gather.
- It hangs on **a black wire hook** (drawn in code) that you swing over the torch.
- Steam rises; then pour and drink. Calm, can't fail, never boils over.

**Changed 2026-12-18 (user):**
- The tea bag's tag is **light mint green with a little mint leaf** on it; the tea pours **light green** (mint tea).
- After the water heats, **swing the hook back away from the fire** before you can take the kettle off (it's hot). Steps: hang, swing over, heat, swing back, pour, drink.
- **Drinking:** the mug comes up to you and **stays in view at the bottom of the screen**, just its rim and the steaming green tea, as if you're holding it. Then you look up from the fire to the stars (below).

**Changed (playtest, 2026-12-18, user):**
- **The tea bag is in the cup, not the kettle** (it would burn over the fire). The cup on the rock has it from the start: the string over the rim, the light mint green tag with its little mint leaf hanging down the cup's outside, swaying.
- **The kettle heats plain water.** The stream and the water in the cup are a translucent, watery bluish grey (`KETTLE_WATER`); in the cup it **steeps to tea** over a couple of seconds (`TEA.steep`), shifting to the light green tea colour. The held mug shows the steeped tea, as before.
- **The hand-off:** on drink, the cup on the rock lifts a little and fades quickly (tag and all), and only once it's gone does the held mug come up. The two are never seen together. The held mug has no tag: its rim's front is below the screen's edge, so a tag over it wouldn't show.

## 5. The ending: the stars
- After the tea, the view drifts up from the firelit clearing into the night sky, **the held mug's rim and steam staying at the bottom of the view** with the fire's glow.
- **Cygnus, the Northern Cross,** placed as it really sits, with **a swan drawn around its stars** as a soft outline, so it reads as a swan, not a cross. The user may draw or supply the swan; otherwise a code-drawn line drawing stands in.
- **The real stars around it**, as the sky looks on an autumn evening near the Canadian border (Lyra with Vega, Aquila with Altair, the Milky Way's band, fainter field stars), from a public-domain star catalogue (credited). No names on screen.
- The quiet moment: the fire crackling, "ready for the next adventure". The old star ending (the stag) waits for after the jam.

**Stretch (only if everything else is done):** a few **trumpeter swans fly across the sky** during the ending (they migrate at night in the fall). From the user's own video of trumpeter swans flying: cut 6–8 frames of one wingbeat (as was done for the flames), restyle or silhouette them, and send a small line of 3–5 swans slowly across the sky once, dark against the Milky Way, perhaps with a faint call from the same video. Roughly 150k–300k tokens.

## 6. The walk's items
- **No text labels.** Things to pick up are shown by being **lighter, or with a slight glow** (the user picks between the two on the phone).
- **Bigger and easier to see:** sticks, twigs, grass and the rest.
- **Sticks lie on their side**, as they would on the forest floor, not upright.
- The walk's sticks use the kindling pictures once prepared.
- The blue-glass pebble becomes **a quartz crystal** (the user's photo).

## 7. Backgrounds (the first forest)
| View | Photo | Notes |
|---|---|---|
| Forest edge, where the walk starts | Sunlit-Trees (done) | Style key |
| Worn path | IMG_2085 | Trail curving into ponderosa |
| Lichen-hung fir | IMG_1240 | No ground in the photo: its items move up into the picture |
| Pine glade | IMG_0711 | Ponderosa stand |
| Dry stream bed, now the creek (flint, hatchet) | IMG_4903 | Tall: a 16:9 band |
| Root hollow (straight sticks) | IMG_2921 | Boulders among pines; keeps its name |
| First clearing (every fire and the tea) | Campfire2 (done) | |
Briefs: `docs/art-direction/walk-views.md`.

## Still the user's to decide later
- The shovel's size (2x now; the user hasn't checked it yet).
- Lighter vs glow for walk items (try both).
- Exact blow counts, spark windows and timings (try on the phone).
- Look choices that come up: the cut-line look on the log, the steam, the swan drawing.

## Who builds what
- **Lead (Claude):** this design, briefs, reviews, merges, tests, preparing the user's cut-outs, phone checklists.
- **Fire engineer (Opus):** all fire code, in order: the first fire rework, fire types, the log cabin, the Swedish torch.
- **Tea and ending engineer (Opus):** the hook, kettle, steam, pour and drink; the jam ending's sky with Cygnus and the swan.
- **Art and walk engineer (Sonnet):** walk items (no labels, lighter/glow, bigger, lying down, quartz, cone as tinder), item locations for the new things, backgrounds into the views as the user's paintings arrive.
- **QA (Sonnet):** a test-browser playthrough after each merge, and the user's phone checklists.
- **User:** photos, Firefly restyles and cut-outs, picks, phone checks.

## Size
About 2.5M–4M tokens in all (SPEC "Build budget": 2.5 times first estimates). Checked after each part.
