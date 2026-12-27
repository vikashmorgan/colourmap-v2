# The radio tower

Asked by Vikash on 2026-12-26: "after they find the lizards and the lizard camp, they go up the mountain
again and on top, and they have to attack different enemies and robots that took a radio tower … this
old abandoned radio tower with like a big satellite dish … Cool robots, badass robots. In order to take
back control of it and then go on top and like have the full view, like a really cool view of Mars. What
an epic music that happens when you're on top there".

## What it is

- In the first mission he has no light blade yet: `/radio-tower` opens the climb of
  `drive-tower-cover.md`, on the same mountain. What follows is the blade's version, for later in the
  story.
- A component a story can mount: `<BladeDuel tower onDone={…} />`. `onDone` is called when you climb down from the view.
- It uses the light blade's fight and buttons (`drive-blade.md`): walk, Strike, Jump, Guard, Force.

## The place

- A mountain 296 m high at x 1450, z 2650 on Mars, clear of the rail and of every other place, with one
  path winding up it, lit by fire bowls. The south-west side stays free, so the red light can be seen
  from the crash.
- The tower once listened for ships, and nobody answered. It has leaned since the great storm. The robots
  made a fort of its fallen plates and mended themselves with its cream paint, clay and iron. A red light
  hangs where the dish hears.
- It stands in the real Mars: what you see from the top is the oasis, the mesas, the city, the rail and
  the crashed ship, each at its own place.

## The mission

1. **The path.** It opens on a composed view: you small at the lower edge, the tower and its red light
   above. The camera glides to your shoulder and you walk up.
2. **The ledge.** Two climbers drop on you. Four arms; they circle, claw, and leap.
3. **The gate.** Two lookouts and a climber. A lookout aims along a thin red line, then shoots: step
   aside late, or guard to send the bolt back.
4. **The furnace.** Behind a piece of the dish nothing reaches it from the front. Its hammer takes a
   while to come out of the ground, and that is your moment. A wave runs along the ground: jump it.
5. **The operator.** Tall, a blank mask, a broken dish behind its head, a glaive. A life bar of its own.
   Each time it is driven back one more climber comes down the tower. From then on it calls the storm.
6. **Won.** The red light goes out, the dish turns up to the moon, your blade goes out, the fight's
   buttons and bars leave the screen.
7. **The view.** Up the stair (a moment of dark), round the dish's foot, and out on the gangway over the
   drop. There you stop. The view turns slowly past you; drag to turn your head. After nine seconds one
   small button offers the way down.

- When you fall you get up at the fight you fell in.
- **Storm call** is the place's Force: a ring on the ground fills for 0.75 s, then lightning from the
  dish's rim strikes everyone in it.

## Changing the robots

`WHO` in `components/tower/beast.ts` says which body each fighter wears; the bodies are in `robots.ts`,
their poses in `moves.ts`, what they do in `lib/art/tower-fight.ts`. Each can change without the others.

## Music

Five parts on one bar of 6.25 s (`components/tower/music.ts`): the climb; the robots' part laid over it
while anyone fights you; the signal on the next bar line when the last one falls; the top as you walk
out; one quiet loop for as long as you stay. It follows the same Sound switch as the rest.

## Rules it keeps

- No pure black or white, no blue. No words on the view but the one button.
- The tower's shadow is drawn once, when the place opens; everybody else has a long soft one on the ground.
- Not saved: whether the tower is yours belongs to the story that mounts it.
