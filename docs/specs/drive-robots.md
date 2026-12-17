# Drive robots and the character roster

The robots who will live in the Garage and, later, be the characters you play and fight in
Drive's walking mode. Choices are in `lib/art/robots.ts`; meshes are in
`components/drive/robots.ts`. Not yet shown on any route.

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

The six: Rusk, Lumen, Moth, Cinder, Hollow, Wick (`ROBOTS`). Together they use every finish and
every kind of eye.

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
- Textures are made in the browser only; in tests the materials fall back to plain colours.

## Next (not built)

- He picks his favourites; they walk around the ship in the Garage (`/geometry-field/garage`).
- Then they become playable in the RPG mode.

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
