# Drive: the three musicians

Three who play: two robots, a saxophonist and an old Delta blues man, and a blue alien with an electric guitar. The saxophonist is the lost genius the story looks for.

## Asked

Vikash, 2026-12-29:

- "I think the whole story should be about a genius who's a musician. … He's like this genius musician who broke down and once destroyed his life. … And he plays the saxophone, so we need to see shots of how you make a robot play the saxophone, what kind of head he would have, and how we make him very unique and recognizable. Like an old school jazz man, beats generation, cool guy."
- "He still plays."
- A "badass blues dude playing guitar", a "hippie electric guitar dude purple flannel jacket flower shirt" with an afro. "Two different ones 1 acoustic blues Delta guy  1 Jimi guy."

After the first pictures, the same day:

- "improve the hands, the arms, the gesture of the saxophone player, so there's a much more gesture. Better gesture. And also the guitar guy, guitar a bit lower, a bit more loose, and more gesture as well."

2026-12-30, with a picture of blue alien head 47:

- "Make Jimi Hendrix guy be a guy like this. Even a bit more afro. Like a little bit longer hair still. And more groovy retro. His jacket had too much details. I don't like the checkerboard jacket. … it had to look more like velvet. Like velvet, cowboy, veste en daim. … with the strings at the bottom … Purple red or something."

2026-12-30, after the film of him in the club (this look replaces the suede jacket):

- "The Jimmy dude should have yellow eyes, a long robe, like a long robe de chambre, purple, velvet purple. No need for the yellow stuff under. And then he has a groovy shirt behind it and pattes d'éléphant. His guitar can be yellow. And he must have a mustache. But of course with the alien style. A bit like the biker mustache … And his eyes should be warm yellow. And he should have more badass expressions."

## Who they are

- **Solace** (the name is a proposal). Blue paint, chipped. Sleepy round glass eyes in brass rings, with lids that shut when he plays. A black pork pie hat with a cream band. No mouth: a brass socket that the horn plugs into. His chest is open iron, and in it hang red leather bellows, so he is the robot that breathes. A ruined white dinner jacket with black lapels, a dark red bow tie undone, two-tone shoes, a black silk band round his middle. His old tenor horn has lost its lacquer and glows inside when it is loud. Three other heads exist to choose from: `beret`, `valve`, `hammer`.
- **The Delta man.** A tan tin head whose lid opens over a line of light when he sings. A road hat bleached by the sun, a linen shirt with braces, sleeves rolled over iron arms. He sits. A steel guitar with a round resonator, the neck of a bottle on his little finger.
- **The electric man.** A blue alien, not a robot: a violet blue face without a nose, warm yellow eyes under heavy lids, a low brow, and a drooping biker's moustache of soft dark purple arms, the same flesh as his hair. A long afro of soft arms from blue to purple, a ball at the end of each and a small light in some. His face follows the music: he scowls, smirks with one brow up, howls when it is loud, and in a solo he shuts his eyes now and then. Four fingers and a thumb, a light on every knuckle. A long dressing gown of plain purple velvet with satin shawl collar, cuffs, edges and lining, open and untied; its skirts hang to his ankles and swing. Under it a groovy shirt of big waves in cream, coral, pink and blue green with a big pointed collar open over a chain, wine red flared trousers, a yellow guitar of its own shape.
- The two robots' faces are plainly machines: no nose, no lips, no teeth. Nobody is a copy of a real musician.

## How they are built

- `components/band/`: `players.ts` (clothes, bellows, how they play), `heads.ts`, `horn.ts`, `guitars.ts`, `hands.ts`, `skin.ts` (their cloth).
- The alien: `alien-head.ts` (face, neck, chest, lids; the expressions are three ways its points can go, set by `mood`), `alien-hair.ts` (afro and moustache, each one shape that swings in the shader and swings back when his head stops), `alien-hand.ts` (one skin over all its joints, from the fingertips up into the sleeve; laid out like the robots' `Hand`, so the same playing moves both), `robe.ts` (the skirts of his gown: one sheet that hangs from his waist and goes round his legs). On a phone about 129,000 triangles, all of him.
- They stand on the bones of the Robot Mafia (`components/tower/robots.ts`). Their hands hang on the instrument and the arms follow, so a finger never leaves its key.
- `musician(who, env, fine, head?)`: `fine` 1 for a portrait, 0.4 for a phone. Facing +z, feet at y 0, about 4.4 high.
- `man.play({ t, breath, level, keys, fret, strum, lids })` sets one moment. The bellows sink as he blows and fill when he rests; six keys go down one by one. The guitarists' hands move along the neck and over the strings; when an arm is too short, the instrument comes to it.
- **Gesture** (`feel.ts`): `lift` (1 leans back with the horn to the sky, -1 folds over it), `sway`, `turn`, `dip` (knees), `tap` (foot), `rest` (the horn out of his mouth), `swing` (the picking arm thrown up over the shoulder). They come by themselves from the time and the loudness, so a room only has to give `t` and `level`; a film that knows the notes can set each one. The electric man's guitar hangs low and his hips lead; the Delta man stays on his seat and only rocks.
- The jackets hang partly from the hips, so he can bend in them.
- The Delta man needs a seat about 1.02 high, 1.3 wide, 1 deep, its middle 0.35 behind him.

## Not yet

They play in the jazz cellar (`drive-jazz-bars.md`). Not in the story yet.
