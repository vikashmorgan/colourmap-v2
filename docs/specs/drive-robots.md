# Drive robots and the character roster

The robots who will live in the Garage and, later, be the characters you play and fight in
Drive's walking mode. Choices are in `lib/art/robots.ts`; meshes are in
`components/drive/robots.ts`. Shown at the start of races (below).

## Why

2026-12-17, from a reference picture of a weathered robot: "something like this, kind of rusty
feeling. Then we can add like scarves or clothes around it. Kind of rusty or chrome … the eyes
should be like warm, kind of like fire color. Or just black glasses, chrome … Or just glass." They
are to play around the Garage, walk around the ship, and grow into the game.

The same day, the game's long-run shape: three modes. **RPG**: walk the cities and worlds (the
settings of each race) as a robot. **Star**: travel in your spaceship. **Race**: the races. And the
RPG is about fighting.

## The robots (V1)

Original designs. The reference gave only the feel (worn riveted plates, goggle eyes, cloth); no
robot copies its character.

Each robot mixes:

- **Head**: dome, box, lantern (one big eye), stove (stovepipe).
- **Finish**: rust, warm chrome, old chrome (tarnished), painted rust (chipped paint over rust).
- **Eyes**: fire (a burning iris under red glass, flickering), black glass, chrome (mirror ball
  with a pupil), clear glass (a brass iris and a warm filament seen through the lens).
- **Cloth**: scarf, long scarf, cape (poncho), hood with long open cloak, none. Cloth is woven,
  faded and stained, with a frayed hem.
- **Build**: slim (1.7 m), stocky (1.6 m, broad), small (1.05 m).
- **Crest** (on top of the head, any head): horns, antenna, twin antennas, spring coil, radar dish,
  fin, triple fins, plate comb, or none.
- **Locomotion**: two legs; one wheel (a spoked wheel in a fork with a mudguard; it turns when the
  robot moves and the body leans in); or hover (a drone: a reactor pod with fire underneath,
  floating just above the ground and bobbing; for now it moves like a walker; real flight later).
- **Arms**: two, or four (a second, smaller pair lower on the barrel, held forward).

2026-12-17, his words: "some of their legs are like a wheel … some have like 4 arms … a variety of
fins and antennas"; and "some that are like satellites … drones … that hover a bit above the ground
… they just visually have like a little reactor below."

The twelve (`ROBOTS`): Rusk, Lumen, Moth, Cinder, Hollow, Wick, Spindle and Tumble (one wheel),
Brute and Warden (four arms), Orbit and Beacon (hovering; Beacon also four arms). Together they use
every finish, kind of eye and locomotion.

### Look rules

- Warm only: rust, umber, ochre, gold, fire. No cold white-grey; chrome mirrors warm light.
- Riveted plates, copper hoses at the neck, a glowing chest gauge, a boiler on the back.
- Eyes are the face: big goggles that stand out from the head.

### Rig

Every robot is nested joints: hips → spine → neck → head; shoulder → elbow → hand;
hip → knee → foot. `update(t, walk)` poses them: walk 0 stands (slow breath, head turning),
1 walks (opposite arm and leg swing, knees bend forward only, the body bobs twice a stride). The
pose maths is `walkPose`, tested without a renderer.

## Acceptance

- Every robot in `ROBOTS` builds, stands on the ground and fits in about its build's height.
- Standing, the legs don't swing; walking, the hips swing opposite each other.
- A robot without cloth has fewer meshes than the same robot dressed.
- A one-wheeled robot's wheel turns only when it moves; a hovering robot's lowest point is above
  the ground; four arms add meshes over two; every crest adds to the head.
- Textures are made in the browser only; in tests the materials fall back to plain colours.

## At the start of a race

2026-12-17, his pick (Spindle, the one-wheeler with the fin and fire goggles): "This one is
fantastic. I want him to be around ship at start of races before race begins."

- While the race intro runs (flyover, crane, "click to start"), Spindle rolls round your vehicle on
  the grid on an oval clear of it, wheel turning, facing the way it rolls.
- When the lights start, it rolls out to the side of your vehicle (1.4 s), stops, turns to face it
  and waves it off with one arm.
- It stays where the grid was, so you leave it behind; it is gone once the intro ends (GO has shown)
  and is never drawn in the menus' preview. Restarts bring it back.
- Pure path: `pitPose` (lib/art/robots.ts). Drawn by `PitRobot` (components/drive/pit-robot.ts),
  started from the engine's `startIntro`.

## Next (not built)

- More of his favourites walk around the ship in the Garage (`/geometry-field/garage`).
- Then they become playable in the RPG mode.

## Goblins and lizardmen (first pass)

2026-12-17, his words: "Then work on goblins and lizardmen", "Make em cool not ugly", and then "no
need for the abs on the lizardmen".

- Six original enemies, built in code (`lib/art/creatures.ts`, `components/drive/creatures.ts`):
  goblins Skiv (hood, twin daggers), Grenna (goggles, cleaver), Murk (mohawk, staff); lizardmen
  Sarrak (crest, spear and shield), Vyss (helm, glaive), Kesh (frill, twin blades).
- Lizardmen stand about 1.9–2.2 m, taller than every goblin, with a jointed tail.
- Lizardmen chests are plain scaled skin: **no pale belly plates ("abs")**.
- Same jointed rig as the robots (hips, spine, neck, head, jaw, shoulders, elbows, hands, hips,
  knees, tail links) so they can walk and fight: `update(t, walk, strike)`, where strike 0 → 1 winds
  the weapon arm back and swings it through.
- Not placed in the game yet; shown only in pictures.

## Roster vision (later, not built)

2026-12-17, his words in short: robots in categories, "some that are like small, cute, some that
are a bit like goblins, orcs … and then stronger robots and then big robots. And then the game will
be to fight them."

- **Robot tiers**: small and cute → goblin-like / orc-like → strong → big.
- **Other enemies**: goblins, orcs, hyena-men (big beasts, half man, half hyena), and funny little
  green aliens.
- **Weapons**: swords, guns and lasers.

Open questions for when this is built: which robots are friends (playable) and which are enemies,
how a fight works (real-time or turns), and which world each enemy lives in.
