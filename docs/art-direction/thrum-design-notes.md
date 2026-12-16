# Thrum of the Land: design notes

Date: 2026-12-16

## Name

**Thrum of the Land** (decided 2026-12-16). It replaces the working title "The Deeping Way".

- A thrum is a low, living hum. It makes the land feel alive without being threatening.
- "Land" covers more than trees: tracks, fire, shelter, gathering, meadow and snow.
- Don't shorten it to just "Thrum" in public. Other projects use that name.

## The game in one line

A no-stress, first-person forest game. Follow a will-o'-the-wisp, gather what you notice, and learn to build fires, build shelters, and read animal tracks.

Tagline idea (not final): "Follow the wisp. Learn the forest."

## Mood

Dark, but never scary.

- Quiet
- Curious
- Unhurried
- Capable
- Full of wonder

## Opening sequence

**Decided:** the thrum comes right at the beginning.

Planned staging:

1. **Tap to listen.** A simple start screen. Browsers usually block sound until the player clicks or taps, so this has to come first on the web.
2. **Black screen.** Only the hum, low and slow, like a heartbeat in the ground.
3. **The wisp appears.** Its glow pulses in time with the hum.
4. **The forest fades in.** The title appears, and the wisp drifts toward the trail.
5. **The first step.** The hum swells slightly as the player follows.

## The thrum during play

- Gets stronger near the path or something worth noticing.
- Gets softer when the player wanders.
- Never signals failure. No buzzer, no "wrong way" message.

## Sound and accessibility

- Keep the wisp's pulse matched to the hum for the whole game, so the cue is visible to anyone playing muted or who can't hear it.
- Phone speakers lose very low notes. Add some mid-range to the hum and test it on a real phone.
- Include a mute option.

## Colors

### Current game palette: "Hush with teal mist"

Taken from the 2026-12-14 palette board. Confirm it against the code.

| Use | Hex |
| --- | --- |
| Ground | `#08100B` |
| Shadow | `#15241B` |
| Sky (lower) | `#22352A` |
| Trees | `#23392B` |
| Fog | `#7FB3A8` |
| Wisp | `#C4F2F4` |

### Mood board palette

Sampled from the reference images. Preferred for the mood board.

| Name | Hex |
| --- | --- |
| Deep forest | `#223435` |
| Night sky | `#417472` |
| Moss | `#908A46` |
| Aspen gold | `#E2C246` |
| Firelight | `#DC893A` |
| Dusk blue | `#A5D4F1` |

### Open color questions

- [x] Does the game keep the teal palette, move toward the mood board palette, or combine them? **Decided 2026-12-16:** palette v2, "Mood board at night" (see SPEC.md, Art direction), with a blue wisp (`#6FB8F0`).
- [x] Add a warm color used only for fire? Suggested: Firelight `#DC893A`. The current game palette has no warm color. **Decided 2026-12-16:** the fire is deep red-orange `#D25A2A` (heart `#F2A93B`), and the skill marks stay Aspen gold, so warm colours belong to fire and the skill marks.
- [x] Sky `#22352A` and Trees `#23392B` are nearly identical. Check that the treeline is readable. **Solved by palette v2:** the treeline reads at about 2.5:1 against the sky.

## Art references

Mood board: the "Thrum of the Land mood board" design board on claude.ai (private; the link is kept out of the repo). A local copy is in `raw-art/moodboard/`, which git ignores.

- Alice Dieudonné's wolf-in-the-forest illustration: inspiration only
- *My Neighbor Totoro*, Studio Ghibli: inspiration only

Don't put either image in the game.

- [x] Find the sources for the starry forest and sunburst aspen images, or confirm they're original photos. They aren't mine, so they stay out of the game (the other aspen photo is mine).
- [x] Decide the art style: realistic, painted, or real places in a painted style. **Decided 2026-12-16:** my own photos restyled by AI as gouache, cut into layers, with motion in code. See `art-process.md`.

## To do

Each of these should fit in about 15 minutes, except the rename, which depends on how often the old name appears.

- [ ] Search "Thrum of the Land" on Steam, itch.io and the US trademark database (USPTO) before making the name public. A quick web search on 2026-12-16 found no exact match, but that isn't a trademark check.
- [ ] Ask two or three people what kind of game the name makes them picture.
- [x] Find every use of "The Deeping Way" in the project and list them.
- [x] Replace the old name, then run the game to check that nothing broke. Take care with folder names, file paths and save-data keys. Done 2026-12-16 (the ending's star seed stays `'deeping'` on purpose).
- [x] Rename the two earlier design boards: "palette & wisp shortlist" and "progression atlas". Done 2026-12-16; the palette board is now marked v1.
- [ ] Make a rough thrum sound and test it on a phone speaker.
