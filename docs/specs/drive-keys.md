# The games: keys on a computer

Asked 2026-12-27 (Vikash): "make sure computers have like commands that I can use from the touche de
l'ordinateur. With the WASD like movements and the space bar or double or some buttons around for
the text, and you can also program your own buttons on the menu to change some buttons if you need."

## The rule

- **Left hand**: W A S D moves in every game where you move, and Space, Shift, E, Q, F, R, C, X and G around it do
  the rest. The arrows always move too. The keys that were there before (J, K, L, Enter) still work.
- **E** acts: it talks, opens and steps in where a game has something to act on.
- **A key is a place, not a letter.** On a French keyboard the same four places read Z Q S D, and
  the screen says so where the browser tells which letters are printed (Chrome, Edge); elsewhere
  the names are the English ones, the places are right all the same.

| | Space | Shift | Around WASD |
|---|---|---|---|
| Space battle | fire | boost | Q gun, X its attack, F Shockwave, R roll, C squadron, V view, E design, Tab target |
| Light blade, mounds | jump | guard | E strike, F Force, X special (when its button is up), Q sand pulse, R sand in the eyes (the sand in the arenas only) |
| Lizard | fire | superboost | C leap, X kickflip, Q fireball, G weapon, R stand up (on foot: roll), E on and off (on foot, up close: punch), F door |
| Megalodon | laser eyes | lunge | |
| Petit vélo | bell | rockets | E hop |
| Hover bikes | leap, and again in the air: turn over | boost | |
| Free roam: megalodon, seahorse | climb, while held | dash | |
| Free roam: your ship | fire | boost, without end | |
| Mothership | fire | run | E talk and open, G gun, R roll, Q and F the ship |
| Towns | | run | R roll |
| Story: the fight | fire | boost | R roll |
| Story: the desert | fire | | mouse aims, R roll, E punch, G weapon (once he has more than one), Enter skips a film |
| Story: the outpost | goes on in a talk or a film | run | R roll, Enter goes on too |
| Story: the bikers | push at the drum, while held; punch in the pit | | S or down ducks, E wrecks him (when its button is up), Enter goes on. No moving keys: you stand where you stand |
| Way up to the radio tower | fire | | C crouch and hide, E punch, Q freeze (F fires, V freezes too); 1 to 4 pick a part |
| Delta Clash | dodge | block | F slash, R heavy, Q and E roll, C hop back |
| Space Race | boost | double boost | F handbrake, Q and E push, X weapon, C camera, R mirror |

On foot, R rolls the way you hold: W, A, S or D with it; with none of them, forward. In the desert, on the run
ahead, it slides you, and so does C on the way up (drive-combat.md).

**M** turns the sound off and on in every game with sound; in Space Race, where M is the map, it is N
(`drive-sound-switch.md`).

Twice quickly: left or right rolls the ship in the space battle, Q or E the car in Space Race.

## The Keys page

- A **Keys** button in each game's menu or beside its other buttons (space battle: in the start menu
  and the Menu; Space Race: beside Mirror and in the pause bar). Only on a device with a mouse or trackpad.
- The game stands still while the page is open, and every key held is let go.
- Click a key, press the new one. If another action has it, the two swap, so nothing is left
  without a key. Esc leaves the key as it was; Esc again, or Done, closes the page.
- Esc, F1 to F12, Ctrl, Alt and the Windows or Command key can't be given: the browser uses them.
- "Back to the usual keys" is there once something was changed.
- Each game keeps its own keys, on this device (`games.keys`): a preference, like the sound.
- Every game has a line of keys at the foot of the screen on a computer, and it always shows the
  player's own keys, like the names on the power buttons of Space Race.

## How it is built

- `lib/game-keys.ts`: the table of each game's actions, and the rules. A new action or game is a
  line there.
- `components/keys/GameKeys.tsx`: `<KeyMap game="…" />` hears each key before the game and hands it
  the one it knows, so a game's own key code stays as it is. `<KeysButton />` opens the page.
- `lib/art/stand-still.ts`: a scene's loop asks `standing()` before it moves on.
- A key held with Ctrl, Alt or Command, or pressed while writing in a field, is left alone.
- A button clicked with the mouse is not pressed again by Space.

## A new game or page

1. Add its entry to `GAME_KEYS`: `move`, and the actions with `id`, `label`, `hint` and `key` (the
   `KeyboardEvent.code` its handler listens to; `emit` where the handler knows another key).
2. Put `<KeyMap game="…" />` beside its canvas, `<KeysButton style={pill} />` and `<SoundButton style={pill} />` in its header and
   `<KeyLine game="…" />` at the foot.
3. In the scene's loop: `if (!standing()) this.frame(dt)`.

Its own handlers stay, reading `key` or `code` as before. Numbers and Esc reach them untouched, and
every key let go is told, also while the page opens.
