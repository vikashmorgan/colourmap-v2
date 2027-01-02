# Drive: the Sky Maps compound

Six black domes on Mars, joined by passages, where the blue aliens run the company behind Sky Maps. It is a second brain you can walk through: one room for each part of the work, something to take in your hand in each, and your own thoughts on the walls.

Route: `/space-robots/sky-compound`. `?room=overview|people|competition|design|product|marketing` opens you in that room. In the menu of places it stands where the lab stood; the lab (`drive-sky-lab.md`) is the workshop of the Design room.

## Asked

Vikash, 2027-01-02:

- "the whole compound is like basically a second brain for sky maps, how to organize it, what it's about … it can be different domes … and they're connected … the view from above of the compound itself has a geometry that represents some of the intelligence of that. It can be like from black inside with the colors on different screens … as if the screens were floating in the air, as if it was seen through an Oculus Rift … The aim is not to get lost in futurism and the video game. The aim is to actually make it practical for reflection"
- "a room with like scientists who are working on, let's say, like marketing communications … the visuals, the designs. A room where they think about like competition … the way you would structure a company and fleets of agents for that, because that's the direction we're gonna go eventually"
- "it can be more than a wall where they show what's being built. And there's also one room that's for the overview … how to organize the groups and how to create your agentic workflow. Like an overview room, orchestrators room"
- "the mix of organization and aesthetics, trying to bring coherence on one side and on the other side, expansion of ideas … a clean center on which we can crystallize the main mission, the job to be done"

Our proposals, not asked for: the People and Product rooms, the order of the loop, the models on the tables, the jobs, and the exact words of the mission.

## The plan

Five rooms in a loop, in the order of the work: People (listen), Competition (compare), Design (imagine), Product (build), Marketing (tell), and back to People. Each is also joined to the Overview in the centre. Light runs along the passages in that direction.

On each roof is one light for every card in the room, in the form of a sunflower: pale is known, blue is an idea, gold is decided, red is next. So from above you see which room only has ideas, and which has nothing to do.

## A room

- **The table**: the work itself, to touch.
- **The wall**: cards in four parts, What we know, Ideas, Decided, Next. Touch one and it comes to you with the rest of its words and its source. The wall of the Overview has the next steps of every room.
- **The team**: two aliens, each with one job, what they read and where they write. An agent could take their place later.
- **Add a thought**, and **On to** the next room of the loop.

| Room | On the table |
| --- | --- |
| Overview | Mission: the job to be done in the clean middle, ideas open above it, decisions in order under it. Loop, Star, Two groups: three ways to hand work on. Touch a room and it is stuck; you see who waits. The number of handovers is worked out, not written. |
| People | Three questions for a real conversation, and a lava being that listens |
| Competition | Six other apps and ours, the same five questions to each. What many do, What is open. |
| Design | The ring of cards, in three forms, and the way to the six benches |
| Product | One evening in five steps, each with the question to ask there |
| Marketing | Your own first sentence, as it goes by in the feed, as seen across a street, and up close |

What the apps do is our reading of what is written about them, and the page says so. Every number on a card has its source.

## Your own thoughts

The code and the game are public, so only what anybody may read stands in `lib/art/sky-company.ts`. What is private comes from the Brain of whoever is signed in (`/api/brain`): a card whose cluster is the name of a room hangs there, before ours, marked "Yours". A note or a link is known, an idea is an idea, a decision is decided, a step is next. Adding a thought makes such a card. A step can be done, and is gone from the wall. Without signing in you see only ours, and are told so.

## Behaviour

1. You begin above. Touch a room to go down into it, or **Walk** to go through on foot; near its middle, **Work in** brings you to its table (or Enter). **From above** (or Escape) takes you back.
2. Upright you see one part of a wall at a time and drag to the next; lying down you see all four. Drag up for more cards.
3. Arrow keys go through the ways to look, or the parts of the wall.
4. You cannot walk out of the domes or through anybody.

## Build

- Without three.js: `lib/art/sky-company.ts` (rooms, jobs, cards, your own cards), `lib/art/sky-compound.ts` (the plan, where you can walk, where everything hangs, where you look from), `lib/art/sky-models.ts` (what stands on the tables).
- `components/sky-compound/`: `shell.ts` (domes, passages, floor, lights), `plates.ts` (all plates with letters, one mesh and one sheet of letters), `scene.ts` (on `components/jazz/bar-scene.ts`). `components/SkyCompound.tsx` has the buttons and words.
- Only the two of the room you are in are drawn.

## Not yet

- Real agents in place of the aliens.
- Moving a card from one part of the wall to another, and moving the domes themselves.
- Sound.
