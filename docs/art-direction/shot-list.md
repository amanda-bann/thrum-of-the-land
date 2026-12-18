# Shot list: photos to take and process

Everything the jam game needs from your camera, in the order the game needs it. Tick items off as you go.

## How to shoot

**Objects** (everything except the paintings at the end):
- One object per photo, alone.
- Soft daylight (shade or overcast), no hard shadows.
- A plain background: bare ground, a rock or a board.
- Shoot from a little above, about the angle of the fire ring painting.
- Take a couple of angles, so you have a choice.
- Only Rocky Mountain montane plants and materials (SPEC.md, "Setting").

**Walk views** (the paintings at the end):
- Landscape (sideways), phone held level, at standing eye height.
- Leave open ground in the lower half and space at the edges, where the paths out of the view will go.

## How to process each object

1. **Restyle it** in Firefly with Gemini 3.1. Attach the style key as the second image and use the style-matched prompt (see `art-process.md`, "Style recipe").
2. **Cut it out** as a transparent PNG.
3. **Save it** to `raw-art/cutouts/` under the file name in the list below.
4. **Run the prep page:** start the dev server, open `/dev/art.html` and press Save. It trims, sizes and night-grades the piece for the game.

Keep the originals in `raw-art/`. Git ignores that folder, so nothing in it goes to GitHub.

## 1. The first fire (needed first)

| Done | What | File name | Notes |
|---|---|---|---|
| [ ] | A tinder bed: a small loose pile of the three tinders below | `tinder-bed.png` | Sits in the ring at the first step |
| [ ] | A bundle of twigs | `twig.png` | Kindling |
| [ ] | One old pine cone | `cone.png` | Kindling. Also shows as you gather it |
| [ ] | A larger stick | `stick.png` | Fuel. Also works as the stirring stick |
| [ ] | Flint, or a dark glassy stone | `flint.png` | The spark step |
| [ ] | A shovel, standing up, blade down | `shovel.png` | Stands in the painting's dirt for putting the fire out (no dirt pile needed) |
| [ ] | A pail of water | `pail.png` | Putting the fire out |
| [x] | Your 6 flame frames, restyled | `flame-1.png` … `flame-6.png` | Which frame is which: `art-process.md`, "Flame frames" |
| [ ] | 3 in-between flames (2.5, 3.5, 4.5 s), restyled | `flame-7.png` `flame-8.png` `flame-9.png` | Copies ready in `raw-art/flame-picks/`. Smoother changes between flames |

## 2. Things you gather on the walk

You see these on the ground as you walk and in your satchel. One cut-out works for both. The game uses grey shapes for them now; I'll switch them to your cut-outs once the files are in.

| Done | What | File name | Kind |
|---|---|---|---|
| [ ] | A tuft of dry grass | `grass.png` | Tinder |
| [ ] | A strip of shredded juniper bark | `bark.png` | Tinder |
| [ ] | A small handful of dry pine needles | `needles.png` | Tinder |
| [ ] | A fallen stick | `stick-1.png` | Fuel |
| [ ] | A long stick | `stick-2.png` | Fuel |
| [ ] | A stout branch | `stick-3.png` | Fuel |
| [ ] | A pale flower | `flower.png` | Curiosity |
| [ ] | A blue-glass pebble | `pebble.png` | Curiosity |
| [ ] | Small bones | `bones.png` | Curiosity |
| [ ] | A feather (your idea, not in the game yet) | `feather.png` | Curiosity? Say if you want it added |

The twigs, pine cone and flint from section 1 also show up on the walk.

## 3. The second and third fires, and the tea

| Done | What | File name |
|---|---|---|
| [ ] | 4–6 long straight sticks, about the same length (log cabin) | `log.png` |
| [ ] | One thick log, standing on end (Swedish torch) | `torch-log.png` |
| [ ] | The hatchet | `hatchet.png` |
| [ ] | A tea kettle or pot | `kettle.png` |

## 4. Paintings for the walk

The first clearing is done. Each of these needs a landscape photo, restyled whole (no cut-out). Save the restyled image to `raw-art/` and tell me which view it's for.

| Done | View | What it shows |
|---|---|---|
| [x] | Forest edge | Where the walk starts; the wisp waits here (done: the style key painting, 2026-12-17) |
| [ ] | Worn path | A trail leading into the trees |
| [ ] | Lichen-hung fir | A fir with lichen hanging from it |
| [ ] | Pine glade | An open stand of pines |
| [ ] | Dry stream bed | A dry, rocky channel |
| [ ] | Root hollow | A hollow under tree roots |

Not yet decided: whether the jam walk goes past these first-forest views.
