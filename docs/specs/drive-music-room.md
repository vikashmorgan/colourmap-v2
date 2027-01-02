# Drive: the aliens' music room

A giant round hall in the aliens' compound on Mars. Seven blue aliens, the same on both sides, play liquid instruments round a black pool of magnetic liquid. A loop of chords goes round, they take solos over it, and every sound pulls the floor up into spikes inside a wheel of colours. You can play each of them yourself.

Route: `/space-robots/music-room`. The door is its dome beside the loop of rooms in the compound (`drive-sky-compound.md`): touch it, or its name, from above.

## Asked

Vikash, 2027-01-02:

- "work on the alien music room where they have like all these like musical instruments that seem completely aliens, and they basically work with like a core loop and then solos of alien sounds and voices around it. So it has to be like an alien room, symmetric with alien trumpets and so on. They look super liquid, and they play with liquids, and it creates like magnetic fluids on the floor that move to the sounds and creates this wheel of colors that's beautiful."
- "Use link I sent": his own instrument, Liquid Slide. Its loop, its alien voices and its rainbow wheel are the heart of the room.
- "In alien compound"

Our proposals, not asked for: who plays what, the soap skins and the glass tubes, the film, and that you can play them.

## The room

- **The mirror.** One alien stands at the far end, and a pair of each other kind faces each other across the pool: two with giant trumpets, two singers behind a ring that holds a skin of soap, two with a bowl under floating drops. A ball of the same liquid floats over the middle.
- **Nothing is solid.** The horns swell where the sound runs through them. The voice draws a figure in the soap skin, with more rays the higher it is. The glass tubes fill as high as the note. What is played leaves as liquid and falls into the pool.
- **The pool.** Smooth and black when it is quiet. A sound makes spikes where its liquid falls in, which run outwards; the heart beats rings from the middle. The figure of the spikes is the same on both sides, and melts into another with the chords.
- **The wheel.** One tile for each of the eight chords, the first at the far end. The chord that sounds is bright, and a drop of light runs along the loop.

## The music

- Eight chords go round, 11 s each, and melt into each other over 5 s: "Open sky", then "Temple" from Liquid Slide. Hum and deep choir lie over them; the choir rests every fourth chord.
- Solos: one plays a phrase, the one across answers in the same steps turned upside down. Then 2 to 4 seconds of air. Every note sits well on its chord.
- Sound begins on your first touch, goes quiet with the game's sound switch, and waits while you look at something else.

## What you do

1. You begin in your seat, with all of it before you. **Hold an alien** and it is yours: up or to the right is higher. The others stop, and come back three seconds after you let go.
2. **Hold a colour** of the wheel and the loop goes there and stays. The liquid rises under your finger.
3. **Film** shows seven slow pictures, round and round. **Walk around** puts you on your feet; the liquid leans towards you at the edge of the pool. **Sit down** takes you back.
4. Keys: A S D F G H J are the seven from left to right, the space bar the ball, the arrows the chord before or after.
5. Upright on a phone you sit higher, so that the wheel is in the picture.

## Build

- Without three.js: `lib/art/alien-jam.ts` (who plays what and when), `lib/art/music-room.ts` (where everything stands, where you can walk, the film).
- `components/music-room/`: `light.ts` (what was played in the last seconds as a small picture that all shaders read), `pool.ts`, `liquid.ts` (instruments), `hall.ts`, `players.ts`, `sound.ts` (Web Audio), `scene.ts` (on `components/jazz/bar-scene.ts`). `components/MusicRoom.tsx` has the buttons and words.
- Under 450,000 triangles on a phone; the mirror draws them a second time.

## Not yet

- Walking there through the passages of the compound.
- Faces that move as they sing.
