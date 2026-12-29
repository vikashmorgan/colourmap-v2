# The people of the canyon

Asked 2026-12-27 by Vikash, with six pictures: "vibes for the canyon race, and a few more characters", "Like Abandoned Mines vibes." Two of the pictures show characters: a hooded figure in a brass gas mask, and a desert traveller with a golden helmet and a back full of round tanks. They are inspiration; these are our own.

Each is a bare robot of the Rebels (`drive-mothership.md`) with a head and things of its own, so it stands, walks, rides, aims and acts like them. Who is who: `components/canyon/cast.ts`. Names are proposals.

- **Cinder**, of the abandoned mine: a deep slate hood, a breathing mask in chipped brass paint with two round amber glasses and filters whose wheels turn, a ribbed hose into the cloth, and a miner's lamp held out in the left hand. The lamp hangs straight whatever the arm does.
- **Halo**, who carries air: a round ochre helmet with one big eye, plain sand-coloured cloth round the head, neck and waist, sand trousers, and five round tanks on the back. No blue, no stripes, nothing on the tanks that looks like an eye. There are two of them (Vikash, 2026-12-27: "they're both really cool, so we can do 2 of them"): **Halo** sees with black glass, **Ingot** with polished copper.
- **Semaphore**, who starts the race from a bridge: the whole head is a signal lamp whose shutters blink long and short; a red flag in the left hand and a chequered one in the right go round six poses while standing.
- **Number Seven**, a racer: a head drawn out behind to a fin like an old record car, in sandy paint gone to rust, with one big round eye of black glass and the number on both sides; one plain chest plate, and a brown sheepskin jacket. No white, no line down the chest, no scarf behind (Vikash, 2026-12-27).

## The miners

Asked 2026-12-27: "We need miner helmets, miner head for the robots in the mines that have their own style … their whole aesthetic. They look very ragged", "And they carry like a pickaxe." They are one group: dented iron black with soot, rust from below, warm light, torn sacking and leather, a pickaxe each. Every head is one old thing of the mine (`components/canyon/mine-heads.ts`):

- `hardhat`, a steel hat with a lamp on its brow, over two black glasses;
- `bucket`, an ore bucket upside down, with a slot to look out of;
- `lamp`, a gallery lamp in its cage, with no face;
- `canary`, a birdcage with the canary that tells good air from bad;
- `candle`, a leather cap with a candle stuck on it, over one black glass;
- `box`, a square signal box with one big light in its door.

All six are whole robots (`miners.ts`), kept as they are by Vikash ("all of it is excellent and very good"). The bucket and the box lean on the pickaxe, the hardhat and the candle have it on the shoulder, the canary and the lamp let it hang low. They wear a sack full of holes, a leather apron or a torn cloth. The three ways to carry it are `carryPick` in `pickaxe.ts`. Cinder lives there too.

## Stoker, the steam robot

Asked 2026-12-28 with a picture of another artist's robot: "This guy is a mine robot." "In the mines I mean." Ours is in its spirit, not a copy. The name is a proposal. He is not on the Rebels' bones, for he has no head: he is a walking boiler (`components/canyon/stoker.ts`, `stoker-parts.ts`, `steam.ts`).

- A dented, sooty drum with one round lamp for an eye behind two bars, which lights the dust before him; a fire that glows through the slots of a door in his belly; a pressure gauge, a water glass and a whistle.
- A green, rusty miner's lid with a crooked chimney through it. It steams all the time, and its loose cap lifts with every puff.
- Bird's legs with springs, three toes before and one behind; thin arms; a red wrench as long as his arms are wide; a copper bottle and a scuttle of coal on his back.
- Standing, he breathes, turns his whole body after you, and every eleven seconds raps three times on his own lid: the chimney blows out a cloud and the fire flares.
- In the race's old mine there are three of him (one on a phone), each walking a beat of 9 m along the wall and back (`lib/art/stoker-beat.ts`). His feet never slide.

## Rules

- One strong idea for each head. No slanted eyes, no brows, no badges.
- Under 150,000 triangles each on a phone (`fine` off).
- Where they stand and what they do in the race belongs to the canyon race's own spec.

## How it is made

`RobotChoice` (`components/mothership/rebel-robot.ts`) has two fields for this: `own`, a head made for one robot alone with its paint, and `extra`, what is hung on the finished body and how it moves after each pose. Cloth that moves is `blowing` in `components/canyon/cloth.ts`.
