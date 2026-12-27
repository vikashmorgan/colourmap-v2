# Robot builder

Build your own robot on Mars: `/robot-builder`.

## Asked (2026-12-27)

- "a robot builder, where I can build my robot, choose the colors of the paint, and there's a cool
  background to it, like Mars behind it, or like a planet behind … and you can spin him around, choose
  the paints and all that stuff, choose the body types, choose the head."
- "on his back we can add like jetpacks or … like our original first robot. And so different jetpacks …
  And also ability perhaps to make a big glass, transparent glass bubble around his head, like a proper
  space guy. Cosmonaut, astronaut vibes."
- On the slanted glowing eyes: "we can take them off the game". The red and white robot in a poncho is
  "a really cool robot".

## What you see

- The robot stands on a round turntable in the sand, with a ringed planet rising behind the dunes. The
  other places are the same in the evening, and a deck in orbit.
- Drag to spin it; let go and it runs on a little. Pinch or use the wheel to come closer. The left and
  right arrow keys turn it too. Left alone for a few seconds it turns slowly by itself, but not for
  somebody who asked for less motion.
- The panel is a card on the right, or a sheet along the bottom of a phone (up to 760 px wide). Its
  tabs: Start, Head, Body, Back, Clothes, Paint, Place. On Head the camera comes close to the head; on
  Back the robot turns its back to you.
- "Surprise me" makes another robot by chance, in the same place.

## What can be chosen

All of it is listed in `lib/art/robot-build.ts`; a new part is one line there.

- **Start**: ready-made robots. The first one is Vikash's choice for the main robot: faded ochre and
  slim, one glass eye, a round chest, round shoulder plates without
  discs on them. "Red Coat" is his second choice. "Red Cap" is the poncho robot with two glass eyes in
  place of the slanted ones.
- **Head**: the head, eyes, mouth and chin, ears, what is on top, and the glass bubble. The bubble makes
  itself big enough for the head and ears; long antennas stick out of it.
- **Body**: slim, classic or big; the chest; the arms; painted or bare forearms.
- **Back**: nothing, the first chrome robot's two oxygen bottles, three painted tanks, a twin jetpack, a
  rocket, or a wing pack. Each sits on whatever covers the back, coat or metal.
- **Clothes**: jacket and its colour; trousers and their cloth. It always wears trousers.
- **Paint**: a main and a second paint, from twelve pots or any colour mixed by hand; old chipped paint
  or bare metal; the metal parts; the lights.

Left out: the slanted slots, the cracked face, eyes that look out sideways, and the trumpet ears. A red
crest is for a leader, so "Surprise me" never gives one.

## Where it is kept

The robot is a device-local choice, as in the Garage: it stays in this browser
(`robot-builder:robot`), not in Supabase. Whatever is kept there is checked when it is read, and an
unknown part becomes the first robot's. If the browser keeps nothing, the panel says so. If you will
later play as your robot, it has to move to Supabase.

## Parts for the rest of the game

- `components/robots/packs.ts`: the back packs. `PACKS.jets(site)`, hung at `behind(chest)`.
- `components/robots/bubble.ts`: `glassBubble(site)`, in the head's own space.
- `components/robot-builder/body.ts`: `buildRobot(build, env, fine)` gives a whole robot from choices.

## States

- Before the 3D is loaded: "Landing on Mars…". If WebGL is off: a message that says so.
- A new part is built a moment after the tap; quick taps only build the last one.
