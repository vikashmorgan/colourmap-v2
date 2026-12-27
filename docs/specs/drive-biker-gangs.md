# The Dust Riders

"Make a series of badass biker jackets. Some sleeveless, just a jacket, gilet, and some either in
black leather or like jeans as 2 options, or the full jacket … So we're gonna do some gangs of robots
that have the Harley-Davidson style of rides." Then: "for now, there's only one gang", and its name,
"Dust Riders". (2026-12-27)

## The jackets

`components/mothership/biker-jackets.ts`. Always worn open. A new one is a line in `BIKERS`.

| Id | What it is |
| --- | --- |
| `road` | black leather, wide lapels with the zip on their edge, an open belt |
| `racer` | black leather, a straight zip, padded ribs on shoulders and elbows |
| `gilet` | black leather, sleeveless, laced at the sides |
| `studded` | black leather, sleeveless, steel points on the collar and the shoulders |
| `denim` | a jeans jacket |
| `cutoff` | the jeans jacket with its sleeves cut off, frayed |

- **Shoulders**: "a straight line. It's even a bit padded to look like thicker shoulders." One line runs
  from the collar to the arm. The padding is round the same middle as the head of the sleeve, so the two
  stay together however the arm swings.
- **Collar**: "comme un col de chemise, badass … more angular." Every one has it, with long sharp points.
- **Sleeves** can be rolled up over the elbows ("ça peut être retroussé"), so the forearms and hands of
  the robot show. Without sleeves the whole arm shows.
- **Denim** is sun-bleached. No yellow stitching in front; on the back a pale, sandy one.
- There is no denim worn over leather ("not good and we don't need it").
- They go with black leather trousers or bleached jeans, narrow, in tall black boots (`biker` in
  `rebel-trousers.ts`). No robot goes without trousers.
- `fine` off, for a phone, sews them with less than half the triangles.
- Original designs: no real brand, club, name or sign.

## The sign

`components/mothership/biker-sign.ts`. "Just a Saturn logo with simple, very simple, and words above and
below": DUST, one circle in one ring, RIDERS, all three as wide as each other, in block letters with cut
corners. It is cut from cloth and sewn on the back, a little worn; it is no picture, so it is sharp on
every device. Pale with a rust ring on leather, dark with a rust ring on denim.

## The gang

`components/mothership/biker-cast.ts`: six robots, the leader first. "Black on black is not as cool … the
old rusted paint vibes": the leather is black, and each robot has its own old chipped paint (rust, ochre,
bone, oxide, verdigris, olive), its own jacket and its own hover bike.

## In the robot builder

All six are jackets there, with the sign or without, and the sleeves down or rolled up. The ready-made
robot "Biker" wears one. So the robot you play can wear them everywhere in the game.
