# Drive: inside the communists' headquarters, factory and launch station

Three rooms on Mars you can walk into: the generals' hall, the factory, and the old launch station.

## Asked

Vikash, 2026-12-29:

- "One factory spot and one for the on the inside, you know, cool factory spot for the Russian workers, and then another one for the space station." "Inspire yourself for Soviet, post-Soviet vibes."
- "2 stuffed bears, one on every side." "make the bears better. Right now they look like big crazy squirrels."
- "army guys with their hand on their head as a sign, and the general seated with a cigar". "a few less dudes because there's too many in a row". "A better sofa, but the color's cool." "A bit of a warmer light". "a few minors as well", "a scientist or two", "a few colonels with lots of medals on their chest".
- "keep that wall going like that with the illustration made of little pieces." "Desk boards bigger". "I want Saturn as a hologram instead of the fire." "the radio operator and the chess game Cosmonauts". "the scientist needs to have like a document where he's like noting things and pointing things with his finger".
- "at the factory, a much bigger painting of mosaic painting", "happy workers". "the factory should be for spaceship parts or for space racer parts, not for robot parts". "that glass micro windows above are a bit too much information. We need to simplify that."
- "Put all new ideas live"
- "make sure the hand they bring up is in the right sense. I feel like it's inverted, or it looks inverted. Or maybe the fingers are bent wrong."
- "I wonder if we can do communist hymns, communist like army band, like the great communist songs". That the hymn is heard in these rooms is Claude's idea.

## The rooms

- **The generals' hall.** Under a black dome: a red carpet between dark pillars, a stuffed brown bear on each side of the way in, one with a tray. Six soldiers salute. Three colonels with their medals, miners who show what they found, two scientists. Four steps up, under a great red star of glass, the general sits on a red leather sofa with his cigar.
- Two of the secret service in the generals' hall, with a coiled wire at the ear: one in black leather beside the general, one in a grey coat and fur hat where the rows begin (`drive-bodyguards.md`). On a phone only the first.
- **The factory.** Reactors and rocket noses come down a belt, exhausts and fins hang from a rail, a finished racer stands on its blocks. A furnace, presses, lathes, tea. The whole far wall is one mosaic of happy workers. The roof is round and plain, with one strip of glass.
- **The old launch station.** The pit under a rocket that never flew. Its engines hang over a hologram of Saturn. One mosaic goes all round the wall: the way there. Four radio operators sit below their radars, two old cosmonauts play chess, one scientist points and one writes.
- A salute: the right hand flat, the palm down, the fingers straight and together at the edge of the cap, the thumb behind.
- The red star is the only sign. No letters. Every person has a gesture of their own.

## What happens

1. The atom, with the name of the room. Then the whole room, and the camera comes down to your shoulder.
2. You walk, run and roll as everywhere else on foot, and up the steps to the general. You cannot walk through walls, machines or people. The camera never leaves the room.
3. **Look around** (button, or Enter): you stop, and see the room as in a film, four or five slow pictures one after the other. **Walk on** lets you go.
4. At the door the button becomes the way on: hall, factory, launch station, and back to the hall. **All places** leads back to the places you can roam.
5. From your first tap or key each room sounds. In the generals' hall the great choir sings its hymn; you come in shortly before the refrain, and after the last chord it rests 25 seconds and begins again. In the factory the same hymn comes thin out of an old radio beside the samovar, louder as you come near. In the launch station you hear old radios from your first tap or key: a low hum, a radar every three seconds, short calls from far away, a whistle between two stations. Silent everywhere when you turned the sound off.

## How it is built

- Pages `/space-robots/commune/hall`, `/works` and `/pit`; three pictures under "Free roam", "Other places".
- `lib/art/communist-insides.ts`, without three.js: the measures of the rooms, where you can walk, the doors, the pictures.
- `components/insides/`: `scene.ts` is the walking, the same for all three. `general-hall.ts`, `works.ts`, `pit.ts` are the rooms, `hall-folk.ts`, `works-folk.ts`, `pit-folk.ts` who is in them. `room.ts` holds the lamps and the mosaic, `frieze.ts` the drawings for it, `crew.ts` the people, `bear.ts` the bears, `racer-parts.ts` what is made.
- `lib/art/station-signals.ts` writes the station's sound itself, 24 seconds that go round without a break; there is no recording to load. `room-sound.ts` plays it, and the hymn: `public/sounds/insides/hymn.mp3`, under 1 MB, one file for both rooms, with the notices of its voices and instruments beside it.
- What stands in your way is read off the triangles of the room itself, so moving a machine needs no second plan.
- The rooms are drawn in metres for robots of 1.8 m. You are about 3 m in the game, so here you are drawn 1.62 times smaller.
- `many` says how much of a room there is: `all` for a still picture, `most` on a computer, `few` on a phone (fewer people, lamps and parts, thinner fur, no shadows). Shadows are made once.
- Under 1,200,000 triangles on the phone setting, about 2,000,000 on a computer. Not measured on a real phone.

## Not yet

- Doors from the canyon: the headquarters, factories and launch stand outside do not lead in here yet.
- The soldiers' march. A button for the sound in the rooms themselves.
- Talking to anybody.
