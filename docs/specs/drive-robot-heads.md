# Mix-and-match robot heads

Parts that make a head for any robot of the space game: `components/robots/`.

## Asked (2026-12-26)

- "Give me some more creative heads for the robots. Like basically work on different elements that then
  you can combine for different robots to do cool shit."
- "Also bigger like headphones, on the sides … Like not the part above necessarily, but the two on the
  sides, the ears. You can make cool elements with that."
- On the Roman brushes: "Especially the sand color ones are cool as well … we don't need as many ones
  with the red one."
- On four heads for the Mafia boss: "too many elements … They need to be more simple … Use the robot
  things we have, make small modifications."
- 2026-12-27, on the 18 heads: "looking great. Keep them. I love … how you're working with paint … a bit
  more square shapes. And old paint." The hammerhead's glass eye "is perfect", and on 15 and 18 "the
  eyes are not so great, so we can do … two of those glass eyes … 2 on the sides, you know, different
  ways". The trumpet ears "are a bit strange, but maybe it works … not my favorite".
- 2026-12-27, later: "those styles could be for the ones we use for the rebels … I don't like the one
  that has an injury on him … I'm not sure about the ear so much. I like something more like with
  antennas and more like rounded on the outside. But we can keep those as first tries … yellow paint or
  like ochre paint, different paints. White can be part of it … A bit more robot-y … the glass eyes are
  always the best, and we can develop the different kinds. The one called Tape had really cool eyes."
  Who wears what is decided later; for now the style is developed for the rebels.

## Rules

- **Simple.** One skull, one face, one pair of big ears, and at most a brush. The other parts are there
  for somebody special, one at a time.
- No human faces and no yellow eyes. Antennas are straight.
- The groups are told apart by colour and light: rebels in sand and burgundy with a warm orange light;
  pirates in copper, iron and green, black glass, no light at all; the Robot Mafia in cream paint with
  red light. Gold is for a boss.
- The rebels' old paints are ochre, yellow, white and green, two on one head. Heads 23 to 34 wear them, with
  round ears and straight antennas. No cracked face on anybody.
- A red brush is for a leader only.

## Parts

| Kind | Which |
| --- | --- |
| Ears | cups, turbine, speaker, dish, gears, reel, insulator, horn, sink, drum, wings, orbit, exhaust, iris; round with antennas: dome, shell, pebble, cushion |
| Skulls | bell, crate, hound, boiler, hammer, lantern, cage, parted, mask, block, anvil |
| Faces | lone, glass, slot, turret, shutters, specs, grille, scope, gauge, bulbs, bubble, crack, pair, wide, uneven, sleepy, slits, lines, three, lozenge |
| Jaws | cans, pistons, muzzle, hose, scoop, organ, mic, patch |
| Tops | antennas, mast, brush (sand, brown, red), comb, cogs, jar, radar, stacks, halo, handle, lid, spark |
| Necks | bellows, rams, spine, cables, stalk, collar |

Every part fits every skull: a skull is a solid, and a part finds its skin before it stands on it. The
two ears may differ, or one side may be bare. Gears, reels, turbines, drums and rings turn.

## How they are used

`robotHead(recipe, env, fine)` gives a group in metres, the middle of the skull at 0, 0, 0, facing +z,
its neck ending at -0.216. `update(t)` turns what turns; `dispose()` gives everything back. On a phone
(`fine` false) a head in `recipes.ts` is under 28,000 triangles and 20 pieces to draw.

`recipes.ts` holds the heads he was shown, numbered. They are proposals, and stand nowhere in the
game yet.
