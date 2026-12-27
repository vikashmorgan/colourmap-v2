# The people of the canyon

Asked 2026-12-27 by Vikash, with six pictures: "vibes for the canyon race, and a few more characters", "Like Abandoned Mines vibes." Two of the pictures show characters: a hooded figure in a brass gas mask, and a desert traveller with a golden helmet and a back full of round tanks. They are inspiration; these four are our own.

Each is a bare robot of the Rebels (`drive-mothership.md`) with a head and things of its own, so it stands, walks, rides, aims and acts like them. Who is who: `components/canyon/cast.ts`. Names are proposals.

- **Cinder**, of the abandoned mine: a deep slate hood, a breathing mask in chipped brass paint with two round amber glasses and filters whose wheels turn, a ribbed hose into the cloth, and a miner's lamp held out in the left hand. The lamp hangs straight whatever the arm does.
- **Halo**, who carries air: a round ochre helmet with one big blue-green glass, pale cloth wound over it, a torn skirt and a striped cloth, and five round tanks on the back, each with a gauge of the same glass.
- **Semaphore**, who starts the race from a bridge: the whole head is a signal lamp whose shutters blink long and short; a red flag in the left hand and a chequered one in the right go round six poses while standing.
- **Number Seven**, a racer: a head drawn out behind to a fin like an old record car, one band of dark glass, the number on both sides, a pale sheepskin jacket, and a long scarf that hangs when standing and flies when moving.

## Rules

- One strong idea for each head. No slanted eyes, no brows, no badges.
- Under 150,000 triangles each on a phone (`fine` off).
- Where they stand and what they do in the race belongs to the canyon race's own spec.

## How it is made

`RobotChoice` (`components/mothership/rebel-robot.ts`) has two fields for this: `own`, a head made for one robot alone with its paint, and `extra`, what is hung on the finished body and how it moves after each pose. Cloth that moves is `blowing` in `components/canyon/cloth.ts`.
