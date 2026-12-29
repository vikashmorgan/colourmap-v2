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
| `icebear` | a short white fur in rings with warm wires between, steel clasps | shut |

The last four: "Add some robo-communists with big fur jackets as well" (2026-12-29). Their fur is grown by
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

## In the robot builder

All twelve are jackets there; the trousers and the boots are under Legs and Cloth.
