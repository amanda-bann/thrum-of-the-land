# Art process: photos to gouache

Decided 2026-12-16. Status: **style key chosen (the forest edge); next is the fire-ring test.**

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

The style key is chosen (see "Style recipe"). Next, the user restyles a **daytime photo of a campfire with a clearly defined rock ring**, using the style key as Firefly's style reference. No photo of an empty ring exists, so the fire will be removed afterwards (the game draws the fire in code): try asking Gemini to "remove the fire and logs, leave an empty ring of stones with ash" on the painted result.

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
