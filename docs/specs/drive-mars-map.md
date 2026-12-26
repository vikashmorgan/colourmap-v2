# The map of Mars

Asked 2026-12-26: "I think first we need the map." and "A cool map. But it needs to look somewhere between
a hologram or you can take those stuff from sky maps where we had those flat circular maps."

## What it is

A round hologram of the whole of Mars, over the game. It rises on a cone of warm light from the rings of the
detective's belt buckle. It is there in the ship game while you are over Mars, and on the lizard.

- **The look:** a dark disc with a glowing gold rim and thin lines of light: the sand's own contours, every
  dome, tower and tabletop, the railway, the race track, the lakes and the fire. Warm Mars colours, no blue
  neon. Everything on it is drawn from the same numbers the game is built with, so when a place moves, the
  map moves with it.
- **The way up:** the moon (+z) is up and the low sun (+x) is left. That is Mars as it lies from above, not
  mirrored.
- **You** are the pulsing ring, with an arrow the way you face. A little sand round you is always lit.
- **Places light up as you reach them.** At the start the map is almost dark. The first time you come near a
  place it lights up, its name appears, and the game says "On your map: Golden Oasis". It stays lit.
- **Tap a name** to read what the place is and how far it is from you in a straight line. On a small screen a
  name with no room shows as a point of light, which you can tap too.
- **When you have found every place**, the dark lifts from all of Mars.
- **The game stands still** while the map is open: nothing can hit you, and it costs a phone nothing. The map
  is drawn once as it opens.

## Opening and closing

| | Phone | Keys |
| --- | --- | --- |
| Open | Map | N |
| Close | Close | N or Escape |

In the ship game the Map button stands under Menu, only over Mars, and not in the race, the design space or a
fall through a gate. On the lizard it stands beside Space, and goes away during the film shots.

With reduced motion the map does not rise and the ring does not pulse.

## The places

Fifteen: Space Gate, The Dunes, Fallen Ring, The Mounds, Capsule Wall, The Tabletops, Golden Oasis, Clay Town,
Dome City, Crater City, Deep Mine, Red Terraces, The Towers, Pulse Factory and Mars Rally. The wall and the
tabletops are rebel ground, in red; the oasis is the rich folk's, in gold.

A place that is not built yet is not on the map. When one is built (the crashed ship town, the pirate town),
it is one entry in `MARS_PLACES`, and its outline is drawn in `components/space/mars-holo.ts`.

## Kept on this device

The places you have found are kept in this browser (`drive.space.mars.found`), shared by the ship game and
the lizard. This is a temporary experiment on the device, like the rest of the game's progress: it moves to
the account together with the rest once the game saves progress there. Without storage the map works for that
visit.

## Later

Quests glow on it too. Not built.

Code: `lib/art/mars-places.ts` (the places, finding them), `lib/art/mars-holo.ts` (the slant, where names go),
`components/space/mars-holo.ts` (the drawing), `components/space/MarsMap.tsx`, `lib/hooks/use-mars-map.ts`.
