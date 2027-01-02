# Drive: the hover bikes

Route: `/hover-bike`. How each one goes: `lib/art/bikes.ts`, `lib/art/bike-ride.ts`, `lib/art/bike-lean.ts`,
`lib/art/bike-sound.ts`. How they look: `components/ride/bikes/` on `bike-kit.ts` and `plating.ts`. Page:
`components/BikeRide.tsx`, `components/ride/bike-scene.ts`. Garage: `components/ride/BikeGarage.tsx`,
`garage-scene.ts`. In the race: `components/space/rally-bike.ts`.

## Asked (2026-12-27)

- "do a bike like that for our guy. When we're in free ride mode, we can choose the lizard or the bike … to
  travel the game, or even the spaceship."
- "At the start of the Mars rally, you choose your ride."
- "a Harley Davidson type of bike, but like it's a hover bike … with a reactor below, no wheels. And another
  one's more like a vintage bike. Tell me what different types of bike you would imagine and build them."
- On the first six: the cruiser "a thinner like main part in the neck, the main reactor in front … a bit
  thinner", its colour "like old sandy chrome"; the racer's "two side reactors … a bit smaller"; the
  wanderer "cooler lights and more aerodynamic, more badass"; "The front part, that's flat circle against the
  ground, is not so cool. It looks too slow"; "Develop the Harley-Davidson kind of rides", for gangs of robots.
- "a cool dynamic menu, just like a robot creator for the bike selector, where we can choose the color."
- "make sure our robots tilt when they go left and right. They tilt their bodies as well before the curves.
  And the bikes also tilt with them."
- On the nine: "the front reactor can be a bit shorter, not as long in front"; the Vintage's "back reactor can
  be a bit shorter", "the middle part is a bit shorter", its rider "more like standing on it … looking control …
  left, right"; the Chopper "not so thin on the gas tank and the rocket in front".
- "the rocket in front can be modulable to have different kinds of rockets to look like actual missiles or
  rockets, or vintage rockets."
- "show me different ways of the lights, because the lights right now seem very different from the usual neon
  lights we have"; "In the night when you drive, it illuminates the roads".

All of them are designs of our own: no maker's name or mark, and no copy of a bike from a film.

## The bikes

None has wheels, and none has anything flat lying over the ground in front: what is in front points the
way you go. Each is best at something, and its line says so.

| Bike | What it is | How it goes |
| --- | --- | --- |
| Racer | long nose, two slim side jets, one big one behind, in your robot's own paint | the fastest boost |
| Cruiser | one slim engine in old sandy chrome, high bars, four pipes | slides widest |
| Chopper | black; forks as long as the rest of it with a fat sharp jet at the end, a tall steel back | fast in a line, slowest to turn |
| Bobber | short and stripped, two hard jets, bone and denim blue, both pipes on one side | quick off the line |
| Bagger | dark red, a winged shield with three lamps, two tapering cases, two seats | heavy, holds its line, long boost |
| Vintage | one short bare aeroplane engine; you stand on it and look round | pulls away hardest |
| Nomad | scrap, blankets, a lantern, two unlike jets on sprung forks | turns tightest, leaps highest |
| Wanderer | a nose that runs to a point, a blade of light under its brow, luggage | the longest boost |
| Speeder | half bike, half ship, two big orange engines | steadiest at speed |

### The road bikes

Cruiser, Chopper, Bobber and Bagger are the ones the robot gangs ride. They share their parts
(`custom-parts.ts`): the twin engine over a small reactor whose light shows on both sides, swept pipes that
burn, tufted saddles, tanks, and slim jets. Their rear fenders are short and round, as over a wheel ("shorter back
dirt protectors more like real bike", 2026-12-29); so is the Wanderer's tail shorter.

### Parts you can swap

Asked 2026-12-29: "add more parts for the bike customization. Especially … exhaust cool ones", "front rockets as
well", "not slim". They change the look only, not how it goes. All nine bikes take every exhaust
and every rear reactor; all but the Speeder take every front rocket.

- **Rear reactor** (`reactors.ts`): "the most important part … because we will see them from behind", so each is judged
  from behind, at the game's own camera. As it came, on the road bikes bigger than it was ("a little bit bigger and
  have more options"); Giant (one huge one in petals); Winged (a wing on each side); Triple (three in a triangle); Twin
  (two side by side, a fin between them); Four in a row under a wide wing. Exhausts end sooner and further out beside
  the wide ones. A drum of seven fires and a ring of claws were shown and taken out ("these 2 below r not needed").
- **Reactor light** (`cores.ts`): what glows in all its rear mouths ("do options without inner metal wheel", "with 3
  neons as we had or other ideas like warm"). It comes with three neons, the rings of the spaceship's reactor in the
  electronics shop, one behind the other, breathing in turn; or open fire, glowing coals, a small sun,
  or the metal wheel. The neons take the colour of the bike's lights. The flame before a lit mouth is slim, so that
  you see in.
- **Tail**, on the Cruiser, Chopper, Bobber and Bagger: the short fender, or none ("an option to take the tail off. So
  you just have the reactor below that tail"): two bare bars carry the tail light.
- **Nose**, on the Speeder, in place of a front rocket ("there's no need for the rocket in front. What I want is the
  nose that's pretty short right now. Have more options that are longer and better. But in that kind of style").
  `prows.ts`, all in its orange plates and cream stripe: long, as it comes now; Needle (drawn out to a steel point); Big
  mouth (barred like the engines); Blade (low, flat and wide); Winged (a wing across the tip); Two prongs; and the
  short one it first had.
- **Exhausts** (`pipes.ts`), the same on both sides, a flame in each mouth: as it came; Dragster (four short pipes a
  side, bent up and out); Double barrels (two fat ones under a slotted shield); Fishtails (one long pipe that opens
  into a tall forked tail); Tall stacks (upright behind the rider, like a truck's); Trumpets (three brass horns, fanned);
  Afterburner (a fat turbine can with petals); Dragon heads (a horned head that spits the fire).
- **Front rocket** (`rockets.ts`): as it came; a missile with two crosses of fins; a modern rocket with grid fins; a
  riveted vintage one with a brass needle; and the fat ones: Shark (a grin full of teeth), Drill (it turns while
  the jets run), Big drill (half as big again), Six pack (six small rockets round a seventh in a painted drum), Spearhead (hammered flat, blades out).
  On the Cruiser it takes the place of the whole front engine. The Racer, Vintage and Wanderer come without
  one, and carry it under the nose or one on each side.
- **Front bars**, on the Chopper ("less long front metal lines on chopper as option"): long, as it came, or short.
- **Tank**, on the Cruiser, Chopper, Bobber and Bagger: as it came, slim, big and round, or an old oil drum.

### The lights

Neon, like the towns: tubes before dark glass. Five shapes (ring, blade, three bars, triangle, plain bulb) and
three colours (orange, red, warm white); every bike comes with the orange ring. The tail is always a red bar.
At night, and less at sunset, the lamp lights the sand and rocks down the road and the jets light the sand
under the bike, in that colour (`bike-beam.ts`); by day only a trace is seen. The night itself is
`drive-space.md`, "Round 48".

## Leaning

"More aggressive, like speed … bent forward … not completely flat on the gas tank, but ready to move" (asked
2026-12-27): on every bike your robot is down over the bars, hips tipped, elbows bent and out, knees in, its
head up again in front of its chest. The faster, the lower. On the Vintage it does so standing.

Your robot answers the stick at once: it slides over on the saddle, its chest goes out past its hips, the
knee inside the curve comes out, and its eyes stay level. The bike comes over after it, as the curve
begins, and stays up to 49 degrees over while it lasts. At the end of the curve the robot is up first. In
a race the bike leans as the race says, and your robot goes before it in the same way.

Quick from side to side, asked 2026-12-30: "What matters for me is that the fast turns go a bit faster … if you want to
tilt more to the right, to the left, you can more quickly do that for most of the bikes." Each bike has a `flick`, how
quickly it goes over and into a turn: the Nomad, Bobber and Racer most, the Chopper and Bagger least, as heavy
bikes do. All of them are quicker than they were, everywhere they are ridden, and a hard turn at speed is tighter and costs less.

## The ride

Asked 2026-12-30: "when I ride around the world on a motorbike, I need to find ways to make it more satisfying,
more playful. Right now sometimes the slope goes up and down, but the bike still goes straight forward as if it was flat."

- The dunes, rocks and towns of the lizard ride (`drive-lizard.md`), without its fights; in free roam, all of Mars.
- **It goes with the ground.** Its cushion rises and drops with the slope, so at full pace it stays on the sand
  down the far side of a dune. The bike lies along the ground, nose and sides. The camera goes with it: low behind you
  on the way up, over your shoulder on the way down, a little late, and tipped with the hillside.
- **Hills count.** Slower up, faster down, and more so the steeper. No wall of rock throws it into the sky.
- **Crests are jumps.** At its usual pace it comes down soon after a crest; on the boost, or leaping as the ground rises,
  it flies far.
- **Turn over in the air**: press Leap again. A backflip, or a barrel roll to the side you steer to; it takes 0.7 s, and a
  long flight has room for several.
- **Landings.** Bring a turn home, or come down softly from 0.75 s in the air or more, and the boost is ready again at
  once, with a push of speed; a line says so for two seconds. Down in the middle of a turn costs two fifths of the speed.
  Nobody falls off.
- The bikers' race of the story (`drive-story-rebels.md`) is ridden by these same rules. The Mars Rally and the
  Canyon Race have rules of their own and are unchanged.
- A thin light stands over each town. The top of the page says how far the nearest one is and which way;
  there, a button takes you in.
- Touch: left thumb steers and gives gas; Boost and Leap on the right. Keys: `drive-keys.md`.
- Left alone for five seconds, the camera goes slowly round it.

### What it leaves in the sand

Its jets blow a double furrow into the sand, with sand heaped up on both sides, deeper the harder they burn. It stays 75
seconds and ends where the bike flies or comes onto rock (`components/ride/ruts.ts`). From close by the sand has wind
ripples and grains (`components/ride/sand-close.ts`).

## Choose your ride

- `/hover-bike` opens in the garage. "Change bike" goes back there, and the ride waits where you left it.
- Small buttons at the top go to the lizard, the bicycle and the spaceship, and those rides lead here.

## The garage

One bike at a time, as large as the screen allows, your robot on it (2026-12-28: "One bike at a time large
view"; before it: "improve the menu on the bikes … So that it's clear and easy to use").

- A big arrow on each side, or the arrow keys, brings the bike before or after, round and round. A new one comes down
  from above onto its cushion, its jets burning.
- Under it one low bar: its name, what it is best at in a word or three, five bars to compare it by (speed, start,
  boost, turning, leap; a very low screen leaves them out), "Paint and parts", and one big button to go. The bike
  always floats clear of that bar. On a phone the arrows stand beside the name.
- "Paint and parts" takes out the robot builder's own machine (`drive-robot-builder.md`) for the bike you see, with
  the four areas below side by side; "Done" puts it away again.
- **Paint**: a main and a second paint, each as it came, from the robot's twelve pots, or mixed by hand;
  and the finish: as it came, old and chipped, fresh paint, or old chrome.
- **Parts**: the rear reactor first, its light, the exhausts, the front rocket (on the Speeder its nose), the Chopper's front bars
  and, on the road bikes, the tank and the tail. Each has its picture,
  and the bike turns to show you the end you work on.
- **Lights**: their colour and shape.
- **Place**: the four places of the robot builder.
- Drag to turn it: they lean into the turn. Over the paint, parts and lights, "Surprise me" picks them all by chance and "Reset bike"
  puts the bike back as it came.
- One big button takes you off on it: "Ride", "Ride on" when you came from a ride, "Race" in the rally.

The bike you chose and the paint, lights and parts of each bike are kept on this device (`ride.bike`, `ride.bike.paint`). They
are looks, like the sound setting, so they are device-local on purpose. If bikes get parts you earn, they
belong in the account.

## Waiting

The garage opens behind the red atom ("Rolling out your bike"), and so do the dunes when you first ride out
("Warming up the jets"): `drive-waiting.md`.

## In the Mars Rally

The race begins with a choice: your spaceship, or a hover bike, which opens the garage. The race's own rules
drive whichever you take, so down the straights no ride is faster than another there. In the turns a bike is: it goes
over from side to side quicker than the ship, its way follows its nose sooner, and a hard turn costs it less speed
(`raceHandling` in `bikes.ts`, and the `handling` of a race). The camera sits lower and closer behind a
bike. "Race again" keeps your ride.

## Later (his words, not built)

The rest of "some modifications for each kind of bike to pimp it, and add them to the drive, to the races. We can do
motorbike races as well."

## Not checked

A real phone, and its frame rate.
