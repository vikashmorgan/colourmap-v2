# Drive: the fights

Routes: `/fights`, `/space-combat`, `/sword-fights`, `/mound-hunt`, `/radio-tower`, `/lizard-rider`. Code: `lib/art/fights.ts`,
`components/Fights.tsx`.

## Why

Asked 2026-12-25: "Show me space combat as a separate entry point for the fights", then "Arena sword
fights". Until now the ship battle opened behind the Space menu and the light blade fights behind a
link inside it, so neither could be opened on its own.

## What it is

- **`/fights`** is five pictures, and one small way back to the main menu (`drive-main-menu.md`): Space Combat, Arena
  Sword Fights, Mound Hunt, Radio Tower and Lizard Rider.
  Stacked on an upright phone, side by side on a wide screen. One tap opens the fight. Names wear the game's lit
  lettering (`drive-design-language.md`).
- **`/space-combat`** goes straight into the ship battle (`drive-space.md`) in the ship you chose
  last, with no launch menu. The first pirates come into range after about eight seconds. Its Menu
  holds "All fights" where the Space game has "Space Race".
- **`/sword-fights`** opens on the choice of five places of the light blade fight (`drive-blade.md`).
  Leave goes back to `/fights`.
- **`/mound-hunt`** goes straight to the foot of the aliens' mound (`drive-mounds.md`, asked 2026-12-25:
  "as another category"). Leave goes back to `/fights`.
- **`/radio-tower`** goes to the path up the radio mountain (`drive-radio-tower.md`, asked 2026-12-26).
- **`/lizard-rider`** goes straight into the saddle, against crabs and termites (`drive-lizard.md`,
  "Lizard Rider"). Leave goes back to `/fights`.
- All of them are full screen, need no login, and never zoom from quick taps. The fights are also in
  the Grid, under Play.
- The Space game, the mothership and their own ways into the fights are unchanged.
