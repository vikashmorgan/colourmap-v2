# The riders of the bike races

Asked 2026-12-29 by Vikash: "Then for the race, we need other characters. One of them is a lizard for the
bike racers", and a few minutes later: "And choose ur racer option".

## The six

Asked 2026-12-30 by Vikash: "We need to define the main racers in the bike races", "specific racers that we
meet throughout the game". They are the ones you race against in the canyon, and you can be any of them. Each
has a machine of their own that nobody else has; the garage does not show it. The names are proposals.

- **The Comrade** ("one is a communist robot with a star on his bike … one of the bigger bikes"): an ochre
  robot with one round eye, an officer's cap and a long open army coat, its tails blown back. On the big Racer
  in army green, a red star of old paint on each flank. The star lies on the flat of the flank, its five points
  equally long ("the higher point was reclining too much").
- **Captain Hask** ("a dude with a crest and the fur jacket, that big boss"), from `drive-pirates.md`, on the
  Bagger in black and gold.
- **Hound** ("One racer must be a biker"), of the Dust Riders, on a bigger Chopper: nothing behind his back,
  "so we can really see his jacket", a much bigger rocket on a shorter fork, and four horns of metal that rise
  behind and smoke. He has "a biker mustache", of steel rods because hair is not for robots, and his crest is
  "a rusted cogwheel".
- **Number Nine** ("one is a mafia guy"): "a red speed ride. Not motorbike. Kind of Ferrari vibes": a low red
  racer without wheels, our own drawing with nobody's badge. He wears "a racer suit and helmet with number 9 on
  it in a circle": black overalls that keep his pinstripe, his collar and tie, an old open helmet.
- **Fathom** ("Make this guy a miner with miner helmet"), on the Nomad with two drills, two pickaxes behind
  him, iron hands shut round the bars.
- **Velvet**, the alien guitarist (`drive-band.md`): "Give him robe de chambre alien violette to red. Délavée.
  Avec lunettes de soudeur quand il ride la course." His hands have four fingers. "Bike same purple colour with a
  few fins and warm yellow dot lights": the Wanderer without its rolls.
  He has the guitarist's face of 2026-12-31: yellow eyes behind the goggles, the drooping moustache, and in
  a race a scowl with half a smile.

## The others

You can also be these.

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

## Its hat

Asked 2026-12-29: "diff hats for croc show me". Of eight he chose one: "the Siberian one works really well for the
crocodile. The others for the robots." So the lizard always wears the long-haired Siberian hat, its flaps down,
behind the goggles. Its top is bare dark leather, sewn in four, because in a race you see it from behind and all
fur looked like hair there; the others are in the robot builder (`drive-robot-builder.md`).

## Choose your racer

- Asked 2027-01-02: "ability to choose from main racers with their ship. Or to combine our robot to colour of the ship
  or to do random racer." Both Mars races ask one question first, with a picture each: your spaceship, your robot, a
  main racer, or a random racer. The last three then show who it is on their ride. From there "Race"
  goes straight to the grid on what you see, and "Change bike" goes to the garage with that racer on the bike. So it takes no
  more presses to race than before.
- One racer at a time, as large as the screen allows, on their own bike, as in the garage: an arrow on each
  side or the arrow keys, their name and a few words below, and a drag turns them.
- A main racer comes back as the one you were last; the first time it is the Comrade. The arrows still bring everybody.
- "Random racer" draws anybody but your robot and the one you look at, on the ride that is theirs; press it again for
  another.
- Your robot, on the bike you chose last, has "In your ship's colours" there instead: the robot and its bike take the
  paint, the finish and the light of your ship (`drive-robot-builder.md`, "Match ship"). It is your robot everywhere,
  not only in the race. Press again and both are as they were, as long as you are on that screen.
- Their bike wears the paint they came with until you paint it yourself. Another bike wears your paint. A
  machine of their own is never painted: in the garage they sit on an ordinary bike.
- They are looks: nobody is faster than another. Your cape and what you carry stay with your own robot.
- Who you were last is kept on this device (`ride.racer`), like the bike: a look, device-local on purpose.
- "Race again" keeps your racer and your bike.

## Rules

- Under 150,000 triangles each on a phone (`fine` off), without the bike.
- The lizard has the same joints as everybody who rides, so it can sit on every bike.

## How it is made

`lib/art/racers.ts` has the names, bikes and paint, `components/riders/cast.ts` the bodies and
`components/riders/machines` what the main racers ride. The lizard is a third
kind of `ScaleMan` (`components/blade/scale-man.ts`) that follows the riders' joints; its leather is cut from its own muscles
(`components/riders/hide.ts`).

## Racing against you

The six race in the canyon, five at a time: whoever you race as is not there a second time, and the last of
the list stands in. With you there are always six on the grid, and you start last. They took the places of
Number Seven, Marrow, Latch, Skink and Ram on 2026-12-30. Skink, Buzzard and Ram are only for you to be. The Mars
Rally keeps its three cars.

## Not checked

A real phone.
