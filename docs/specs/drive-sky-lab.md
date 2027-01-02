# Drive: the aliens' Sky Maps lab

A pavilion on Mars where the blue aliens (`drive-blue-aliens.md`) work on Sky Maps: screens in three dimensions float over six benches, and you try their ideas with your hand. What works here goes into the app, and what the app finds comes back into the game.

Since 2027-01-02 it is the workshop of the Design room of the Sky Maps compound (`drive-sky-compound.md`): you come in from there, and **The compound** leads back.

Route: `/space-robots/sky-lab`. `?at=cards|boxes|building|shapes|light|bodies|table` opens you at that place.

## Asked

Vikash, 2027-01-02:

- "we use the bodies of the robots or of the aliens, the construction of it for the video game … for like shapes of light, shapes of heat, and vocabularies of dances, so that they all then come back to the video game or to experiment with the app"
- "how can the video game be the lab where we work with graphics and ideas for what's the future of UI, interaction design with technology, so the aliens would have like those entire platforms. That's like this research lab with all these 3D sort of screens floating in the air, with the elements of sky maps. So it's like the lab where they're working on sky maps."
- "the heat shapes need to be much more abstract … like within a solid movement of the bodies that's already defined … more like heat, oil lamps, lava lamp kind of style … So you don't need to recognize there's an alien or a robot. It's just lava lamp beings."
- "the lava shapes seem to not have like the features like the legs or the arms very clear, so you can clarify that. So that we understand what those heat shapes, lava shapes do" (the same day, later; and it should not be frozen)
- "the whole exploration of the different themes and a real sense of intelligence for the lab of how we work on it"

Everything else here is a proposal: the pavilion, which idea stands on which bench, the table, who works there.

## The room

- Grown, not built: fourteen ribs lean together round an open eye, dusk on Mars between them. Mushrooms grow along the edge.
- **The table** in the middle has the eight themes of Sky Maps as cards. Choose one and light runs out through the threads in the floor to every bench, and all six show the sign of that theme. A cloud of light over the table takes its form too.
- **Six benches**, one for each family of the Sky Maps design book. A blue alien in a linen coat works at each, and what floats goes where their hand sends it. Beside it hang the notes: the question, what we know, what comes next, in the words of the design book.

| Bench | The question | Three ideas |
| --- | --- | --- |
| The cards | How do you look through plans without getting tired? | One ring, Two rings, Spiral (a month, the same weekday over itself) |
| The boxes | How do you choose without thinking too hard? | Boxes, Wheel, Burst: the same forty tiles |
| The building | Can a city show you when it is alive? | Week, Tower, District |
| Melting shapes | How does a group of people look before they meet? | Apart, Leaning in, One body |
| The light | How does the app feel calm? | Wishes, Gathering (a constellation), A plan (the sphere of triangles) |
| The bodies | Can one body live in the app and in the game? | Alone, In step, Together: each theme has its own move |

## What happens

1. The atom, "To the Sky Maps lab". Then the whole room, and the camera comes to your shoulder.
2. You walk, run and roll. You cannot walk through a bench, the table, a mushroom or anybody, or out between the ribs.
3. Near a bench: **Try the cards** (or Enter). The camera glides to it. **Touch to warm it. Drag to turn it.** What you touch warms up and comes to you; a body reaches for your hand. Arrow keys turn it too. Three buttons change the idea, and the same tiles, stars or limbs fly over into it. **Step back** (or Escape) lets you walk on.
4. At the table: **Choose a theme**, eight coloured squares.
5. Held upright, a phone shows the notes as text under what floats, because the sheet in the air is out of the picture.

It is a place under "Free roam", "Other places". Nothing you do in it is stored.

## How it is built

- Page `/space-robots/sky-lab`, `components/SkyLab.tsx`.
- `lib/art/sky-lab.ts`: themes, benches and their words, where everything stands, where you can walk, the picture at each bench. `lib/art/sky-lab-shapes.ts`: every idea as plain numbers (tiles, ink, constellations, the moves of the bodies; `lava` turns a moving body into warm wax with clear arms, legs, hands and feet, no face, always swelling and flowing). Both without three.js.
- `components/sky-lab/scene.ts` puts it together on `components/jazz/bar-scene.ts`, which has the walking and the camera. `room.ts` is the pavilion, `people.ts` the aliens, `notes.ts` the sheets, `colour.ts` the colours all shaders share.
- What floats is one of three kinds (`floating.ts`): `tiles.ts` (cards, boxes, windows: one mesh), `heat.ts` (ink and bodies, worked out at each point of the picture) and `stars.ts`.
- **A new idea** is one more way in `sky-lab-shapes.ts` and its name in `BENCHES`. It goes into the design book first.
- On a phone: fewer sides and steps, half the cloud. Under 1,200,000 triangles, you included. Not measured on a real phone.

## Not yet

- Sound, and talking to the aliens.
- The finished heat and light characters, whose moves are being worked out apart from this, in place of the simple ones here.
- A door to it from the towns.
