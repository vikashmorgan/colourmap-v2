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

- **You**: **Rusty** (named 2026-12-17: "Call him Rusty"), a Spindle robot (his favourite), with a
  sword and a big round **shield** on the left forearm (asked 2026-12-17: "add shield to our
  character", "give my dude a bouclier"), 160 health, starting near the middle. Rusty's health
  slowly **comes back**: 3 a second once 3 seconds have passed without being hit.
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
- Each wave is a little tougher: enemy health +12% a wave, speed +2% a wave (at most +15%).
  Enemies move slower than Rusty (asked 2026-12-17: "his enemies slower"): goblins 3.8 m/s,
  cactus brawlers 3–3.6, robots 2.7–3.3, lizardmen 2.8; Rusty 5.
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

## Levels

Asked 2026-12-17: "level 1, 2, 3 ... some adversaries are more powerful ... some have
transformations over the levels, they get more armour, better weapons ... a small goblin's a
level 1, a mage goblin's a level 3". Code: `lib/art/levels.ts`, armour `components/arena/armour.ts`.

- Every enemy has a **level, 1 to 3**. Each level up: health ×1.5 / ×2.1, hits ×1.25 / ×1.5, and a
  better guard (blocks and dodges more often).
- **Fixed-level kinds**: who they are is their level. Goblins: Skiv the grunt 1, Grenna with the
  cleaver 2, Murk the fire mage 3. Cactus brawlers: Burr 1, Thorn 2, Sol 3.
- **Transforming kinds**: robots and lizardmen come at any level and change as they rise: level 2
  puts on layered **shoulder plates** and **forearm bracers**; level 3 has bigger spiked plates with
  brass trim, a **breastplate**, a **helmet** (a crest for robots, horns for lizardmen), a
  **fire-forged weapon** with a glowing edge, and a body 16% bigger (8% at level 2).
- Waves 1–2 bring level 1 only; level 2 starts showing from wave 3 and level 3 from wave 7; from
  wave 11 every robot and lizardman is level 3. Watch shows levels 2 and 3.
- The ring shows a level as **gold diamonds** over the health bar (one for 2, two for 3); the
  enemies-left list shows the strongest level standing in each team.

## How a fight works

- Every attack has three beats: a **wind-up** you can read, the **swing** (the hit lands once, at
  its start, on everyone hostile in reach and inside the arc in front), and **recovery** (the
  opening to punish).
- **Slash** is quick. **Heavy** winds up about twice as long, hits about twice as hard, knocks
  further back, and breaks a block.
- A hit takes health, **knocks the target back** and **staggers** it, which cancels its own wind-up.
- **Combos** (asked 2026-12-17: "make his attacks create combos ... 4 or 5 attacks in a row makes
  each different"): slashes one after another run through **five different cuts**: an overhead
  chop, a backhand sweep, a rising cut, a full spinning slash and a lunging **finisher** thrust.
  A slash pressed late in a recovery (after 30% of it) or within 0.4 s after cuts straight into the
  next one, and each follow-up winds up faster (65%). The third and fourth hit a bit harder; the
  finisher hits 1.8× as hard, throws them far back and breaks a block like a heavy. A pause, a
  heavy, or the finisher starts the combo over. A press made mid-swing is remembered for a moment
  so the chain flows.
- **Perfect defence and counters** (asked 2026-12-18): a block raised within 0.2 s before a blow
  lands is **perfect**: the attacker staggers almost twice as long. A dodge started within
  0.25 s before a swing or fire bolt would hit is a **perfect dodge** (you can never be hit
  mid-roll or mid-hop anyway). Either one opens a **counter** window of 1.1 s: the next attack
  winds up twice as fast, hits 1.6× as hard and breaks a block. A perfect one of yours slows the
  fight for a breath, rings you in gold and shows **Counter! Strike now**.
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
  lined up, sometimes blocks or dodges a wind-up aimed at them, and hits back at a staggered foe.
  Each kind fights its own way (asked 2026-12-18):
  - **Goblins swarm**: each comes round to its own flank instead of straight on, strikes quick and
    often, and skips back out after a strike.
  - **Lizardmen charge**: from 2.5–7 m away one **rears back** (the tell), then **rushes** in at
    2.6× speed, hard to turn, and swings a heavy on arrival. A hit or a dodge stops the charge.
  - **Robots guard and punish**: they read a wind-up and hold their block through it, swing less,
    and hit straight back when the attacker staggers off their guard.
  - **Murk the fire mage keeps his distance** (4.5–8 m), sidesteps, skips back when crowded, and
    throws **fire bolts**: a long wind-up with his staff blazing, then a bolt that flies 7.5 m/s for
    2.2 s. A bolt burns the first enemy it reaches; a block from the front takes most of it, and it
    passes straight through anyone mid-dodge.
  - **Cactus brawlers** box as before.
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
someone falls, and in small puffs from walking feet. The sand keeps **marks** (asked 2026-12-17:
"sand keeps a trail of footsteps"): feet leave prints left and right in turn, Rusty's wheel
leaves a track, a roll leaves a wide scuff; each mark fades over about 9 seconds.

On every hit the fight freezes for a few frames (longer for a heavy or a kill), a flash of light
pops where the blow lands, sparks fly, the one hit flinches, and the camera shakes (more when you are in it). Health bars in team colours float
over every head and flash on a hit.

**Every enemy wind-up glows** so you can read it: a swelling orange light on the weapon (or the
staff) for a slash, red for a heavy, and a red glow on a lizardman rearing to charge.

**Fire** (asked 2026-12-18: "more realistic fire") is made of many small flames that are born
white-hot, cool through yellow and orange to deep red as they rise and waver, and leave a little
smoke: in the four braziers (whose light flickers with them), round Murk's staff (blazing up as he
winds up a bolt), streaming off his fire bolts (which burst when they hit), and as embers off
level-3 fire-forged blades.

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
