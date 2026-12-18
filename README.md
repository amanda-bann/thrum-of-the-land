# Thrum of the Land: Campfire Pack

By Chalantify Games. Made for the Multiverse School game jam.

A quiet, no-stress, first-person walk through a Rocky Mountain forest at night. Follow a small blue wisp, gather what you find, and learn to build three real campfires: a teepee, a log cabin and a Swedish torch. Then make a cup of mint tea and look up at the autumn sky.

The first pack of *Thrum of the Land*, made in five days, in the browser, with [Phaser 3](https://phaser.io). Every painting comes from the maker's own photos, restyled as gouache.

## How to play

- **Click or tap** to do everything: walk toward a glowing way through the trees, pick things up, and work the fire.
- **The wisp** knows the way. Tap it when you're unsure, and it leans toward where to go next.
- **Building a fire:** lay the tinder, lean the kindling, strike the flint as the glow crosses the green, then **press and hold** to blow and let go in the green. Some fires take more than one breath.
- **Putting a fire out:** dirt from the shovel, water from the pail, stir with a stick, then feel for heat with the back of your hand. Repeat until it's cold.
- There's no way to fail and no timer. Take your time.
- **M** turns the sound off and on.

Best played in a desktop browser, in landscape, with sound on.

## Run it locally

You need [Node.js](https://nodejs.org) 20 or later.

```bash
npm install
npm run dev      # open the address it prints
npm test         # the automated tests
```

## Publish to itch.io

```bash
npm run package  # builds the game and writes release/thrum-of-the-land-itch.zip
```

On itch.io, create a new project:

1. **Kind of project:** HTML.
2. **Uploads:** upload `release/thrum-of-the-land-itch.zip` and tick **"This file will be played in the browser"**.
3. **Embed options:** viewport **1280 × 720**, tick **"Click to launch in fullscreen"** off, and tick **"Fullscreen button"** on. Tick **"Mobile friendly"** only once phone play has been checked.
4. **AI disclosure:** use the answers in [CREDITS.md](CREDITS.md), "AI use".
5. Save, then view the page and play it through once before making it public.

## Credits

Everything used in the game, with its source, licence and any AI use, is in [CREDITS.md](CREDITS.md).

## For developers

- How the code fits together, and the dev URL shortcuts for jumping to any scene: [docs/greybox-architecture.md](docs/greybox-architecture.md).
- Design decisions: [SPEC.md](SPEC.md). Features saved for later: [LATER.md](LATER.md).
