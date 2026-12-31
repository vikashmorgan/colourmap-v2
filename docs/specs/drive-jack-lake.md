# Drive: Jack's Lake

The home of Crocodile Jack (`docs/specs/drive-crocodile-jack.md`): a round house on legs over green water, at night, with a party going on.

## Asked

Vikash, 2026-12-27:

- "Golden juice, the piranha, illuminated piranha in green water from the lake. And he's living like by the water. And that perfect lake with all the wealthy people."
- "Put that round desk in like the golden ingots … Crystals, a few crystals there, and like packs of money … the pipes with golden liquid behind him."
- "No need for the whole cityscape behind his secret base."
- On the first pictures of it: "Great, you can take it all in."
- The guests: a "badass bikini party vibe good for mafia area", "not for sexy purpose", "attitude and bodies need to be well made".

## The place

- One round house on a terrace over the water, a flat copper dome on a ring of brass columns, golden juice in a glass drum on top and in pipes over the roof and behind his desk.
- Inside: a wooden wall, the round desk with gold bars, packs of money and three crystals, his chair, a glass tank of piranhas.
- Round it: green water lit from below, with 26 piranhas; now and then one jumps. Three lamp boats bring guests. Palms and five low houses on the shore, one moon. No city.
- A jetty of 54 m from the sand to the terrace. You can walk on the sand near it, on the jetty and on the terrace, not in the water.

## The guests

- Ten people and a few robots in long evening coats. All of them are clearly adults, all wear dark glasses and gold.
- Six women in different kinds, "from more human to more robotic", asked Dec 27, with "an element of beauty" and "the feeling of like crop tops": a short teal jacket and cargo trousers; an olive crop top with scarf and mechanical forearms; an open biker jacket with machine arms and plated legs; a human head on white and orange armour; a robot with a white face and dark visor; a robot in black glass and gold. Grown women in proper clothes or armour, natural poses, faces of our own.
- Their figures are those of athletic women, the robots' too, in armour (asked Dec 27: "just so they're defined as women"), and they are feminine "also in the gesture": the weight on one hip, and each her own: a hand through the hair, a laugh, a look over the shoulder, a raised glass, a slow dance, calm.
- Beachwear and evening wear side by side: crop tops, wide high trousers, open shirts, swim shorts, one-pieces with a wrap, a retro two-piece under an open shirt. Nothing skimpy, no suggestive pose, no camera that goes over a body.
- Everybody does something: four dance in a ring, two and two talk, some drink the golden juice, one leans at the rail, others come by boat. They turn their heads to you when you pass.

- Two bodyguards stand behind Jack, a crocodile and a black robot, both in black suits with a coiled wire at the ear (`drive-bodyguards.md`). On a phone only the crocodile, and four of the twelve guests are left out to keep it light.
- The Miami crew parties with them: eight in pastel suits, printed shirts, bell bottoms and bandanas (`drive-miami-crew.md`). On a phone two.

## What happens

1. `in`: you stand at the foot of the jetty. The goal reads "The house on the lake". Three thoughts of yours on the way.
2. `jack`: within 6.4 m of him he speaks. You go on with a tap or Enter, or it goes on by itself; at his question you pick one of three answers. He speaks from the Mafia's newspaper, in typewriter; your answers are painted iron plates (`drive-talk.md`). What you told the chief of the lizard men changes his first line. In the story one of the answers asks for the page with your name, and at the end he always asks for a tape of the saxophonist who was his star (`drive-story.md`).
3. `free`: you look round as long as you like.

You walk, run and roll as everywhere else on foot (`drive-mothership.md`, "Your roll"), except while he speaks.

## The song

Asked by Vikash, 2026-12-29: "Do the Barry white song in English. Call it crocodile life. With crocodile lake paradise lyrics. And put it in the game".

- "Crocodile Life" (`public/sounds/lake/crocodile-life.mp3`, 4:20): a slow soul love song, words and music our own, sung by a very deep crocodile with three backing singers, a saxophone and a muted trumpet. No real singer is copied, and nothing in the game names one.
- It is the music of the party, in place of the story's music. It begins with your first tap, or at once when you come from the story. Quiet at the foot of the jetty, louder the nearer you come, soft while Jack speaks, full when you look round. After 8 s of rest it is sung again.
- The game's sound switch turns it off. Rules in `components/lake/song.ts`.

## For the story

`<JackLake who told onLeave onDone />` (`components/JackLake.tsx`). It saves nothing. In `free` a "Go on" button calls `onDone`; without `onDone` there is no button. Without `onLeave`, Leave goes back to space. Alone it is the page `/jacks-lake`.

The morning after, he sends you to the Red Lamp Station (`JOB` in `lib/art/jack-lake.ts`, `drive-story.md`).

## How it is built

- `lib/art/jack-lake.ts`: where everything stands, where you can walk, what is said. No three.js.
- `components/lake/`: `scene.ts` puts it together; `house.ts`, `water.ts`, `shore.ts`, `fish.ts`, `guests.ts` (robots, boats), `people.ts`, `person.ts` (one of them moving), `cyborgs.ts` (the six women), `faces.ts` (faces, hair, robotic heads), `kit.ts` (one skin for all of it).
- Always the same lights, no shadow maps. Every shader is made before the first picture.
- Under 750,000 triangles on the phone setting. Not measured on a real phone.

## Not yet

A fight with him.
