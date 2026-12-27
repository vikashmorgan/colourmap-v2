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
- Beachwear and evening wear side by side: crop tops, wide high trousers, open shirts, swim shorts, one-pieces with a wrap, a retro two-piece under an open shirt. Nothing skimpy, no suggestive pose, no camera that goes over a body.
- Everybody does something: four dance in a ring, two and two talk, some drink the golden juice, one leans at the rail, others come by boat. They turn their heads to you when you pass.

## What happens

1. `in`: you stand at the foot of the jetty. The goal reads "The house on the lake". Three thoughts of yours on the way.
2. `jack`: within 6.4 m of him he speaks. You go on with a tap or Enter, or it goes on by itself; at his question you pick one of three answers. What you told the chief of the lizard men changes his first line.
3. `free`: you look round as long as you like.

## For the story

`<JackLake who told score onLeave onDone />` (`components/JackLake.tsx`). It saves nothing. In `free` a "Go on" button calls `onDone`; without `onDone` there is no button. Without `onLeave`, Leave goes back to space. A `score` that is handed in plays on when it closes. Alone it is the page `/jacks-lake`.

## How it is built

- `lib/art/jack-lake.ts`: where everything stands, where you can walk, what is said. No three.js.
- `components/lake/`: `scene.ts` puts it together; `house.ts`, `water.ts`, `shore.ts`, `fish.ts`, `guests.ts` (robots, boats), `people.ts`, `kit.ts` (one skin for all of it).
- Always the same lights, no shadow maps. Every shader is made before the first picture.
- Under 750,000 triangles on the phone setting. Not measured on a real phone.

## Not yet

A fight with him, and a place for the lake on the big map of Mars.
