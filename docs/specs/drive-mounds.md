# Drive: the mound hunt

Route: `/mound-hunt` (no login, full screen; `?stage=0..3` starts in that room). Rules:
`lib/art/mound-hunt.ts`, on top of `lib/art/blade-duel.ts`. Shape: `lib/art/mound-shape.ts`.
Drawing: `components/mound/{place,earth,growth,alien,field,nets}.ts`. Panel: `components/BladeDuel.tsx`
with `hunt`.

## Why

Asked 2026-12-25: "And then some aliens that build termitières. Where I … have to enter and attack
them as another category"; and on how they look: "Like alien spiders or somth like agile alien
creatures many legs and glowing eyes."

Read as: a third kind of fight beside Space Combat and the Arena Sword Fights, fought with the light
blade, in which you go into a termite mound.

## The hunt

Six mounds stand together in the Mars desert. You fight your way into the tallest, room by room:

1. **The builders.** At its foot, in the open: three masons drop in. The way in is walled up.
2. **The garden.** Glowing combs and small mushrooms. Three masons and a warden.
3. **The nursery.** Eggs, on the floor and in clutches on the walls. Two wardens, two masons.
4. **The queen.** Her chamber, daylight falling in from a shaft far above. The queen and two masons.

When a room is won, the wall of earth across the way on falls in ("The way is open"), and the camera
turns to it, so walking on is only pushing forward. The next aliens wait until you are there. Falling
puts you back at the start of the room you fell in. Winning says "The queen is gone."

## The aliens

Dark brown shells with a lit, banded belly, eight thin legs and a cluster of amber eyes. Every foot is
planted where it lands and only lifts to step.

- **Mason.** Quick and light. Circles, bites, and leaps: a ring on the ground shows where it comes
  down. Guard as it lands and it is thrown on its back. Left alone it builds a **bud**, a small spire
  that hatches another mason. Any cut near the bud breaks it.
- **Warden.** Heavy, with a lit shield across its brow. Head on, cuts slide off; a parry, a cut from
  the side, a wheel cut or the Force gets through.
- **Queen.** Slow and very large, with a crown of horns. She slams the ground (jump the wave), leaps,
  and calls more masons.

They are cut in two and carry marks of light like everyone else in the blade fight.

**Cave-in** is the place's power: with the ring round the Force button full, the roof comes down on
whoever you face.

## The mound

- One coherent piece of earth, never blocks: its outside and its hollow are each worked out as a
  distance to a surface and skinned. Tall fluted spires, laid in thin courses, baked pale where the
  weather reaches and dark in the folds. Trodden paths in the sand all lead to the way in.
- Inside it is damp and dark. Light comes only from what grows there, from thin cracks with a slow
  warm glow running through them (the same breath as the rest of Mars), and from the shafts. Eyes look
  out of round holes in the walls, and shut now and then. Nothing is brighter than the blades.
- Light and shade are worked out once, when it is built. A phone gets a coarser skin.
- Whatever comes between the camera and you opens up; the camera never leaves the hollow.

## On the Mars you fly over

The six mounds stand at their real spot (x 1350, z 3500, 210 m round), clear of the towns, just east of
the northern dunes. The sand lies level there and no boulders lie among them.

## On your ship

Asked 2026-12-25: "That can land on my ship and try to break it / When I fly". Rules:
`lib/art/boarders.ts`. Drawing: `components/space/boarders.ts`. In every ship fight (space, Mars, the
jungle side), never in the Mars Rally.

- **They leap.** Half a minute into a fight two of them fling themselves at you, off a rock or up from
  the sand if there is any near, else out of the dark. Later lots are three, then four, and every third
  lot has a warden. After the last one is off you get 32 to 48 seconds of peace; within 700 m of their
  mounds, four.
- **They gnaw.** Each crawls over the real hull of your ship to a part (engine, wings or guns), and
  bites it about once a second. In some nine seconds the part breaks, as it does from pirate fire: slower, no
  roll, or slow guns. Then it moves on to the next. Each bite also costs a little hull.
- **You throw them off.** A roll throws off a mason; a warden holds on through one and lets go at the
  second. A roll begun before they land makes them miss. With your wings broken, hard turns on boost
  shake them loose. A Shockwave takes them all. Docking, or the travel drive, does too.
- A short note says what is happening ("Spiders leaping at you", "On your hull: roll them off", "Hull
  clear"), and the button that helps (Roll, or Boost with broken wings) lights up.

## Not yet

- Landing at the mounds from the ship. For now the way in is the Fights page and the Grid.
- Speed on a real phone and the sounds have not been judged by ear or hand. The hunt uses the blade
  fight's recordings; it has none of its own.
