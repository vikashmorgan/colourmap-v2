# Drive: the blue aliens

Living aliens among the robots of the space game: mostly blue, friendly, a little underwater. Some wear Miami Vice suits round Crocodile Jack, some live in the Rebel town, and one rides with the Dust Riders.

## Asked

Vikash, 2026-12-30:

- "blue aliens, like in the jazz bar … that look cool. Not too detailed like the humans". "Mainly they're blue … human bodies … fins". "They need a bit thick forearms."
- The face: "It's better to have no nose". "If you do dots, rather few dots than too many dots, and a bit lower on the chin". "Just more simple and happy, alive eyes." Of numbers 39 to 41: "Great perfecta".
- "It can also be a bit blue-green or red."
- "the leaves on their heads without the golden rings, and they need to be also blue, purple … in the color of their flesh, not green". "Some of them with alien antennas … like 2 or 3." "Fins for ears … goblin dog ears." "Big golden piercings on the ears. Golden ring, 1 or 2." "Pineapple hair, but also blue-purple."
- "Hands w 3 or 4 fingers for aliens."
- "a bit more fluid for the mouth expressions".
- Where: "Make some of them Miami Vice guys around the crocodile, and some in the rebels town. Maybe one of them in the bikers as well, in the biker bar and team."
- "the Russians and the robot mafia are only robots."

## Rules of the face

- No nose. A full jaw, a brow that never shades the eyes, a mouth that is happy at rest.
- Big round eyes, both looking the same way, or one eye in the middle.
- Few dots, low on the cheeks. No gold on the skin: gold only as rings through ears.
- Hair, leaves and fins in the colours of the flesh. Never green.
- The designs are our own; no picture he sent is copied.

## Who is in the game

The numbers are those of the drawings he was shown. Number 47 is kept for the guitarist of the band.

| Name | Nr | Looks | Where |
| --- | --- | --- | --- |
| `quiff` | 44 | blue, big leaves combed back | pink suit (`flamingo`), at Jack's and in the jazz cellar |
| `finring` | 55 | blue-green, fins for ears, a gold ring in each, two short antennas | palm shirt (`palm`), at Jack's and in the cellar |
| `veil` | 49 | red, long veils | coral waistcoat (`coral`), at Jack's and in the cellar |
| `twin` | 51 | light blue, two antennas, dog ears, a gold ring in each | shirt of gold fans (`deco`), at Jack's |
| `pine` | 50 | blue, the tuft of a pineapple | Rebel town, sheepskin gilet |
| `trio` | 52 | violet, one eye, three antennas with lamps, fins | Rebel town, spiral shirt |
| `roots` | 48 | red, long roots like dreadlocks | Rebel town, poncho |
| `goblin` | 53 | blue, long ears, two gold rings in each | biker bar, at cards, with the sign of the Dust Riders on his back |
| `ladle` | 56 | blue-green, one eye, long veils | the cook of the steam kitchen (`drive-street-food.md`) |
| `brine` | 57 | violet, roots like dreadlocks, dog ears with gold rings | keeper of the first deli |
| `whisk` | 58 | deep blue, three antennas, fins for ears | behind the ring of the diner |
| `smoke` | 59 | violet-blue, leaves combed back, long ears | keeper of the second deli |

The names are ours and appear nowhere in the game.

## Glasses

`shades` on an alien, `components/aliens/shades.ts`: `surf` (black, square, thick), `speed` (one mirror from
temple to temple, orange to violet), `weld` (deep round goggles, brass rims, dark green glass, a strap). Asked
2026-12-30 for those in their racing station: "They all have sunglasses." The mouth stays free. The guitarist
never wears any: his yellow eyes must be seen.

## Hands

Three or four fingers, and a thumb. Five kinds: three fingers with round pads, four with webs and a fin on the forearm, four long ones, three like tentacles, three broad ones. The thumb is ahead when an arm hangs. A hand hangs open or closes round a glass.

## Slow dances

Asked 2027-01-02: "add dances to the game for alien body gestures"; "slow creative dances. Abstract liquid
feeling"; "alien slow dancing doing waves w their arms".

Seven dances, each one wave that runs along the body: a joint does what the one before it did, a little
later, and the hand comes last. No joint turns faster than about 2 radians a second. Each lasts 18 s and
becomes the next one over its last 4 s. No two dancers are in step.

| Name | What it is |
| --- | --- |
| `wave` | in at the fingers of one hand, through the shoulders, out at the other |
| `tide` | both arms rise and sink, the hands trail behind |
| `seaweed` | arms overhead, all of him moved by a current |
| `orbit` | the hands go round an unseen ball |
| `bloom` | from the heart up over the head, open, and down like snow |
| `river` | one hand draws an eight lying down, the other follows |
| `snake` | the hips draw an eight, one arm climbs while the other dives |

Who dances: three in their tent at the Canyon Race (`quiff` also on a phone; he no longer plays a guitar that
is not there), `palm` and `coral` at Jack's lake, `palm` in the jazz cellar, now among the tables and there on a
phone too, `pine` and `trio` where they stand about in the Rebel town. There they begin from standing when you
come near. Whoever works, walks, talks to you, sits or holds a glass does not dance. Nobody in a poncho does:
raised arms come through it.

- `lib/art/alien-dance.ts`: the dances, in directions instead of places, so that any body can do them.
- `components/aliens/dancing.ts` lays them on a Rebel's bones, `components/tower/dancing.ts` on the crew's.
- Somebody new: `dances(late)` at a station, `act: 'flow'` in the crew, `dances: true` in the town.

## How it is built

- `components/aliens/`: `flesh.ts` (the one skin, and `Clay`, which puts the pieces together), `face.ts`, `hair.ts`, `arm.ts`, `looks.ts` (who they are), `worn.ts` (an alien on a Rebel's bones).
- In the Mafia's clothes: `alien` in a look of `components/mafia/miami.ts`. The Mafia's shader draws the flesh too, so an alien in a suit is still one drawing.
- In the Rebels' or the bikers' clothes: `alien` in a `RobotChoice`.
- `fine` 0.4 on a computer, 0.3 on a phone: with head, arms and hands under 46,000 and 20,000 triangles.

## Not yet

- The cooks and guests on the neon street do not dance (they are loaded as still shapes), nor do you when you
  are an alien.
- Their faces do not move in the game; the drawn ones do (`MOODS` are the five faces they can have).
- The alien racer and the guitarist are made with their own groups.
- Not measured on a real phone.
