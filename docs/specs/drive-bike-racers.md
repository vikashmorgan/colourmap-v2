# The riders of the bike races

Asked 2026-12-29 by Vikash: "Then for the race, we need other characters. One of them is a lizard for the
bike racers", and a few minutes later: "And choose ur racer option".

## Who they are

Each has one strong idea and a bike of their own (`drive-bike.md`), painted in old sand and rust. The names
are proposals.

- **Skink**, the lizard, on the Bobber. A living one, of the desert's lizard men (`drive-blade.md`): sand-coloured
  scales with dark bands, black glass flying goggles on a strap, a smooth head without horns or spines (Vikash, 2026-12-29: "No horns in lizard racer"), a dark
  leather vest open down the front, leather trousers torn below the knee, bare claws. Its tail is a crocodile's ("Better tail game for croc", 2026-12-29): about a metre ("Make the crocodile's tail shorter"), thick at its root,
  then tall and flat like an oar, with two rows of plates that meet in one. It has weight: it lies in an S over
  the back of the bike with its end up, goes out to the other side in a bend and too far at first, its end last;
  on the flame it is pulled straighter, and in a jump it lags behind.
- **Buzzard**, the old vulture, standing up on the Vintage and looking round: a bald copper head with a hooked
  beak and black glass eyes, on a long bare neck that comes out of a ruff of torn cloth.
- **Ram**, the biggest, on the Cruiser: his horns are two ribbed exhaust pipes with embers in their mouths, his
  nose is an iron plate, and he wears a whole poncho of desert cloth.
- **Hound**, on the Chopper: one of the Dust Riders (`drive-biker-gangs.md`), as the gang has him.

## Its hat

Asked 2026-12-29: "diff hats for croc show me". Of eight he chose one: "the Siberian one works really well for the
crocodile. The others for the robots." So the lizard always wears the long-haired Siberian hat, its flaps down,
behind the goggles. Its top is bare dark leather, sewn in four, because in a race you see it from behind and all
fur looked like hair there; the others are in the robot builder (`drive-robot-builder.md`).

## Choose your racer

- Both Mars races ask in turn: your spaceship or a hover bike; on a bike, who you race as. From there "Race"
  goes straight to the grid, and "Change bike" goes to the garage with that racer on the bike. So it takes no
  more presses to race than before.
- One racer at a time, as large as the screen allows, on their own bike, as in the garage: an arrow on each
  side or the arrow keys, their name and a few words below, and a drag turns them.
- The first is your own robot, on the bike you chose last.
- Their bike wears the paint they came with until you paint it yourself. Another bike wears your paint.
- They are looks: nobody is faster than another. Your cape and what you carry stay with your own robot.
- Who you were last is kept on this device (`ride.racer`), like the bike: a look, device-local on purpose.
- "Race again" keeps your racer and your bike.

## Rules

- Under 150,000 triangles each on a phone (`fine` off), without the bike.
- The lizard has the same joints as everybody who rides, so it can sit on every bike.

## How it is made

`lib/art/racers.ts` has the names, bikes and paint, `components/riders/cast.ts` the bodies. The lizard is a third
kind of `ScaleMan` (`components/blade/scale-man.ts`) that follows the riders' joints; its leather is cut from its own muscles
(`components/riders/hide.ts`).

## Racing against you

Skink and Ram race in the canyon beside Number Seven, Marrow and Latch, so there are six on the grid: the two
new ones stand beside the first row and beside you, who still start last. Five rivals is the most. Whoever you
race as is not there a second time. Buzzard and Hound are only for you to be. The Mars Rally keeps its three cars.

## Not checked

A real phone.
