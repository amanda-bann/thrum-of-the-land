# Art process: photos to gouache

Decided 2026-12-16. Status: **the first clearing is painted and phone-tested; the first fire is built with stand-ins, and its art is waiting on the user.**

## The decision

The art comes from **the user's own outdoor photos**, restyled by AI to look like **gouache**, then cut into layers. This keeps up the speed the class context needs. The user has years of outdoor photos to draw from, including aspen stands and a buck.

- **Tool:** Adobe Firefly first (the user has it). Use its structure reference (to keep the photo's layout) and style reference (to match the style key). Check its model menu for partner models that may paint better. Midjourney ($10/month Basic, no free trial) only if Firefly can't get the look after a fair try.
- **Only the user's own photos go in.** The Alice Dieudonné illustration and *My Neighbor Totoro* are on the mood board as inspiration only: never use them as an AI style reference or input. The mood board's starry forest and close-up sunburst aspen photos are not the user's either, so they stay out of the game. The game draws its own sky and stars, so no starry photo is needed. For any gap the user's photos can't fill, use a public-domain or properly licensed image and record its source here.

## The process

1. **Style key first.** Restyle one strong photo (a forest edge or clearing with clear tree shapes) until the gouache look is exactly right: matte, flat shapes of colour, visible brushwork, a hint of paper grain. That approved image becomes the style reference for every later image, with a fixed recipe (same tool, prompt wording and strength settings), written into this file as **"Style recipe"** below. Consistency across 25-odd views is the main risk with AI restyling.
2. **Restyle in daylight; make it night in the game.** Don't ask the AI for day-to-night. The code darkens and tints every layer into palette v2 the same way (SPEC.md, "Art direction"), which also allows different light per area.
3. **Restyle the whole photo, then cut layers.** Cut trees, ferns, rocks and so on into see-through PNGs with feathered (soft) edges. Throw the sky away: the game draws sky, stars and mist.
4. **A reusable kit, not 25 paintings:** about 5–8 full backgrounds (far treelines and hills for forest edge, clearing, aspen stand, meadow, snow) plus a kit of 15–25 cut-out pieces (trees, aspens, ferns, rocks, logs, fire-ring stones) reused across views.
5. **Test one view on the phone first:** the first clearing, with rocks making the fire ring (playtesting showed the ring doesn't read as tappable yet). Then write the art guide (image sizes, layer list, file format) and go area by area.

**Animation stays cheap:** layer drift (parallax), gentle sway on foreground plants, drifting mist, firelight flicker, fireflies and the wisp, all done in code. Painted frame-by-frame animation only for one or two special moments at most.

**The star buck (idea):** cut the buck out of the user's photo, keep his outline, and have the code fill him with stars and join the antler points with constellation lines (the ending already draws stars and lines like this). He could appear as a faint painted buck that dissolves into stars.

## Who does what

- **User:** picks photos, runs Firefly (Claude can't generate images here), approves the style key, checks views on the phone.
- **Claude:** shot list (which photo for which view), the style recipe and prompts, a local script to batch-cut, feather, resize and name images (ask before installing anything it needs), and all game code: layers, drift, sway, night grading, the star buck, and test URLs.

## Publishing rules

- **Credits:** record every photo source, AI tool and outside asset in `CREDITS.md` as it's added.
- **itch.io AI disclosure:** fill in the AI disclosure section on the project's edit page (Graphics). Untagged pages are left out of search.
- **Check the jam's own rules** (and the class's) on AI art before submitting. Some jams ban it, others only require saying so in the description.

## From phone to Firefly (2026-12-17)

1. Copy the phone photos (mostly iPhone HEIC) into `raw-art/photos/`. Like the rest of `raw-art/`, they stay out of git.
2. Run `tools/photos/convert.sh`. It uses macOS's built-in `sips` to save a full-size PNG of each photo in `raw-art/photos/converted/`, leaving the originals untouched. It skips photos already converted, so run it again after each new batch. Videos are left alone.
3. Restyle the PNGs in Firefly (see "Style recipe").

The first batch (62 photos) was checked on 2026-12-17: none of the PNGs carried GPS coordinates. Camera details and dates are still embedded.

## From painting to game (built 2026-12-16)

1. The painting goes in `raw-art/` and gets an entry in `tools/art/manifest.js`: which file, a 16:9 crop (in source pixels) and, for a fire clearing, where the firelight centres.
2. `npm run dev`, then open `/dev/art.html` and press Save. The page crops to 1280x720, night-grades (the approved 40% colour), adds the mist band and vignette, and makes a firelit copy, saving both into `public/assets/art/`. Re-encoding drops the photo's location data.
3. The view in `src/data/world.js` gets an `art` field (see docs/greybox-architecture.md, "Art views").

**Firelight:** once the fire is lit, the clearing switches to the firelit image. The stones and ground are tinted toward the fire's heart (`#F2A93B`) near the fire and the fire colour (`#D25A2A`) further out, keeping their own light and dark, so pale stones glow amber and dark ground only warms. The strength is 0.8, picked by the user after the phone test on 2026-12-17.

**Front stones:** the ring is never cut or changed. An optional overlay (a *copy* of the near stones, drawn over the fire's base) is supported. With the placeholder flame it would hide almost nothing, so the with/without test waits for painted flames; if it's wanted, the user makes the cut-out with a remove-background tool.

## Fire reference (for painting the flames later)

Notes from the user's two fire photos and their paintings (`Campfire.jpg`, a night close-up; `Campfire2.jpg`, a daytime ring):
- **Flame shape.** In the photos, flames are thin, licking tongues that split and curl at the tips, translucent where they thin out. The night painting turns them into soft, feathery strokes whose edges dissolve into smoke. The daytime painting turns them into flat, cut-paper flicks with hard edges. The feathery version suits gouache and a soft night scene better.
- **Colour, heart to tip.** Photos: near white and pale yellow at the base, with a touch of blue right at the wood, then yellow-orange, then deep orange-red at the tips. Paintings: a cream core, then saturated orange, with the hottest coals as flat patches of vivid vermilion. This matches the chosen fire colours: the heart `#F2A93B` and the deep red-orange `#D25A2A` at the edges.
- **Light on the surroundings.** At night, the light falls off fast: the stone faces turned toward the fire are warm orange-brown, and the stones behind them, a metre out, are almost black. The night painting lit every stone evenly, which is wrong for night; the firelit image in the game does the falloff in code.
- **Embers and ash.** Under the logs, glowing orange embers in cracks and a rust-brown, ashy bed. Charcoal reads as small, flat black shapes.
- **Day versus night.** In daylight the fire is plain saturated orange with no glow on anything around it. All of its glow comes from darkness, so painted flames should be made for the night scene, not restyled from a daytime fire.

## Phone test of the first clearing (2026-12-16)

- **The painted ring looks good** on the phone, and the wisp's size (radius 14) is fine.
- **The ring needed a "tap here" sign:** the user asked for a soft teal and wisp-blue glow in the middle of the ring; it's built (it pulses until the fire is lit).
- **The orange triangle flame "looks terrible":** replaced by painted flames from the user's fire video (`docs/superpowers/specs/2026-12-16-first-fire-design.md`).
- **The fire must be built in the ring**, not on a separate grey screen (same design).
- **The black box with sticks above the ring** (the old "locked way" marker) doesn't belong on the painting. Its replacement is still the user's pick: nothing until lit and the wisp shows the way, a soft green glow once lit, or a faint glow that brightens once lit.
- **Firelight strength: 0.8** (picked 2026-12-17, after the first fire's phone test).

## Next step

The first fire plan is built (docs/superpowers/plans/2026-12-16-first-fire.md), with grey and stand-in pieces. What's left is the user's art.

**Cut-outs (fire materials):**
- The user cuts out each photo as a transparent PNG named by its key (`tinder-bed`, `twig`, `cone`, `stick`, `flint`, `shovel`, `pail`) into `raw-art/cutouts/`. The full list is `shot-list.md`.
- Open `/dev/art.html`. It trims each piece, sizes it, night-grades it (the flames are not graded), and saves it to `public/assets/art/`. A piece with no source file is skipped.
- The piece heights in `tools/art/manifest.js` are first guesses. Check them against the ring on the phone.

**Flame frames:**
- 21 candidate frames from the first 10 seconds of the user's fire video (every half second) are in `raw-art/flame-frames/`.
- The user picks 4–6, restyles them (the style recipe below, made for the night scene), and cuts them out as `flame-1` to `flame-6`, saved as `raw-art/cutouts/flame-N.png` (e.g. `flame-1.png`). The same prep page handles them. Pick from 0.0 to 9.5 s: the 10.0 s frame (`flame-src-100.png`) is where the camera starts tilting toward the tent.
- **Picked 2026-12-17:** 1.5, 2.0, 3.0, 5.0, 6.0 and 6.5 s. Restyle and cut them out in that order:

  | Cut-out | Source frame |
  |---|---|
  | `flame-1` | `flame-src-015.png` (1.5 s) |
  | `flame-2` | `flame-src-020.png` (2.0 s): paler and wider, so prepared smaller (220 px, the rest 260) |
  | `flame-3` | `flame-src-030.png` (3.0 s) |
  | `flame-4` | `flame-src-050.png` (5.0 s) |
  | `flame-5` | `flame-src-060.png` (6.0 s): paler and wider, so prepared smaller (220 px, the rest 260) |
  | `flame-6` | `flame-src-065.png` (6.5 s) |
  | `flame-7` | `flame-src-025.png` (2.5 s): in-between, added for smoothness |
  | `flame-8` | `flame-src-035.png` (3.5 s): in-between |
  | `flame-9` | `flame-src-045.png` (4.5 s): in-between |

  The game plays them in video-time order (`FLAME_KEYS`), not by number. Each frame shows 450 ms (the user's pick from `&flameMs=`).

  Copies of these six, already renamed, are in `raw-art/flame-picks/` (`flame-1.png` … `flame-6.png`): restyle and cut out from there, and save the results to `raw-art/cutouts/` under the same names.

## Style recipe

**Style key chosen 2026-12-16:** the forest edge painting from `Sunlit-Trees.jpg` (the file starting `Firefly_Transform this photo` in `raw-art/`). Use it as the style reference for every later image, with the same model and prompt.

- **Firefly's own model:** poor results in the first tries.
- **Tool:** Adobe Firefly with the partner model Gemini 3.1 (Nano Banana 2), photo uploaded as the source image. Used for every test so far (campfire and forest edge).
- **Prompt:** "Transform this photo into a gouache painting with opaque matte layers visible flat brush strokes, soft dry-brush edges, and cold-press paper texture. Keep the layout and the palette. Do not add text."
- **Settings:** to record (style reference, strength, aspect ratio).
- **First result (night campfire photo, portrait):** the brushwork is right: opaque, flat, matte, with dry-brush edges. The rock fire ring reads clearly. Problems: it added a painted border on black, filled the empty dark with big grey strokes, and lit the whole ring evenly.
- **Forest edge test (`Sunlit-Trees.jpg`, 16:9, autumn aspens and conifers):** it kept the photo's layout almost exactly and lit the backlit shadows evenly, which suits cutting. It's cleaner and less papery than the campfire test, though both used Gemini, so the photo itself (bright daylight, fine detail) changes how much brush texture comes through.
- **Style-matched prompt (with the style key attached as a second image):** "Repaint the first image in the exact painting style of the second image: same brush stroke size, same flat matte shapes, same paper texture. Keep the first image's layout. Do not add text."
- **Fire ring test 1 (daytime, portrait 3:4, that prompt):** a close match to the style key (the same flat conifer shapes, olive greens and fine paper grain). The pale rock ring is large and very clear. The fire still needs removing.
- **Empty ring (edit of fire ring test 1):** "Remove the fire and the sticks, leave an empty ring of stones with grey ash and a few charred bits." The fire came out cleanly, the hidden back stones were filled in naturally, and the rest of the painting stayed the same. The charcoal bits are a little sharper and glossier than the rest. At night (40% colour, cropped to 16:9 around the ring) the pale stones are the clearest shape on screen.
- **Night grade mock-up (2026-12-16):** the user picked **40% of the original colour kept** (aspens become a muted olive gold) with **no extra darkening of the aspens**. The wisp must look soft and glow into the scene: a hard-edged drop looked pasted on, and a soft, smaller one blended in. The user's pick is the soft drop at **radius 9** (`night-gold40-softdrop-r9`), smaller than the in-game forest wisp (radius 14, chosen for phones on grey shapes). Don't change the game yet: recheck the size against real art on the phone.
