# Drive: waiting, and fast menus

Code: `components/AtomWait.tsx` (the atom), `components/WaitLink.tsx` (a door of the menus),
`components/WaitFor.tsx` (a game that builds itself in one go), `components/space/first-picture.ts`
(opening a place behind the atom), `components/space/slices.ts` (building in turns),
`components/space/let-go.ts` (leaving a place).

## Why

Asked 2026-12-27: "make sure the menus work fast enough and the transitions work well after that, because
now it's getting slower and slower." And: "maybe an animation when you wait … like an atom in red neon
lights, like the symbol on top of the menu in 3D."

What was found, on a computer:

- **It did get slower the longer you played.** Every place you left stayed in the page, with its 3D
  picture, its canvas and its buttons. Some pictures outlive a place (ones kept for the next visit, and a
  small table three.js shares between every shiny material), and each held on to every place that had
  ever drawn with it.
- **Nothing happened after a click** for up to a second, and then the page froze for 2 to 10 seconds
  while the place was made. The server was never the slow part.

## The atom

- **The red halo of the main menu as an atom of neon**, in 3D: the halo sways from side to side, three paths
  turn inside it, a light runs round each, and a red heart glows in the middle. Under it a few words say what is
  being got ready ("Saddling the lizard"). Dark background, the menu's.
- **It comes up the moment you press a door**, over the whole screen, and the next place shows the same
  atom at the same turn, so the change of page is not seen. When the place is there it thins away over it
  in half a second.
- **It never stands still.** Only turns and fades are animated, which the browser does by itself while the
  page is busy.
- The way back stays on the screen while you wait. The buttons of the game come with the game.
- When the device asks for less motion it stands still.
- Flying out of the mothership has its own light (`drive-mothership.md`), and the trail to the Rebel town its
  own sand (`drive-trails.md`), so there the atom stays away.

## Opening a place

- The land is made in turns of about 40 ms, so the page can answer in between: a tap on the way back works
  while you wait. Then come the robots and the ship, the shaders, and one picture nobody sees; the place
  runs from the moment it is seen.
- If you leave while it is being made, the making stops.
- Pointing at a door, by mouse or by key, already fetches its page.

## Leaving a place

- Every place ends with `letGo`, and drops the pictures of its materials first (`dropPictures`). After
  that nothing of it is left in the page. To check: go in and out of a place several times and count the
  WebGL contexts and page parts still held; both must stay the same.

## Rules for a new place

- Slow pieces go through `later`, and a piece that reads another waits for it to be whole.
- Open it with `openPlace` behind `<AtomWait>`; a game that builds itself in one go is wrapped in
  `<WaitFor>` by its page.
- Its door in a menu is a `<WaitLink>`.
