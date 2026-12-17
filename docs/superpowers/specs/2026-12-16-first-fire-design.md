# The first fire, built in the painted ring (design)

Date: 2026-12-16. Status: approved by the user 2026-12-16 (with putting the fire out added).
Builds on: SPEC.md ("Jam priority", "Area 1 in detail", "Full game direction"), docs/art-direction/art-process.md, and the first clearing art (branch `first-clearing-art`).

## Why

The jam game is the walk through the woods and three fires, ending with tea over the Swedish torch (SPEC.md, "Jam priority"). The fire is the heart of it and the first skill the player learns, so it has to feel real and alive. Today the fire is built on a separate grey screen and finishes as an orange triangle, which breaks the painted clearing. The user's direction: **build the fire in the painted ring itself, with flickering flames drawn from the user's real fires**, and get this first fire completely dialled in before the other two.

## Goals

1. **The whole teepee fire happens in the painted clearing.** Tapping the glowing ring doesn't move you to a different-looking place: the clearing stays on screen, and the five steps (SPEC.md, "Area 1 in detail") play out in the ring.
2. **Painted, flickering flames** made from the user's fire video, restyled to match the style key.
3. **The fire grows with each step and each stick of fuel**, and the **firelight spreads over the stones as it grows**, not all at once at the end.
4. **Afterwards the fire keeps burning in the ring** whenever the player is in the clearing: flames, glow, firelit stones.
5. **The tinder, kindling, sticks and flint are pieces cut from the user's own photos**, reused wherever they're needed. Grey placeholders stand in until the photos arrive (the user is taking them on 2026-12-17).

## Non-goals (for this design)

- The log cabin and Swedish torch fires, the hatchet, the tea (see "Next: the other two fires and the tea").
- Sound (the crackle comes with the tea ending, as a shortlist for the user).
- Shelter, tracking and the star ending (after the jam).

## Anti-goals (failure even if it works)

- Anything that looks like a placeholder in the finished fire: the triangle, a grey screen, flames that jitter or "boil".
- Stress: no failing, no timers against you. The step rules and timing stay exactly as tuned in the playtests (`src/core/fireRules.js`, SPEC.md "Progression design").
- A fire that looks pasted on: the flames and pieces must sit *in* the ring, at the painting's angle.

## Constraints

- 1280×720, one pointer input for mouse and touch, phones in landscape.
- Palette v2: the fire is `#D25A2A` with heart `#F2A93B`; the wisp is blue; warm colours belong to fire and the skill marks.
- No new installs. Art is prepared on the dev prep page (`/dev/art.html`).
- Every asset and AI use is credited in `CREDITS.md` in the same commit.
- The user picks every look-and-feel choice from a shortlist.

## Approaches

**How the flames are made** (the user picked A):
- **A. Painted flame shapes, animated by code (chosen).** 4–6 frames with good flame shapes, restyled against the style key and cut out. The game blends from one to the next, with sway, flicker, rising sparks and a glow, and scales the fire up as it grows. It looks painted and stays consistent, for a handful of Firefly runs.
- B. Restyling 12–24 video frames in a row. The truest motion, but each frame is painted a little differently, so the flames would jitter, and it's much more work.
- C. Flames drawn entirely in code. Smooth, but not painted, so they'd clash with the art.

**How the fire-building moves into the clearing** (Claude's call; the user handed over the how):
- **Keep the fire-building as its own scene, but draw the painted clearing as its background at exactly the same place (chosen).** The step rules and their tests stay untouched, and the switch between walking and building is a soft blend, not a fade to a grey screen, so it reads as the same place.
- Merge the fire-building into the walking scene. One scene, but it tangles two well-tested pieces of code for no visible difference.

## The design

### What the player sees
1. **Before the fire:** the painted clearing at night, with the soft wisp-blue glow pulsing in the ring (already built).
2. **Tap the ring:** the glow fades and the clearing stays. The wisp and the walking exits are hidden while you build. Small, light prompts guide each step, near the ring.
3. **Lay the tinder:** a tinder bed (cut-out) settles into the ash in the ring.
4. **Build the kindling:** twigs and a cone lean in one by one into a small teepee (cut-outs, at the ring's angle).
5. **Strike a spark:** the flint appears beside the ring, and the spark bar sweeps as now. A miss gives a small fizzle of sparks.
6. **Breathe on it:** press and hold. The ember in the tinder glows brighter, and the breathing meter fills as now. Too long, and the ember dims.
7. **It catches:** the first small painted flames appear in the kindling, with a soft glow. The stones nearest the fire start to warm.
8. **Feed the flame:** each tap adds a larger stick (cut-out) to the teepee. The flames grow taller and fuller, and the firelight spreads further over the stones and ground. Extra fuel makes a bigger fire (visual only, as now).
9. **Done:** the flame skill mark lights, the building prompts go away, the wisp and exits return, and the way on appears (see "Decisions still needed"). The fire keeps burning in the ring while you're in the clearing.
10. **Putting it out before you leave:** dirt and water, stir, feel; repeat until cold (see "Decided by the user after the builder check"). Then the ring is cold and empty, ready for the next fire.

### Flames
- **Source:** 4–6 frames from the fire part of the user's video (the first ~10 seconds of `raw-art/IMG_8156.MOV`; nothing after that is used, because it shows the campsite and a person), or a night clip against dark trees if the user films one (it cuts out more cleanly).
- **Making them:** Claude pulls candidate frames; the user picks, restyles them in Firefly + Gemini against the style key, and cuts the flames out with a remove-background tool; Claude trims and sizes them on the prep page. **Flames are not night-graded**, because they are the light. Their colours may be nudged toward the palette's fire colours.
- **Animation:** two flame layers that blend between frames at slightly different speeds, gentle sway and flicker in scale, a few rising sparks, and the warm additive glow. The size follows the fire's state: an ember, a small catch, then growing with each stick of fuel.

### Firelight that grows
The clearing already has an unlit and a firelit version of the painting. During the build, the firelit version fades in over the unlit one, in step with the fire's size: none at the ember, a little at the catch, full at the finished fire. The firelight strength is still the user's pick (0.6, 0.8 or 1).

### Pieces cut from the user's photos
- One cut-out per kind: a tinder bed, 3–5 twigs, a pine cone, 3 larger sticks and a flint stone. Each is cut out by the user with a remove-background tool, then sized, night-graded to match and saved by the prep page.
- The same cut-outs are reused: in the ring while building, as items on the ground while gathering, and in the satchel's nature table.
- Until the photos exist, grey placeholders sit in the same places, so swapping them in is a data change, not new code.

### What stays the same
The five steps, their rules and timing, the gathering, the wisp's guidance and the satchel all stay as they are.

## The photos and footage needed (concise list)

For this first fire:
- [ ] **Tinder:** a small pile of dry grass, shredded juniper bark, old man's beard lichen, dry pine needles
- [ ] **Kindling:** a handful of twigs, one old pine cone
- [ ] **Fuel:** 3 larger sticks
- [ ] **Spark:** a flint or dark glassy stone
- [ ] **Putting it out:** a small pile of dirt with a shovel in it, a pail of water, and a stirring stick (one of the sticks works)
- [ ] **Optional:** 10–20 seconds of a fire at night or deep dusk against dark trees, the phone held still, the whole fire in frame

For the next two fires and the tea:
- [ ] **Log cabin:** 4–6 longer, straight sticks of about the same length
- [ ] **Swedish torch:** one thick log, standing on end
- [ ] **The hatchet**, and a **tea kettle or pot**

How to shoot each one: the object alone, soft daylight, a plain background (ground, a rock or a board), from a little above (about the angle of the fire ring painting), and a couple of angles if possible.

## Decisions still needed from the user

1. **The way on, once the fire is lit** (replacing the black barrier): **decided 2026-12-17: a soft green glow from that direction once lit**, so it can't be mistaken for the way back (the user mixed the two up in the phone test). The green: **Aspen leaf `#8FCB7E`** (user's pick from three, 2026-12-17).
2. **The firelight strength:** decided 2026-12-17: 0.8.
3. **Which 4–6 flame frames** to restyle: decided 2026-12-17: 1.5, 2.0, 3.0, 5.0, 6.0 and 6.5 s (`art-process.md`).
4. **The look of the step prompts** in the clearing (text, icons or both), as a shortlist, since they now sit over the painting.

## Decided by the user after the builder check

- **Never leave a fire untended: you put it out before you leave** (2026-12-16, replacing "it burns down while you're away"). The user worked for the Forest Service; this is real practice and part of what the game teaches. After the teepee (and the log cabin), the fire keeps burning while you're in the clearing. When you go to leave, you put it out first, in calm, tap-and-hold steps that can't fail:
  1. **Dirt and water:** shovel dirt from the pile beside the ring and pour water from the pail, making a slurry over the fire. The flames die down to steaming, dark ash.
  2. **Stir:** stir the slurry with a stick you already have.
  3. **Feel:** hold the back of your hand over the ashes. If there's still warmth, you add more dirt and water and stir again. When it's cold, it's out.
     - **How the heat shows:** the hint text only (still warm / cold). Embers under the ash (option B) were built and then removed at the user's call after a browser check (2026-12-17). No thermometer and no hand art.
     - **Ring marker (user's pick, 2026-12-17):** the blue glow and the thin outline together.
  The wisp won't lead you away until the fire is cold. You come back to a cold, empty ring and build the next fire there. **The Swedish torch is not put out:** you're sitting by it with your tea, and the game ends on the crackling fire.
- **The dirt pile with its shovel and the pail of water sit beside the ring in the clearing** (Claude's call, so nothing has to be fetched). They are cut-outs from the user's photos too.

## Calls made after the builder check (Claude's, for the user to check)

- **A stand-in flame until the painted frames exist:** a soft flame drawn in code in the fire colours (like the wisp's teardrop, but warm and bigger), used only while the painted frames don't exist and swapped out by data. The user may see it in phone tests, and it is never the finished look.
- **The fire stays as built while you're there:** after the fire, the clearing shows the same teepee you built (sticks and fuel at the same places, sized by extra fuel), with the flames, glow and firelight, until you put it out. The drawing of the fire is shared by the fire-building scene and the walking scene, so they always match. A put-out fire shows as a cold, dark, wet ash bed.
- **Cut-outs in this build:** in the ring while building, and in the satchel's nature table. On the ground while gathering only where a view has painted art (for now, none of the gathering views do), so the grey views keep their grey items.
- **The prep page gains cut-out support:** it takes the user's transparent PNGs, trims and sizes them, night-grades the pieces (tinder, sticks, flint) so they match the painting, and leaves the flames ungraded. The same save-endpoint safety rules apply, with tests.

## Left to the builder

- The exact blending between the walking scene and the fire-building scene, as long as it reads as the same place.
- How the flame frames are blended and timed, within "flickering, not jittering".
- Where the prompts and the spark bar sit, as long as they don't cover the ring.
- Sizes of the cut-outs, taken from the ring in the painting.

## Next: the other two fires and the tea

Once this first fire is dialled in, the same ring, flames, firelight and cut-outs are reused:
1. **The log cabin:** longer straight sticks stacked in layers, found in parts of the forest the player hasn't explored yet. Building a fire uses up its materials, so you re-gather.
2. **The Swedish torch:** locked until the teepee and the log cabin are built. It needs one thick log and the hatchet (a tool that stays in the satchel) to split it.
3. **The tea:** with the Swedish torch burning, a tea kettle appears. You hang it over the fire and make tea. The fire flickers and crackles: "ready for the next adventure". That's the end of the jam game.

Each gets its own short design when we get there.
