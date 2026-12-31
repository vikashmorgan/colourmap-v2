# Drive: alien restaurants and delis on the neon street

Where: the ground floors of four houses of `/neon-street` (`drive-neon-street.md`). Rules:
`lib/art/street-food.ts`. Rooms and what moves in them: `components/space/street-food.ts`. Cooks and guests:
`components/neon/diners.ts`, drawn once by `components/neon/diner-bake.ts` into
`public/models/street-diners.bin`.

## Why

Asked 2026-12-31: "Add alien restaurants and delis in the town floor", and then "Futuristic and groovy and
Steam a bit Vintage". Read as: street level in the main city, the street you already walk through. Steam is
real steam, out of copper boilers with gauges and wheels.

## The four

All are open to the pavement: you see everything from the street, and nobody has to go in.

| Sign | Side, along the street (m) | What it is |
| --- | --- | --- |
| a steaming bowl | west, -34 to -10 | **The steam kitchen**: three copper boilers on a fire, a wave of three stripes over teal tiles, dumpling baskets, a long counter with stools on the pavement |
| a planet on a plate | west, -10 to 16 | **The diner**: a great rainbow behind a ring of a counter, which carries the dishes round under glass; a steam organ stands in the ring |
| a jar with somebody in it, who winks | east, -28 to -7 | **The first deli**: a wall of bright jars, one of which looks back, and a glass case: moon cheese, curled arms, eggs of three planets |
| a moon fish on its hook | west, 16 to 42 | **The second deli**: a smoking drum like the front of a locomotive, moon fish and hams on hooks, barrels on the pavement |

- Signs are drawings, never words. They are smaller and hang lower than the great signs of the street.
- **Mushrooms** (asked 2026-12-31: "Make mushrooms look like real natural things, not iron base stem. In
  alien places."): every stool is a broad mushroom, and the one or two lamps over a counter are tall ones that
  have come up behind it, light falling out of their gills, with young ones at their foot. Bent, fibrous stems
  that swell at the foot, torn skirts, caps that are never quite round. No metal in them. Shape:
  `components/space/street-mushroom.ts`.
- No strings of small lamps.
- Before a counter the header is called after its sign: The steaming bowl, The planet on a plate, The jar,
  The moon fish.
- What there is to eat is nothing anybody knows. No animal of ours is on a hook.

## Who is there

Eleven of the blue aliens (`drive-blue-aliens.md`), nine blue to violet and two red, in printed shirts of the
sixties: one cook or keeper behind each counter, the others eat or choose. Whoever faces you turns their head
to you when you come near; whoever has their back to you goes on eating.

## Rules

- The street opens without waiting for them: their file (3 MB) is fetched once it is there. If it does not
  come, the kitchens stand empty and all else works.
- Near you up to six are drawn finely (three on a phone), the others as small shapes.
- After a change to their looks, clothes or places at a counter: `bun scripts/bake-street-diners.ts`. A test
  fails until it is done.
- Nothing stands on the pavement before a counter but its stools.

## Not yet

Ordering, eating, talking to the cooks, and a sound of their own.
