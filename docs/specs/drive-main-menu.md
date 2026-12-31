# Drive: the main menu

Routes: `/space-robots`, `/space-robots/roam`. Code: `lib/art/space-robots.ts` (the name, the places),
`components/SpaceRobots.tsx`. Pictures: `public/space-robots/`.

## Why

Asked 2026-12-27: "Check … that I can start the story mode, that the menus are good, well designed,
efficient. Like there was this halo above, this red halo, like the symbol for the planet. We need that as
a big image for the menu, the main menu. And efficient with the different places where I can enter, and
the aim now is to work on the story mode. Or free rides, and then I can just freely roam, you know. Those
are the two options."

Until then the game had no front door: the story, the rides, the towns and the ship each had an address
of their own, and most of them led back only to the Space game.

## The first screen

- **Warm orange neon.** Asked 2026-12-30: "Warm orange neon in the menu, not so red." The halo, its glow and the
  light on the sand are orange, and so is the atom you see while a place loads.
- **One picture.** The great halo of the mothership's command room, standing round a dark planet over
  the dunes of Mars. The yellow robot stands under it, looking up, with his long shadow toward you. It is
  made from the game's own desert, moon and robot. One cut for a wide screen, one for an upright phone.
  The ring breathes slowly (8 s); it stands still when the device asks for less motion.
- **The name**, Space Robots, in the lit lettering (`drive-design-language.md`), inside the planet.
- **Three modes and the robot creator, and nothing else.** Asked 2026-12-30: "We need a more simple menu for the video game", then
  "story mode, race mode, and fight mode", then "call it as I told you", so the names stay exactly these.
  - **Story mode**, the main one, opens the story's first page (`drive-story.md`): begin or continue, start
    over, **Free roam**, and sign in. Once begun, the step you are at stands under the name.
  - **Race mode** opens the two races on Mars.
  - **Fight mode** opens the fights (`drive-fights.md`).
  - **Robot creator**, asked 2026-12-31: "Clear robot creator tab at starting menu". It opens the page where you
    build your robot, with your ship if you like (`drive-robot-builder.md`), and leads back here.

## Free roam

- It opens from Story mode.
- First your ride, then where on Mars you start: `drive-free-roam.md`.
- On the first of the two: Your robot (the builder), Other places, Main menu.
- **Race mode** (`/space-robots/roam?show=races`) has the two races on Mars, one picture each. A race opens with the choice of your ride, and
  goes straight to its grid (`drive-waiting.md`, "Straight to Mars"). Its one way back is Main menu.
- **Other places** has the pictures of the places with their own page: the rides on their own, Space, the fight over Mars, the
  towns, the hidden outpost, the neon street of the main city (`drive-neon-street.md`), the mothership.
- A place loads when you point at its picture or choose it, not before: each is a whole 3D game. While you
  wait there is the neon atom (`drive-waiting.md`).
- **Every place leads back here** with "All places", where it had "Space" before. The Space game has it in
  its launch menu and in its Menu. Fights and the story's first page lead back to the main menu.

## Rules

- No login. Full screen, no zoom from quick taps. Also in the Grid, under Play.
- On a computer the arrow keys go from choice to choice and Enter opens it.
- A new place to roam is one entry in `PLACES` and one picture, 800 by 560.
