# The games: the Twins at the Rebel gate

Two yellow robots who guard the way into the Rebel town (`drive-towns.md`), and their story.

## Asked

Vikash, 2027-01-01, with a picture of the two: "These 2 guys two rebel twins in the town. With a. Story about them and later will have a quest". Then: "They decent [defend] the entry left and right".

## How they look

- As in his picture: ochre paint chipped to dark metal, a round head that is nearly all one wide glass, a seam like a smile under it, one straight aerial, a shield of a chest. Sand cloth as a hood, round the neck and round the waist; wide sand trousers turned up over bare metal feet.
- They are the same in every part but one: **Dusk has black glass, Dawn has copper glass**.
- `components/mothership/rebel-twins.ts`.

## Where they are

- Just inside the two towers of the gate. Coming in from the desert, Dusk is on your left and Dawn on your right. They turn their heads to you.
- They guard, but they never block the way: you can walk in without a word.
- Within 13 m the header reads "The guards, Dusk and Dawn", and there is a button **Talk to the twins** (E on a keyboard).

## The talk

- You stop before them. Whoever speaks is seen close, and the other looks over at him; while you choose you see both, with you between them. They speak from the Rebels' canvas box (`drive-talk.md`). Meanwhile the stick, the roll button and the header are away.
- You can ask who they are, why they guard the gate, and what worries them, in any order, and leave at every question. The second time they know you.
- Plain words first: every line says what happened, where and why.

## Their story

The names and the story are Claude's proposal. Vikash has not confirmed them yet.

- They were cut from the same sheet of yellow metal on the same morning, to work in the old mine.
- One day the foreman needed only one of them. The other was scrap. So both left, three days on foot, until they saw the gate.
- Uncle Jim let them in and asked what they could do. They said: "We stay together." He gave them the gate, one side each. Dusk watches at night, Dawn by day.
- They share one radio line that only the two of them can be on. For nine nights there has been a third voice on it, from the old mine, and it knows their names. The sheet of metal was big enough for three.

## Later: the quest

Not built. The talk leaves it open: they are still listening for the exact place, and will ask you when they have it. The thought is to go to the old mine and find the third one.

## How it is built

- `lib/art/twins.ts`: where they stand and every line, as data.
- `components/town/twins-talk.ts`: the talk as it runs, its views and its lamp. `components/town/scene.ts` stops you and hands the line to `components/TownWalk.tsx`.
