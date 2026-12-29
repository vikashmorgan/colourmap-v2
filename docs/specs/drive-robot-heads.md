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
- 2026-12-27, 09:06: "what we haven't done is elements for the mouth. Maybe it can be the head itself that
  has this element of the mouth, like a chin or something like that."
- 2026-12-27, 09:06, on the robot of head 27 (white, with a red jaw) in the town: "really cool", but on its two
  slanted slits: "his eyes I don't like, so we can take them off the game. These kind of eyes."
- 2026-12-27, about the yellow hero: no eyes "going sideways".
- 2026-12-27, 09:13, on the mouths: "Perfect. And also ability to go to have the heads without that lower
  compartment, so they look a bit more smaller heads, but they're cool."
- 2026-12-27, 09:51: "some neon eyes with one neon circle and black glass inside or two outer neon circles
  around the lens like some of the reactors we had. With black lens inside."
- 2026-12-27, 09:56: "with a glass dome on top. Some of those with like a brain inside the glass dome, or a
  frog inside the glass dome, and another head which … it's like a lamp on top of his head, or the whole head
  is just a lamp, and it doesn't have eyes on it or extra elements because it's more simple … a classic genius
  lamp … the symbol of ideas, or … the one you use for music amps … more like long pills."
- 2026-12-27, 11:12, of the simple figures in the Pirate town and the outpost: "Make them as clean robots as we
  have now, but with their own heads, like as it is now, but well made … those middle light neon bar as eyes.
  And they look kind of badass with that kind of head shape."

- 2026-12-28, of the people along the Canyon Race: "make those heads with the robot pack we've already
  designed … And you add just their clothes and the new heads you made and so on, and the helmets, etc." = the
  hood, the drover's hat, the racer's helmet and the traveller's bundle, new in the pack
  (`drive-canyon-race.md`, "Its people").

## Rules

- **Simple.** One skull, one face, one pair of big ears, and at most a brush. One mouth at most: a part, or a head whose own shape is the mouth (`MOUTHED`). The other parts are there
  for somebody special, one at a time.
- No human faces and no yellow eyes. Antennas are straight.
- The groups are told apart by colour and light: rebels in sand and burgundy with a warm orange light;
  pirates in copper, iron and green, black glass, no light at all, but for the people of their town and of
  the outpost, who have one bar of warm white light; the Robot Mafia in cream paint with
  red light. Gold is for a boss.
- The rebels' old paints are ochre, yellow, white and green, two on one head. Heads 23 to 34 wear them, with
  round ears and straight antennas. No cracked face on anybody.
- No slanted slits for eyes: that face is gone, heads 27 and 30 have two glass eyes that look straight ahead.
- A red brush is for a leader only.

## Parts

| Kind | Which |
| --- | --- |
| Ears | cups, turbine, speaker, dish, gears, reel, insulator, horn, sink, drum, wings, orbit, exhaust, iris; round with antennas: dome, shell, pebble, cushion |
| Skulls | bell, crate, hound, boiler, hammer, lantern, cage, parted, mask, block, anvil; six-sided helmets with blocks on top: helm (one long block), rails (two), beamed (one across); with a mouth of their own: bulldog, dropjaw, snout, plough, tin |
| Faces | lone, glass, slot, turret, shutters, specs, grille, scope, gauge, bulbs, bubble, crack, pair, wide, uneven, sleepy, straight, lines, three, lozenge, neon, neonDouble, neonPair, neonDoublePair, neonBar (one bar of light across the face) |
| Jaws | cans, pistons, muzzle, hose, scoop, organ, mic, patch, voice, teeth, gold (the same in solid gold), vents, shutter, radio, bumper |
| Tops | antennas, mast, brush (sand, brown, red), comb, cogs, jar, radar, stacks, halo, handle, lid, spark |
| Worn over it | hats: goggles, flat, drover (low crown, very wide brim), teeth, jungle, steel; helmets: rider, space, racer; a hood that fits any head (`hood.ts`) |
| Necks | bellows, rams, spine, cables, stalk, collar |

Every part fits every skull: a skull is a solid, and a part finds its skin before it stands on it. The
two ears may differ, or one side may be bare. Gears, reels, turbines, drums and rings turn.

## Small heads

`short: true` in a recipe takes away the part under the eyes, on every skull. The head stands lower on the
same neck and has no mouth: a `jaw` in the same recipe is left out.

## Glass domes and lamps

`glass: 'empty' | 'brain' | 'frog'` in a recipe cuts any skull flat over its eyes and puts a glass dome on it,
as wide as the skull lets it be; `tops` are left out then. It goes with `short` too.

`tops: ['bulb']` or `['valve']` stands a small lamp on a head: a light bulb, or the long tube of a music
amplifier. `{ lamp: 'bulb' | 'valve', neck, tone }` is a whole head that is only a lamp, with no eyes, ears or
mouth (`LAMP_HEADS`). They glow in the robot's own light.

## How they are used

`robotHead(recipe, env, fine)` gives a group in metres, the middle of the skull at 0, 0, 0, facing +z,
its neck ending at -0.216. `update(t)` turns what turns; `dispose()` gives everything back. On a phone
(`fine` false) a head in `recipes.ts` is under 28,000 triangles and 20 pieces to draw.

`recipes.ts` holds the heads he was shown, numbered. They are proposals, and stand nowhere in the
game yet.
