# Drive: the small robots

Route: `/small-robots`. What they are made of and the ten there are: `lib/art/small-robots.ts`. How they walk:
`lib/art/small-gaits.ts`. How one gets about by itself: `lib/art/small-follow.ts`, `lib/art/small-dwellers.ts`.
How they look: `components/small-robots/`. Page: `components/SmallRobots.tsx`.

## Asked (2026-12-28)

With six pictures of little tin robots:

- "Use these as inspiration for smaller robots. Collection of smaller robots that can also be crafted and
  designed."
- "After clearing the mines, we'll be able to have one that follows us as a helper."
- "Different backpacks, and some of them work in mines. With the big mine helmet."
- "they've been abandoned for too long, so they walk a bit, they crawl a bit, like little monkeys or like a bit
  of a Gollum."
- "Diff walks possible as we will reuse this small robots in other parts."

The pictures are other people's work. Every design here is our own, with no maker's name or mark.

## What they are

About a metre tall, up to your belt. Old enamel over tin: the paint has chipped to the coat under it, then to
rust. Each is put together from parts, and any part goes with any other:

- **Head**: field glasses, two moons, spectacles, tin box, turtle, periscope, radio.
- **Hat**: none, the big mine helmet with its lamp, a hat with candles, a leather cap.
- **Body**: barrel, clock case, biscuit tin, bell, oil can, porthole.
- **Arms, legs, feet**: rods, springs, plates, big cuffs; boots, domes, toes.
- **Backpack**: none, toolbox, ore basket, bedroll, water tank, lantern pole, pick and rope, signal mast.
- **Paint**: main and second, how much rust, and the light in its eyes.

Ten come ready made: Dibs, Tock, Moth, Soot, Grub, Clink, Nib, Crumb, Lug and Wick.

## How they walk

Nine walks, any of them for any robot: waddle, march, rusty shuffle, limp, tiptoe, hop, little monkey, low crawl
and dragging crawl. The last three go on all fours. The low crawl goes in fits and starts, and stops to look up.

- A foot or hand on the ground stays where it is while the body goes over it, at any speed. Faster, the steps are
  longer.
- Left standing it waits in its own way, squatting or upright, and now and then looks round, scratches, peers at
  something, or fidgets.
- `smallRobot` (`components/small-robots/robot.ts`) with `show({ phase, speed, go, t }, floor)` puts one anywhere
  in the game, on any ground.

## On the road

Asked 2026-12-28: "They play with stuff on the road. Gathering objects and run out when u approach."

- A few of them (three, two on a phone) sit on the road with what fell off somebody's ship: a wheel, a can, a cog, a pipe
  and a ball. They carry it to a heap, throwing some of it in the air on the way, kick the heap over once it is all
  there, and begin again.
- Come near and they run off the road to their own side, with whatever they are holding. The faster you come, the sooner
  they run, so nobody is ever hit. They watch you go by, and come back when you are gone.
- They are on the road to the Rebel town (`drive-trails.md`), at four places (`PLAY_SPOTS`), and at four in the Canyon Race
  (`CANYON_PLAY`), off the racing line, as big there as everybody in the canyon. `RoadBand`
  (`components/small-robots/roadside.ts`) puts them on any other road: it takes the places, the height of the ground, and
  where you are.

## The bench

`/small-robots` is the robot builder's own menu (`drive-robot-builder.md`) with a small one on the plate. Each choice
has a picture on its shelf (`public/small-robots`, made by `components/small-robots/portrait.ts`). Choosing a walk shows it
at once. "Small robots" in the robot builder leads here, and "Your robot" leads back.

What is on the bench is kept on the device (`drive.smallRobot`), as an experiment, not in your account yet.

## The mine

- In the miners' pit (`drive-space.md`, "The duel arenas") some were left behind: five, three on a phone. They creep
  about on the two broad steps round the fight, keep out of the fires, and run from whoever comes near. They take no
  part in the fight.
- **Clearing the mine** is winning the fight there. The one on your bench then comes down to you. The first time, the end
  says "The mine is clear. A small robot comes with you now", with a way to the bench.
- Until then the bench says how to get there. After it, "Comes with you" on the bench takes it along or leaves it at home.

## It comes with you

- On foot in the desert (free roam and the lizard ride) and in the towns it walks at your left, a step ahead, where you see it, in its
  own walk, and runs when you run.
- While you ride it is out of sight; it runs up when you get off.
- It goes round what is solid. Left more than 40 m behind, or stuck at a wall, it catches up from behind you.
- It is not in the story, and nothing attacks it.
- It only follows for now. What it helps with is still to be decided.
