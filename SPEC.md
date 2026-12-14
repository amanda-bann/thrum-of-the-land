# Game Spec — The Deeping Way: a mysterious forest

**Jam:** 5 days, no theme · **Engine:** Phaser 3 (HTML5) · **Publish:** itch.io (browser, desktop + mobile)

## Pitch
A LoFi, no-stress first-person journey through a dark, mysterious forest: a will-o'-the-wisp waits at the forest's edge, and you follow it in, gather what you notice, learn fire-building, shelter-building and tracking, and reach the forest stag at the heart of the woods, where the stars sing and you rise to meet them.

## Core loop (every few seconds)
1. **Look**: you see a first-person view of the forest.
2. **Notice and gather**: tap glowing or out-of-place things (tinder, branches) to pick them up.
3. **Step**: tap the path ahead, left or right to move to the next view, following the wisp. Some light wayfinding: a few views branch, and the wisp's glow shows the way.
4. **Arrive** at a clearing and play that area's skill mini-game, which unlocks the next area.

## Structure and goal (~10 minutes total)
**Start:** there's no title screen. The game opens on a black screen with one glowing dot, the wisp. Tapping it starts the sound (browsers need a first tap before audio can play) and fades in the forest edge. At the same moment, the game's title glows faintly at the bottom of the screen, then fades away as you move forward.

**Opening:** you stand at the front edge of the forest. A will-o'-the-wisp appears among the trees, hovers and drifts inward. Tapping to follow it is the first move, and it teaches the whole control scheme without any words. From then on, the wisp is your guide through every area.

| # | Area | Gather | Mini-game (tap-based) | Unlocks |
|---|------|--------|-----------------------|---------|
| 1 | Dark edge of the forest | Tinder, kindling | **Fire-building**: strike a spark, feed the flame | Light to enter area 2 |
| 2 | Cold, deeper woods | Branches | **Shelter-building**: place branches into a shelter | Shelter from the cold, passage to area 3 |
| 3 | Old-growth heart path | Nothing; notice tracks | **Tracking**: follow prints to find the hidden path | The heart of the forest |
| 4 | Heart of the forest | — | **Star song**: the stag looks up, constellations play a note sequence, and you tap the stars to repeat it (3 rounds, 3 → 5 notes, one musical scale) | Ending |

**Goal:** learn all three skills and reach the stag.
**Ending (wordless, unexplained):** after the star song, a glow takes over the screen, with a vibration and a gentle screen shake, and the view drifts upward into the stars. The player can read into it whatever they like.
**Fallback:** if the star game isn't finished by the end of day 4, the stars play their song on their own (non-interactive) and the ending continues as normal.

## How you lose
**You don't.** There's no fail state, timer or meter. Failing a mini-game just lets you try again straight away. The game should feel calm and stress-free.

## Controls
**Click or tap everything.** One pointer input covers desktop and mobile: tap paths to move, tap items to gather, tap or drag within mini-games, tap stars. No keyboard is needed.

## Platform
Browser, built in Phaser 3 and uploaded to itch.io as an HTML5 zip. It must work on desktop browsers and phones.

**Screen shape: landscape, 16:9** (chosen 2026-12-14). Scenes are drawn once at a single 16:9 size, and Phaser scales them to fit the screen, adding letterbox bars where needed. On a phone held upright, show a gentle "Turn your phone sideways to play" hint instead of the game. Reference: round 4 on the design board.

## On screen
- **The view:** node-based 2D first person in an "animated movie" style. Each view is built from 3–5 layered silhouettes (far trees, mid trees, foreground ferns and rocks) with slight parallax drift. Layers are reused and rearranged across about 15–20 views.
- **Art:** the designer draws silhouette layers (trees, ferns, rocks, hands, the stag). Code adds the fog, glow, wisp, fireflies, sparks, colour and light shifts per area, and fades between views.
- **HUD:** three **skill marks** (flame, shelter, footprint) that light up as each skill is learned, and a **mute button**. Nothing else.
- **Sound:** forest ambience (wind, crickets, crackle) throughout, then the star music at the end.

## Art direction (chosen 2026-12-14, may be refined further)
**Palette: "Hush with teal mist."** Mossy Hush darkness with Moonlit Teal fog.

| Role | Hex |
|------|-----|
| Sky (top → horizon) | `#0B120E` → `#22352A` |
| Far trees | `#23392B` |
| Mid trees / shadow | `#15241B` |
| Foreground / near | `#08100B` |
| Fog / mist | `#7FB3A8` (drawn at about 25% opacity) |
| Wisp | `#C4F2F4` |
| Stars | `#DDEBD9` |

**Wisp: "Flame with ghost streak."** A flickering teardrop flame with a bright white core and a soft glow. As it moves, it leaves a **long, comet-like streak**: 12 soft copies of itself, about 0.1s apart, that shrink, blur and fade toward the tail. The flicker is fast (about 0.75s) and lively, and the streak makes the direction it's heading obvious. Reference: the "Longest" option in round 3 on the design board.

*Build note:* 12 trail copies plus a flicker is cheap in Phaser using a particle emitter or a short position history, but check it runs smoothly on a mid-range phone on day 1.

## Rough schedule
- **Day 1:** Phaser setup, view/node system, tap-to-move, fades, placeholder art, decide the art direction.
- **Day 2:** Area 1 views, gathering, fire mini-game. Start the art layers.
- **Day 3:** Areas 2 and 3, the shelter and tracking mini-games.
- **Day 4:** Heart and stag, the star song game, the ending sequence, ambience. *(The cut-off for the star game fallback.)*
- **Day 5:** Polish, mobile testing, an itch.io build. No new features.

## Out of scope
See **LATER.md**. In short: no 3D or free movement, no fail states, no extra skills, no inventory screen, no saving, no dialogue or story text, no settings beyond mute.
