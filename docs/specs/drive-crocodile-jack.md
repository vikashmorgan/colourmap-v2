# Drive: Crocodile Jack

The second great mafia boss of Mars, beside the Boss of the Robot Mafia.

## Asked

Vikash, 2026-12-27:

- "I need a bad boy that's a crocodile, a fat crocodile gangster with golden chain. He's the other big mafia boss next to the robot mafia boss."
- "That's exactly the guy I want for the boss … big and strong, large body type." The guy is Crocodile Jack from Billy the Pineapple's comic (`lib/billy-comic.ts`).
- On the page "Jack Before The Day Begins" (`panel-61.webp`): "the first image is perfect. Then we can just do him standing up."
- The shirt, the same evening: "just one color, just like a dark green … maybe with light, like flower motifs in the same color as his shirt, so it's very light and subtle. That just reduces information."
- The necklace, later that evening: "Just a gold coin is perfect, instead of the J on his necklace."
- His den: "No need for the whole cityscape behind his secret base."

## Who he is

- Fat, big and strong. The belly goes out over his belt.
- Green scales, lighter under the jaw and on the palms; a crest of plates down the neck and along the tail.
- A long grin with teeth outside the lips. Black sunglasses, always.
- A long black fur coat, worn open. Shirt in one dark green, with flowers in the same green that you only just see, collar open. Dark trousers, black crocodile boots.
- Gold: a plain chain, a heavier one with one big plain gold coin, buckle, rings, a watch on the left wrist, a bracelet on the right.
- A lit cigar in the right hand, a glass of golden juice in the left.
- He is an animal, not a robot. He is as tall as the Don.

## How he is built

- `components/croc/`: `head.ts`, `jack.ts` (body, clothes, poses), `skin.ts` (one skin draws all of it).
- He stands on the gang's bones (`components/tower/robots.ts`), so whatever moves them can move him.
- `crocodileJack(env, fine)`: `fine` 1 is for a portrait, 0.7 for a computer that draws much else (under 300,000 triangles), 0.4 for a phone (under 100,000 triangles, one drawing and the glass).
- Poses: `toast` and `pleased`; `idle(pose, t)` makes him breathe.

## Where he is

At home on his lake: `docs/specs/drive-jack-lake.md`. No fight with him yet.
