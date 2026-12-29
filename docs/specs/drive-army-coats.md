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

- **Sign**: a red star, as on the hats, and nothing else. No flag, letter or badge of a real unit.
- **Shut** ones take the place of the chest under them; under open ones the robot's own chest shows.
- **Shoulders** are the straight, padded ones of the biker jackets (`drive-biker-gangs.md`).
- **Under the waist** each hangs in two halves that follow the legs, so he can stride.
- **Sleeves**: only the shirt's roll up, over the robot's own forearms.
- **Trousers**: khaki, dark with a red stripe, pale canvas or grey-green, in tall soldier's boots with a
  round toe (`army` in `rebel-trousers.ts`).
- `fine` off, for a phone, sews them with less than half the triangles.

## In the robot builder

All eight are jackets there; the trousers and the boots are under Legs and Cloth.
