# Drive: the bikers' bar

A 60s roadhouse in the torn engine room of the ship that lies in the Rebel town. The Dust Riders (`drive-biker-gangs.md`) hang out there.

## Asked

Vikash, 2026-12-29:

- "Badass biker bar. For shipwreck rebel town"
- "Show me vintage badass real a touch of 60s Americana n rocknroll. Jukebox. Etc"
- "Great n card games table poker"
- "Pool table"

Everything else here is a proposal: who is in it, what stands where, the records and their names. The bar has no name of its own, only the riders' planet in neon.

## The room

- The ship lies as it fell: its ribs and windows lean, and only the bar is level. The bar is a wing on engine cylinders, red light along under its nose; the stools are bike seats on pistons.
- Behind it the mouth of a dead engine, the planet in neon before it, bottles on two chrome steps.
- **The jukebox** draws its power out of the ship. **The pool table** has worn red cloth and stands with one corner on a pot of the engine; a chopper hangs over it on chains, and the lamp is under the chopper. **The poker table** has one low lamp; they play for bike parts. One of the four is a blue alien of the gang with two gold rings in each ear (`drive-blue-aliens.md`; asked 2026-12-30: "Maybe one of them in the bikers as well, in the biker bar and team"). A red leather booth with one asleep in it. A wall of photographs of riders who never came back, and their helmets on nails.
- The side is torn open to the evening. One who has just ridden in stands in the hole.

## What happens

1. The atom, "Into the bikers' bar". Then the whole room, and the camera comes to your shoulder.
2. You walk, run and roll between the tables. You cannot walk through a table, the hull or the bar. The camera never leaves the hull, and goes under the hanging bike and the card lamp.
3. **Kick the jukebox** (button, or Enter, when you stand before it): a thump, and the next record falls. What is on its label is shown for four seconds.
4. **Take a seat** (button, or Enter, anywhere else): you see the room as in a film, six slow pictures one after the other. **Get up** lets you walk on.
5. In the hole the button becomes **Out to the town**, and you stand before the bar in the Rebel town.

## The records

Three of our own, each going round until the next kick:

| | | |
|---|---|---|
| Red Dust Run | dirty surf guitar in E minor, bass, drums | 162 beats a minute |
| Last One Parked | slow rock'n'roll in A, guitar, saxophone, piano | 63 |
| A record with no name | a saxophone alone, on an old crackling record | 76 |

- The third is a clue (`drive-story-plan`): it is the tune the band in the jazz cellar plays (`drive-jazz-bars.md`), by the saxophonist who was lost.
- They begin at your first tap or key, as browsers ask. Louder the nearer you are to the jukebox. Silent if you turned the sound off. Heads nod with the record.
- The recorded notes need a credit: `public/sounds/ATTRIBUTIONS.md`.

## The way in, in the Rebel town

- A piece of the engine room, half sunk between the arena and the wall (`BIKER_BAR` in `lib/art/rebel-plan.ts`), its side torn open toward the middle of the town. You see the lit bar in it. A sign with the planet, an arrow of neon down to the hole, three bikes before it, drawn within 80 m.
- At the hole the town says "The bikers' bar" and offers **Into the bikers' bar**. `/rebel-town?from=bar` puts you down before it, without the long first look.
- It is also a place under "Free roam".

## How it is built

- Page `/space-robots/biker-bar`, `components/BikerBar.tsx`.
- `lib/art/biker-bar.ts`: where everything stands, where you can walk, the pictures from your seat. `lib/art/juke-box.ts`: the records. `lib/art/bar-shots.ts`: a row of slow pictures, shared with the cellar. All without three.js.
- `components/jazz/bar-scene.ts`: walking, camera, sitting and drawing, shared by this bar and the jazz cellar. `components/biker-bar/scene.ts` says what is in this one.
- `components/biker-bar/`: `room.ts`, `jukebox.ts`, `games.ts`, `skins.ts` the room; `folk.ts` the guests and bikes; `music.ts` the sound. `components/space/biker-door.ts`: the way in.
- On a phone: five guests instead of ten, one bike outside instead of three, nobody in the hole, no shadows, and the sun is a lamp as wide as the hole. Under 1,200,000 triangles there and under 2,000,000 on a computer, you included. Not measured on a real phone.

## Not yet

- Sitting down at the poker table and playing a hand, with bike parts as stakes.
- Talking to anybody.
