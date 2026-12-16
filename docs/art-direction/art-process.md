# Art process: photos to gouache

Decided 2026-12-16. Status: **waiting on the user's style-key photo picks.**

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

## Next step

The user picks 3–5 candidate photos for the style key and puts them in `raw-art/` (git ignores it). Claude looks at them, helps pick one, and writes the first Firefly recipe: prompt wording, which settings to use and where to start them.

## Style recipe

**Draft (2026-12-16), not yet approved as the style key.**

- **Firefly's own model:** poor results in the first tries.
- **Tool:** Adobe Firefly with the partner model Gemini 3.1 (Nano Banana 2), photo uploaded as the source image.
- **Prompt:** "Transform this photo into a gouache painting with opaque matte layers visible flat brush strokes, soft dry-brush edges, and cold-press paper texture. Keep the layout and the palette. Do not add text."
- **Settings:** to record (style reference, strength, aspect ratio).
- **First result (night campfire photo, portrait):** the brushwork is right: opaque, flat, matte, with dry-brush edges. The rock fire ring reads clearly. Problems: it added a painted border on black, filled the empty dark with big grey strokes, and lit the whole ring evenly.
