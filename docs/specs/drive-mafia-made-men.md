# Drive: the old-school Boss and his gunman

Two robots of the Robot Mafia, dressed the old way. The Boss is meant to replace the Boss in `components/tower/gang.ts`; the gunman is new and stands beside him and Crocodile Jack.

## Asked

Vikash, 2026-12-27, after seeing Crocodile Jack next to today's Boss:

- "I'm gonna need a mafia robot with that machine gun, with that old school Tommy gun. Next to him."
- "The other big boss is to be completely redefined. It's alright for now, but we're gonna need to improve it profoundly."
- "With the hats not too tilted, sunglasses, real old school mafia and Tommy gun. Black robot."
- After the first pictures: "make the Mafia [suits] just black, maybe light stripes, not too heavy, and their hats also more simple, and also like pulled down. And no need for the side of the glasses, since they're robots."

## Who they are

- Both: black iron robots. A plain machine's face: sunglasses, loudspeaker ears, four steel ribs to speak through, a jaw plate edged with brass. No brow, no nose, no mouth. Black cloth with faint stripes. Plain black hats, straight and pulled down to the glasses. The sunglasses have no arms.
- The Boss: as big as before. Double-breasted black suit, dark red tie, black overcoat over his shoulders, round gold sunglasses, two-colour shoes, one heavy gold chain. His Tommy gun is trimmed in gold.
- The gunman: leaner. Black waistcoat, white sleeves rolled above bare iron forearms, black tie, square black sunglasses, a watch chain. His Tommy gun is plain steel.
- The Tommy gun: walnut stock and two grips, finned barrel, slotted brake, round drum with its winding key. The drum's flat face looks the way the gun does.

## How they are built

- `components/mafia/`: `tommy.ts` (the gun), `heads.ts`, `made-men.ts` (clothes, arms, stances), `skin.ts` (one skin draws all of it).
- They stand on the gang's bones, so whatever moves the gang can move them.
- `madeMan(who, env, fine)`: `fine` 1 is for a portrait, 0.4 for a phone (under 100,000 triangles each, one drawing).
- Stances: `easy`, `ready`, `aim`. `take(robot, who, stance)` puts the left hand exactly on the front grip when the gun takes two hands.

## Not yet

No place in the game opens them. Today's Boss stays in the fight at the radio tower until Vikash has chosen.
