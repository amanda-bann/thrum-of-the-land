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

## Shots to take, by item

Two shots per item where it helps, so there's a choice. **Be flexible:** if a photo you already have is close, or the real thing isn't to hand, use a stand-in and note it under "Stand-ins" below.

**Stand-ins (for now):**
- **Dried leaves instead of pine needles** (in the tinder bed and as the third tinder). The file name stays `needles.png` until we decide.
- **The bucket as the pail:** the white bucket in `IMG_5764` (in `raw-art/photos/converted/`). Keep its shape; in Firefly, make it a pail of water and paint out the logo. File name `pail.png`.
- **Birch bark instead of juniper bark:** `IMG_5737`. The file name stays `bark.png`.
- **Quartz crystal:** you'll process it from the rock pictures.
- **Pine cone:** the open ponderosa cone in `IMG_6281` for now. The long limber pine cone on snow (`IMG_5757`–`IMG_5760`) is saved for later.

**No photo yet:** logs, torch log, hatchet, kettle. Any logo on a tool (the shovel in `IMG_5765`/`IMG_5766` has stickers) gets painted out in Firefly.

### 1. The first fire
- **Tinder bed:** a palm-sized loose pile of dry grass, juniper bark and dried leaves
  - from a little above
  - low from the side, so the height shows
- **Twigs:** a small bundle of thin dry twigs
  - laid flat, from above
  - loosely gathered, from the side
- **Pine cone:** one old, open cone
  - lying on its side
  - standing up
- **Stick:** a forearm-length dry stick (it's also the stirring stick)
  - lying flat, the whole length in frame
  - standing upright
- **Flint:** a dark, glassy stone
  - from above
  - close up, showing an edge
- **Shovel:** standing up, blade down in the dirt
  - front-on
  - at a slight angle
- **Pail of water**
  - from a little above, so the water shows
  - from the side

### 2. Things you gather on the walk
- **Dry grass:** one tuft
  - lying flat
  - standing, roots and all
- **Juniper bark:** one shredded strip
  - laid flat
  - hanging from the trunk
- **Dried leaves** (stand-in for pine needles): a small handful in a loose pile, from above
- **Fallen stick:** a short one, lying flat
- **Long stick:** the whole length in frame
- **Stout branch:** with a stub or fork, lying flat
- **A flower to choose (not the pasqueflower)**
  - from above
  - from the side, with its stem
- **Quartz crystal:** close up, from above
- **Small bones:** on the ground, from above
- **Feather (optional):** flat, from above

### 3. The second and third fires, and the tea
- **Logs:** 4–6 long straight sticks of about the same length
  - laid side by side
  - one on its own
- **Torch log:** one thick log standing on end
  - from a little above, so the top shows
  - from the side
- **Hatchet**
  - lying flat, the whole hatchet in frame
  - from the side
- **Kettle or pot**
  - from a little above
  - from the side, with the handle showing

### 4. Paintings for the walk (whole scenes, no cut-out)
- **Worn path:** a trail leading into the trees
  - straight ahead
  - curving left, since the fir is reached from the path's left
- **Lichen-hung fir:** the whole tree, with ground in front
- **Pine glade:** an open stand of pines, with light between the trunks
- **The creek** (was the dry stream bed): a rocky channel running away from you

The tables below track what's done, with each item's file name.

## 1. The first fire (needed first)

| Done | What | File name | Notes |
|---|---|---|---|
| [x] | A tinder bed: a small loose pile of the three tinders below (dried leaves for now, not needles) | `tinder-bed.png` | Sits in the ring at the first step |
| [x] | A bundle of twigs | `twig.png` | Kindling |
| [x] | One old pine cone (ponderosa, `IMG_6281`, for now) | `cone.png` | Lies in the tinder bed (2026-12-18). Also shows as you gather it |
| [x] | A larger stick (`IMG_5761`) | `stick.png` | Fuel, for now (a log later) |
| [ ] | Kindling: the straight, thicker stick (`IMG_5756`) | `kindling-1.png` | Leans into the teepee. The game sizes it to reach the top |
| [ ] | Kindling: the pale forked branch (`IMG_5742`), laid fork down | `kindling-2.png` | Leans into the teepee |
| [ ] | Kindling: the forked stick with the broken end (`IMG_5755`) | `kindling-3.png` | Leans into the teepee |
| [ ] | The long crooked stick (`IMG_5763`), beads painted out | `stir-stick.png` | The stirring stick for putting the fire out |
| [ ] | Straight, forearm-length sticks | `cabin-stick.png` | The log cabin's layers |
| [ ] | A thick log standing on end (new photo) | `torch-log.png` | The Swedish torch |
| [ ] | Your hatchet (new photo) | `hatchet.png` | Splits the torch's log |
| [ ] | A spool of twine (new photo) | `twine.png` | Binds the torch's four pieces |
| [ ] | Your kettle or teapot (new photo) | `kettle.png` | The tea |
| [x] | Flint, or a dark glassy stone | `flint.png` | The spark step |
| [x] | A shovel, standing up, blade down | `shovel.png` | Stands in the painting's dirt for putting the fire out (no dirt pile needed) |
| [x] | A pail of water (the bucket in `IMG_5764` for now) | `pail.png` | Putting the fire out |
| [x] | Your 6 flame frames, restyled | `flame-1.png` … `flame-6.png` | Which frame is which: `art-process.md`, "Flame frames" |
| [ ] | 3 in-between flames (2.5, 3.5, 4.5 s), restyled | `flame-7.png` `flame-8.png` `flame-9.png` | Copies ready in `raw-art/flame-picks/`. Smoother changes between flames |

## 2. Things you gather on the walk

You see these on the ground as you walk and in your satchel. One cut-out works for both. The game uses grey shapes for them now; I'll switch them to your cut-outs once the files are in.

| Done | What | File name | Kind |
|---|---|---|---|
| [ ] | A tuft of dry grass | `grass.png` | Tinder |
| [ ] | A strip of shredded juniper bark (birch bark for now) | `bark.png` | Tinder |
| [ ] | A small handful of dry pine needles (dried leaves for now) | `needles.png` | Tinder |
| [ ] | A fallen stick | `stick-1.png` | Fuel |
| [ ] | A long stick | `stick-2.png` | Fuel |
| [ ] | A stout branch | `stick-3.png` | Fuel |
| [ ] | A flower to choose (not the pasqueflower) | `flower.png` | Curiosity |
| [ ] | A quartz crystal | `quartz.png` | Curiosity |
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
| [ ] | The creek (was the dry stream bed) | A rocky channel |
| [ ] | Root hollow | A hollow under tree roots |

Not yet decided: whether the jam walk goes past these first-forest views.
