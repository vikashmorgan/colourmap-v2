# The games: talking

How every character of the games speaks to you, and how you answer.

## Asked

Vikash, 2026-12-29:

- "They say something, you choose how you answer. You get a cool view of the guy after a gesture when they speak to you, and so on."
- "We need to see how we do the cool bubbles of speaking. And the whole interaction with the options you have for the answer."
- Of four styles: "Scrap iron but paint on it not so loud and disconnected." "Paint must be like the paint we have in the game. On the bikes. You know, like that old paint that we use on the motorbikes and on the robots."

Vikash, 2026-12-31, for the teams:

- "If you link it to the text box for each team, it has its own colors and design. Like it's brown and red jackets, and red jackets for the industrial … it has to be readable." For the Mafia (he said "the Italians"): "it's like typewriter. It's for newspaper stuff."
- "Miners Russians dust Riders rebels. Each have their typo. Aliens have neon light and futuristic style. Always make it readable."
- Of the picture of all the boxes: "Perfect. No need for the arrow be low [below], and Crocodile Jack is part of the mafia."
- Of the Dust Riders' box in the game: "No need for white contour on box and scavengers need a rusty metal box." So no box has a white or cream line round it.
- "And no symbols needed for all the boxes." So no logo, no star.

## What you see

- **His words** are stencilled on an iron plate. The plate goes with his face; there is no arrow on it. The words come as fast as he says them.
- **The paint** is that of the bikes: one solid old colour, chipped to dark metal along the edges and round the bolts, hardly in the middle. No speckles. Each speaker has the paint of his own body or coat; the letters are cream or dark brown, whichever reads better on it (at least 4.5 to 1).
- **Each team has its own box** (`lib/art/talk-teams.ts`), with its own letters:

| Team | Box | Letters |
| --- | --- | --- |
| Robot Mafia, with Crocodile Jack | a newspaper cutting | typewriter |
| Russians | the red enamel sign of a factory | Kelly Slab |
| Miners | brown iron in a copper band | stencil |
| Dust Riders | dark leather with one brown seam | heavy slab |
| Rebels | desert canvas sewn by hand | brush |
| Blue aliens | dark glass in violet and red neon | wide, futuristic |
| Pirates | a torn black flag, red strokes | black letter |
| Scavengers | rusty metal, a patch welded on | cut out |
| Lizard men | dark red scales | carved |

- Readable first: words and names have at least 4.5 to 1 on their box, words 7 to 1; the middle of a box is quiet.
- Who has no team (the detective, the keeper of the radio, the postman) keeps the iron plate. So do your answers, always in yellow: you know at once what is yours.
- **Your answers** are plates in your own yellow, hanging on chains, one under the other at the bottom. They come once he has said his question.
- The one you pick comes forward, the others fall, and he goes on after about a second.
- On an upright phone the plate is over his head, or under his chin where there is no room; never on his face. On a wide screen it is beside him, and the answers are at the bottom right. On a phone held sideways they stand in two columns.
- His name is on the plate when somebody begins to speak, not on every plate after it.

## How you answer

- Touch or click: a tap on an answer. A tap anywhere else, or **Go on**, first shows the rest of his words, then the next ones.
- Keys: 1 to 9 pick an answer; up and down walk through them and Enter takes the one that is lit; Space and Enter go on. They follow what the player has set on the Keys page (`drive-keys.md`).
- With reduced motion everything is there at once, and nothing swings.

## The camera

`components/talk/framing.ts`: views of the speaker by name (rise, close, collar, under, wide, palm, point, low, two, beyond), and the look past your shoulder while you choose. They are told from the two heads, so they work for any two who face each other, also when one kneels. The picture slides so that his face leaves room for his words. No scene uses them yet: the first is the biker's station mission.

## How it is built

- `lib/art/talk.ts`: a talk as data (`Beat`, `TalkChoice`), what follows what (`TalkRun`), the paints (`COATS`), and where the plate goes. No three.js.
- `components/talk/Talk.tsx`: plate, answers, keys. `enamel.ts` paints the iron.
- A scene gives `<Talk />` the line, the choices, the paint, and `mouth()`: where his face is on the screen, asked every frame (`mouthOf` in `framing.ts`).
- `team` on `<Talk />` gives him his team's box; `components/talk/boxes.ts` paints it. A new team is a line in `TEAM_BOXES` and its letters in `talk.module.css`.
- A choice with `cut` is taken in the same frame, for something that happens in place of a word.
- Used by Crocodile Jack (`drive-jack-lake.md`), the keeper of the radio and the detective (`drive-story.md`). The chief of the lizard men has them too (asked 2026-12-30: "overlapping, was the stuff I was supposed to answer. So it was unclear because I couldn't read what he had said").

## Not yet

A sound of the voice. A real phone.
