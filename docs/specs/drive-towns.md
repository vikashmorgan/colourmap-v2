# Drive: the Rebel town and the Pirate town

Routes: `/rebel-town`, `/pirate-town`. Rules: `lib/art/faction-towns.ts` (where, what),
`lib/art/town-walk.ts` (walking), `lib/art/town-dunes.ts`,
`lib/art/town-people.ts`, `lib/art/rebel-plan.ts` (the Rebels' rings), `lib/art/rebel-decks.ts` (what you
walk on there that is not sand), `lib/art/monks.ts` (where the monks sit), `lib/art/fortune.ts` (the fortune teller). Buildings: `components/space/town-kit.ts`,
`components/space/plane-parts.ts`, `components/space/plane-houses.ts`,
`components/space/rebel-town.ts`, `rebel-ship.ts`, `town-walls.ts`, `town-lights.ts`, `town-liquid.ts`,
`town-wires.ts`, `pirate-town.ts` beside it. Scene: `components/town/scene.ts`,
`components/town/folk.ts`, `neon-folk.ts`, `folk-out.ts`, `monks-out.ts`, `teller-out.ts`. Panel: `components/TownWalk.tsx`.

## Why

Asked 2026-12-26: "I think what we need is a cool like rebel town and a cool pirate town. And they all
both need their atmosphere"; "maybe the pirate town can be next to one of those lakes and have some a
bit of a shipyard. Of ships. Made from old ships"; "a diagonal like crashed spaceship in the … rebel
town … and that's a building … something that gives the town its dynamic and its nature and its whole
aesthetic. And feeling"; on the pirates: "they don't look like Disney cartoon pirates. More like badass
space robot pirates"; on cloth: "smart use of fabrics, maybe red, dark red burgundy fabrics, a bit
desaturated by the sand"; on the market: "those cloth on the roofs. And or like tôle … this feeling of
old survival shelter vibes". And over all of it: "places that have been transformed by time into
something they weren't meant to be".

The mood is a wasteland at evening. Every name, building and figure is our own.

## What it is

Two places you walk through on foot, each **its own place**: only one is ever in memory, and none of
Mars is loaded with it. You are the robot you built (the yellow robot until then) in
third person (one button swaps to the detective or Lantern), walking as in the mothership
(`drive-mothership.md`). A header names the town and the part of it you stand in, and leads to the
other town or to Space. In the Rebel town "Build a robot" leads to the robot builder
(`drive-robot-builder.md`). The towns have no fights and no missions yet.

### The Rebel town

What is left of an old ship, and the people who stayed. Rust red, chrome and warm orange lamps under a
plum evening sky.

- **Round** (asked 2026-12-27: "the coherence of the town from above … the whole town … a bit concentric so
  that it creates a space around the center divided in two"): everything stands in rings round one middle
  (`rebel-plan.ts`). A tall **wing on end** is the monument in the middle and parts a round **square** in
  two half moons of hull plates; lines of small flags run from it to the edge. Two rings of houses look at
  it, with a lane between them. The two halves of the ship close the ring in the east and the south.
- **The wall** (asked: "a bit of like a fortress feeling … protected on the sides by like walls and
  fortresses and defenses"): the last ring, hull plates 10 m high with teeth on top, and towers made of
  engines, a gun or a searchlight on each. **The gate** is two great engines under a wing with the Rebels'
  sign, a tail fin before each. The **street** runs from it to the square, past a bar you can walk into.
- **Buried** (asked: "a little bit buried in sand"): sand lies up against the outside of the wall, and in
  hills under two **domes** that fell off a station. They lie tilted, half sunk and a level higher than the
  town, one on the wall and one by the bow. You can walk up the sand to them.
- **Made of planes** (asked 2026-12-27: "make the town even more like plane pieces, hangar … wings on the
  roofs or like fins … the réacteurs d'avion … So less square shacks … maybe one or two, but more of that
  unique design"): round hangars with a tail fin or a whole wing on the roof, jet engines lying in the sand
  with somebody living behind the fan, engines stood on end as round towers, low round houses with a wing
  for a roof and an engine still hanging under it, and one small plane parked for good along the street. One
  square shack is left on the square, and one behind the street.
- **The ship** (asked 2026-12-27: "like a mothership … with domes above it … the whole cockpit in front,
  like an Antonov cockpit … des gros hublots ronds d'avion … the back of the ship can be on the other side
  of town … one big wing vertical, as some kind of a monument"), broken in three.
  - **The bow** ends the street: a round nose with a wide lit cockpit, great round windows and domes on its
    back. A round hold runs in through the nose; that is the **hall**, with galleries down both sides and
    the **control room** at its end, whose old screen still shows the pulse.
  - **The stern** is the **arena** (asked: "an arena avec des gradins sur les deux côtés, and the view of the
    distance after it"): open to the square, eleven rows of seats up both sides, a round floor to fight on,
    and torn open again under the tail, where you see the desert and can walk out into it. Its bare ribs are
    broken off at the top ("so we understand they're just broken structures"). One wing snapped past its
    engine; the other lies in the sand, and stairs lead up it, in through a door and down over the seats.
  - **The third piece** is the wing in the square.
- **Tubes, dishes, satellites, cables, stairs** (asked: "elements that add cyberpunk vibe … staircases, maybe
  1 or 2 to go behind"): two fat pipes bent round the lane with a ring of light at every joint, two stairs
  over them, dishes on the roofs, one satellite on a mast and one caught in the cables over the market, and
  long lines from the tall wing like a ship's rigging.
- **The red liquid** (asked: "glass tubes that carried the liquid … pumps that pump the liquid, that give it a
  bit of movement. With the wind metallic tower wheel"): a ring of glass over the lane with the red of the
  jungle's tubes going by in it. Two wind wheels turn; each drives a rod that works a pump between two
  glass tanks.
- **Lamps** (asked: "I just don't like the yellow dots … a proper lamp … like a chandelier"; "a proper
  atmosphere of dust and lights, atmosphere of mystery"): no strings of bulbs. A **chandelier** made of an
  engine's rings hangs where you look: in the hold, in the arena, under the gate and once over the street,
  with dust standing in its light.
- **Tents** (asked: "those tissue … generally maybe beige, maybe brown"): cloth stretched over the ways
  between the houses, over the lane and over part of the square, in beige and brown.
- **Calm** (asked 2026-12-27: "less noise … more red or more chrome"): worn steel and one red, and hardly
  a sheet is out of place. The round hangars stay as they are ("I love the
  hangar").
- **Flags** in one red only ("the flags above need to be only one color"), small, close together on one
  line that zigzags down the street from mast to mast, as on a mountain pass, and out over the square.
- **Things to do** (asked 2026-12-27: "warming their hands by a fire, or brewing a stew, or … working on a
  pipe that has like smoke on it with something going up and down"): two bowls of fire low enough to warm
  your hands at, a stew pot over a fire at the end of the street, and two steaming pumps, each with a valve
  and a rod that goes up and down: one by the workshop, one in the ship's hall. `REBEL_DEEDS` says who
  stands where, which way they face and what they do there.
- **Dead Air**, the electronics shop (asked 2026-12-27: "a shop with old TVs, like vintage old TVs, you know,
  lots of them. Like fans from broken airplanes. Cameras, camera heads, robot heads, robot arms … different
  shops with a specific soul … a bit of a saloon vibe with a pancarte outside"). The first shop with a soul
  of its own: everything in it was thrown away once, and still looks at you.
  - The middle of a big plane, its side cut open to the street; the piece cut out is its porch roof. Two red
    swinging doors stand open, and its name hangs over the street on a red board, over everybody's head.
  - A wall of old televisions, all of them a warm orange sepia (asked 2026-12-27: "all TVs being a warm
    orange, sepia color. And some of them show spaceships. Or Saturn"), each with a programme of its own. Every 24 s all of them show one eye
    together, which opens, looks about, blinks and closes.
  - At the end of the way in, the reactor of a spaceship (asked 2026-12-27: "more like a reactor from one of
    the spaceships with the orange rings. 1, 2, or 3 orange rings inside of it. Of neon rings, I mean"): a
    deep bell of dark steel with three rings of orange neon, which breathe one after the other.
  - Fans of jet engines that still turn, on the end wall. Film cameras that turn slowly after you once you are within 26 m.
  - Heads and arms of the robots of `drive-robot-heads.md`, on the counter and hung over it.
  - Dim, with one lamp (the plane's landing light), its light standing in the dust; the glow of the
    screens on the floor; sand blown into the corners. No strings of bulbs.
  - Moroccan carpets (`components/space/carpets.ts`; asked 2026-12-27: "the shops, ils ont des tapis. Un peu
    en mode marocain"): four on the floor, laid askew, and one hung by the reactor.
  - You can walk in as far as the reactor. What is on its shelves is drawn only within 70 m.
- **The bikers' bar**: a piece of the engine room between the arena and the wall, with a sign and bikes before
  it. You can go in (`drive-biker-bar.md`).
- **The market** between the square and the bow. Its floor is the ship's cargo hatch, lying where it fell;
  round it a broken ring of shelters roofed in tôle and beige and brown cloth. The square is kept clear for a duel:
  13 m of floor and 22 m round it with nothing taller than 0.8 m (`drive-blade.md`).

The Rebels are desert people (asked 2026-12-26: "a bit like desert people. But we have to make it like
differentiated from Dune … still wearing desert clothes … textiles"): layered, patched and striped cloth
in faded burgundy, ochre and old cream, and plain beige ponchos. Never black suits, nose tubes or long
beige robes.

### The lounge

Asked 2026-12-27: "very chill, like a Moroccan lounge where the robots are like laying down. And then the
lights is the most important thing … a proper atmosphere of dust and lights, atmosphere of mystery";
tissue stretched "between some parts or passages … maybe beige, maybe brown"; of the small lights: "I just
don't like the yellow dots … a proper lamp … like a chandelier"; of the dome: "a bit in diagonal … one
level higher. And half buried in sand".

- **From outside** (`components/space/robot-lounge.ts`): a round dome that fell off a station, with a band of
  windows and a second, smaller dome on top. It lies tilted, sand banked high against its low side. A short
  passage under a tent sail leads in. 18 m round its middle is its own.
- **Inside** a tent of beige and brown cloths hangs over a ring of eight horseshoe arches, with couches
  along the wall behind them, mattresses, poufs, a tea table and a water pipe round the middle.
- **The light is worked out, not placed** (`lib/art/lounge.ts`, `components/space/lounge-light.ts`). The low sun
  falls through the tent's tears; one pierced lamp under a crown of turbine blades throws stars on
  everything. Each beam ends where its light lies, and people and columns cut it. It falls on you too.
  Nothing else is lit but the water pipe and two embers in the dark. No strings of small lights.
- **Five robots lie down** (`lounge-robots.ts`), the painted ones of the town: on the back, on a side, asleep on
  a couch, leaning back, and one drawing on the water pipe. All wear trousers. On a phone, three.
- **Carpets** (`components/space/carpets.ts`) are one kit for every shop in town: five patterns, flat or hung,
  all in one drawing.
- The camera stays under the tent, the arches and the passage's roof, and never goes through them.
- Beyond 48 m nothing inside is drawn.

### The monks

Asked 2026-12-27, with a picture of a chrome robot in a monk's robe: "a robot like this somewhere with an
orange robe, meditating and praying. It doesn't need to have too much of a perfect face features";
"inside the cities or the rebel settlements"; "with like candles and lights around them, or orange neon
circles around them".

- **Four robots sit in the Rebel town**, two praying with their hands together, two at rest with their hands open in
  the lap: three together in the south, looking at the square, and one alone in the north, whom you find
  on your way round. Where, and in what: `lib/art/monks.ts`.
- **The robot** (`components/mothership/monk.ts`): worn dark chrome, a plain calm head with closed eyes, a small
  nose and a line for a mouth, one shoulder and arm bare, the frame hands of the Rebels. An orange robe
  (saffron, rust or amber) hangs from the other shoulder and lies over the crossed legs. No sign or
  letter on any of it.
- **Round them** (`components/space/prayer-lights.ts`): each sits on an iron plate in a ring of orange neon.
  Behind each place the mouth of an old engine stands on end in the sand with two more rings of neon in
  it. Wax candles stand about in loose heaps, each with its own flame. No strings of small lights.
- They breathe, and those who pray bow slowly every 16 s. They never look at you. You walk round them,
  and can stand right before them.
- Within 34 m the nearest three are drawn in full (two within 16 m on a phone), the others as small shapes.
- It is no temple: those are still put aside (Rules).

### The fortune teller

Asked 2026-12-29: "a woman bohemian gipsy with crystal ball reading ur future"; "she on one of the
villages".

- **Where**: a tent in a quiet corner of the Rebel town, between the lounge and the last house of the second
  ring, open toward the lane (`TELLER_TENT` in `lib/art/rebel-plan.ts`; change it and all of it moves). The
  sand under it is level.
- **She** (`components/teller/`) is human, a calm woman with long dark hair and one white lock, a wine red
  scarf, a flowered shawl with a fringe, gold hoops and rings. Her necklace is cogs and washers. A person
  with dignity and some humour, never a caricature, and nobody in the game calls her names.
- **The tent** is old sailcloth in gores round an antenna mast: wine, sand and umber, curtains tied back, small
  lenses hung in the opening, carpets, cushions, one lantern. The table has suns and moons embroidered on it,
  cards and candles. The glass was the eye of a great ship and still sits in its ring.
- **The light** is worked out only in the tent's own materials (`light.ts`): no lamp of the scene, so nobody
  else in town pays for it.
- **A reading**: she looks up when you come near. Before her table a button says "Read my future" (key E). The
  camera goes to your cushion, the smoke in the glass opens round a picture drawn in light, she says three
  short lines, and looks up at you for the last. About 19 s. "Get up", E, or walking off ends it at any time.
- **What she says** (`FORTUNES`): nine readings, two of them about the lost man with the horn. None comes back
  before four others were told. She never speaks of the player's real life.
- She is drawn within 60 m (38 m on a phone, where she is made more coarsely); her tent always is.

### The Pirate town

A breaker's yard on the shore of the green lake with the old pumps in it, far from the golden domes
(asked 2026-12-26: "too golden for pirates"), where stolen ships are cut up and black ones built from their
bones. Black iron, red lamps, smoke, pumps that never stop. No skulls, no eyepatches.

- **The gate** is a mask of black iron with two red eyes. The **street** runs from it between towers made
  of ships stood on end, past the tavern (a hull turned keel up, open to the street).
- **The pit**, a ring of torn plates under one great red ring.
- **The shipyard**: a ship on the slip, half skinned, under a gantry, with cranes, wrecks and three
  piers you can walk out on. The water stops you.

### The hidden outpost

Asked 2026-12-26: "it's like a pirate outpost … very desert vibey. And it's a small outpost in the rocks
hidden". It is the first place you reach on foot after the crash in story mode, and also opens on its own at
`/pirate-outpost`.

- **Hidden**: a crack between two unlike ridges in the northern dunes, broken rock in beds and blocks, not sand. It turns behind its mouth, so from the
  sand you see rock, a rag of cloth and a thread of smoke, and never the camp.
- **What it was**: a supply pod missed its landing and jammed between the walls over the back of the crack.
  Its parachute is the roof, its round hatches are the doors of the homes dug into the rock, its last tank
  is the well. People climb a ladder to live in the pod.
- **The fire**, in a great rusty bowl, is the light of the place: it falls on the cloth overhead, the rock and everybody round it.
- In the story (`drive-story.md`) two more are there: the keeper of the dead radio, and the detective.
- Small: about a dozen people, one trader. No red neon, no towers.

### Photography

Asked 2026-12-26: "everything has to be good photography, good composition when you see it. It's very
important". So a town is composed as you walk in it, not only in its pictures.

- **The first look**: you come in on the sand before the gate, seen from low and far behind through a long
  lens; after 2.6 s the camera glides to your shoulder. The Rebels' town is seen from high over the dunes
  first, so that its rings and both halves of the ship lie under you, and the camera comes down to you. The Pirates' iron mask stands
  black against the glow of furnaces. Walking or looking round cuts it short.
- **You stand a third into the picture**, never in front of what you walk toward.
- **One subject at the end of every line**: the tall wing and the bow at the end of the Rebels' street, the glowing hull on the slip
  at the end of the Pirates'.

### Rules

- You never walk through a wall. Walls are read off the buildings themselves, so a change of look
  never needs a second plan of what is solid. You slide along what you walk into.
- The camera comes closer where a wall is behind you.
- Each town's lamps share one beat of its own (`lib/art/town-beat.ts`, shared with every other
  place of that side): the Rebels' slow and uneven, the Pirates' fast and hard.
- **People** in the Pirate town and the outpost (asked 2026-12-27, of the simple figures that stood there:
  "Make them as clean robots as we have now, but with their own heads, like as it is now, but well made …
  the jackets have to be opened with un col haut. A bit 1800 Napoleon armies … robots with those middle
  light neon bar as eyes. And they look kind of badass with that kind of head shape"): four robots for each
  place (`components/town/neon-folk.ts`), black iron and dark red in the town, desert cloth at the outpost.
  Each has a six-sided helmet with blocks on top, one bar of orange-red neon for eyes (asked 2026-12-27: "a more orange-red line"; `drive-robot-heads.md`) and an
  officer's open coat with a high standing collar (`drive-mothership.md`). They stand and walk where the
  simple figures did. Among them, at most six robots of the arena (three at the outpost), the nearest two
  drawn. Nobody stands between you and the camera, in any town.
- **People in the Rebel town** (asked 2026-12-27: "they have actions, like they're smoking a cigar, or
  grabbing a drink, or like warming their hands by a fire, or brewing a stew, or like working on a pipe
  … a lot of the same cowboys, so we can decorate them with cool rebel robots"): eight robots with
  painted heads (numbers 23 to 34 of `drive-robot-heads.md`; never the two slanted slots, which
  Vikash took out of the game on 2026-12-27), each with a paint, clothes, stance and
  gait of their own (`components/town/folk.ts`). Among them live three blue aliens
  (`drive-blue-aliens.md`; asked 2026-12-30: "and some in the rebels town"): one with the tuft of a
  pineapple, one with a single eye and three antennas, one red with long roots (the first two on a phone).
  - The first of them do what there is to do (`REBEL_DEEDS`): a cigar, a drink, hands over the fire, a
    stew to stir, a spanner on a pipe, each with the thing in their hand
    (`components/mothership/rebel-deeds.ts`). They stand where the street sees their faces.
  - The rest talk in twos and threes, or walk the street in pairs, stop a while at each end, and turn
    about. Whoever is not at work looks at you when you come within 9 m.
  - In all three places, within 30 m the nearest five are drawn in full (two on a phone), those at work first; farther off the
    same person is a small shape of the same colours in the same pose (a printed shirt in the middling colour of its print)
    (`components/town/statue.ts`, `folk-out.ts`).
- **Memory**: a town gives back the page's copy of its shapes once the graphics card has them, and
  everything when you leave. It steps its sharpness down when frames come slowly, like the other games.
- A town is built a slice at a time under a line that says so, so the page never stands still.
- Not built: the sand spirits, their totems and temples (put aside by Vikash, 2026-12-26).
- **Dunes** stand all round each town (asked 2026-12-26: "we need dunes around them"), so it lies in a
  hollow and you see the whole of it from the first crest. The nearest ones you can climb. The lake's
  own high banks are trodden level where the shipyard stands.
- **Cloth** is the one kit of all the villages (`components/space/cloth.ts`) and moves in Mars's wind.
- **Fire** (asked 2026-12-26: "where needed, fire is always cool and always useful … from chimneys …
  the pulsing, the pumping, the pipelines"), only where somebody would light one. Rebels: bowls either side
  of the gate and at each way into the market, two on the street, one under the stew, four round the tall wing, a wide one out on the sand.
  Pirates: the chimneys, bowls high on poles round the pit, more at the gate and the tavern, and valves on the
  pipes that flare one after the other, from the pumps to the pit. All fires of a town are one drawing.
- **What fire looks like** (asked 2026-12-27: "really improve the fires … fires should be in more like rusty
  bowls"): it has a body you can walk round, and it tears into tongues as it climbs. Small bright embers
  fly off it. Asked again the same day with a picture of a burning car at night ("this is the kind of vibes I
  want for when I see fire, you know, like proper fires"): tall and wild, nearly white in its heart and orange
  only at its edge, in round billows with sharp creases, scraps of flame torn off its top, and thin smoke over
  it lit from below. It climbs at a steady pace however long you stay. Every fire that is not a chimney or a
  valve burns in an old bowl of rusty metal: out of round, its lip bent and eaten through, a riveted band,
  two rings to carry it by, three legs, black with soot inside, with coals and a few charred lengths in it.
  No stone rings and no barrels. One kit for every place on Mars: `fireBowl` (`components/space/town-kit.ts`)
  over `fires` (`components/space/mars-fire.ts`).
- **A wall of fire** (asked 2026-12-27: "one ring surrounded by fire, as an arena that's surrounded by fire"):
  `fireWall` (`components/space/fire-wall.ts`) burns the same gas along any line, open or closed into a ring,
  as high as asked at each place and with gaps where that is nothing. It can swell, run and rise. It is white
  only low down, so that blades stay the brightest thing before it, and it brings no lamp.
- **The pirates who have names** stand in the Pirate town (`PIRATE_SPOTS`): Hask before the tavern, Dray
  inside the gate, Tamber in the shipyard, two robot lizards on guard at the gate and one by the pit. They
  turn their heads to you when you come near, and are drawn only from 55 m on.
- **The Rebels' bare robots** stand in the Rebel town (`REBEL_SPOTS`; who wears what is `REBEL_CAST` in
  `components/mothership/rebel-cast.ts`): Uncle Jim (below) between two fires where the
  market opens on the desert; a captain before the bar and one, with a sand crest, by the fire barrel; a
  pilot by the workshop; a scout who walks to the gate and back. They stand on one leg with the other at
  rest, on the sand itself, and turn their heads to you. The nearest three are drawn, two on a phone. The
  sun is behind them, so the one you come near has a little lamplight on them. Nobody of the crowd stands
  in their spot.
- **Uncle Jim is the boss of the Rebel town** (asked 2026-12-31, with a picture of a robot he had made in the
  robot builder: "Make this dude Uncle Jim Boss of the rebel town"). He is that robot part for part, kept as
  the builder's own choices (`UNCLE_JIM` in `rebel-cast.ts`): soot brown paint, one glass eye, the crocodile
  hat, the long burgundy coat over a shield of a chest, sand trousers with leather knees, tall boots. He has
  the place of the leader with the red crest, who is gone. Within 8 m of him the header reads "Uncle Jim, boss
  of the town". He has nothing to say yet.
- **The Twins, Dusk and Dawn, guard the gate**, one on the left and one on the right, and you can talk to them
  (`drive-rebel-twins.md`).
- The way in from the dunes is the trail to the Rebel town (`drive-trails.md`).
- Next, once the look is settled: a light outline of each town on Mars with a way in.
