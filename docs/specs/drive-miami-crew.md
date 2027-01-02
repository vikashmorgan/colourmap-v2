# Drive: the Miami crew

Eight smooth ones in pastel suits, printed shirts, bell bottoms and bandanas. They party at Crocodile Jack's and stand in the jazz cellar.

## Asked

Vikash, 2026-12-30: "Show me Miami Vice characters. I mean, especially the clothing, like Pat Def, bandanas, a bit of like 60s mafia. With Miami Vice suits and shirts, using elements from what we have, but developing on it, and put some of those guys around the crocodile, like partying at his house, and we're gonna put them on the rooftops with the tech guys on top of the city, and then the jazz clubs. Show me the characters."

"Pat Def" is read as pattes d'éph, bell bottoms. The names below are ours and appear nowhere in the game.

## Who they are

Three robots, four blue aliens (`drive-blue-aliens.md`; asked 2026-12-30: "Make some of them Miami Vice guys around the crocodile") and one crocodile, on the Mafia's bones. No real person and no character of the series is copied. All wear bell bottoms; the robots and the crocodile wear sunglasses, the aliens show their eyes.

- `flamingo`: pink linen suit over a turquoise T-shirt, sleeves pushed up. A blue alien, his leaves combed back.
- `aqua`: turquoise jacket, wide white collar over it, white trousers, white hat, gold coin on a chain, black iron.
- `palm`: shirt with palm leaves, red bandana at the neck, gold coin on a chain. A blue-green alien with gold rings in his fins.
- `sunset`: ivory jacket over a black T-shirt with a setting sun, bandana at the neck, orange trousers, steel.
- `coral`: 60s waistcoat, black shirt with sleeve bands, narrow tie, ochre bandana at the neck, violet trousers. A red alien with long veils.
- `deco`: green and gold shirt of fans, white collar, bandana at the neck, plum trousers. A light blue alien with two antennas and a gold ring in each ear.
- `lilac`: the big one, double-breasted in lilac, pink bandana on the head, black iron.
- `mint`: Jack's kind, double-breasted in mint, bandana at the neck.

The robots' faces, as with the rest of the gang, are plainly machines: dark ribs to speak through, no nose, no lips.

## What they do

`cool`, `drink`, `shades` (two fingers at the glasses), `dance`, `groove`, `talk`, `show` (arms wide open) and `lean` (forearms on a rail 1.13 m high). `flow` is for the aliens: their slow dances (`drive-blue-aliens.md`). Nobody stands quite still, no two are in step, and they look about.

## Where they stand

- Jack's lake: all eight on the terrace. They turn their heads to you when you come near. On a phone `flamingo` and `palm`; for them the two who sip at the far rail and the woman at his desk are left out there.
- The jazz cellar: `aqua` and `flamingo` at the end of the bar, `coral` by the pump, and `palm` dances among the tables. They move with the tune. On a phone `aqua` and `palm`, and one guest fewer at the bar.
- You cannot walk through them.

## How it is built

- `components/mafia/miami.ts`: `crewRobot(who, env, fine, glass)`. Jacket, shirt and trousers are soft pieces over the joints; bell bottoms are `Legs.bell` in `made-men.ts`.
- `components/mafia/miami-moves.ts`: `crewPose(who, act, t, look)` and `new CrewGuest(who, act, env, fine, shift)` with `update(t, you, dt)`.
- Prints and bandanas are drawn by the Mafia's one shader (`components/mafia/skin.ts`), without image files.
- `fine` 1 for a portrait, 0.4 on a computer (under 115,000 triangles each), 0.3 on a phone (under 55,000). Each is one drawing.

## Not yet

- The roof club with the founders is pictures only (`drive-jazz-bars.md`), so there they stand only in pictures. `lean` is made for its rail.
- They do not walk, fight or speak.
