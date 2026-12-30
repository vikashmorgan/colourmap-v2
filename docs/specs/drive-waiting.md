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

- **The halo of the main menu as an atom of neon**, in 3D: the halo sways from side to side, three paths
  turn inside it, a light runs round each, and a heart glows in the middle. All in the warm
  orange neon of the menu (`drive-main-menu.md`, asked 2026-12-30). Under it a few words say what is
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

## Straight to Mars

Asked 2026-12-28: "make the menu go straight to Mars so we don't lose time in the tunnel gate between
space and Mars. Think how we can fluidify the menus."

- **Chosen in a menu, Mars has no gate and no tunnel before it.** Both races and the fight over Mars: from
  Races and Other places in free roam, from the launch menu, and from the Menu in the middle of a fight.
  The atom says "Down to Mars", and goes when you are there.
- **Flying through a gate keeps its tunnel** (`drive-space.md`, "The energy tunnel"): there it is part of
  the flight. Since 2026-12-29 it is short and straight.
- **Mars is made while you choose your ride**, with nearly all the time the page has, and a little beside
  the garage too. Nothing of the game behind is drawn meanwhile, and the fight waits. In the tunnel Mars
  got 10 ms of every frame, which was most of the wait.
- **An address leads there**: `/space-play?mars=rally`, `canyon` or `fly`. Then Back in the choice of
  your ride leads to Races.
- **The canyon's racers and robots come apart from Mars** (`CanyonView.makeFolk`), as they take nearly as
  long to make as the canyon: with the Canyon Race, or in small pieces once you fly near the canyon. The
  Mars Rally does not wait for them.
- **The planet of the sky is painted once**, when it is about to be seen, not at every change of place.
- What was found, in a browser without a graphics card: from choosing the ship to the grid of the Mars
  Rally 44 s before, about 23 s after. A real computer is several times faster at both.

- **The canyon's light is worked out quicker** (2026-12-29): it was a third of all the work of making Mars,
  in pieces of up to 0.7 s. Now the same light comes in small pieces, in about a third of the time.

## A race waits only for what it shows

Asked 2026-12-29: "It takes a lot of time to charge. What is it that makes the charger go faster?"

What was found: the files are the small part (about 1.2 MB of code, 1.7 MB of people, 1.5 MB of sound, kept
after the first time). Nearly all of the wait is the device itself making Mars, and then the graphics card
making its shaders. So the way to a faster start is to make less before it, and to let both work at once.

- **Mars is made in lots** (`Lot` in `components/space/scene.ts`; `marsWorld` hands over the land): the
  ground both races see, the land of the rally, the land of the canyon, what neither sees, the canyon's
  walls, each race, and the canyon's people. A race waits for its own lots only. What a lot holds was
  chosen by looking along the whole of each track, straight on and to both sides: nothing that is left out
  can be seen from the race.
- **The rest comes after the race**: a little at a time once you are over the line, then behind the atom
  when you leave for the fight, where you can fly anywhere. While you race nothing is made.
- **Sent straight to Mars, the fight in space is not made first** (`straight`). It is made when you go
  there.
- **Shaders are asked for while the rest is still built**, so the graphics card works beside the page and
  not after it. All lots are built before the first is drawn.
- **One shader for one look**: surfaces with the same words in `inAir` share it, whatever they are called.
  About 30 were made twice or more.
- **The soldiers and the crowd are fetched when the canyon is chosen**, not once it is built: they are there
  when the film begins.
- **The metal balls of the start menu** wait until the menu has come to rest. They need a renderer of their
  own, and were drawn even when a menu had already sent you to a race.
- Measured in a browser without a graphics card, from opening the address to the grid: Mars Rally 30 s
  before, 15 s after; Canyon Race 36 s before, 22 s after; the choice of your ride 8 s before, 3 s after.
  What is left of the canyon is mostly its robots: each is a whole figure, made on the spot.

## Leaving a place

- Every place ends with `letGo`, and drops the pictures of its materials first (`dropPictures`). After
  that nothing of it is left in the page. To check: go in and out of a place several times and count the
  WebGL contexts and page parts still held; both must stay the same.

## Rules for a new place

- Slow pieces go through `later`, and a piece that reads another waits for it to be whole.
- Open it with `openPlace` behind `<AtomWait>`; a game that builds itself in one go is wrapped in
  `<WaitFor>` by its page.
- Its door in a menu is a `<WaitLink>`.
- Something new on Mars goes in the lot of the race that sees it, or in the ground if both do. Seen from
  neither, it goes in `wide`.
