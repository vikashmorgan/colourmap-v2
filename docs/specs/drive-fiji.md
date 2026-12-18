# Drive: Fiji, the next world (working name)

Asked 2026-12-05. Name ideas so far: Space Fiji, Crypto Fiji, "or something along those lines".
The name stays open until the world has a face; the id in code is `fiji`.

The brief, in the user's words where it matters: a "Caribbean / Maldives / Costa Rica paradise",
"soft, dusty Costa Rican sunset", "the main goal is to make it aesthetic and pleasant". Roads stay
smooth but get "more playful and more tricky, so you can actually crash, explode and run into
different elements". One big map, zone by zone.

This spec holds the whole world. It ships in pieces (below), each one playable on its own.

## Feel

- **A surf track / pump track**: flowing waves in the road, big jumps, jumps over lava.
- **Strong tilt is essential.** Banking and leaning feel big: banks up to the Coast Road's steepest
  and past them on the big bends, the car's lean allowed further than elsewhere (this world's
  `Handling.lean`), the camera rolling with it more.
- **Runoff on the big bends**: the road widens on the outside into a smooth apron. Stay on the
  road, or swing out onto the apron for a deeper tilt and a bigger swoosh. The apron is road (it
  holds you), banked steeper than the lane, so taking it is a choice of line, never a penalty.
- **Height changes**: sometimes high over the water, sometimes right on it, so the water moves
  round you (wash and spray off the wheels, the road's edge awash).
- **You always know it is a road**, even glass: edge lines that glow, a faint tint and caustics in
  the glass, the joints between panels passing underneath, the car's shadow on it and on the water.
- **Crashes belong**: the moves (drive-game.md, "Moves") and the blast work here as everywhere.
  Fiji adds things to run into: stone pillars in the shallows, coral heads beside the glass road,
  lava rocks in the cavern, all placed by the obstacle fairness rules (drive-game.md, "Slope
  design"), and walls where a shove pays (the aquarium tunnel's glass, the cavern's rock).

## The map, zone by zone

1. **The start line**: one of a kind, with fires that explode and that the player can play with
   (drive through a fire pot to set it off; the gantry's flames answer the throttle on the grid).
2. **Above the ocean**: clear Caribbean water with corals visible underneath. A long glass road
   hopping between small islands, palms and white sand; you almost fly over the water, your shadow
   on it. Flying fish follow the car; fish jump over the road.
3. **Aquarium tunnels**: the road dives under the water into glass tunnels. Fish, corals and sharks
   swim round you. Reuses the underwater world already built (the Golden Track's ocean, Chinatown's
   Atlantis and the Kraken) so it all reads as one sea.
4. **Atlantis**: domes and Atlantis structures left and right. Reuses the existing Atlantis pieces.
5. **Beach and jungle**: the road comes up onto the beach, jungle beside the track.
6. **The volcano**: it erupts (smoke column, lava bombs arcing over the road, glowing flows).
7. **The lava cavern**: lava running through parts of it. The track spirals round the volcano's
   central column of fire as it shoots upward. Big jumps over lava.

## Psychedelic mode

Set off by passing through a special ring or touching a certain object. The whole world turns
psychedelic and warped: liquid echoes, reverberations, mirror effects. A post pass (like the Neon
District's mood rings, lib/art/night-course.ts MOODS) that ripples, mirrors and trails the picture
for a set time, then eases back. Never flashes (the mellow rule: colours lean slowly).

## Signature moments

- The exploding start-line fires you can play with.
- Fish jumping over you; flying fish following the car.
- Other small touches that make the world alive: birds lifting off the islands as you pass, a
  turtle under the glass, rays gliding below, spray when the road skims the water, fireflies in
  the jungle at dusk.

## Light

Soft, dusty Costa Rican sunset by default. Fiji is the first world built for the day–night cycle
(docs/specs/drive-roadmap.md, lane 5: "Time of day"): the sun moving faster than life so a lap
shows the whole cycle, sunset to night (bioluminescent water, lit glass road, the volcano's glow)
to dawn.

## Build order

Each step is a PR with its lap test and a look in the browser.

1. **The road** (M), done 2026-12-05: the track as JSON (lib/art/tracks/fiji.json), 9 km a lap:
   long swooshes banked up to 0.6 rad, pump bumps, four jumps over the water (1500, 3200, 5600,
   7700 m), a dive and climb out (4300 m). Runoff aprons: the road widens by up to 7 m on the
   tight bends (`apron` in the track data; `def.lane` keeps the main road's width for the lines and
   the racers), the barriers stand just past them. The road runs from just over the sea
   (`FIJI_SEA`, -29 m) to over forty metres above it. The look (glass since 2026-12-05: "glass … but still visible, so not complete transparent"): tinted aqua glass, 70% opaque, the sea and its coral showing through, a bright streak of sun on it, one clear sheet with no seams across it (2026-12-06: "no horizontal lines on the glass roads"), its underside glass too; pale, sand glass on
   the aprons, glowing edge lines and dashes, glass rails with a lit top rail, the deck's thick
   edge; no pillars, it floats over the sea (2026-12-05: "no need for pillars below";
   components/drive/fiji-view.ts). A dusty sunset sky, island
   silhouettes, a sea with coral shallows and sun glitter (the backdrop shader, WORLD 7), a peach
   haze. In the "In development" tier of the ring. Rivals and the moves work on it from day one. The rivals race calmer here (2026-12-06: "make spaceships slower in fiji"): throttle and catch-up pull at 72 %, boost only when far behind (lib/art/rivals.ts CALM).
   The spiral round the fire column moved to step 5. Lap test: lib/art/fiji.test.ts.
2. **Above the ocean** (M), done 2026-12-05: islands with palms out on the sea (lib/art/fiji-islands.ts):
   one may stand in each 420 m, either side, 50 to 420 m out, 16 to 75 m across; a wet beach, sand,
   a green hill, 2 to 11 palms with drooping fronds, a pale lagoon fading into the sea. None ever
   stands within 24 m of the deck anywhere along the road (dropped, not moved). They stay 900 m
   behind you, since out to the side they're still in view. The road's shadow lies on the water
   and the car's too, cast away from the low sun, longer the higher (1.2 m per m, at most 40 m).
   The glass road, its edges and the clear water with coral came with step 1.
3. **Aquarium tunnel and Atlantis** (M), done 2026-12-05: past the third jump the road sinks under
   the sea (a -30 m, 650 m bump at 6380 m): under it from 5.9 to 6.6 km, up to 17 m down. A glass
   tube over it (9 m high, ribs lit every 12 m) from where its roof is 3 m out of the water; the
   surface over the sunken road tints it from above. Under the water (lib/art/fiji-sea.ts,
   components/drive/fiji-sea-view.ts): blue all round, the rippling surface bright in Snell's
   window, the sand floor 34 m down with coral and caustics, slanting light, a dense blue-green
   haze. Six schools of fish in tropical colours and two pairs of sharks circle round the tube;
   six glass domes of Atlantis on the floor, lit ribs, towers with warm lights inside. All kept
   clear of the deck, checked lap by lap (the road's bends don't repeat). Shown only while the
   camera is under the surface. Not reused after all: the City's Atlantis (lib/atlantis.ts) is
   line-drawing geometry for its own view and Chinatown's sharks breach a lake; Fiji draws its own.
4. **Beach, jungle and the volcano** (M), done 2026-12-05: out of the tunnel the road comes up a
   beach onto a jungle island (6.48 to 7.66 km, lib/art/fiji-volcano.ts ISLAND): its ground just
   under the road's edges and under the glass, falling away 40 m plus three times its height to
   white sand, wet sand and the sea; palms and broadleaf trees on it. The 7.7 km jump leaves the
   island's end. Then the volcano (components/drive/fiji-volcano-view.ts): a hollow cone 240 m
   round at the sea, 70 m at the crater 180 m up, jungle low, rock, then ash, the rim aglow;
   openings in its wall where the road runs in and out (no cone within 26 m of the road, up to
   18 m over it). It erupts: smoke rising and drifting out of the crater, fourteen lava bombs on
   slow arcs (7 m/s² pull) out to 150 to 520 m, five glowing flows down the flanks. Inside, the
   road spirals round its middle: a new track feature, `spiral` (lib/art/track-data.ts: one
   steady bend through `turns` over `length`, eased over 80 m, the waves stilled), here 0.8 turns
   over 760 m (radius 135 m) from 8.08 km, climbing 16 m round it. The cone stands round the
   spiral's middle, drawn from the island on and just past the start line.
5. **The lava cavern** (M), done 2026-12-05: inside the cone the wall is cave (dark basalt,
   lit red low down); the floor is a lake of molten lava (a shader: bright orange under a slowly
   drifting crust, its cracks aglow), lava falls pour down the inner wall, and a column of fire
   24 m round rises from the lake through the spiral's middle to 110 m over the crater. Its
   orange light (one point light, always in the scene, its strength easing with distance) lights
   the glass road round it; inside, a smoky red haze takes over the fog and the sun dims by three
   quarters (CAVERN in components/drive/fiji-volcano-view.ts). A lava pool lies under the 7.7 km
   jump.
6. **Start line, fish and life** (S each), done 2026-12-05 (lib/art/fiji-life.ts,
   components/drive/fiji-life-view.ts; all look, nothing blocks the road): fire pots stand along
   both edges every 40 m from 40 to 440 m, alternating, 2.2 m in from the rail. Come at one in
   its lane (from 55 m out, under a second at speed) and it bursts: a ball of fire you drive
   into, yellow at the heart, orange, then dark smoke (normal blending: over the bright sunset an
   additive fire summed to white). A spent pot smoulders. Two pots by the gantry flare with the
   throttle on the grid. Flying fish (nine) keep pace beside the car over the open sea, out
   beyond the road, gliding low and diving back in. Schools leap over the road where it runs low
   (20 m or less over the sea: 1.25, 1.65, 1.8, 1.95, 3.5, 3.7 and 5.76 km), side to side on a
   high arc clear of the deck. White birds, bigger than life so they read, circle the small
   islands near the road and lift and scatter as the car comes within 170 m.
7. **Psychedelic mode** (S), done 2026-12-05: two rings of rainbow light, 7.5 m round, stand
   over the road on its low stretches (1.7 and 3.6 km, lib/art/fiji-trip.ts RINGS). Through one
   (within 6.5 m of the middle) and the trip runs 16 s: it comes on over 2.5 s and eases off over
   4.5 s, never more than 0.02 a frame (the mellow rule). The pass (components/drive/trip-pass.ts,
   before the bloom) ripples the picture like liquid, blends in its mirror image as a ghost (a
   blend: a max() whitened everything), echoes it outward from the middle in three fading,
   hue-turned copies, turns its hues slowly (0.04 turns a second, more toward the edges) and lifts
   the colour back out of the echoes' milk.
8. **Obstacles** (S), done 2026-12-05: twelve rows in lib/art/tracks/fiji.json, every lap, all
   through the fairness checks (seen coming, clear of jumps' take-offs and landings, always a
   way through; four rows moved off a landing or out from behind a crest). Tall stone pillars
   (6 m) in the shallows past the first jump (1.73 to 1.95 km), low wide coral heads past the
   second (3.48 to 3.69 km), lava rocks on the spiral round the fire (8.22 to 8.68 km); none in
   the way through a ring of the trip. They keep the game's danger bands; their cores wear their
   place (lib/art/fiji-obstacles.ts: sandstone, coral pink, dark basalt), through a skin the
   obstacles view now takes from any world.
9. **The long lap** (M), done 2026-12-06 (asked: "make underwater tunnels much longer, an earthly
   road for when you are on the island, and 3 tours of the inner volcano"; "some parts of the road
   made of sand, some parts of earth, with a jungle part … and a longer segment for racing on
   land"). The lap is now 14.76 km (a whole number of 120 m chunks).
   - The tunnel: four -42 m bumps from 6.38 km, the road's waves stilled from 5.78 to 8.6 km
     (`rise.still`, a new track-data field), so the road runs under the water for about 2.5 km
     (6.0 to 8.5 km) on a flat floor 13 m down, deepest about 20 m where it dives in. Twice the
     domes and schools, two more shark pairs. The deep stretch (DEEP) runs 5.7 to 8.75 km.
   - The island: 8.43 to 10.93 km. Its road is ground, not glass (lib/art/fiji-land.ts): sand
     out of the water (8.64 km), packed earth (8.88), the jungle's darker earth (9.48 to 10.44),
     sand again to the lava jump, now at 10.97 km; ruts where the wheels run, each surface blending
     into the next. A land chunk is drawn solid, without the glowing lane lines.
     **The fire barrier** (2026-12-18: "more fires on the side or make the barrier a fire barrier on
     the island"): on a land chunk the glass rails give way to a low scorched stone kerb each side
     (0.45 m, components/drive/fiji-view.ts `KERB`), and a hedge of flame burns all along it, a
     burner every 3 m, about 3.6 m high, always alight and standing up higher as you pass
     (track-view.ts `FIRE_WALL`, `islandFire`).
   - The volcano: the spiral is a helix, three turns over 2,625 m (radius 135 m) from 11.35 km,
     climbing 54 m steadily round them (`climb`, with the waves stilled), so each loop runs at
     least 15 m over the last, then back down over 700 m (`descent`). The cone is bigger to hold
     it: 330 m round at the sea, 90 m at the crater, 240 m high. The lava pool lies under the
     jump (11.04 km); the lava rocks moved with the spiral (11.49 to 11.95 km).
10. **The deep** (M), done 2026-12-06 (asked: "the underwater part make it go deeper, all the way
   to deeper parts of the ocean where it gets darker and there are underwater jellyfish or animals
   made of phosphorescent light in the darkness"; "fish that jump in circles above you when you are
   in the blue track").
   - A trench mid-tunnel (lib/art/fiji-sea.ts `TRENCH`): one more bump, -55 m at 7.355 km, 820 m
     either side, so the road plunges to about 68 m under the surface, no grade over 14 %. The sea
     floor drops 1.3 times as far there (`floorAt`); the domes sit on it.
   - It goes dark (`darkAt`, from 22 m down, all but black by 62 m): the fog thickens to near-black
     blue, sun and sky light all but go, and the backdrop (lib/art/drive-shaders.ts, `uDeep`, with
     the floor under the camera as `uFloorY`) fades to the same; only the tube's ribs, your lights
     and the creatures glow.
   - Creatures of light (`glowsFor`, drawn in components/drive/fiji-sea-view.ts): jellyfish with a
     pulsing bell, a bright heart and trailing threads; strings of light beads; lone sparks. Cyan,
     violet, pink, green; beside the tube and over its roof, more the deeper it goes; additive and
     unfogged, so they shine through the dark.
   - Leaping fish at twelve places where the glass road runs low (was seven).
11. **Planned, not built** (2026-12-06: "a second alternative track on the water in the same world
   … with portals or pyres or light showing the way … not visible in the first normal racing mode,
   only later when you unlock it"): a second Fiji route, on the open water, branching off the glass
   road after the first jump (about 1.3 km) and rejoining before the tunnel (about 5.6 km), swinging
   wide round the outer islands: no deck, its way marked by floating fire portals every 300 m and
   lines of pyres and buoy lights between them. Hidden (nothing drawn, no branch) until unlocked;
   the unlock and how it is raced (a water-skimming ship, a time trial) to be decided.
12. **Jellyfish, rings of fire, old film** (M), done 2026-12-06 (asked: "psychedelic effect only if
   you hit a jellyfish … flying a bit above so you can hit straight into them; another electrocutes
   you and slows you down"; "psych effects a bit more desaturated"; "psychedelic mode makes all
   sounds deeper"; "the rainbow circles, make them circles of fire"; "circles that get you into
   sepia, black and white, with darker edges"; "keep the sunset beautiful in psychedelic mode,
   just more exaggerated").
   - Nine jellyfish on the glass road each lap (lib/art/fiji-jelly.ts), 1.8 m over the deck at three
     places across: pink ones start the trip (now the only way in), electric blue ones crackle with
     bolts and, hit, take 38 % of your speed at once and drag you while the shock dies (1.4 s, a
     blue flash at the screen's edges). A hit jellyfish is gone for the lap.
   - The trip's look (components/drive/trip-pass.ts): hues sway a little instead of turning round,
     16 % less colour, and the sunset exaggerated (shadows to violet, lights to hot orange-pink).
     Every sound goes deeper with it: the engine's pitch down 35 %, engine and wind darker
     (lib/audio/drive-sound-map.ts `deeper`).
   - The two rainbow rings are rings of fire (flames licking round, a flickering halo); through one,
     a surge.
   - Two old-film rings (2.85 and 4.75 km): a strip of sepia film with sprocket holes; through one,
     14 s of sepia with dark photograph edges (the vintage pass).

### 13. The lava road and catching fire (2026-12-06)

"Make the tracks lava in the volcano"; "when you drive on lava you get on fire after a certain point,
and it stays for 20 seconds … like your ship is in a ball of fire". From the spiral's start round the
fire to the foot of its way down (lap 11 280–14 640 m) the road is a black-red crust split by molten
cracks that crawl and pulse (no lane lines). Three seconds on it (not in the air) and the ship catches
fire: a ball of flame and smoke round it for 20 s, dying over the last 3; leave the lava sooner and
the heat drains off. Graphical only for now. Rules in lib/art/fiji-lava.ts.

### 14. Three glass roads and a truer dirt road (2026-12-06)

"Improve the dirt road esthetic and the blue track's; three different versions of the blue track, one
more futuristic with light trails on the side … different designs in different blue segments."

- **Lagoon** (the start, the tunnel, the last stretch home): the pale aqua glass as before.
- **Neon** (lap 1.8–3.96 km, and 10.92–11.28 km before the volcano): dense deep-indigo glass, cyan edge
  lines, magenta dashes, and light trails, comets of cyan down both sides and pink beside the lane,
  racing ahead at 70 m/s.
- **Pearl** (3.96–5.64 km): milky mother-of-pearl glass washed with drifting pink, aqua and lilac
  bands, gold edge lines.
- **Dirt**: the island's sand, earth and jungle earth get fine grain, scattered pebbles lit on top,
  wind ripples and damp darker patches, lit by the sun.

Where each design runs: lib/art/fiji-glass.ts.
