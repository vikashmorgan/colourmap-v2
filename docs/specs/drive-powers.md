# Drive: ship powers and skill trees

Part of Drive (docs/specs/drive-game.md). The long game has three modes: **RPG** (walk the worlds
as robots), **Star** (travel in your ship) and **Race**. Powers are the ship's: they live in Race
first, and travel with the ship into Star mode later.

## Why

2026-12-17, his words: "different powers you can have with your ship and different levels. So
there's electricity … you can electrocute other people, you can electrocute them on the side, you
can shoot lightning bolts forward, create an electricity ring around you … And then fire … where
you can have like explosions, fireballs, and flamethrowers to attack your opponents, or like become
on fire with your ship, so you can hit other opponents and ram into them … we can think about
another like categories, and we can do like power trees … for improving your skills." Then: "maybe
the third category will be lasers with different powers that go with it."

Taste: warm fire, gold, effects that look cool. Electricity is the one cold colour (white-blue core,
violet glow); fire is orange to white-gold; lasers are gold.

## The shape

- **Three schools**: Electricity, Fire, Laser. You race with one school at a time (T switches it,
  or tap its name on the HUD). Each school has **three powers**, one per key:
  - **J**: the forward power (shoots ahead)
  - **K**: the close power (to the sides, or straight in front at short range)
  - **L**: the body power (round your ship)

  (G is the site's quick menu everywhere, and F, Q, E, R, X, Z, C, M are already the game's, so the
  powers sit under the right hand while the left steers on WASD.)
- **Energy**: one bar, 100 full, refills 9 a second. Each power costs energy and has a short
  cooldown. Energy is the only limit: no ammo, no pickups. The old orb attacks (X, "Attacks" in
  drive-game.md) stay as they are, alongside.
- **Ranks**: every power has ranks 1 to 3. Rank 1 of all nine is open from the start, so the
  powers can be played at once. Rank 2 and 3 cost one skill point each, in order.
- **Mastery**: each school has its own level, from the life its powers take off rivals (1 XP per
  life point). Levels at 0, 300, 800, 1500, 2500, 4000, 6000 XP (level 1 to 7). Each level past 1
  gives that school one skill point, so level 7 buys every rank in its tree.
- **The tree**: P (or the HUD's "Tree" button) opens the skill tree as a panel down the right side
  of the screen (2026-12-18: "new powers open box in middle should be side"), so the drive stays in
  view: the three schools one under the other, scrolling, each power with its three ranks lit or dark, what the next rank adds, the school's level,
  its XP to the next level and its points to spend. Tap a power's next rank to buy it.
- Kept on this device (localStorage `drive.powers`) as a game experiment, like the design. When
  powers become part of the signed-in product, they move to Supabase under `auth.uid()` with a
  read-once import of this key.

## Electricity (cold white-blue, violet glow)

| Key | Power | Energy | Rank 1 | Rank 2 | Rank 3 |
| --- | --- | --- | --- | --- | --- |
| J | **Lightning bolt** | 25 | A jagged bolt to the nearest racer ahead (220 m, forgiving aim): 28 life | Jumps on to a second racer within 40 m of the first: 34 each | Jumps to three, 40 each, and stuns: 40 % of their speed off a second for 1 s |
| K | **Side shock** | 20 | Arcs to the nearest racer beside you (within 9 m across, 10 m along): 30 | Every racer beside you, 11 m across | 14 m across, 40 each, and stuns 1 s |
| L | **Storm ring** | 40 | A crackling ring 7 m round you for 3 s: 22 life a second to all inside | 9 m, 4 s, 26 a second, and it shoves them back | 11 m, 5 s, 32 a second, and rival lasers glance off while it holds |

## Fire (orange to white-gold)

| Key | Power | Energy | Rank 1 | Rank 2 | Rank 3 |
| --- | --- | --- | --- | --- | --- |
| J | **Fireball** | 30 | A blazing ball flies ahead and bursts on a racer or after 3 s: 45 to all within 8 m | Three balls in a fan, 9 m bursts | The balls home in, 11 m bursts, and leave the road burning for 3 s (20 a second) |
| K | **Flamethrower** | 35 | A cone of fire ahead for 2 s, 20 m long: 40 life a second | 26 m, 2.5 s, and sets them burning for 3 s after (10 a second) | 32 m, 3 s, a cone half again as wide |
| L | **Blaze** | 50 | Your ship catches fire for 4 s: rams take 25 + 2.5 times the bump | 5 s, ×3, and 12 % more speed | 6 s, ×3.5, and it ends in a nova: 50 to all within 12 m |

## Laser (gold)

| Key | Power | Energy | Rank 1 | Rank 2 | Rank 3 |
| --- | --- | --- | --- | --- | --- |
| J | **Rail** | 35 | A gold beam straight down your line, 300 m, through every racer in it: 35 each | 45 each | 55 each, and slows them 40 % for 1 s |
| K | **Prism** | 30 | The beam splits into a fan of three: 22 to the first racer in each | A fan of five | Five, 30 each |
| L | **Drone** | 45 | A gold drone circles your ship for 8 s and lasers the nearest racer ahead (120 m) each second: 12 | 10 s, every 0.7 s | 12 s, every 0.5 s |

## How they look

- **Bolts and arcs**: jagged lines, redrawn every few hundredths of a second so they flicker, a thin
  white core inside a wide violet-blue glow, with sparks where they land.
- **Storm ring**: a jagged ring of light round the ship at hull height, with arcs reaching in to the
  hull.
- **Fireball**: a white-hot core in an orange glow, throwing fire behind it; a blast when it bursts.
- **Flamethrower**: a stream of fire from the nose, widening and rising as it goes.
- **Blaze**: fire pouring off the whole hull and a warm glow round it.
- **Rail and Prism**: straight gold beams, white at the core, fading in a quarter second.
- **Drone**: a small gold light orbiting the ship, its short beams flashing to its target.
- Hits use the game's blast (flash, sparks, fire) in the school's colour.

## HUD

Lower left, above the speed: the school's name (tap to switch), the energy bar in the school's
colour, three power buttons with their symbol, key and rank pips (dimmed while cooling or short of
energy), and the "Tree" button. Shown in races with rivals only.

**On a phone** (2026-12-17: "make game easy for phone users"; a touch screen, `pointer: coarse`):
the powers are big round buttons low on the right, under the thumb: the forward power biggest at
the corner, the close power to its left, the body power above it, each with its symbol and rank
pips, no key letters. Above them the school button ("Electricity ↻", tap to switch) and a thin
energy bar. On a short screen (a phone on its side, under 520 px tall) the three buttons sit in one
low row instead, the forward power rightmost, leaving the bottom-right corner to the site's own
round button and the top right to the track menu. A power fires on the press, and a press on any of
these buttons never steers. The orb attacks' buttons move up above them. The tree hides the key
letters and has a bigger Close.

**A calm screen on a phone** (2026-12-17: "Reduce noise and random stuff"; "And how do I speed? On
phone no button"):
- Driving: the ship drives while a finger is on the screen (the left or right side steers). A round
  **Boost** button under the left thumb (beside the gauge on a phone on its side, above it
  upright) drives and boosts while held; the boost tank fills it from below, so the bar under the
  speed is not shown. Before the first touch one line says how: "Hold anywhere to drive · hold the
  left or right side to steer · Boost to go faster".
- One quiet "⋯" button beside the Handbrake opens the less-used controls: **Skill tree** (when the
  ship has powers) and **Mirror**. There is no separate Tree or Mirror button.
- The speed block sits above the site's bar at the bottom (52 px up), slightly smaller on a phone
  on its side, and shows only the gauge and the place (P4 / 6): the lap time and best, the near-miss
  streak ("close ×2") and the takedowns are left off.
- On a computer nothing changes.

## Further schools (ideas, not built)

- **Ice**: frost shards ahead, a slick of ice behind that spins rivals, a frozen shell that shrugs off
  one hit.
- **Gravity**: a pull that drags the leader back, a push wave, a black hole left on the road.
- **Wind**: a gust that throws rivals sideways, a tailwind boost, a tornado that lifts them.
- **Light / Gold**: blinding flash behind you, a gold mirror that reflects lasers, a halo that heals.
- **Sound**: a shock wave that ripples down the road, a bass drop that slows all near.
- **Water**: a wave across the road, a whirlpool, a water shield (for the water city).
- **Nature**: vines from the road that hold a rival, thorns on the hull.
- Later: hybrids at high mastery of two schools (Fire + Electricity = plasma).

## Later

- Rivals with their own schools, firing powers back.
- Mastery and ranks earned in Star and RPG mode too; the robots' own powers.
- Supabase storage once powers are part of the signed-in game.

## Files

- Pure: `lib/art/ship-powers.ts` (schools, powers, ranks, energy, mastery, the tree, what each power
  hits).
- `components/drive/powers-run.ts` (the powers in play), `components/drive/powers-view.ts` (the
  drawing), `components/drive/PowersHud.tsx` (energy, buttons, the tree), wired in
  `components/drive/engine.ts` and `components/DriveGame.tsx`.
