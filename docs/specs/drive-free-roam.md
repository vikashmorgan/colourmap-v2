# Drive: free roam

Routes: `/space-robots/roam` (the choices), `/space-robots/ride?on=<ride>&from=<spot>` (the ride).
Code: `lib/art/free-roam.ts` (the rides, the spots), `lib/art/roam-land.ts` (what is ground, what is
solid), `lib/art/glide.ts` (how the animals fly), `lib/art/roam-ship.ts` and `lib/art/roam-sky.ts` (how your
ship flies, and round what), `components/ride/roam-world.ts` (Mars, drawn),
`components/ride/flight-scene.ts`, `components/ride/glide-scene.ts`, `components/ride/ship-scene.ts`, `components/ride/gliders.ts`, `components/ride/seahorse.ts`,
`components/GlideRide.tsx`, `components/FreeRide.tsx`. Pictures: `public/space-robots/rides/` and
`public/space-robots/spots/`.

## Why

Asked 2026-12-27: "you just go to free roam first and then you can choose your ride amongst different
options. Right, like the little bike is one that you ride with your robot. Or the Megalodon is one you
ride on your robot. So … you can choose different rides to travel across the landscapes. You can choose
different starting spots for the free roam." And: "So there are two separate things. … I think you can
use any ride really at this first phase."

## Two choices

1. **Choose your ride.** Hover bikes, Petit Vélo, Lizard, Megalodon, Space snail, Seahorse, Your ship,
   On foot. One picture each, taken in the game.
2. **Choose where you start.** The Dunes, Golden Oasis, The Towers, Dome City, Capsule Wall, The
   Tabletops, Race Track, Clay Town, and three buildings that stand alone (`drive-lone-buildings.md`): Sky
   Post, Red Lamp Station, Scrap Tower. The ride you chose stays in sight, with "Change ride" beside it.

**Every ride goes to every spot.** The spot is only where you begin: from each, all of Mars is open.
Four to a row on a wide screen, two on an upright phone, where the short line under each name is left out
so that the picture shows. "Other places" keeps the towns and the rest one tap away
(`drive-main-menu.md`). In a ride, "Change ride" leads back to the first choice.

## The land

- The very Mars the ship flies over, with the dunes laid under you wherever you are. Day and night go on
  as everywhere.
- Buildings, crystals, rocks, cacti and formations are solid. Its edge is a circle of 4,300 m, but for
  the canyon, which runs on past it.
- **The two races are part of it.** The hills of the Mars Rally are ground like any other, and the whole
  Canyon Race stands behind the capsule wall with its people looking on: you ride in through the
  passage, up a ramp, and round between its walls, on any ride. Its walls are closed to any height, from
  inside and from the desert, so the passage is the one way in, but for your ship, which may cross over
  it. An animal that flies goes along them instead of
  rising over them, and in the cave it stays under the rock. No loose rock lies on either track.
- **Closed for now:** the Deep Mine with its terraces, whose ground is not read finely enough to ride
  on, and the alien mounds, which have their own game. You are held at their edge.

## The rides

- **Hover bikes** (`drive-bike.md`): you pick yours in the garage first.
- **Petit Vélo** (`drive-velo.md`): here your own robot rides it, feet on the pedals. On its own page the
  cyclist keeps it.
- **Lizard, snail, on foot** (`drive-lizard.md`): you begin on the one you chose. On the snail and on
  foot the lizard stays at home.
- **Megalodon, seahorse** fly low. Each keeps its own height over the ground, sees a hill
  coming and is over it in time, and goes round what stands in its way. Hold **Climb** (Space) to go up,
  170 m at the most; let go and it comes down again. **Dash** (Shift) is a burst of speed. The
  seahorse turns the tightest.
- **Your ship** flies high and fast, in the paint you gave it: see below.

## Your ship

Asked 2026-12-29: "it looks super boring because it falls naturally. It needs to keep flying at the same
height … it needs to have infinite boost, and when I keep boosting, it goes even faster further, just
like in the space game. And still ability to shoot, just for fun." And: "keep flying and to explore fast
the whole map and see it from above."

- **It flies from the first moment.** It takes off by itself to 60 m and goes on at 470 km/h with no hand
  on it. It never stops and never falls.
- **It keeps the height you leave it at.** The controls are the space game's: up climbs, down dives, left
  and right turn. Let go and it flies level, up to 1,800 m over the ground.
- **Boost has no end** (hold Shift, or Boost). It kicks to 1,000 km/h within a second, then gains speed for
  as long as you hold it, up to 3,240 km/h: the whole map in about twelve seconds. Three rings burst past
  you at the speed of sound. Let go and it eases back.
- **Fire** (hold Space, or Fire): two gold bolts at a time, also on boost, that burst where they land. The
  guns look down a little, the more the higher you are. Nothing is hurt: it is for fun.
- **Nothing stops it.** It goes over hills and buildings by itself; dive in under 45 m and it goes
  between them instead. Into a tower too tall for that, it is turned along the wall and flies on. It may
  go under bridges, and into and over the canyon. At the edge of the map it comes round by itself.
- **From high up the haze thins** and the camera looks down, so that the map lies open under you.
- The top left says how fast and how high you are.

## Rules

- A new ride or spot is one entry in `ROAM_RIDES` or `ROAM_SPOTS` and one picture, 800 by 560. The test of
  `roam-world.ts` then drives every ride from every spot.
- An address that names no known ride or spot opens the first one.
