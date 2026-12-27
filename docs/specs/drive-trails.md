# Drive: the trails between the towns

Route: `/geometry-field/ride?trail=1` (the lizard ride, started on the road). Rules:
`lib/art/rebel-trail.ts` (where it runs, what stands there), `lib/art/trail-arrival.ts` (riding into the
town), `lib/art/shade-map.ts`. View: `components/space/rebel-trail.ts`, `components/space/trail-sand.ts`,
`components/space/far-town.ts`, `components/space/sand-veil.ts`, `components/ride/trail.ts`. Sound:
`components/ride/sting.ts`.

## Why

Asked 2026-12-26, on a call: a cowboy feel in the way from one place to the next, "more playable, more
movable", more aesthetic, more unique: dusty trails with tumbleweeds, wind-blown sand and lonely moments
by the roadside, and on arrival the camera drawing back on the skyline with a short guitar. Then: "we
already have the lizard, so that's it", so the lizard is the only ride; and "where needed, fire is always
cool and always useful". Over all of it the rule of this world: "places that have been transformed by
time into something they weren't meant to be".

No Wild West props: everything beside the road is a piece of a ship that became something else.

## The road to the Rebel town

850 m over the ride's own dunes, into the low sun, half a minute at a run. It is only on
`/geometry-field/ride`; Lizard Rider, the game with the waves, has no road.

- **The road** is packed sand with two ruts, in long lazy bends. Sand streams over it down the wind, and
  balls of torn wire roll across.
- **Way-marks** stand on one side, one wire from lamp to lamp: tail fins with a lamp, masts with the ring of
  a dead aerial, and landing legs turned over, whose feet are bowls of **fire**.
- **The well**: a fuel tank on its landing legs, cloths that catch the dew, a trough, and the one who
  minds it.
- **The bell**: an engine's bell on its side that somebody lives in, with a camp fire in a rusty bowl before the door.
- **The ribs**: a hull's frames over the road, burgundy sails and bulbs between them. You ride through.
- **The evening** of the Rebel town comes down on you as you come nearer.
- You ride round what stands there, and through the ribs; the road itself is always clear.
- The town at the end is the town you will walk through, without what nobody can see from there.

## Riding in

1. On the last crest, out of the ribs, the camera draws back for 2.75 s until the whole skyline stands in
   the picture, and stands still on the guitar's last low chord. You keep riding, small in the picture.
2. Turn round, leave the road or meet a crab, and the camera comes back to you. It happens again only
   after you have been back beyond the ribs. No new crabs come on the last stretch.
3. Within 250 m of the town, from any side, blown sand starts to cover the picture; at 205 m it has
   everything and the town opens. Turn back before that and the sand clears.
4. `/rebel-town?from=trail` opens under the same sand, which stays while the town is built and then blows
   off over the town's first look (`drive-towns.md`).

## Limits

- The road is nine drawings, about 200,000 triangles, and is not drawn at all from beyond 1,300 m. The two
  people are drawn only within 95 m.
- **Long shadows** are worked out once and lie in the road's own picture. Close to you a computer throws
  real ones instead, that run over the lizard; a phone keeps the painted ones.
- The town is let go of with the ride before the town's own page is built, so the two are never in memory
  together.
- One far butte that stood where the road runs is gone, on Mars as well, so it stays one world.
- The guitar is Web Audio like all of the game's sound and is silent where the sound is off.
- Next: the road to the Pirate town. The lizard rides only within its circle of dunes
  (`lib/art/lizard-land.ts`), and no other town lies in it yet.
