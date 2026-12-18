# Credits

Everything in *Thrum of the Land: Campfire Pack* is listed here: who made it, where it came from, its licence, and whether AI was involved. Add a line **whenever** an asset, library or tool goes into the game, not at the end.

Status: started 2026-12-16. Painted art and the title font are in; no sound files yet.

## Made by

- **Design, photography and direction:** Chalantify Games
- **Code:** written with [Claude Code](https://claude.com/claude-code) (Anthropic's AI coding assistant), directed and playtested by Chalantify Games

## Art

| Asset | Made by | How | Licence | Used in |
|---|---|---|---|---|
| Scene art (backgrounds and cut-out layers) | Chalantify Games (original photos) | Restyled as gouache with AI: Adobe Firefly using the partner model Google Gemini 3.1 (Nano Banana 2) | My own work | All areas |
| First clearing (`public/assets/art/a1-clearing*.jpg`) | Chalantify Games (original photo of a campfire ring) | Restyled with Firefly + Gemini 3.1 (matching the forest-edge style key), fire removed with the same model, then cropped, night-graded and firelit in code (`dev/art.html`) | My own work | Area 1, first clearing |
| Forest edge (`public/assets/art/a1-edge.jpg`) | Chalantify Games (original photo of an autumn forest edge) | Restyled with Firefly + Gemini 3.1 (this is the style key), then cropped and night-graded in code (`dev/art.html`) | My own work | Area 1, where the walk starts |
| Worn path (`public/assets/art/a1-path.jpg`) | Chalantify Games (original photo IMG_2085, a path through ponderosa pines) | Restyled with Firefly + Gemini 3.1 by me, then cropped and night-graded in code (`dev/art.html`) | My own work | Area 1, worn path |
| Lichen-hung fir (`public/assets/art/a1-fir.jpg`) | Chalantify Games (original photo IMG_1240, looking up into a lichen-hung fir) | Restyled with Firefly + Gemini 3.1 by me, then cropped and night-graded in code (`dev/art.html`) | My own work | Area 1, lichen-hung fir |
| Pine glade (`public/assets/art/a1-glade.jpg`) | Chalantify Games (original photo IMG_0711, a pine glade with cones on the ground) | Restyled with Firefly + Gemini 3.1 by me, then cropped and night-graded in code (`dev/art.html`) | My own work | Area 1, pine glade |
| Stream bed (`public/assets/art/a1-stream.jpg`) | Chalantify Games (original photo IMG_4903, a stream bed) | Restyled with Firefly + Gemini 3.1 by me, then cropped and night-graded in code (`dev/art.html`) | My own work | Area 1, the creek (was the dry stream bed) |
| Root hollow (`public/assets/art/a1-hollow.jpg`) | Chalantify Games (original photo IMG_2921, boulders and fallen logs) | Restyled with Firefly + Gemini 3.1 by me, then cropped and night-graded in code (`dev/art.html`) | My own work | Area 1, root hollow |
| Flames (`public/assets/art/flame-1.png` … `flame-9.png`) | Chalantify Games (frames from my own campfire video, first 10 seconds only) | Restyled with Firefly + Gemini 3.1, cut out by me, then trimmed and sized in code (`dev/art.html`; not night-graded) | My own work | The fire, everywhere it burns |
| First fire pieces (`public/assets/art/tinder-bed.png`, `twig.png`, `cone.png`, `stick.png`, `flint.png`, `shovel.png`, `pail.png`) | Chalantify Games (my own phone photos of each item) | Restyled with Firefly + Gemini 3.1 (stickers painted out of the shovel, logo out of the pail), cut out by me, then trimmed, turned upright (twig, stick), sized and night-graded in code (`dev/art.html`) | My own work | The first fire |
| Sky, stars, mist, wisp, fire, fireflies | Made in code | No images | Part of the game's code | Everywhere |
| The tea's wire crane, stand-in kettle, cup and tea bag tag, the stand-in Swedish torch, the swan's line drawing over Cygnus | Made in code (the swan is a stand-in until the user draws or picks one) | No images | Part of the game's code | The tea and the jam ending |

## Music and sound

| Asset | Made by | How | Licence | Used in |
|---|---|---|---|---|
| *(none yet)* | | Written by me / made with a tool (name it) / public domain / licensed | | |

## Fonts

| Font | Made by | Licence | Used for |
|---|---|---|---|
| Josefin Sans (regular, Latin subset; `public/fonts/josefin-sans-400-latin.woff2`), from Google Fonts: https://fonts.google.com/specimen/Josefin+Sans | Santiago Orozco (The Josefin Sans Project Authors) | SIL Open Font License 1.1 (`public/fonts/OFL-JosefinSans.txt`, shipped with the game) | The game's title |

## Third-party assets (public domain or licensed)

For anything not made by me: art, photos, music, sounds or fonts. Record the source link and licence on the day it's added. CC-BY and similar licences **require** the attribution written exactly as the licence asks; public domain (CC0) doesn't, but list it anyway.

| Asset | Creator | Source (link) | Licence | Used in | Added |
|---|---|---|---|---|---|
| Star positions and magnitudes (`src/data/brightStars.js`: 806 stars to magnitude 5.5 near Cygnus; `src/data/skyShapes.js`: the Big Dipper's seven stars) | Yale Bright Star Catalogue, 5th revised edition, D. Hoffleit and W. H. Warren Jr. (1991), Yale University Observatory / NASA Astronomical Data Center; JSON conversion by Bretton Wade | Catalogue: http://tdc-www.harvard.edu/catalogs/bsc5.html ; JSON used: https://github.com/brettonw/YaleBrightStarCatalog (`bsc5-short.json`) | Catalogue data: public domain (a NASA-distributed scientific catalogue). The JSON repository's code is MIT; only the catalogue's numbers were taken (HR number, RA, Dec, V magnitude) | The jam ending's night sky; the Big Dipper in the root hollow | 2026-12-18 |
| *(none yet)* | | | | | |

## Code libraries

| Library | Licence | Notes |
|---|---|---|
| [Phaser](https://phaser.io) 3.90 | MIT | The game engine; ships with the game |
| [Vite](https://vite.dev) 6 | MIT | Build tool only; not shipped |

## AI use (for itch.io's AI disclosure)

itch.io asks each project to disclose generative AI by type on its edit page. Keep these answers in step with the tables above:

- **Graphics:** yes. My own photos restyled with Adobe Firefly using Google Gemini 3.1 (Nano Banana 2). Before release, check that Firefly's and Google's terms allow commercial use of images made with partner models.
- **Code:** yes. Written with Claude Code.
- **Sound:** none in the Campfire Pack yet (no sound files).
- **Text and dialogue:** yes. The game has only a few short hint lines; they were drafted with Claude Code and approved by Chalantify Games.

## Inspiration only (nothing used in the game)

These were on the mood board for feel only. No part of them is in the game, and none was used as an AI style reference.

- Alice Dieudonné's wolf-in-the-forest illustration
- *My Neighbor Totoro*, Studio Ghibli
- A starry forest photo and a close-up sunburst aspen photo (not mine)
