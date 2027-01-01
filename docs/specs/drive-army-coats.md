# Russian army clothes

"Do a few Russian army [clothes]. And then futuristic Russian army." (2026-12-29) They go with the hats
made the same day: "a few communist Russian caps. With star or those Siberian hats … For robots these".

`components/mothership/army-coats.ts`. A new one is a line in `ARMY`, and what is sewn on it a line in
`TRIM`. They fit every robot on the shared bones, each in its own colours, so they take no dye.

| Id | What it is | Worn |
| --- | --- | --- |
| `greatcoat` | long grey wool, red facings, brass buttons, shoulder boards | open |
| `field` | the soldier's washed khaki shirt, a belt, a blanket rolled over the shoulder | shut |
| `padded` | the short winter jacket, sewn in rows | open |
| `parade` | an officer's dark green jacket, two rows of brass buttons, red edges | shut |
| `polar` | a long heated coat in thick rings, warm red wires between them, a high collar | open |
| `orbit` | a pale pressure suit, a red ring for a helmet, air hoses, lacing | shut |
| `iron` | olive painted plates over padding, a lit star on the chest | shut |
| `redline` | black leather to the shins, shut on a slant, a line of red light along its edge | shut |
| `sheepskin` | the sentry's long brown hide, pale wool over the collar, the cuffs and every edge | open |
| `bear` | a whole brown bear to the knees, a belt with a star, a strap across | shut |
| `wolf` | long black leather with a grey mantle of fur, a chain across, red light along its edge | open |
| `icebear` | a short white fur all over, no red lines on it (asked 2026-12-31), steel clasps | shut |
| `sable` | a whole black sable to the shins, frost on its ends; no star: a rich man's (`drive-yuri.md`) | open |
| `cosmonaut` | a heavy canvas suit of around 1960, laced up the front, a bronze ring for the glass | shut |
| `labcoat` | a scientist's long pale coat, pens in the pocket, a half belt behind | open |
| `chemist` | a buttoned smock under a long brown rubber apron, two glass tubes in its pocket | shut |

The four furs: "Add some robo-communists with big fur jackets as well" (2026-12-29). Their fur is grown by
`army-furs.ts`, one line for each animal; belts and straps press it flat. None is the pirate captain's
dark one (`drive-pirates.md`).

- **Sign**: a red star, as on the hats, and nothing else. No flag, letter or badge of a real unit.
- **Shut** ones take the place of the chest under them; under open ones the robot's own chest shows.
- **Shoulders** are the straight, padded ones of the biker jackets (`drive-biker-gangs.md`).
- **Under the waist** each hangs in two halves that follow the legs, so he can stride.
- **Sleeves**: only the shirt's roll up, over the robot's own forearms.
- **Trousers**: khaki, dark with a red stripe, pale canvas or grey-green, in tall soldier's boots with a
  round toe (`army` in `rebel-trousers.ts`).
- `fine` off, for a phone, sews them with less than half the triangles.

## Leather bags

"Like bags behind them as well" (2026-12-29). `components/robots/army-packs.ts`, four more packs:
`rucksack` (a blanket roll, a mess tin, a short spade), `radio` (a field radio in a leather case),
`miners` (a wooden frame with a trunk, rope, a lit lamp and two crossed picks, the miners' sign) and
`mapcase` (an officer's flat case at the hip, a pistol case in front). Their straps lie on whatever the
robot has on.

## From the mine to the generals

"Show me how it mixes with the miners … you get the miners, then the communist sort of generals,
armies" (2026-12-29). `MILITIA` in `components/canyon/militia.ts` are the ones between: a miner's head and
pick with a soldier's coat, boots and bags. `comrade` ties a red scarf on anybody. They stand nowhere in
the game yet.

## Cosmonauts

"Russian communist cosmonauts with the glass dome on their heads and the suits. Very old school vibes"
(2026-12-29). `COSMONAUTS` in `components/mothership/cosmonauts.ts`: faded orange, bone and army green. The suit
has bellows at the shoulders, elbows and knees, an enamel box with two dials on the chest, thick rubber
hoses and a coil of line at the hip. With it go `space` trousers in boots with a steel toe and a lead sole,
the pack `air` (two steel bottles) and `dome`, the glass bubble of the robot builder. They belong in the
abandoned space station.

## The comrades

"A scientist is definitely needed, scientist costumes", "a few colonels with lots of medals on their chest", and
"the radio operator and the chess game Cosmonauts" (2026-12-29). `COMRADES` in `components/mothership/comrades.ts`:

- `professor`: his brain under glass, thick glasses, the lab coat. `chemist`: goggles, apron, long rubber gloves.
- `operator`: headphones as big as his head, a microphone, a padded jacket, a red scarf.
- `chessWhite` and `chessBlack`: two old cosmonauts in their suits, without the glass, in warm hats.
- `colonelGreen`, `colonelGrey`, `colonelBlue`: officer jackets with `medals`, and no strap across them.

The medals (`army-medals.ts`) are made up for this world: a star, a gear, a planet, a rocket and the miners'
picks. None is a real decoration. They hang on one side only, on the right as you look at
him: three rows, with ribbons over them, and a star at the throat (asked 2026-12-29: "they don't need all those
medals on the left and that extra row at the bottom on the right when I look"). Chess board, clipboard and gestures belong to the rooms, not to the people.

## The painted star

"A painted star on the torso or on the back of the jackets of some of the communist workers. That looks a
bit faded, like old paint", "big and centered" (2026-12-29). `star: 'chest' | 'back'` on any robot,
`components/robots/painted-star.ts`. On the chest it is on the bare metal, also under an open jacket, and on the
cloth of a shut one. It follows every fold, and is bleached and chipped, but all five points stay whole.

"All the Russian guys should have a big red star on the back of their jackets, or their lab coats, or their
army jackets in the army room, the Russian racing room" (2026-12-30). So everybody in the headquarters, in
the communists' racing station, in the parade before the Canyon Race and at the party after it has
`star: 'back'`: half a metre across, over whatever he carries there, on a fur on top of the hair. To keep it
free the guards have no bags and the soldiers indoors no blanket (`light`). In the parade and at the party,
whose people are drawn once into a file, the star is a shape of its own (`solidStars`). Yuri has none: a rich
man's coat. Nor have the cosmonauts with their bottles on: "no red star on chrome bottles at the back"
(2026-12-31). The two old ones at the chess board, without bottles, keep theirs.

## In the robot builder

All sixteen are jackets there; the trousers and the boots are under Legs and Cloth. The painted star is under Paint.
