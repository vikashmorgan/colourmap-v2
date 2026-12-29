# Drive: free roam

Routes: `/space-robots/roam` (the choices), `/space-robots/ride?on=<ride>&from=<spot>` (the ride).
Code: `lib/art/free-roam.ts` (the rides, the spots), `lib/art/roam-land.ts` (what is ground, what is
solid), `lib/art/glide.ts` (how the flyers go), `components/ride/roam-world.ts` (Mars, drawn),
`components/ride/glide-scene.ts`, `components/ride/gliders.ts`, `components/ride/seahorse.ts`,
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
  inside and from the desert, so the passage is the one way in. A flyer goes along them instead of
  rising over them, and in the cave it stays under the rock. No loose rock lies on either track.
- **Closed for now:** the Deep Mine with its terraces, whose ground is not read finely enough to ride
  on, and the alien mounds, which have their own game. You are held at their edge.

## The rides

- **Hover bikes** (`drive-bike.md`): you pick yours in the garage first.
- **Petit Vélo** (`drive-velo.md`): here your own robot rides it, feet on the pedals. On its own page the
  cyclist keeps it.
- **Lizard, snail, on foot** (`drive-lizard.md`): you begin on the one you chose. On the snail and on
  foot the lizard stays at home.
- **Megalodon, seahorse, your ship** fly low. Each keeps its own height over the ground, sees a hill
  coming and is over it in time, and goes round what stands in its way. Hold **Climb** (Space) to go up,
  170 m at the most; let go and it comes down again. **Dash** (Shift) is a burst of speed. The ship is
  the fastest, in the paint you gave it; the seahorse turns the tightest. No fighting yet.

## Rules

- A new ride or spot is one entry in `ROAM_RIDES` or `ROAM_SPOTS` and one picture, 800 by 560. The test of
  `roam-world.ts` then drives every ride from every spot.
- An address that names no known ride or spot opens the first one.
