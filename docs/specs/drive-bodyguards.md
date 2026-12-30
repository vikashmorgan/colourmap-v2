# Drive: the bodyguards

Men in black suits who listen to something you cannot hear. They stand with the Robot Mafia, with Crocodile Jack and, in heavier coats, with the communists.

## Asked

Vikash, 2026-12-29:

- "Some of those guys in suits, we can use them for the mafia. It's like people in suits, and they have une oreillette, so they have like that rounded pigtail stuff that goes to the ear. And they have a finger on their ear because they're listening. They're like bending their heads. And they can be used in the mafia, they can be used with Crocodile Jack."
- "We can also do some like a bit more Soviet for the Soviets, for the communists, or use the same ones. They also work."
- "They're like secret agents."
- For Jack's yoga: "he has like secret agent guys or mafia guys like around him, you know, protecting the zone while he does the yoga, like talking on the earphone or like with a suitcase or with a Tommy gun and so on, like securing the zone, looking left and right and so on."

## Who they are

Robots like the rest of the gang, and one crocodile. That they are robots and not people is our reading.

- `agent`: black iron, bare head, square dark glasses, black suit, narrow black tie.
- `hat`: the same with a plain black hat.
- `pale`: a steel head in round glasses, his wire black.
- `broad`: as big as the Boss, double-breasted.
- `crocodile`: Jack's kind, in a black suit and sunglasses.
- `ushanka`: grey greatcoat, two rows of brass buttons, red tie, grey fur hat with a red star.
- `leather`: long black leather coat with a belt, black hat, a small red star on the lapel.
- `suitcase`: black hat, round glasses, an old red-brown leather case with brass corners in the left hand.
- `tommy`: bare head, the gang's Tommy gun across his chest.

All of them have the earpiece on the right: a pale bud, a wire over the ear, and behind it a coil like a telephone's, down into the collar. No brow, no nose, no mouth on the robots; the ribs they speak through are dark.

## What they do

One after the other, never two in step:

1. `watch`: hands folded in front; he looks to one side, a while, then to the other.
2. `listen`: two fingers on the earpiece, the head bent down and toward the hand.
3. `report`: still listening, the left cuff comes up to the mouth.

The one with the suitcase never lets go of it: he only listens. The one with the Tommy gun keeps both hands on it, swings it with his eyes, and bends his head when he hears something.

When you come near one at the lake he turns his head to you.

## Where they stand

- The mafia's restaurant: `broad` where you come in, `agent` by the arch.
- Jack's lake: `crocodile` and `agent` behind Jack.
- Jack's yoga on the water: `crocodile`, `suitcase` and `tommy` round him.
- The generals' hall: `leather` beside the general, `ushanka` where the rows begin.
- On a phone only the first of each pair.

## How it is built

- `components/mafia/bodyguards.ts`: `new Bodyguard(who, env, fine, from)`, then `update(t, you, dt)`. `from` is where in his round he starts. `hold(duty)` keeps him in one thing, for a picture.
- They stand on the gang's bones. The hand is put on the ear wherever the head goes.
- `fine` 1 is for a portrait; 0.4 for a crowd (under 100,000 triangles), 0.3 for a phone (under 50,000). Each is one drawing.

## Not yet

- `hat` and `pale` stand nowhere in the game.
- They do not fight, walk or speak.
