# The Deeping Way: a mysterious forest

A LoFi, no-stress, first-person forest game for a 5-day jam (Phaser 3 in the browser, published on itch.io). The goal is to ship it and keep building after the jam, so the foundation matters.

## Source of truth
- **SPEC.md**: every design and scope decision. Read it before building, and update it when a decision changes.
- **LATER.md**: features deliberately cut. Don't build them without asking.

## Where we are (2026-12-14)
- **The greybox is built** (phases 1–6 plus 6b, wonders and loop mazes): the whole journey from the opening wisp to the star ending, in grey shapes. Area 1's gathering and 5-step fire are fully playable, and the other mini-games are one-tap stubs. It's awaiting the user's hands-on testing.
- How the code fits together, and the dev URL shortcuts for jumping to any scene: **docs/greybox-architecture.md**. Run it with `npm run dev`; test with `npm test`.
- `prototypes/core-loop/` is a throwaway single-scene test with a lose state and an R key, which the spec doesn't have. Don't build on it.
- **Next, after the user's testing:** initialize OpenSpec and turn SPEC.md plus the working greybox into baseline specs. After that, every new feature goes through an OpenSpec change.

## How to build it
- Each area and mini-game is its own Phaser scene. Views are defined as data, not hard-coded. Navigation, the wisp, the satchel and the HUD are shared code, so final art can replace the grey shapes without rewrites.
- One pointer input covers both mouse and touch. Landscape is 16:9, scaled with letterbox bars, with a "turn your phone sideways" hint when a phone is held upright.

## Working agreements
- **Estimate scope in tokens, never in days or hours.** Use the token ranges in SPEC.md's build budget, compare them with actual usage after each phase, and re-estimate if a phase runs more than 25% over.
- Any new look-and-feel choice (fonts, skill-mark icons, sounds and so on) goes to the user as a shortlist with reasons. The user picks.
- Commits are local only. The user does every push.
