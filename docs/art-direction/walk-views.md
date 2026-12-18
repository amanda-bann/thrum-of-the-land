# Firefly briefs for the walk paintings (area 1)

One short brief per candidate photo, so the restyle goes fast once you pick. Nothing here is chosen: the "pick" marks are the lead's first guess only. Views and exits come from `src/data/world.js`; how a painting becomes a view is in `art-process.md` ("From painting to game") and `docs/greybox-architecture.md` ("Art views").

## How to use these

- **Restyle the whole photo, uncropped**, in the same tool as the style key: Adobe Firefly with Gemini 3.1 (Nano Banana 2), photo uploaded as the source image. Ask for the photo's own shape (landscape stays landscape, portrait stays portrait). I crop to 16:9 afterwards.
- **Prompt (the recipe, word for word):**
  > Transform this photo into a gouache painting with opaque matte layers visible flat brush strokes, soft dry-brush edges, and cold-press paper texture. Keep the layout and the palette. Do not add text.
- **If the colour or brush size drifts from the forest edge,** run it again with the style key attached as a second image and this wording instead:
  > Repaint the first image in the exact painting style of the second image: same brush stroke size, same flat matte shapes, same paper texture. Keep the first image's layout. Do not add text.
- **Each brief adds at most one line** to the end of the prompt, only where the photo needs it (something to paint out, mostly).
- **Crops are in the photo's own pixels.** Firefly may return a different size, so I'll scale each crop by the same fraction (the crop numbers are fractions of the photo in disguise). Send me the restyled file and the view name; I'll set the crop in `tools/art/manifest.js`.
- **Sky:** the game draws its own sky, so each crop drops most of it. Branches that cross the sky are kept (they frame the picture); bare blue sky is not.
- **Season and light:** several photos are bright daylight in spring or summer greens, while the style key is autumn. The night grade (about 40% of the original colour kept, then tinted into palette v2) pulls the seasons together a lot, so don't fight it in the prompt. Don't ask for night.
- **Exit spots** are in the 1280x720 result, as the centre of a box about 150x200 (like the forest edge's way forward). Items already have fixed spots in `world.js` (mostly y 560-640, so the bottom strip of every picture wants plain ground).

---

## 1. Worn path (`a1-path`)

Exits: forward (to the first clearing, the way on), left (to the fir), right (to the glade), back (to the forest edge). Items: twigs at (330, 560), a fallen stick at (930, 600).

### IMG_2085 (lead's pick)

| | |
|---|---|
| Size | 4032 x 2268, wide (already 16:9) |
| Crop | x 400, y 468, w 3200, h 1800 (keeps the lower left, the trunk, the path and the slope; drops the top 20% with the sky and the big upper branch) |
| Exits in 1280x720 | **Forward:** on the path where it meets the grass, about (440, 540), low left of centre. **Left:** the big red trunk and dead branches, about (130, 380). **Right:** the dark conifers, about (1100, 430). **Back:** bottom centre, about (640, 660) |
| Paint out | Nothing needed. The white log at the bottom right is fine (a prop) |
| Prompt | Standard, nothing added |
| Risks | The path is thin and low in the frame, so the way forward is easy to miss; the wisp and green glow have to carry it. Blue sky and cloud show through the top of the crop |

### IMG_2099

| | |
|---|---|
| Size | 2268 x 4032, tall |
| Crop | x 0, y 2150, w 2268, h 1276 (the path from the far end to the bottom, trunk bases, fallen log at left; drops the blue sky and treetops) |
| Exits in 1280x720 | **Forward:** the far end of the path, about (710, 240). **Left:** the fallen log and trunk, about (150, 430). **Right:** the shrubs and dark trees, about (1100, 420). **Back:** bottom centre of the path, about (640, 650) |
| Paint out | Nothing. A small blue speck sits at the photo's bottom right, outside the crop |
| Prompt | Standard |
| Risks | The clearest "path leading into trees" of the three, but it needs a heavy crop of a tall photo (about 2268 px wide, fine for 1280). Lush summer greens against the autumn key; the grade helps. The straight-ahead path doesn't suggest the left turn to the fir, but the log and trunk on the left can carry that |

### IMG_2751 2

| | |
|---|---|
| Size | 2268 x 4032, tall |
| Crop | x 0, y 2200, w 2268, h 1276 (shrubs, the path, the base of the dead trees) |
| Exits in 1280x720 | **Forward:** along the path at centre right, about (620, 400). **Left:** the green shrub bank, about (200, 420). **Right:** the dead trunks and dry grass, about (1100, 400). **Back:** bottom centre, about (640, 650) |
| Paint out | Nothing |
| Prompt | Standard |
| Risks | Burnt grey snags and bright yellow-green shrubs: a different forest from the rest of area 1 and the loudest spring greens of the set. The path bends away to the right, not the left. I'd hold this as a spare |

---

## 2. Lichen-hung fir (`a1-fir`)

Exits: right (back to the path), forward (to the glade), left (to the hollow). Items: bark (300, 580), lichen (880, 560), flower (1050, 610). **Both candidates look up at the tree: there is no ground.** The items sit low in the picture, where there is only foliage and trunk. A photo with some ground in front of the tree would suit better; if you have one, say so.

### IMG_1240 (lead's pick)

| | |
|---|---|
| Size | 3264 x 2448, wide (4:3) |
| Crop | x 0, y 612, w 3264, h 1836 (the bottom 75%: keeps the big trunk at lower left and the hanging lichen; drops the top strip) |
| Exits in 1280x720 | **Right (back to the path):** the open gap at the right, about (1120, 300). **Forward (to the glade):** the paler birch trunks, centre, about (640, 330). **Left (to the hollow):** the dark foliage at the left, about (140, 360) |
| Paint out | Nothing |
| Prompt | Standard, plus: "Keep the long hanging lichen as soft, pale, feathery strokes." (the lichen is the whole point, and flat paint can turn it into a green blur) |
| Risks | Steep upward angle, so it reads as "standing under the tree", not "a tree in front of you". Strong spring greens and a lot of blue sky in the gaps; the grade will help, but leaves poke through blue and could glow. Very busy: exits will need the green glow to stand out |

### IMG_1237

| | |
|---|---|
| Size | 3264 x 2448, wide, **but it's saved on its side** (sky on the left): rotate it a quarter turn clockwise before or after Firefly |
| Crop | after rotating (2448 x 3264): x 0, y 1887, w 2448, h 1377 (the lower, darker end, where the lichen is thickest) |
| Exits in 1280x720 | **Right:** the lighter gap at the right, about (1100, 300). **Forward:** the middle, about (640, 320). **Left:** the dark trunk at the left, about (150, 360) |
| Paint out | Nothing |
| Prompt | Standard, plus the lichen line from above |
| Risks | The rotation, plus the same lack of ground, and a denser, flatter tangle than 1240. I'd drop it |

---

## 3. Pine glade (`a1-glade`)

Exits: left (to the path), back (to the fir), forward (to the stream). Items: needles (300, 580), cone (900, 570), long stick (1040, 620), stout branch (220, 640). Wonder: fireflies at (380, 230).

### IMG_0711 (lead's pick)

| | |
|---|---|
| Size | 4032 x 3024, wide (4:3) |
| Crop | x 0, y 756, w 4032, h 2268 (the whole width, keeps the cone-covered ground, drops the top quarter of canopy) |
| Exits in 1280x720 | **Forward (to the stream):** the open gap between the trunks, centre left, about (640, 440). **Left (to the path):** the pale open ground at the left, about (110, 450). **Back (to the fir):** bottom centre, about (640, 660) |
| Paint out | The small stump/post in the far background at about preview (405, 405) is fine to leave; nothing else needed |
| Prompt | Standard, plus: "Keep the pine cones scattered on the ground as small dark flecks." (the ground is the best place for the pine cone and needles items) |
| Risks | The big trunk on the right takes a lot of the frame, so there's little space on the right for a bright exit. Light is overcast and green; fits the grade. Good open floor for items |

### IMG_0712

| | |
|---|---|
| Size | 4032 x 3024, wide |
| Crop | x 0, y 756, w 4032, h 2268 |
| Exits in 1280x720 | **Forward:** the green meadow glimpse at right, about (900, 450). **Left:** the big orange trunk, about (150, 380). **Back:** bottom centre, about (640, 670) |
| Paint out | Nothing |
| Prompt | Standard |
| Risks | Almost no ground (a strip along the bottom), so items and the way-forward glow have less to sit on. Much tighter and busier than 0711. I'd use it only if 0711 restyles badly |

---

## 4. The creek (`a1-stream`, was the dry stream bed)

Exits: back only (a dead end). Items: flint (450, 610, hidden), blue-glass pebble (940, 570).

### IMG_4903 (the only candidate)

| | |
|---|---|
| Size | 2014 x 3580, tall |
| Crop | x 0, y 1750, w 2014, h 1133 (the whole gravel bed, the far bend, bushes and dead trunks; drops most of the sky and the slope's top) |
| Exits in 1280x720 | **Back:** bottom centre, about (640, 650). No other exit |
| Paint out | Nothing |
| Prompt | Standard, plus: "Keep the bed as pale gravel with dry, cracked earth." (so the gravel doesn't turn into water) |
| Risks | Firefly might turn the pale wet-looking patches into water, and a stream "bed" must read dry. Bare grey snags and bright yellow-green shrubs, like IMG_2751 2. The gravel floor is the best place in the set for the flint and the pebble. Upper crop edge still has some blue sky between the snags, which the grade will darken |

---

## 5. Root hollow (`a1-hollow`)

Exits: right (back to the fir). Items: small bones (560, 580). Wonder: the antler star at (330, 150), up in the canopy. **Neither photo shows a hollow under roots**, and the view name suggests one. Both are good dead-end spots; say if you want a different photo.

### IMG_2921 (lead's pick)

| | |
|---|---|
| Size | 4032 x 2268, wide (already 16:9) |
| Crop | x 200, y 243, w 3600, h 2025 (trims the left boulder edge and the top sky) |
| Exits in 1280x720 | **Right (back to the fir):** the open dirt at the right, about (1130, 430). Dead end otherwise |
| Paint out | Nothing |
| Prompt | Standard |
| Risks | It's a rock outcrop, not roots. The strong sun and hard cast shadows may paint with more contrast than the rest, and the autumn aspen colour at the left matches the style key well. The big boulder is a good shape for a spot where bones might lie |

### IMG_2107

| | |
|---|---|
| Size | 4032 x 2268, wide |
| Crop | x 200, y 243, w 3600, h 2025 |
| Exits in 1280x720 | **Right:** the darker slope at the right, about (1100, 430) |
| Paint out | Nothing |
| Prompt | Standard |
| Risks | Closer to a hollow in mood (shade, fallen logs, a slope), but dark with dappled light, and the fallen white logs are busy. The ground slopes, so bones and items have no flat place to sit |

---

## Quick read

| View | First choice | Notes |
|---|---|---|
| Worn path | 2085 (2099 if you want a bolder path) | 2751 2 is a spare |
| Lichen-hung fir | 1240 | No ground in either; 1237 needs rotating |
| Pine glade | 0711 | 0712 as a fallback |
| The creek (was the dry stream bed) | 4903 | Renamed the creek (2026-12-18) |
| Root hollow | 2921 | Rocks, not roots |

I'd drop **IMG_1237** (sideways, no ground, duller than 1240) and probably **IMG_2751 2** (burnt snags and loud spring greens fit area 1 least). The final pick is yours.
