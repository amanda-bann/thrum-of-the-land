# Greybox architecture and contracts

How the greybox is put together, and the contracts that the scenes and shared modules rely on. SPEC.md decides *what* the game does; this file decides *how the code fits together*.

## Rules for everyone
- **Grey shapes only, except views with painted art** (see "Art views" below). Rectangles, ellipses, circles, lines, and plain text labels where a shape needs naming. No fonts beyond Phaser's default, no images other than the prepared art, no sound files. The only "real" colours are the wisp and the stars (SPEC.md); the rest come from `src/config/palette.js`.
- **No new look-and-feel decisions.** If something seems to need one (a font, an icon, a colour), use a neutral grey placeholder and note it for the user.
- **Every number lives in `src/config/tuning.js`** (pixels in the 1280x720 design space, times in ms or seconds as named). The one exception is the proportions *inside* a placeholder drawing (the stag's outline, the teardrop's curve): they describe throwaway art, not tuning, and stay next to the drawing code. Add new numbers to your own section with the Edit tool (never overwrite the file); other people edit it too.
- **Pointer input only** (mouse and touch are the same). No keyboard. Nothing in the game can fail, and there are no timers that cost you anything.
- **Game state changes only through `src/core/state.js`** (and `src/core/fireRules.js` inside the fire scene). After a change, call `changed(scene)` from `src/shared/gameState.js` so the HUD redraws.
- Pure rules stay Phaser-free so `npm test` (Node's built-in runner) covers them.

## Files and owners
| Path | What | Owner |
|------|------|-------|
| `src/config/*`, `src/core/*`, `src/main.js`, `src/shared/gameState.js`, `src/data/constellations.js`, `test/*` | Config, pure rules, entry point, tests | Lead |
| `src/data/world.js` | The maze: areas, views, items, wonders | Level designer |
| `src/scenes/BootScene.js`, `OpeningScene.js`, `AreaScene.js`, `HudScene.js`, `src/shared/ViewRenderer.js` | Opening, walking between views, HUD and satchel | Navigation engineer |
| `src/shared/Wisp.js`, `src/shared/Wonders.js` | The wisp and the four wonder moments | Wisp and wonders engineer |
| `src/scenes/FireScene.js`, `StubScenes.js`, `EndingScene.js` | Fire-building, the three stubs, the ending | Mini-games engineer |
| `src/scenes/TeaScene.js`, `StarsScene.js`, `src/shared/teaPieces.js`, `src/data/swan.js`, `src/data/brightStars.js` | The tea and the jam ending under the stars | Tea and ending engineer |

## Scene flow (keys in quotes)
```
'Boot' --creates state--> 'Opening' --tap wisp--> launches 'Hud', starts 'Area1' { showTitle: true, fromOpening }
   (the forest edge painting rises behind the opening wisp; with it up, Area1 fades in only its chrome)
'AreaN' --tap the clearing--> starts area.miniGame { areaId, mode: 'build' | 'putOut', type }   (mode and type: 'Fire' only)
   area 1: the three fires in turn (type 'teepee' | 'cabin' | 'torch'); the lit torch goes on to 'Tea' if the game
   has that scene (else back to 'Area1', where tapping the burning torch starts 'Tea' once it exists)
   'Fire' | 'ShelterStub' | 'TrackingStub'  --done--> learnSkill, starts 'AreaN' (state.viewId is still the clearing)
      'Fire' on an art clearing returns with { fromFire: true }
   'StarSongStub' --done--> state.starSongDone = true, starts 'Ending'
'AreaN' --step into a view of another area--> starts 'AreaM'
'Ending' stops 'Hud'. After the ending, a tap restarts from 'Boot' with a fresh state.
'Tea' --drink--> starts 'Stars' { fromTea: true }   (the jam game's end; 'Tea' isn't reached from the fire yet)
'Stars' stops 'Hud'. After it settles, a tap restarts from 'Boot'.
```
- `HudScene` is last in the scene list, so it always draws on top. It's launched once, by Opening, and keeps running across `scene.start` calls.
- Phaser's `globalTopOnly` is on, so a full-screen interactive shape in the HUD (the open satchel) blocks taps to the scenes below.
- Fades: use `this.cameras.main.fadeOut/fadeIn` with `FADE` timings. On art clearings, the switch between 'AreaN' and 'Fire' has no camera fade (only the wisp, exits and ring marker fade, via `fadeChrome`; `fromFire` makes AreaScene fade them back in). Greybox clearings keep the camera fades.

## Dev shortcuts
With `npm run dev`, Boot reads URL parameters to jump anywhere: `?start=Fire&kit=1`, `?view=a2-start&skills=flame`, `?start=Ending&curios=1`. See the header of `src/scenes/BootScene.js`. A production build ignores them.
- `&skills=flame` now means the area 1 fire is **lit and burning**: its clearing has no exits until the fire is put out.
- `&out=1` (with `skills=flame` or `fires=`): the last fire has been put out, so the exits are back (never the torch).
- `&fires=teepee,cabin`: these fires are built, in order; every one but the last is put out, and the last burns (add `&out=1` to put it out too). `skills=flame` alone is `fires=teepee`.
- `&fire=teepee|cabin|torch` (with `start=Fire`): build (or with `mode=putOut`, put out) this fire; by default the next one in the order (or, putting out, the one burning).
- `&kit=1`: enough of every fire material for any fire (the cabin's 3 straight sticks), plus the flint and hatchet; `kit=3` adds 2 extras of each material.
- The log cabin and Swedish torch step by step: `?start=Fire&fire=cabin&kit=1&fires=teepee&out=1&step=stack` (or `kindling`, `spark`, `breath`; `&round=1&hold=1` holds the breath with one catch already made), `?start=Fire&kit=1&fires=teepee,cabin&out=1&step=split` (`&cuts=2`: the hatchet out, two cuts made; or `tinder`, `spark`, `breath`, `done`). A cabin to put out: `?start=Fire&mode=putOut&fires=teepee,cabin`. On the walk: `?view=a1-clearing&fires=teepee,cabin` (the cabin burning), `...&fires=teepee,cabin,torch` (the torch burning).
- `&itemLook=light|glow`: how walk items stand out without text (default `glow`), to compare by eye.
- `&walkZoom=0.08 &walkMs=900 &arriveZoom=0.03 &slide=0.025`: the walking zoom's strength and timing (`WALK`), to compare versions by eye; 0 turns that part off.
- `&flameMs=300`: how long each painted flame frame shows (the front layer gets 1.3x), to compare flame speeds live.
- **The flames (the user's pick, 2026-12-17; settings in `FIRE.view.ring`):** always blending between frames, the shape-matched order played forward then back, 700 ms frames, and a wobble (each frame bends with waves travelling up it, drawn as a Phaser Rope, WebGL only). Dev switches to compare: `&order=similar|video|1,3,4,...`, `&loop=forward|pingpong`, `&wobble=1.5` (stronger) or `0` (off).
- **Dying down while it's put out** (`dyingLook` in `src/core/fireLook.js`, settings `FIRE.view.ring.dying`): everything slows to a quarter speed; the painted flames last into round 2 and fade into a small, low, dim glowing heart (the old code-drawn teardrop), which shrinks through the water and stirring and goes out at cold.
- `&mode=putOut` (with `start=Fire`): put the fire out instead of building it. It's used only when no mode is passed in.
  - With it, `&step=dirt|water|stir|feel` and `&round=2` start partway through, e.g. `?start=Fire&skills=flame&mode=putOut&step=feel&round=2`.
- `?start=Tea`: the tea over the (stand-in) Swedish torch. `&step=swing|heat|pour|drink|done` starts there, everything already in place.
- `?start=Stars`: the jam ending under the stars. `&settled=1` jumps to the finished sky with the swan drawn (headless screenshots never finish the rise).

## State
One object from `createGameState(WORLD)`, kept in the registry: `getGame(scene)`. Fields: `viewId`, `started`, `satchel`, `curiosities`, `taken`, `skills`, `visits`, `wonders.{seen,traced}`, `fireLit`, `fireOut`, `fireType`, `firesBuilt`, `fireExtraFuel`, `starSongDone`, `muted`. The ring holds one fire at a time: `fireLit`/`fireOut`/`fireType` describe the latest, `firesBuilt` lists the fires lit so far in order. See the header of `src/core/state.js` for the world schema and the helper functions (`move`, `exitsOf`, `lockedExit`, `visibleItems`, `gather`, `satchelContents`, `missingFireRoles`, `extras`, `learnSkill`, `markFireLit`, `markFireOut`, `fireStateOf`, `nextFire`, `fireNeedsOf`, `markWonder`, `guide`, `flintHint`).

## World data (`src/data/world.js`)
Exports `WORLD` in the shape described in `src/core/state.js`, plus these view fields:
- `label`: a short internal name, shown small at the bottom left in the greybox.
- `layers`: grey silhouettes, `[{ depth: 'far'|'mid'|'near', shape: 'trunk'|'bush'|'rock'|'log', x, w, h }]`. A trunk rises from `LAYOUT.groundLine[depth]` up to the top of the screen (`h` is ignored for trunks). Bushes, rocks and logs sit on that line with height `h`. `x` is the left edge.
- `items[].art` (optional): the cut-out texture to show in place of the grey box (a non-empty string; a missing file falls back to grey).
- `items[].x, y`: the item's centre, on the ground (y between 460 and 690), clear of the exit boxes in `LAYOUT.exits`.
- `wonder` (optional, at most one per view):
  - `{ id, type: 'stag', x, y }`: far-off silhouette standing at (x, y) (its feet).
  - `{ id, type: 'starMark', constellation, x, y, size }`: dots on a tree trunk; `constellation` is a key of `src/data/constellations.js`; (x, y) is the top-left corner and `size` is the box size in pixels.
  - `{ id, type: 'fireflies', x, y, constellation }`: they gather into that constellation's shape, centred on (x, y).
  - `{ id, type: 'wispPause', points: [[x, y], ...] }`: the path the wisp drifts over the scene.
- `clearing: true` on each area's clearing view. `unlock` on the clearing makes the exit into the next area (it requires that area's skill).

`validateWorld(WORLD)` in `src/core/validateWorld.js` must return `[]` (it also checks the world holds enough of each role for all three fires). `test/world.test.js` checks it, and that following the wisp alone finishes the journey; `test/jamFires.test.js` that it leads through all three fires to the tea.

## Area scene (what a view looks like)
For the current view: the sky (tinted per area), the ground, the layers in depth order, the items (coloured by role, hidden ones faint, no text labels on the walk (the satchel keeps its names); an item with `art: '<key>'` (or a list of keys, the first loaded wins: the walk sticks use `['kindling-N', 'stick']`) in world.js shows that cut-out instead once its texture has loaded, fitted inside `LAYOUT.itemArtBox` (150x100) and tappable over the whole box (an invisible zone), lying on its side if it is a long piece (`stick`, `twig`, `kindling-*`, a fixed lean per item id), and stands out by a look: `glow` (wisp-blue soft glow, WebGL `preFX.addGlow`, halo fallback) or `light` (a pale copy of its shape over it), from `LAYOUT.itemLook` (`itemArt`, `fitScale` in `src/shared/viewArt.js`; `isUprightKey`, `itemTilt`, `turnedFit`, `itemLookFromSearch` in `src/shared/itemLook.js`; Boot preloads any key the fire's list doesn't, via `itemArtImages`); the nature table shows the same cut-out in place of the colour swatch, fitted to `LAYOUT.satchelArtBox`), the exits (translucent grey boxes at `LAYOUT.exits[dir]`), any locked exit as a dark barrier, the clearing target on clearing views, the wisp, and the view's wonder.
- **Tap an item:** `gather`, then the item flies to the satchel icon (or simply disappears), then `changed()`.
- **Tap an exit:** the wisp drifts toward that exit, and the move depends on its direction (`walkKind`, `walkCamera` and `arriveCamera` in `src/core/walkMotion.js`, numbers in `WALK` in `tuning.js`). **Forward** eases the camera in 8% toward the exit's spot over 0.9 s, fading to dark over the last part; the next view arrives 3% zoomed in and settles (also into a new area, via `scene.start(..., { arrive: 'forward' })`). **Left/right** slide 2.5% of the width (with the least zoom that hides the edge), then a plain fade-in. **Back** is the plain fade. With `prefers-reduced-motion`, every move is the plain fade. The HUD is its own scene, so it never moves. Navigation is locked while a move, a fade or a `wispPause` is running.
- **Tap the wisp:** `guide()`. A `{ dir }` result points toward that exit, `{ item }` toward the item, and `{ clearing }`, `{ putOut }` and `{ tea }` toward the clearing target. `null` means a gentle pulse in place. In area 1 it leads to whatever the next fire is missing, then to the ring, fire after fire.
- **On entering a view:** if `flintHint()` returns an item, the wisp hovers near it. Otherwise the wisp returns to its resting spot.
- **Tap the clearing target:** in area 1, while a fire is still to build (`nextFire`), if `missingFireRoles` (the next fire's) isn't empty, draw outlines of the missing roles above the target (the cabin's role is labelled "straight sticks") and have the wisp point the way (`guide()`). Otherwise fade and start the area's mini-game with that fire's `type`. A burning fire is tapped to put it out (`FireScene` mode `'putOut'`); once it's out, the cold ring offers the next fire (drawn like the ring on arrival, marker and all). The burning Swedish torch is never put out: tapping it starts `'Tea'` once the game has that scene. Areas 2-4 work as before (done once their skill is learned).
- **Opening title:** with `{ showTitle: true }`, the game's title glows faintly at the bottom, then fades on the first move or after `FADE.openingTitleHoldMs`.

## Art views (painted art, `src/shared/viewArt.js`)
A view may carry `art: { key, lit?, front?, target?, exits? }`. When its image has loaded, `ViewRenderer` draws it in place of the grey sky, ground and `layers` (keep the `layers`: they're the fallback if the image fails to load).
- **Images** live in `public/assets/art/`: `<key>.jpg`, plus `<key>-lit.jpg` (`lit: true`), shown once the clearing's skill is learned. An optional overlay `<key>-front.png` / `<key>-lit-front.png` (`front: true`) is drawn over the fire; none exists yet. Boot preloads them all (`artImages(WORLD)`).
- **`target`** (centred box, like `LAYOUT.clearingTarget`) is the clearing's invisible tap area and the fire's position. **`exits`** (top-left boxes, like `LAYOUT.exits`) move exits for this view. **`wisp`** (`{x, y}`) is where the wisp waits in this painting (`wispRest`); default `WISP.restX/restY`. Use `exitRect(view, dir)` and `clearingRect(view)`, or `exitCentre(view, dir)` and `clearingCentre(view)` from `ViewRenderer`.
- **The way on** (`onwardDir` in `viewArt.js`): on a painted view, the open exit in the view's `unlock` direction shows a breathing Aspen leaf glow (`WAY_ON_COLOR`, `LAYOUT.wayOn`) instead of its grey box, so it can't be mistaken for the way back; its tap area is unchanged. Every other exit on a painted view glows faintly in the same green (`LAYOUT.exitGlow`, `exitLook`; the user's call 2026-12-17). A locked exit on a painted view draws nothing (greybox views keep the black barrier).
- **The ring marker** (`src/shared/ringMarker.js`): before the fire, a wisp-blue marker in the painted ring says "the fire goes here": a pulsing glow with a thin outline round it (the user's pick, 2026-12-17). The walking view shows it until the fire is lit, and the fire scene until the tinder is laid (in place of the faint tinder bed, `FireView`'s `ghostTinder: false`). It's centred on the clearing's `target`, which sits on the painted ash bed (moved up 20 px on 2026-12-17), plus `FIRE.ringMarker.dy`.
- **On a lit art clearing**, the fire is drawn by `FireView` (see "The fire in the ring" below), which has its own glow.
- **Boot also preloads the fire art** (`fireArtImages()`): the cut-out pieces and `flame-1`..`flame-6`. A missing file logs a console error and nothing breaks: that piece is a grey shape, and the flame is the stand-in.
- **Making the images:** list the painting in `tools/art/manifest.js` (source in `raw-art/`, a 16:9 crop, optional firelight), run `npm run dev`, open `/dev/art.html` (add `?key=<name>` for just one painting) and press Save. The page crops to 1280x720, applies the night grade (`NIGHT_GRADE` in `palette.js`, `src/art/nightGrade.js`), mist and vignette, and the firelight (`FIRE_LIGHT`), then writes the files through a dev-only endpoint that accepts plain names from this computer only. Re-encoding drops the photo's metadata (location included). `validateWorld` checks the `art` fields, and `test/world.test.js` checks that every named file exists.
- **Raw art stays private:** `raw-art/` holds the user's photos and video, so the dev server answers 403 to any request for it from another device (phone tests with `--host`); this computer still reads it (`isRawArtPath` in `tools/art/safety.js`, middleware in `vite.config.js`).
- **Cut-outs** (transparent PNGs of the user's fire materials) are listed as `PIECES` in `tools/art/manifest.js`. The prep page (`/dev/art.html`) turns long pieces upright first (`upright: true`, the twig and stick: their photos lie on their side, and FireView tilts them from standing; `longAxisAngle` in `src/art/cutout.js`), trims each one, sizes it to its height times `PIECE_RES` (see "The fire in the ring"), night-grades it (the flames are not graded) and saves it to `public/assets/art/`. A piece with no source file is skipped quietly. The same page's save endpoint takes `?dir=art` or `?dir=frames` (`raw-art/flame-frames/`), and nothing else.
- **Flame frames:** `/dev/frames.html` exports frames from the user's fire video into `raw-art/flame-frames/`. It only reads the first 10 seconds (`FRAME_SOURCE` in `tools/art/manifest.js`), and every seek is limited to that.
- **Headless screenshots:** headless Chrome never finishes the camera fade (or any tween), so area views come out dim. For a screenshot, set `cam.fadeIn(1)` in `AreaScene.fadeIn` temporarily and put it back. Use `--use-angle=swiftshader --enable-unsafe-swiftshader`, not `--disable-gpu`: without WebGL, Phaser falls back to canvas, which ignores tints (the wisp and every glow come out white).

## The fire in the ring
- **Each fire lists its own steps** (`FIRE.types[type].steps`, `src/core/fireRules.js`): `createFire(game, RULES, FIRE, type)` (default `'teepee'`) walks the list and is done after the last step. A step's kind (`stepKind`) says how it plays: `tinder`, `kindling` and `feed` are taps, `spark` is the timed tap, and `breath` is press and hold. The teepee, in the user's order (design 2026-12-18): `tinder` (the pile), `kindling` (the bigger sticks lean in), `spark`, `breath` (blow until it catches), `feed` (the bigger sticks go on), `breathMore` (blow more: the big flame). Both breaths use the same meter; each has its own rate and catch band (`FIRE.breath`, and `FIRE.breathMore` for anything that differs), and extra kindling widens both. The log cabin and Swedish torch have their own lists (below).
- **The three fires, in order** (`RULES.fireOrder`: teepee, log cabin, Swedish torch; design 2026-12-18, sections 2-3), all in the same ring. `nextFire(state, RULES)` is the first not yet built. Each needs its own materials (`RULES.fireNeeds`, role: count), and `markFireLit(state, extraFuel, type, RULES)` uses them up, except the kept tools (`RULES.keptRoles`: the flint and the hatchet). Leftovers carry over and still give their bonus. The first fire learns the flame skill, so area 2 unlocks as before once the teepee is out.
  - **Teepee** needs tinder, kindling, fuel, flint.
  - **Log cabin** (`FIRE.types.cabin`): needs tinder, kindling, the 3 long straight sticks (role `cabin`, at the root hollow, art `cabin-stick` falling back to `stick`) and the flint. Steps: `tinder` and `kindling` (one tap each: a smaller core, `FIRE.view.cabin.coreScale`), `stack` (a tap per slot in `FIRE.view.cabin.slots`: across, crossways, across, back sticks drawn behind the core; the crossways ones are the same cut-out turned 90 degrees and shortened by `foreshorten`; the waiting sticks lie beside the ring), `spark` (a shorter window: `types.cabin.spark`), `breath` with `rounds: 3` (each catch short of the last is a `'puff'`: smoke, a brighter ember, "breathe again"; dots below the meter count them; `types.cabin.breath` sets rounds, fill and catch line). No feed: the stack is its fuel. Put out like the teepee.
  - **Swedish torch** (`FIRE.types.torch`): needs tinder, the hatchet (role `hatchet`, at the dry stream bed; a tool, never used up) and the flint. The log isn't gathered: it stands ready in the ring (`torch-log` cut-out, else a grey log). Steps: `split` (tap the hatchet beside the ring: it comes up beside the log with a one-line safety hint; then a tap on the log per cut, `types.torch.cuts`, each a line down three-quarters of the log and across its top, `FIRE.view.torch`; taps elsewhere do nothing, and the hatchet swells to show where to tap), `tinder` (a tuft into the crack at the top), `spark` (a very short window), `breath` (one good breath). It burns by itself (no feed), the flame and ember on the log's top, and is never put out: `guide` says `{ tea: true }`, and `FireScene` goes on to `'Tea'` if that scene exists.
- **The tinder pile:** the grass-and-leaves bed (`tinder-bed`) fills the middle of the ash bed, with the pine cone and two twigs packed in it (`FIRE.view.tinderBed`: `pileDy`, `cone`, `twigs`), all laid at the tinder step. Kindling is the bigger sticks (`kindling-1..3`, the plain `stick` until those are prepared), each sized to reach just past the apex. The waiting bigger sticks beside the ring are drawn `feedSticks.len` long.
- **Gathering roles:** the walk's pine cone and twigs are tinder, the fallen stick and the long stick are kindling, and the stout branch is fuel (the bigger sticks).
- **Cut-outs are prepared at `PIECE_RES` (2) times their drawn size** for dense phone screens: the prep page makes each piece `prepHeight(entry)` = `height * PIECE_RES` px tall, and FireView's `artS` (`pieceScale(ring.w)`) divides it back out, so on-screen sizes don't change. A piece is redone with `/dev/art.html?key=<name>&save=1`. Dark pieces are lifted toward their own colour (`lift`: tinder bed, twig, cone, flint, stick, shovel, and the later fires' `cabin-stick`, `torch-log`, `hatchet`, whose sizes in `PIECES` are first guesses until the user's cut-outs arrive).
- **`fireLook(f, FIRE)`** (`src/core/fireLook.js`, pure) turns the fire's state into what to show: `{ type, tinder, kindling, stack, cuts, hatchetOut, ember, emberOn, flame, light, fuel }` (a finished fire remembered by the state is `{ done: true, extraFuel, type }`). It follows the fire's own step list: the catch lights a small flame (`look.catchFlame`), the bigger sticks grow it to `look.fedFlame`, blowing the second time lifts it toward full (`look.breathLift` of the rest, back down if you stop short), and the last breath gives the full flame.
- **`FireView`** (`src/shared/FireView.js`) draws the ring's contents (pieces, ember, flames, glow, steam) from that look. `setLook(look, { snap })` and `setHeat(h)` (1 burning, 0 cold) drive it, and `update(time, delta)` runs its motion. Both `FireScene` and the walking scene use it, so the fire looks the same in both. Its `type` option ('teepee', 'cabin', 'torch') picks which pieces it draws (`renderView` passes `fireType`). Pieces use their cut-out if the texture exists, otherwise a grey shape, except the tinder on painted views (`tinderStandIn: false`): nothing until the photo, at the user's call.
- **`renderView` takes `fire: 'none' | 'burning' | 'out'`** (area 1 only: `AreaScene.ringFire()`, which is `fireStateOf(state)` except that a put-out ring with another fire to build is `'none'`) and `fireType`, and returns `fireView`. The caller (`AreaScene`) calls `fireView.update` every frame and destroys it before the view.
  - **burning:** the firelit painting and a snapped `FireView`. No exits. Tapping the ring starts `Fire` with `mode: 'putOut'`.
  - **out:** just the unlit painting with its own grey ash (no FireView, no marker), the exits back, and the ring isn't tappable. The heat shows only in the hint text (still warm / cold); the embers and hand outline were tried and removed (user, 2026-12-17). In the fire scene, the last feel calls `fireView.settle(settleMs)`, which fades the steam away before the clearing returns. No wet-ash shape covers the ring: the pieces burn away and the painting shows (user, 2026-12-17).
- **`FireScene`** has two modes, passed as `{ areaId, mode }`: `'build'` (the fire's steps; dev `&step=<step>|done`, `&hold=1` on a breath) and `'putOut'` (dirt, water, stir, feel, two rounds; rules in `src/core/putOutRules.js`, settings in `PUT_OUT`). Each round cools the fire (`heatOf`). The tools: a shovel standing in the painting's own bare dirt up and left of the ring (`FIRE.putOutLayout.shovel`; tap it on the dirt step) and the pail to the right. The last feel marks the fire out (`markFireOut`) and returns to the clearing.
- **No fade on art clearings:** `FireScene` draws the same painting in the same place, so on an art clearing the switch between walking and building uses no camera fade (the walking scene fades its exits and the wisp instead, with `Wisp.setFade`). The greybox keeps the camera fades.
- **Burning means closed exits:** `exitsOf` returns nothing for the clearing while the fire burns, so `move` and the wisp's route (`firstStepToward`) are closed too. `guide` says `{ putOut: true }` there (`{ tea: true }` for the Swedish torch, which is never put out).

## Wisp API (`src/shared/Wisp.js`)
```js
const wisp = new Wisp(scene, x, y, { radius, size })   // both optional; size (halo, bob, tap area) defaults to radius / WISP.radius (Opening uses WISP.openingRadius and WISP.openingScale)
wisp.x, wisp.y                                   // current position (getters)
wisp.setPosition(x, y)                           // jump (also clears the trail)
wisp.driftTo(x, y, { speed })                    // returns a Promise resolved on arrival
wisp.pointToward(x, y)                           // "this way": drifts WISP.guideOffset toward (x, y), brightens, pulses for WISP.guidePulseMs, then drifts back
wisp.hoverNear(x, y)                             // flint hint: hovers above (x, y) until clearHover()
wisp.clearHover()
wisp.onTap(fn)                                   // fn called on pointerdown on the wisp (a generous hit area)
wisp.setVisible(bool)
wisp.update(time, delta)                         // call every frame from the scene's update
wisp.destroy()
```
Look (SPEC.md): a flickering teardrop flame with a bright core and a soft glow, and a 12-copy comet streak about 0.1s apart that shrinks and fades toward the tail. Greybox: build it from circles and ellipses in `WISP_COLOR`. Keep it cheap: a position history plus reused shapes, with no per-frame allocation.

## Wonders API (`src/shared/Wonders.js`)
```js
const w = createWonder(scene, wonderData, ctx)  // called by the area scene on entering a view with a wonder
w.update(time, delta)                           // every frame
w.destroy()                                     // on leaving the view
// ctx = {
//   wisp,                                       // the scene's Wisp
//   seen: bool, traced: bool,                   // from state.wonders, for this wonder id
//   markSeen(), markTraced(),                   // record it in the state (and call changed())
//   lockNavigation(bool),                       // stop exits working (true) or let them work again (false)
// }
```
- **stag:** only if not `seen`. A far, faint grey silhouette (an ellipse body, legs and antler lines) shows at (x, y), then fades out after `WONDERS.stag.showMs`, or straight away if the player taps an exit. Call `markSeen()` when it appears, so it's gone next time.
- **starMark:** always drawn as faint dots on the trunk. Tapping the dots traces the lines in order, one line every `traceMsPerLine`, then calls `markTraced()`. If already `traced`, draw the lines straight away.
- **fireflies:** after `WONDERS.fireflies.stillnessMs` on the view (time since entering; tapping items doesn't reset it), small dots drift in from the edges and gather into the constellation shape, then wander slightly. `destroy()` ends them; leaving the view is the "scatter".
- **wispPause:** only if not `seen`. On entry, `lockNavigation(true)`, then the wisp drifts along `points` and stops. A tap anywhere (a full-screen invisible zone above the view, below the HUD) releases it: the wisp drifts back, then `lockNavigation(false)` and `markSeen()`.

## HUD (`HudScene`)
Three skill marks (flame, shelter, footprint) as grey squares with small labels, lit (`GREY.hudOn`) once learned. A satchel icon that opens the "nature table": a dimmed full-screen panel with a grid of everything in `satchelContents()`, coloured by role and named. It's view-only, and a tap anywhere closes it. A mute button toggles `scene.sound.mute` and `state.muted` (there's no sound yet). All three redraw on the `STATE_CHANGED` game event.

## Mini-games
- **Fire** (`FireScene`): in `'build'` mode, the fire's step list (the teepee's six) using `src/core/fireRules.js`, drawn in the painted ring (see "The fire in the ring"). Step prompts are shapes rather than words wherever possible (a small text hint is fine). On `done`: set `fireLit`, set `fireExtraFuel = f.extraFuel`, `learnSkill('flame')`, `changed()`, hold the lit fire briefly, then back to 'Area1'. In `'putOut'` mode, it puts the fire out and then calls `markFireOut`.
- **Stubs** (`ShelterStub`, `TrackingStub`, `StarSongStub`): a grey stand-in for the mini-game and one labelled target. One tap completes it.
- **Tea** (`TeaScene`, rules in `src/core/teaRules.js`, settings `TEA`): in the firelit first clearing. Steps `hang` (tap: the kettle goes on the black wire hook), `swing` (tap: the hook swings round its post over the torch), `heat` (a calm wait of `TEA.heatSec`; steam starts at `steamFrom` and never boils over; taps do nothing), `pour` (tap: the kettle lifts off, tips over the cup and is set down beside it), `drink` (tap: the cup lifts toward you and fades). Taps count anywhere; a tap while something moves is ignored, and the hint shows once it settles. Then `'Stars'`. The pieces are in `src/shared/teaPieces.js`: `drawTorch` (the burning Swedish torch: the same `FireView`, type `'torch'`, as the fire scene), `Crane` (post, arm, hook in black wire with a thin firelit glint), `makeKettle` (the `kettle` cut-out if loaded, else a grey stand-in; the tea bag's tag swaying), `makeCup`, `Steam`. The finished torch starts `'Tea'` (FireScene `toTea`), and tapping the burning torch in the clearing does too.
- **Stars** (`StarsScene`, sky maths in `src/core/sky.js`, settings `SKY`): the jam ending. It opens on the clearing as the tea left it and the camera rises `SKY.riseDistance` into the sky. The stars are real: the Yale Bright Star Catalogue to magnitude 5.5 near Cygnus (`src/data/brightStars.js`, credited), placed for an observer at `SKY.observer` (48.5° N, 114° W, 15 Oct 21:00 MDT) looking at `SKY.centre`, by a stereographic projection with the zenith up (so Vega is to the right of Deneb, Altair below). Size and brightness follow magnitude, the brightest get a glow, all twinkle gently. The Milky Way is soft glows scattered along the galactic plane. Once the rise ends, the Northern Cross fades in faintly and then the swan's line drawing (`src/data/swan.js`: strokes of points, each an offset from a named star in the swan's own body frame, so it follows the stars if the sky is re-aimed; redraw it there). The fire's glow stays along the bottom edge. No words (`STARS_LINE` is a placeholder, null). A tap after it settles restarts from 'Boot'.
- **Ending** (`EndingScene`, the post-jam ending, not used by the jam game): beneath the stag (a grey silhouette), the curiosities you found are laid out in a row. Then a glow fills the screen, with `navigator.vibrate` where available and a gentle camera shake, and the view drifts upward into a sky of stars (in `STAR_COLOR`, including the three constellations). It's wordless. After it settles, a tap starts 'Boot' again.
