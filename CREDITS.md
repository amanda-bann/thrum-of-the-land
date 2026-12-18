# Credits

Everything in *Thrum of the Land: Campfire Pack* is listed here: who made it, where it came from, its licence, and whether AI was involved. Add a line **whenever** an asset, library or tool goes into the game, not at the end.

Status: started 2026-12-16. Painted art, the title font and the first sounds are in.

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
| Axe and torch log (`public/assets/art/hatchet.png`, `torch-log.png`) | Chalantify Games (my own photos of my axe and a quarter-split log) | Restyled with Firefly + Gemini 3.1 and cut out by me; trimmed, sized and night-graded in code. The log is made round in code: the quarter drawn twice (once mirrored), shaded and given a round top | My own work | The Swedish torch |
| Walk finds (`public/assets/art/lichen.png`, `bark.png`, `bones.png`, `quartz.png`) | Chalantify Games (my own photos: lichen, birch bark, a jawbone, a quartz rock) | Restyled with Firefly + Gemini 3.1 and cut out by me; trimmed, sized and night-graded in code (`dev/art.html`) | My own work | Things to find on the walk |
| Sticks and twine (`public/assets/art/stick.png`, `kindling-1..3.png`, `stir-stick.png`, `twine.png`) | Chalantify Games (my own photos: a thick split stick, a forked branch, a long crooked stirring stick, a coil of twine) | Restyled with Firefly + Gemini 3.1 and cut out by me; turned upright, trimmed, sized and night-graded in code | My own work | The fires' sticks, the walk's sticks, the twine by the ring |
| Sky, stars, mist, wisp, fire, fireflies | Made in code | No images | Part of the game's code | Everywhere |
| The tea's wire crane, stand-in kettle, cup and tea bag tag, the stand-in Swedish torch, the swan's line drawing over Cygnus | Made in code (the swan is a stand-in until the user draws or picks one) | No images | Part of the game's code | The tea and the jam ending |

## Music and sound

| Asset | Made by | How | Licence | Used in |
|---|---|---|---|---|
| The chord bed (D major: Dmaj9, Gmaj7#11, Bm7) | Made in code (Web Audio, live in the browser), chords and settings picked by Chalantify Games | Written with Claude Code (`src/shared/audio.js`) | Part of the game's code | Everywhere, from the first tap |
| Fire crackle (`public/assets/audio/fire-crackle.m4a`), a stand-in until my own recording | "Fireplace Sound loop" by PagDev, https://opengameart.org/content/fireplace-sound-loop (`fire.wav`) | Mixed to mono, its ends crossfaded (1.5 s) so it loops, normalised, converted to AAC 64 kbps | CC0 (public domain), per the file's page, checked 2026-12-18 | Every fire, rising and falling with it |
| Fire crackle, backup made in code (only if the recording can't play) | Made in code | Written with Claude Code (`src/shared/audio.js`) | Part of the game's code | Every fire |

## Fonts

| Font | Made by | Licence | Used for |
|---|---|---|---|
| Josefin Sans (regular, Latin subset; `public/fonts/josefin-sans-400-latin.woff2`), from Google Fonts: https://fonts.google.com/specimen/Josefin+Sans | Santiago Orozco (The Josefin Sans Project Authors) | SIL Open Font License 1.1 (`public/fonts/OFL-JosefinSans.txt`, shipped with the game) | The game's title |
| Allura (regular, Latin subset; `public/fonts/allura-latin-400-normal.woff2`), from Google Fonts: https://fonts.google.com/specimen/Allura | Robert Leuschke (The Allura Project Authors) | SIL Open Font License 1.1 (`public/fonts/OFL-Allura.txt`, shipped with the game) | The Chalantify studio sign-off on the opening |

## Third-party assets (public domain or licensed)

For anything not made by me: art, photos, music, sounds or fonts. Record the source link and licence on the day it's added. CC-BY and similar licences **require** the attribution written exactly as the licence asks; public domain (CC0) doesn't, but list it anyway.

| Asset | Creator | Source (link) | Licence | Used in | Added |
|---|---|---|---|---|---|
| Fire crackle recording (`fire.wav`, edited into `public/assets/audio/fire-crackle.m4a`) | PagDev | https://opengameart.org/content/fireplace-sound-loop | CC0 ("Credit is not required, but it is always appreciated") | Every fire | 2026-12-18 |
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
- **Sound:** yes, in part. The chord bed and the backup crackle are made in code, written with Claude Code (the chords and settings chosen by me). The fire crackle recording is a human-made CC0 recording (PagDev, OpenGameArt), not AI.
- **Text and dialogue:** yes. The game has only a few short hint lines; they were drafted with Claude Code and approved by Chalantify Games.

## Inspiration only (nothing used in the game)

These were on the mood board for feel only. No part of them is in the game, and none was used as an AI style reference.

- Alice Dieudonné's wolf-in-the-forest illustration
- *My Neighbor Totoro*, Studio Ghibli
- A starry forest photo and a close-up sunburst aspen photo (not mine)
