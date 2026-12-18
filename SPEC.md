# Game Spec — Thrum of the Land

**Jam:** 5 days, no theme · **Engine:** Phaser 3 (HTML5) · **Publish:** itch.io (browser, desktop + mobile)

## Pitch
A LoFi, no-stress first-person journey through a dark, mysterious forest: a will-o'-the-wisp waits at the forest's edge, and you follow it in, gather what you notice, learn fire-building, shelter-building and tracking, and reach the forest stag at the heart of the woods, where the stars sing and you rise to meet them.

## Jam priority (decided 2026-12-16)
For the jam, polish comes before breadth: **the walk through the woods and the fire must be really good**, with **all three fires** (teepee, log cabin, Swedish torch) built in the painted fire ring, with painted flames. The materials come from the user's own photos (lichen, needles, sticks, pine cones and so on), cut out and reused. **Shelter, tracking and the rest are stretch goals:** built only if the fire is finished first. What is finished should be really good, not a lot of half-done parts.

**The jam version ends after the fires** (decided 2026-12-16):
- You build **all three fires**. The **Swedish torch comes last** and can only be built once the teepee and the log cabin are done.
- With the Swedish torch burning, a **tea kettle appears**; you hang it over the fire and make tea. That's the end of the jam game.
- The ending is the fire flickering and crackling, a quiet "ready for the next adventure" moment (more adventures to come).
- The star ending, shelter and tracking wait for after the jam.
- **The jam walk is the first forest only** (decided 2026-12-17): the views of area 1, each painted.
- **The Campfire Pack ships with two fires** (decided 2026-12-18, at the deadline): the teepee, then the Swedish torch, then the tea and the stars. The log cabin is built and tested but out of the pack (`RULES.fireOrder`; its straight sticks are commented out in `world.js`); it comes back in an update.
- **The detail of the three fires, the tea and the ending** (decided 2026-12-18): `docs/superpowers/specs/2026-12-18-jam-fires-tea-design.md`. In short: the first fire is tinder pile (with the cone and twigs), kindling teepee, spark, blow, bigger sticks, blow more; the log cabin stacks straight sticks in layers, with a shorter spark and more blows; the Swedish torch is split with the hatchet and lit from tinder in its top crack, with a very short spark; tea in a kettle with a tea bag, hung on a black wire hook over the torch; then the view rises to Cygnus with a swan drawn round it, among the real stars. On the walk, things to pick up have no text and stand out by being lighter or glowing.
- **Never leave a fire untended** (decided 2026-12-16): before you leave the clearing, you put the fire out, the way the Forest Service teaches: dirt and water from the pile and pail beside the ring make a slurry, you stir it with a stick, and you feel for heat with the back of your hand, repeating until it's cold. Each fire is built in the same, cold ring. The Swedish torch isn't put out: the game ends with you by it, drinking tea, the fire crackling.

## Setting (decided 2026-12-16)
A **Rocky Mountain montane mixed conifer forest, with aspen stands and meadows**: lodgepole and ponderosa pine, Douglas-fir, Engelmann spruce and subalpine fir, with aspens mixed in, plus open meadows and forest edges. Every plant, material and animal sign should belong here (the 9 tracked animals are Rocky Mountain species, see "Full game direction"). Photos for the art should show this kind of forest; trees from elsewhere (oaks, maples, eastern hardwoods, paper birch) break the setting.

## Core loop: walk, observe, wonder (decided 2026-12-14)
1. **Walk**: tap the path ahead, left or right to step to the next view. Each area is a small maze (see "The maze").
2. **Observe**: look at the first-person view and tap glowing or out-of-place things (tinder, branches) to pick them up.
3. **Wonder**: some views hold a quiet moment with nothing to collect (see "Wonder moments"). They sit mostly at dead ends, so getting lost always pays off.
4. **Arrive** at a clearing and play that area's skill mini-game, which unlocks the next area.

## The maze (decided 2026-12-14)
- **A loop per area:** each area is 5–7 hand-placed views with one loop and 1–2 dead ends, about 22–28 views in all. You can get turned around but never truly stuck.
- **The wisp guides only if you ask:** it drifts ahead of you without pointing. Tap it and it glows toward the exit that leads on (to the next missing item in area 1 before the fire, otherwise to the clearing).

## Wonder moments (decided 2026-12-14)
All four are wordless, and none can be collected or failed.
- **Glimpse of the stag:** on a few views a far-off stag silhouette stands between the trees and is gone when you step closer. It foreshadows the ending.
- **Star marks on trees:** faint glowing dot patterns on bark that match constellations from the star song. Tapping one traces it, and you recognise them at the ending. In the first forest's root hollow it's a real bit of sky instead (the user, 2026-12-18): the Big Dipper, low in the north-west as it really stands while Cygnus is overhead, in the painting's open sky, styled like the ending's swan; tapping it traces its lines.
- **Fireflies in stillness:** stay on a view without moving for a few seconds and fireflies drift in and gather into a shape, then do a little dance round each other and flit off the screen, once a visit (the user, 2026-12-18); moving on before that scatters them. (This is a calm reward, not a timer: nothing is lost by moving on.)
- **The wisp pauses at a view:** at a few viewpoints (a huge old tree, a misty hollow) the wisp stops and drifts out over the scene, and the view holds until you tap.

## Structure and goal (~10 minutes total)
**Start:** there's no title screen. The game opens on a black screen with the wisp alone in the middle, drawn large (about three times its forest size) so it reads clearly on a phone (playtest 2026-12-16). Tapping it starts the sound (browsers need a first tap before audio can play) and fades in the forest edge. At the same moment, the game's title glows faintly at the bottom of the screen, then fades away as you move forward.

**Opening:** you stand at the front edge of the forest. A will-o'-the-wisp appears among the trees, hovers and drifts inward. Tapping to follow it is the first move, and it teaches the whole control scheme without any words. From then on, the wisp is your guide through every area: tap it whenever you want it to show the way.

| # | Area | Gather | Mini-game (tap-based) | Unlocks |
|---|------|--------|-----------------------|---------|
| 1 | Dark edge of the forest | Tinder, kindling, fuel, flint, plus optional curiosities | **Fire-building**: 5 calm steps (see "Area 1 in detail") | Light to enter area 2 |
| 2 | Cold, deeper woods | Branches | **Shelter-building**: place branches into a shelter | Shelter from the cold, passage to area 3 |
| 3 | Old-growth heart path | Nothing; notice tracks | **Tracking**: follow prints to find the hidden path | The heart of the forest |
| 4 | Heart of the forest | — | **Star song**: the stag looks up, constellations play a note sequence, and you tap the stars to repeat it (3 rounds, 3 → 5 notes, one musical scale) | Ending |

**Goal:** learn all three skills and reach the stag.
**Ending (wordless, unexplained):** beneath the stag, the curiosities you found are laid out around you, a quiet "look what you found." After the star song, a glow takes over the screen, with a vibration and a gentle screen shake, and the view drifts upward into the stars. The player can read into it whatever they like.
**Fallback:** if the star game uses up its token budget (see "Build budget") without being finished, the stars play their song on their own (non-interactive) and the ending continues as normal.

## Area 1 in detail: gathering and fire-building (decided 2026-12-14)

**What you can gather on the way to the fire clearing:**

| Role | Items | Notes |
|------|-------|-------|
| Tinder (catches the spark) | dry grass, shredded juniper bark, old man's beard lichen, dry pine needles | On or near the main path. Juniper bark and old man's beard replaced birch bark and plain lichen tufts (2026-12-16): paper birch is rare in most of the Rockies. |
| Kindling (builds the flame) | twigs, old pine cones | On or near the main path |
| Fuel (keeps it burning) | larger sticks | On or near the main path |
| Spark | a flint stone | **Hidden**: half-buried by roots or glinting in a stream bed (now the creek, 2026-12-18: a solid dark stone off to the side, hidden by where it lies, not faded). If you pass it twice without picking it up, the wisp hovers near it. |
| Curiosities (not needed) | bones, unusual flowers and other finds | Off to the side, for players who explore |

**Arriving without everything:** the wisp waits. The fire ring shows soft outlines of whatever is missing (a tinder shape, a kindling shape, a fuel shape, the flint), and the wisp drifts back toward where those items can be found. You need at least one of each before you can start.

**More is better:** extras make the fire easier or bigger. Each bonus is capped at 2 extras, so there's no grinding.
- Extra tinder widens the spark-timing window.
- Extra kindling widens the breathing catch band, so you have longer to let go. *(Changed 2026-12-15: making the meter fill faster shrank the release window, so the "bonus" made newbies overblow more. See "Progression design".)*
- Extra fuel gives a bigger final fire that lights up more of the clearing (visual only).

**The fire-building mini-game:** 5 tap-only steps, none of which can fail outright.
1. **Lay the tinder bed:** tap to place tinder in the fire ring.
2. **Build the kindling:** tap twigs and cones to lean them into a small teepee.
3. **Strike a spark:** tap the flint as a glow sweeps past. A miss makes a small spark that fizzles, and you try again.
4. **Breathe on it:** press and hold to blow softly. A glow meter rises. Hold too long and the ember dims (it never goes out), so you let go and try again.
5. **Feed the flame:** tap larger sticks to add them. The fire grows and lights up the clearing, the flame skill mark lights up. The way to area 2 opens only once the fire is put out (see "Putting it out").

**Where it plays (built 2026-12-16):** all five steps play in the painted fire ring itself, with stand-in pieces and flames until the user's art is in.

**Putting it out (built 2026-12-16):** while the fire burns, the clearing's exits are closed, and tapping the fire starts putting it out: **dirt** (tap the pile), **water** (tap the pail), **stir** (press and hold), then **feel** with the back of your hand (press and hold). Two rounds, and the first feel finds it still warm. Nothing is timed and nothing can fail. Once it's cold, the exits open.

**Satchel:** a small satchel icon next to the skill marks. Tapping it opens a "nature table" view of everything you've gathered, both useful items and curiosities. It's view-only: no sorting and no dragging.

## Full game direction (decided 2026-12-15, not built yet)
**What the game is for:** a no-stress teaching game for outdoor skills. The arc is **curious → explore → build skills**, through a chill experience. Nothing fails and nothing is timed against you.

- **The fire ring is built from rocks** around the clearing.
- **Three fires:** the **teepee** (kindling leaned into a cone, which is what the greybox builds), the **log cabin**, and the **Swedish torch**.
- **Two shelters:** a **lean-to den** of sticks and branches, and a **thermal A-frame** insulated with leaf and debris litter. More kinds can come later (see LATER.md).
- **Tracking: 9 Rocky Mountain animals,** and the player masters all 9: elk, mule deer, mountain cottontail, white-tailed jackrabbit, red fox, gray wolf, red squirrel, mountain lion, grizzly bear. The player only ever finds tracks and signs, and never meets the animals.
- **Unlocking:** each mini-game teaches two skills (two fire types, both shelters) before the next part of the forest opens. Tracking is the exception: all 9 animals.
- **Materials are used up:** building a fire spends what you gathered, so you re-gather to make a different kind. Re-gathering sends you into parts of the forest you haven't seen, so it reads as exploring, not grinding.
- **Leftovers carry over** (decided 2026-12-15): a fire uses only what it needs, and extras stay in the satchel for the next fire, still giving their bonus (each bonus counts at most 2 extras).
- **Each fire needs something new** (decided 2026-12-15): the materials for fires 2 and 3 are found in places you haven't explored yet, such as the dead ends.
  - **Log cabin:** longer, straight sticks to stack in layers.
  - **Swedish torch:** one thick log, plus a **hatchet** found in the forest to split it. The hatchet is a tool: it stays in the satchel and is never used up.
- **The tea reward:** complete all three fires and you make tea over the Swedish torch.
- **Unlocking area 2:** the teepee and the log cabin. The Swedish torch is optional, and it's the way to the tea.

**Open questions:**
- How long the game should be: the ~10 minutes above no longer fits. Still open: measure it once more of the game is playable.

## Progression design (Progression Atlas, 2026-12-15)
- **Main feeling:** Curiosity. **Supporting:** Comprehension, Mastery, Wonder, Relaxation, Empathy, Sensation.
- **What grows:** Knowledge codex, Mastery progression, Crafting recipes, World expansion.
- **Tensions:**
  - Knowledge codex + Explore vs exploit
  - Mastery progression + Explore vs exploit
  - Mastery progression + Timing windows ("the game doesn't get easier, you do")
  - Crafting recipes + Scarcity
  - Crafting recipes + Opportunity cost
  - World expansion + State-dependent strategy
  - World expansion + Explore vs exploit
- **Strategy:** Combo. **Who plays together:** Never matched (solo).
- **Labs run on the real fire settings** (players modelled with ±150 / ±100 / ±50 ms timing error):
  - **Breakpoints:** extra tinder matters most to newbies (about 2 → 1.4 spark tries) and barely to experts. Extra kindling now lengthens the release window (0.67 → 1.1 s) instead of shrinking it.
  - **Curves:** to stay "matched" (about a 50% hit rate), the spark window narrows as players improve: about 18% of the bar for fire 1 (now set), 12% for fire 2 and 6% for fire 3. Rerun this once the shelter and tracking mini-games exist.

## Greybox scope
The greybox is built with grey shapes and no final art, and covers the whole journey from start to finish:
- The opening wisp screen, stepping between views, and all four areas as loop mazes (about 22–28 views), with the wisp guiding on tap.
- All four wonder moments, placed across the areas.
- **Area 1 fully playable:** gathering (including the hidden flint and curiosities), the satchel, the missing-item outlines, the extras bonuses and all 5 fire-building steps.
- Areas 2 and 3, and the star song: stub mini-games (one tap to complete).
- The ending sequence, roughly in place.

After the greybox, OpenSpec is initialized and this spec becomes the baseline specs.

## How you lose
**You don't.** There's no fail state, timer or meter. Failing a mini-game just lets you try again straight away. The game should feel calm and stress-free.

## Controls
**Click or tap everything.** One pointer input covers desktop and mobile: tap paths to move, tap items to gather, tap or drag within mini-games, tap stars. No keyboard is needed.

## Platform
Browser, built in Phaser 3 and uploaded to itch.io as an HTML5 zip. It must work on desktop browsers and phones.

**Screen shape: landscape, 16:9** (chosen 2026-12-14). Scenes are drawn once at a single 16:9 size, and Phaser scales them to fit the screen, adding letterbox bars where needed. On a phone held upright, show a gentle "Turn your phone sideways to play" hint instead of the game. Reference: round 4 on the design board.

## On screen
- **The view:** node-based 2D first person in an "animated movie" style. Each view is built from 3–5 layered silhouettes (far trees, mid trees, foreground ferns and rocks) with slight parallax drift. Layers are reused and rearranged across about 22–28 views.
- **Art:** the user's own outdoor photos, restyled by AI as gouache and cut into layers (trees, ferns, rocks, the stag); see `docs/art-direction/art-process.md` (decided 2026-12-16). Code adds the fog, glow, wisp, fireflies, sparks, colour and light shifts per area, and fades between views.
- **HUD:** three **skill marks** (flame, shelter, footprint) that light up as each skill is learned, a **satchel** icon (see above) and a **mute button**. Nothing else.
- **Sound:** forest ambience (wind, crackle) throughout, then the star music at the end.
  - **Decided 2026-12-18:** a quiet bed of a couple of major chords throughout, made live in the browser (cozy, a little mysterious). **Picked 2026-12-18:** option A on `/dev/chords.html`, D major: Dmaj9 → Gmaj7#11 with a Bm7 shadow now and then, about 15–17 s per chord (16), filter at about 1133 Hz, a little louder than the page's first default (volume 80); night wind in the pines; the fire's crackle rising and falling with the fire; a creek and the fire crackle from the user's own videos; now and then a distant **great horned owl** (native to Montana). **No crickets** (autumn at altitude).
  - **Built 2026-12-18 (jam):** the chord bed (option A, as picked) from the opening's tap, quiet under everything, and the fire's crackle rising from the catch with the flame, full while a fire burns (the fire, the clearing on the walk, the tea, the ending, a little quieter as the stars rise), falling with the heat to silence when put out. The crackle is a CC0 recording for now ("Fireplace Sound loop" by PagDev, OpenGameArt), to be replaced by the user's own. The M key mutes (no top bar in the jam build). Not yet: wind, creek, owl. How it works: `docs/greybox-architecture.md`, "Audio".
  - **Only public domain (CC0) or our own sounds:** the GitHub repo is public, so nothing whose licence forbids sharing the raw files (no Sonniss, no BBC, no CC-BY-NC). Every sound goes in CREDITS.md in the same commit.

## Art direction (palette v2 chosen 2026-12-16, may be refined further)
**Palette v2: "Mood board at night."** The mood board's colours (`docs/art-direction/thrum-design-notes.md`) stretched into a night-time ladder: darker shades of Deep forest for the near layers, Night sky glowing at the horizon, Dusk blue for mist and stars, and a blue wisp, so the only warm light at night is fire. Reference: option C and wisp W3 on the palette v2 board.

| Role | Hex |
|------|-----|
| Sky (top → horizon) | `#0C1718` → `#417472` (Night sky) |
| Far trees | `#223435` (Deep forest) |
| Mid trees / shadow | `#152324` |
| Foreground / near | `#0A1213` |
| Ground | `#111D1D`, with Moss `#908A46` patches at about 55% |
| Mist | `#A5D4F1` (Dusk blue, drawn at about 16% opacity) |
| Stars | `#A5D4F1` (Dusk blue) |
| Wisp | glow and flame `#6FB8F0` ("deeper ghost blue"), core `#E6F4FF` |
| Fire | `#D25A2A` (deep red-orange embers), heart `#F2A93B` |
| HUD skill marks | `#E2C246` (Aspen gold), also the outline on finished items |
| The way on (exit glow) | `#8FCB7E` (Aspen leaf), a soft breathing glow on the exit that leads onward, once it opens (chosen 2026-12-17) |
| Title | Josefin Sans, letter-spaced, `#8FCB7E` (Aspen leaf) at full brightness with a soft glow, "like glow in the dark" (user's pick, 2026-12-17) |

Why the blue wisp: will-o'-the-wisps are traditionally blue, and blue sits opposite the orange fire, so the two never blur together (a gold wisp next to the fire was too close). Blue against orange also stays distinct for colour-blind players.

Warm colours are kept for fire and the skill marks only: the fire is a deep red-orange, like embers (fire option F3 on the palette v2 board, chosen 2026-12-16 over the mood board's lighter Firelight `#DC893A`), and the skill marks stay Aspen gold, tying them to the first skill, fire. F3 is the least bright of the fire options. Phone check (2026-12-16): a little hard to see outdoors or at low brightness, but so is the whole scene, so it's accepted. The treeline reads against the sky at about 2.5:1 (v1's was about 1:1, and only the fog separated them).

*Art style (decided 2026-12-16):* the user's own photos restyled by AI as gouache, with motion added in code (`docs/art-direction/art-process.md`). Restyle in daylight; the code grades every layer into this palette. Matte gouache can shift colours, so recheck the palette against the first painted scenes.

*Replaced:* palette v1, "Hush with teal mist" (chosen 2026-12-14): sky `#0B120E` → `#22352A`, far trees `#23392B`, mid `#15241B`, near `#08100B`, fog `#7FB3A8`, wisp `#C4F2F4`, stars `#DDEBD9`. It stays on the v1 board as a record.

**Wisp: "Flame with ghost streak."** A flickering teardrop flame with a bright white core and a soft glow. As it moves, it leaves a **long, comet-like streak**: 12 soft copies of itself, about 0.1s apart, that shrink, blur and fade toward the tail. The flicker is fast (about 0.75s) and lively, and the streak makes the direction it's heading obvious. Reference: the "Longest" option in round 3 on the design board.

*Build note:* 12 trail copies plus a flicker is cheap in Phaser using a particle emitter or a short position history, but check it runs smoothly on a mid-range phone during the greybox, in the wisp phase.

## Build budget (in tokens, not time)
Scope is estimated in Claude tokens (input and output across every build session, subagents included), not days. The figures are rough ranges: compare them against actual usage after each phase, and re-estimate if a phase runs more than 25% over. Phases run in this order.

**Re-estimated 2026-12-16:** the first fire plan estimated 400k–600k and used about 1.5M (2.5–3 times over), mostly from screenshot checks and a review after every task. Every full-game phase below is now 2.5 times its first estimate, and new plans should budget 2.5 times their first build estimate. The greybox rows are kept as first estimated, for the record.

| # | Phase | Estimate |
|---|-------|----------|
| **Greybox** | | |
| 1 | Setup: Phaser project, 16:9 scaling and letterbox, "turn your phone" hint, scene structure | 100k–200k |
| 2 | View system: views defined as data, tap-to-move, fades, opening wisp screen | 150k–250k |
| 3 | Wisp: flame, flicker and 12-copy streak, leading between views, phone performance check | 100k–150k |
| 4 | Area 1 gathering: items, hidden flint, curiosities, satchel, missing-item outlines | 250k–400k |
| 5 | Fire-building: all 5 steps plus the extras bonuses | 250k–400k |
| 6 | Areas 2–3 and the star song as one-tap stubs, the ending roughly in place | 150k–250k |
| 6b | Wonder moments (stag glimpse, star marks, fireflies, wisp pauses), plus the larger loop mazes and wisp-on-tap guidance *(added 2026-12-14)* | 200k–350k |
| | **Greybox total** | **~1.2M–2.0M** |
| **Full game** (each becomes an OpenSpec change) | | |
| 7 | Shelter-building mini-game | 625k–1.0M |
| 8 | Tracking mini-game | 625k–1.0M |
| 9 | Star song game and ending polish *(the fallback applies if this runs out)* | 500k–875k |
| 10 | Art integration: silhouette layers, parallax, fog and lighting per area | 750k–1.25M |
| 11 | Audio: ambience, star notes, mute | 250k–500k |
| 12 | Mobile testing fixes, itch.io build | 375k–750k |
| | **Full game total** (greybox included) | **~4.3M–7.4M** *(was ~2.5M–4.1M)* |

**If the budget gets tight, simplify in this order:** the extras bonuses → fireflies in stillness → the wisp hovering near the flint → the star song (use the fallback) → the curiosities shown at the ending.

## Out of scope
See **LATER.md**. In short: no 3D or free movement, no fail states, no extra skills, no full inventory (only the view-only satchel), no saving, no dialogue or story text, no settings beyond mute.
