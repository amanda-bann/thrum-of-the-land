# Walking zoom: design (2026-12-18)

Approved by the user on 2026-12-18 ("I like this suggestion. Make it so").

## Why
Tapping an exit today makes the wisp drift toward it while the screen fades to black in a quarter of a second, and the next view fades up. It feels like changing slides. The user wants moving on to feel like walking: the camera pushes gently into the painting toward where the path goes (not far), then the next view appears, as if you took a few steps that way. It fits the slow, no-stress mood.

## Goals
- **Forward exits:** the view eases in about 8% toward the exit's spot on the painting (`exitCentre`), over about 0.9 s, starting slowly and picking up a little (an ease-in). The wisp drifts toward the exit as now. The screen fades to dark over the last part of the zoom.
- **Arriving after a forward move:** the next view starts about 3% zoomed in and settles back to normal as it fades up, as if you've just stepped in and stopped. This holds when forward leads into the next area too (a new area scene).
- **Left and right:** a small slide toward that side, no visible zoom.
- **Back:** the plain fade, as today.
- **The HUD icons at the top don't move.** Only the scene moves. (The HUD is its own scene, `HudScene`, so moving `AreaScene`'s camera leaves it alone.)
- **Tuning by URL** (dev only), so the user can try two or three versions on the phone and pick: zoom amount, zoom time, arrival zoom, slide distance.

## Non-goals
- No change to going into or out of the fire (`FireScene` keeps its own no-fade handover on art clearings).
- No change to the opening's handover into the forest edge.
- No new art, sound or footstep effects.

## Anti-goals
- Nothing that feels rushed or jarring: no bounce and no overshoot, and the zoom stays small.
- No black edges showing round the painting during a move.
- The icons at the top must never move.

## Approaches
1. **Move the scene's camera (picked).** Tween `AreaScene`'s main camera zoom and scroll so the exit's spot stays put on screen while the picture grows around it, alongside the existing camera fade. Cheap, works the same on painted and greybox views, and leaves the HUD alone.
2. **Scale the view's container instead.** It works, but the wisp, glows and tap areas would each need to follow, and the greybox draws parts outside the container.
3. **Snapshot the view into a texture and zoom that.** It costs a render texture per move, which is heavy on phones and pointless when the camera already does it.

## Calls made by Claude (the user can change any)
- **Zoom about the exit's spot, not the centre.** That spot stays where it is on screen while the picture grows around it, so you visibly head toward it. It never reveals the painting's edge, because the spot is on screen.
- **Left/right slide:** about 2.5% of the screen width. A pure slide would show a dark strip at the far edge, so the slide carries the smallest zoom that just covers it (about 5%). It reads as a slide, not a zoom.
- **Arrival after left/right:** the plain fade-in (no settle).
- **Timing:** the fade to dark covers the last ~45% of the forward move. The arrival settles over ~500 ms with an ease-out.
- **Reduced motion:** if the device asks for reduced motion (`prefers-reduced-motion`), every move uses the plain fade.
- **Input** stays locked for the whole move, as with today's fades.
- **Dev URL settings:** `&walkZoom=0.08`, `&walkMs=900`, `&arriveZoom=0.03`, `&slide=0.025` (0 turns that part off).
- **The motion maths** (zoom and scroll for a given progress, exit spot and direction) goes in a pure helper in `src/core/` with tests; `AreaScene` only runs the tween.

## Left to the builder
The exact Phaser calls, where the numbers live in `tuning.js` (next to `FADE`), and how the arrival hint passes to a new area scene.
