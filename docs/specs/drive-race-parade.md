# Drive: the soldiers before the Canyon Race

"Work on the Russian army steps gestures. They do like a little mini intro … at the start of the race."
(2026-12-29) The clothes are those of `drive-army-coats.md`; the film they march in is
`drive-race-start.md`.

Code: `lib/art/space-race-drill.ts` (every step and gesture, and when), `components/canyon/army.ts` (who
they are, how their bones take a pose), `army-bake.ts` and `army-pack.ts` (their file),
`components/space/race-army.ts` (alive, in the canyon).

## Who

Twenty-four robots in dark green parade jackets and peaked caps, and an officer in the long grey coat
before them. On a phone twelve and the officer. Same clothes for all of the block, three heads. A red star
is the only sign.

**Four generals** stand in the second rank, two on each side of the middle (asked 2026-12-29: "a few generals on
the next rows, you know, so it adds power"): pale blue jackets, medals, and a head taller than their men, so
that they are seen over the first rank. On a phone too.

 They carry nothing: no flags, no guns.

## What they do

0. **Wait** up the way at attention until eleven seconds before the halt, however long the film is.
1. **March** toward the riders in the parade step: a straight leg up near the belt, held, and down flat;
   one arm bent across the chest, the other straight back. Two steps a second.
2. **Halt**: the knee comes up and the boot down hard beside the other.
3. **Salute** the riders, the officer a moment before the others: a flat right hand, the palm down, the
   thumb at the back, the fingertips at the edge of the cap. 
4. **Dance on their knees** (asked 2026-12-31, `lib/art/knee-dance.ts`): the film cuts to all of them low, arms
   folded, a leg kicked out on every beat of the march; one leap turns their backs with the red stars to you, the
   next brings them round. Four seconds; the officer in his long coat stands with folded arms and gives the beat. Only in the whole film.
5. **Turn** sharply, half to the left and half to the right, with a stamp.
6. **Quick march** off to both sides. By the go they stand 16.5 m from the middle and more, before the crowd they
   hold back at the line, past everybody on the grid. As the riders come they step back with it, more than 28 m
   from the middle and out of every lane.
7. **About turn**, and salute whoever rides by.
8. Six seconds after the go they go back to the edges, and stand there for the later laps.

- They are all in one time, so every boot lands at once, and you hear it.
- A foot on the ground never slides.
- **Skipped film**: they run off to the sides and are there for the go all the same.
- **Film seen before**: they begin at the salute, already a little apart, then go off.
- Nobody can be hit: whoever a racer comes near to steps aside.
- With no race on they stand at ease by the way.

## How they are drawn

Built once from the robot pack into `public/models/canyon-army.bin`; each point knows its two joints. All of
the block share one pose, so they are six drawings, and six more for their shadows, with every leg in
them. Medals are drawn finer than the coats, and only from near. In full within 60 m (26 m on a phone), lighter beyond. After a change to their looks run
`bun scripts/bake-canyon-army.ts`.
