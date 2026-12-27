# The pirates

The people of the pirate side of the space game: `components/pirates/`, `lib/art/pirates.ts`.

## Asked (2026-12-26, by voice)

- "I loved the fur textures … on Dalí's pet animal. So a big fur jacket for one of the pirates."
- "Or lizard jackets, lizard fabric, or like crocodile kind of fabric."
- "They don't look like Disney cartoon pirates. More like badass space robot pirates."
- "Dudes with long hair", then "hair is not for robots. So you can do a human one."
- "Pirate is a term, and it's also a vibe. But it doesn't have to be too cliché pirate."
- Which of the three go in: "Yeah, all of them."
- "We can also add lizards … biped robo lizards. Are part of the pirates' and some of them have cool
  jackets." "They can also have no jackets as we have now."
- "When I mean cool jackets, generally I imagine them having open jackets. Without the buttons being
  buttoned."
- After the first pictures, on Hask: "I don't like his face and his mask … one more like MF Doom, one
  more like just black glass"; "an armor breastplate without the orange line in the middle"; "we'll
  use different heads of it for more characters." The fur stays.
- On Hask again: "The pants can be improved, like the pants that I liked. And the jacket and movement
  as well. A bit more relaxed. And the breastplate looks too medieval … I'd like it to be more
  robotic." Of three robot chests the smooth one was chosen.
- On the crest: "We'll use all the crest ones." "A bit more forehead … the top part stays up as it is."
  "Brown crests that fit with the fur jacket for some of them."
- On the boss with the light blade (Dec 27): "a golden chrome breastplate color, because that's the
  color of his head. It needs to adapt."
- On Tamber's head: "really, really good. So more heads like that", without "the yellow eye inside":
  "one big yellow eye in the middle, like a Cyclops version, or more antennas versions", "or just the
  eye". "The textile doesn't fit with the leg. It crosses, overlaps." "I don't like that belt."

## Rules

- Every jacket and coat hangs **open**. None has buttons.
- Robots have no hair. Fur is something they wear.
- On the eight heads: "Number 3, the eye is too small. And number 2, it doesn't need to have the yellow
  inside, just the black glass is good enough."
- Then: "the head of the general needs to be more interesting. I think the one-eyed is great. 2 more
  variations of that one-eyed copper one … That should be the one we use for the general."
- No hats, hooks, eyepatches or skulls. Nothing glows on a chest or a belt.
- A coat falls round the legs, never through them.
- They talk little, and calmly.

## Who

| Who | What | Wears |
| --- | --- | --- |
| **Captain Hask** | robot with a copper head and one great eye of black glass, its lid half down, under a brown crest; two smooth shells of golden chrome on the chest, trousers with knee patches, boots, a red light blade held low | a great loose brown fur coat, a little lighter toward the ends and dusty at the hem, with no pale tips (asked 2026-12-27: "less of those spikes of color … like dégradé so that it looks dustier on the bottom part") |
| **Dray** | the one human: long brown hair, short beard, hands in his pockets | a red crocodile jacket, horn plates on the shoulders and down the back |
| **Tamber** | brass robot of the shipyard, a window of black glass and two breathing cans, banded armour, a ray rifle over the shoulder | a long coat of small lizard scales |
| **Skarn** | broad robot lizard | a black crocodile jacket with a fur collar |
| **Vesk** | thin, crested robot lizard, leaning on a ray rifle | a long coat of old burgundy hide, slit for the tail |
| **Grit** | thin robot lizard, low in the knees, an unlit hilt in hand | nothing: bare copper |

The lizards have the same two bodies as in the light blade fights (`drive-blade.md`, "The lizard
men"), without the drifter's hat. The names and who wears what are proposals.

## Heads, breastplates, belts

Each is its own piece, so any goes on any robot (`heads.ts`, `armour.ts`). Hask is
made in `captain.ts`: `head`, `chest` and `brush` say what he wears.

- Heads: `visor` (black glass in a bell), `cyclops` (one great round of black glass,
  with no light in it), `eye` (one big lit eye),
  `aerials`, `crown` (seven aerials), `glass` (all of the face black glass), `mask` (a hull plate beaten
  into a face, our own design), `warlord` (that mask with a crest and aerials).
  Two more one-eyed ones for a general: `marshal` (a hood and a heavy lid over the eye, plates that
  slide over the crown, hoses) and `regent` (a ring of bolts, rays over the face, a comb of fins).
  Without their crest another one, such as the Roman brush, can stand on them. In brass or in iron.
- Breastplates: `cuirass`, `bands`, `twin` (two plates and three buckles), `hull` (cut from a ship).
- Robot chests, for Hask (`captain-chest.ts`): `shell` (two smooth shells with gills, his), `window`,
  `blocks`. No straps, buckles or belly plates. The metal follows the head: golden chrome under a
  copper head, worn iron under an iron one.
- Belts: `buckle`, `crossed`, `links` (iron plates), `pouches`.

## How they are made

- `buildPirate(kind, env, fine)` gives a group in metres, feet at y 0, facing +z, about 1.9 m tall (Hask 2.5 m
  with his crest).
  `update(t, look)` breathes and turns the head toward `look` (radians), as far as that neck goes.
  A lizard's tail sways. `thin(share)` draws fewer hairs. `dispose()` gives everything back.
- Leathers are drawn by the shader, never a picture, in metres of cloth.
- Long hair falls by its own weight from the scalp, off the shoulders, once, when he is built.
- Pieces that share a paint are joined, so each pirate is at most 25 pieces to draw. Hask bends at
  every joint and his chest has its own polished metal: he is at most 53.
  His trousers are the Rebels' (`rebel-trousers.ts`): one cloth that bends, from the belt to the boots.
- Hask can walk (`gait.ts`): slowly, his weight over the foot that is down, which does not slide. In
  the ball room he stands on one leg with the other thrown out.
- On a phone (`fine` false) each is under 125,000 triangles and 5 MB: fewer, wider hairs, and bigger
  cells in every skin.

## Three more robots

Asked 2026-12-26 with sixteen pictures: "U can make more robots for the pirates"; "Arms and breasts are
cool. Don't copy them exactly." Vikash has not chosen between them yet; the names are proposals.

- `buildRecruit(id, env, fine, armed)` in `recruits.ts`: **bragg** (a boiler of a chest, thin upper arms,
  huge forearms, two flues), **fathom** (a padded leather suit, valves, two tanks), **splint** (bare rods,
  an open waist, one hard shoulder). They stand and walk like Hask; `armed` puts the shipyard's ray rifle
  low in the right hand.
- On a phone every part but the head goes into bigger cells (`coarse.ts`): each is under 125,000 triangles.

## Where

In the pirate mothership's ball room (`drive-mothership.md`). Their real home is the pirate town, once
it is in the game.
