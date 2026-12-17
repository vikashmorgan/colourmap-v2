# Drive: the Arena (melee fighting)

Route: `/geometry-field/arena`. Rules: `lib/art/melee.ts`. Roster: `lib/art/arena.ts`. Room:
`components/arena/scene.ts`. Panel: `components/Arena.tsx`.

## Why

2026-12-17, Vikash: "Make good fighting between them possible and against them", then "Melee
first". This is the first playable fight for the robots, goblins and lizardmen
(`docs/specs/drive-robots.md`), and the seed of the RPG mode's combat. Guns and lasers come later.

## What it is

A ring of warm, rippled sand (asked 2026-12-17: "Make ground sand"), walled in stone, lit by four
braziers, with four gates in the wall. 2026-12-17, Vikash: "Should be you against
different enemies", "As waves". So the fight is **you against waves of enemies**:

- **You**: Spindle (his favourite robot) with a sword and a round **shield** on the left forearm
  (asked 2026-12-17: "add shield to our character"), 160 health, starting near the middle.
- Every enemy is on **one side**: they team up on you and never hit each other.
- **Entrance** (asked 2026-12-17: "the gates opening where you enter and see the other enemies"):
  you start outside your own gate (nearest the camera, open to the sky). Its portcullis sinks into
  the ground and you walk in to your spot, while the first wave marches in single file through
  an enemy gate across the ring, its portcullis rising. Nobody fights until they are in; the
  ring shows the wave's number while they walk in. Gates drop again behind them.
- Each wave comes through the **next enemy gate in turn** (far side, then the flanks).
- Enemies come in **waves**. Wave 1 is two goblins; wave 2 adds a
  cactus brawler; wave 3 mixes cacti, a goblin and a lizardman; waves 4 and 5 bring in robots and
  every kind. After that each wave is one bigger (at most 8) and cycles through every kind.
- Each wave is a little tougher: enemy health +12% a wave, speed +3% a wave (at most +30%).
- When a wave is cleared the ring says so, the fallen are cleared away, you get 30% of your
  health back, and the next wave comes in after 2.5 seconds.
- When you fall the ring says which wave you fell on, with **Fight again** (back to wave 1).
- The panel shows the wave and how many of each enemy kind are left.

The enemies:

- **Robots** (hostile): Rusk and Brute, with swords.
- **Goblins**: Skiv (twin daggers), Grenna (cleaver), Murk (staff). Quick and frail.
- **Lizardmen**: Sarrak (spear and shield, blocks a lot), Vyss (glaive), Kesh (twin blades). Big,
  slower, tough.
- **Cactus brawlers** (asked 2026-12-17: "a cactus puncher dude with sunglasses", an enemy type):
  walking cacti on short legs who fight bare-fisted from a boxer's guard, with wrapped knuckles,
  shades, a grin and a flower on top. Sol (tall saguaro, aviators), Burr (round barrel cactus,
  round shades, hard to knock back), Thorn (lean saguaro, mirror visor, quick). Fists are short
  and fast with a strong shove. They **box** (asked 2026-12-17: "cactus can boxe"): a guard with
  both fists up, a bounce and a shuffle on their feet, a left jab and a right cross in turn, and
  a heavy is a hook that swings round flat from the side. Code: `lib/art/cacti.ts`,
  `components/drive/cactus.ts`.

**Watch** (optional) sits you out: the four enemy teams start in their own corners and every team
fights every other. When one team is left the ring says who won, with **Fight again**. **Fight**
puts you back in at wave 1.

## How a fight works

- Every attack has three beats: a **wind-up** you can read, the **swing** (the hit lands once, at
  its start, on everyone hostile in reach and inside the arc in front), and **recovery** (the
  opening to punish).
- **Slash** is quick. **Heavy** winds up about twice as long, hits about twice as hard, knocks
  further back, and breaks a block.
- A hit takes health, **knocks the target back** and **staggers** it, which cancels its own wind-up.
- **Block** from the front lets only 15% through and staggers the attacker. It does not cover your
  back. You walk slowly while blocking.
- A **shield** (you, and spear-and-shield fighters) makes a block better: only 5% gets through and
  it covers a wider front. When you block, your shield swings from your side to square in front
  of you while the sword arm stays drawn back.
- **Dodge** (asked 2026-12-17: "roll sideways or skip backwards"): a **roll** to the left or right,
  or a quick low **hop backwards**, keeping you facing the enemy. You can't be hit while dodging; it
  has a short cooldown; a dodge can cut an attack's recovery short. Space dodges the way you are
  moving (a hop back when standing still). The computer fighters sometimes roll or hop out of a
  swing too.
- Bodies push apart; nobody leaves the ring. At zero health a fighter falls and stays down.
- Everyone not driven by you picks the nearest enemy, closes in, circles a little, swings when
  lined up, and sometimes blocks a wind-up aimed at them.
- Weapons differ in reach, arc, speed, damage and knockback (glaive and spear reach far; daggers
  are fast and short).

## Feel

**Swings read as blows forward** (2026-12-17, Vikash: "attacks feel like arm goes back"). Every
armed swing has three poses: the **wind-up** raises the weapon high over the shoulder with the body
coiled away and the weight back; the **swing** snaps it forward and down through the target, fast
at the start and slowing into a **follow-through** with the arm out in front, the body turned and
stepping a little into the blow; **recovery** eases back to the ready stance without winding up
again. Cactus jabs, crosses and hooks follow the same three beats. While a blade is cutting it
leaves a short bright **trail** along its path (yours warm white, enemies' in their team colour).
Blades are held edge-first, their flat upright (2026-12-17: the goblin's butcher knife was held
lying flat, "sideways").

Sand dust kicks up when a roll or hop starts and trails it, on hits, under a heavy swing, when
someone falls, and in small puffs from walking feet.

On every hit the fight freezes for a few frames (longer for a heavy or a kill), a flash of light
pops where the blow lands, sparks fly, the one hit flinches, and the camera shakes (more when you are in it). Health bars in team colours float
over every head and flash on a hit.

## Controls

- Keyboard: WASD or arrows move, J slash, K heavy, L or Shift block, Q roll left, E roll right,
  C hop back, Space dodge the way you move.
- Phone (asked 2026-12-17: "make game easy for phone users"): on a touch screen the keys hint
  goes and thumb controls appear low on the screen. Left thumb: a joystick that centres where the
  thumb lands on the lower left and follows the drag (a small dead zone in the middle). Right
  thumb: a big **Attack** button with **Heavy**, **Block** (hold), **Hop back**, **Roll ←** and
  **Roll →** round it. On a tall phone screen the camera pulls back so the sides of the fight show.

## Acceptance

- The page opens with you walking in through your gate and wave 1 marching in through theirs;
  then the enemies come for you on their own.
- On a phone the thumb stick and the buttons work without a keyboard.
- Enemies never hit each other in the waves; clearing a wave heals you and brings a bigger one.
- Your keys and buttons move and attack; hits, blocks, dodges and falls behave as above.
- Falling shows your wave and Fight again starts over at wave 1.
- In Watch the enemy teams fight to a single winner without you.

## Not yet

Guns and lasers, more enemies (orcs, hyena-men, little green aliens), choosing your fighter,
combos, and fighting in the cities of the RPG mode.
