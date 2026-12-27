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

- On the first pictures: "make Saturn clean, now we see both sides of the ring"; "ability to make
  background more sober, like visuals you gave me here" (the plain sand of the yellow robot's pictures);
  the menu "better designed in style like the robot itself".

- "make a cool cape in the wind or cape in motion when walking option."
- "ability to have the heads without that lower compartment, so they look a bit more smaller heads."
- From his phone: "chrome two bottles should be in paint like main paint"; "Make more bottle options
  lighter"; "Forget rings in the background"; "Ability to go up and down as well not just left right".

## The way in

"Build a robot" in the Rebel town, and the map of all pages. "Rebel town" leads back.

## What you see

- The robot stands on a round turntable in the sand, with a planet rising behind the dunes. The
  other places are the same in the evening, a deck in orbit, and plain sand: one soft sky into one
  floor, with nothing else in it, not even the turntable.
- No place has rings in its sky (they were there at first).
- Drag to the side to spin it; let go and it runs on a little. Drag down to see it from above and up to
  see it from below, never from under the sand. The arrow keys do both too. Pinch or use the wheel to
  come closer. Left alone for a few seconds it turns slowly by itself, but not for
  somebody who asked for less motion.
- The panel is a card on the right, or a sheet along the bottom of a phone (up to 760 px wide). Its
  areas: Start, Head, Body, Back, Clothes, Paint, Place. On Head the camera comes close to the head, on
  Chest and Arms to the chest; on Back the robot turns its back to you.
- "Walk" lets the robot walk on the spot, on the same feet as everybody in the towns
  (`components/space/walker.ts`); pressed again it stands at ease.
- The menu is made like the robot. Its frame wears the robot's main paint, old and chipped, held by four
  screws, and changes with it. What is in it is dark iron, with typewritten labels.
- You choose in it as in Sky Maps, Vikash's app ("use menu styles from Sky Maps for making the choices of
  gear"): one strip with a lamp for each area, folder tabs for the parts of the open area, and boxes for
  the choices of one part at a time, the chosen one lit from below. An area opens at the part you left.
  Paint's lamp has the colour of the robot.
- "Surprise me" makes another robot by chance, in the same place.

## What can be chosen

All of it is listed in `lib/art/robot-build.ts`; a new part is one line there.

- **Start**: ready-made robots. The first one is Vikash's choice for the main robot, `YELLOW_ROBOTS.hero`
  of the Rebel cast: faded ochre, one glass eye, a round chest, thin metal legs with oval knee pads, no
  cables, and no discs on its shoulder plates. "Red Coat" is his second choice, `.coat`. "Red Cap" is the poncho robot with two glass eyes in
  place of the slanted ones.
- **Head**: the head, its size (whole, or small without the lower part), eyes, mouth and chin, ears,
  what is on top, and the glass bubble. The bubble makes itself big enough for the head and ears; long antennas stick out of it. A small head, and a head whose
  own shape is a mouth, take no other mouth. On top can be a glass dome too, empty or with a brain or a
  frog in it. Two heads are only a lamp: with them there is nothing else to choose but the bubble.
- **Body**: the chest, one of seven or one of the eight simple torsos of `components/robots/torsos.ts`
  ("not too complex and nice from behind"); the arms; painted or bare forearms; slim, classic or big. Cables from the head to
  the shoulders are "not necessary", so there is no choice of them.
- **Back**: nothing, the first robot's two oxygen bottles, four lighter ones (two slim, one slim,
  two small, one slung across), three tanks, all in the robot's own paint; a twin jetpack, a
  rocket or a wing pack; or one of eight capes in any of the jacket colours: long, short, over one
  shoulder, two tails, torn, the great cape, with a hood, striped ("the ability to wear different
  capes that work well with the movement"). Each pack sits on whatever covers the back, coat or metal.
  The cape is worked out as real cloth: it blows in the wind while the robot stands, streams when it
  walks, and swings out when you spin it. It takes the place of a pack.
- **Clothes**: jacket and its colour; loose trousers, trousers in boots, or thin metal legs; the cloth;
  oval pads on the knees. The poncho is one whole piece: the arms come out under it, not through slits
  ("Poncho can be improved cause it cuts robot").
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
- `components/robots/cape.ts`: `buildCape(kind, …)` for any of `CAPES`, then
  `cape.go(dt, { wind, spin, floor })` after every pose; `floor` is the ground, or the back of what its
  owner rides. For anybody on the bones of `components/mothership/cowboy.ts`.
- `components/robot-builder/body.ts`: `buildRobot(build, env, fine)` gives a whole robot from choices.

## States

- Before the 3D is loaded: "Landing on Mars…". If WebGL is off: a message that says so.
- A new part is built a moment after the tap; quick taps only build the last one.
