# Drive: the Arena, **Delta Clash** (melee fighting)

Route: `/geometry-field/arena`. Rules: `lib/art/melee.ts`. Roster: `lib/art/arena.ts`. Room:
`components/arena/scene.ts`. Panel: `components/Arena.tsx`.

## Why

2026-12-17, Vikash: "Make good fighting between them possible and against them", then "Melee
first". This is the first playable fight for the robots, goblins and lizardmen
(`docs/specs/drive-robots.md`), and the seed of the RPG mode's combat. Guns and lasers come later.

## What it is

A ring of warm, rippled sand (asked 2026-12-17: "Make ground sand"), walled in stone, lit by four
braziers, with six gates in the wall. 2026-12-17, Vikash: "Should be you against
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
- Each wave comes through its own **gates** round the ring (see Arena life).
- Enemies come in **waves**. Wave 1 is two goblins; wave 2 adds a
  cactus brawler; wave 3 mixes cacti, a goblin and a lizardman; wave 4 brings in robots and
  every kind; wave 5 is the first boss wave (see Delta Heroes). After that each wave is one bigger (at most 8) and cycles through every kind.
- Each wave is a little tougher: enemy health +12% a wave, speed +2% a wave (at most +15%).
  Enemies move slower than Rusty (asked 2026-12-17: "his enemies slower"): goblins 3.8 m/s,
  cactus brawlers 3–3.6, robots 2.7–3.3, lizardmen 2.8; Rusty 5.
- When a wave is cleared the ring says so, the fallen are cleared away, you get 30% of your
  health back, you pick an upgrade, and the next wave comes in 2.5 seconds later.
- When you fall the ring says **"Tu t'es fait martyriser."** (asked 2026-12-18, as the quote when
  you lose) and which wave you fell on, with **Fight again** (back to wave 1).
- A clean **Start again** button (asked 2026-12-18) sits with Fight, Watch and Opponents at all
  times: it clears the ring and starts the fight over from your entrance at wave 1, with your
  chosen fighter and opponents and no upgrades.
- The panel shows the wave and how many of each enemy kind are left, your upgrades, and a chip
  for **Sandstorm**, **Matrix** (time slowed on you) or **Soaked** (ink or beer) while it lasts.
- The game fills the whole screen (asked 2026-12-18: "the plus button and All one brain not
  needed"): the site's round + button, its "All one brain" bar and its top bar are hidden under
  the arena; the Garage link in the panel is the way out.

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
  A slash pressed after the first 15% of a recovery or within 0.55 s after cuts straight into the
  next one, and each follow-up winds up faster (55%). Asked 2026-12-18 ("smoother attacks so they
  enchaînent cleaner"): a press made up to 0.6 s early waits for its moment, and Rusty's arm
  eases from one cut into the next instead of snapping back to rest first. The third and fourth hit a bit harder; the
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
- **Backing out** (asked 2026-12-18: "ability to move back so you get out when under attack"): the
  hop back goes further (about 2.4 m), and it can also cut short your own wind-up and the second
  half of a stagger, so you can get out after being hit. With an enemy within 4.5 m, Rusty keeps
  facing the nearest one while he walks, so pulling the stick away **backs off** facing the fight
  instead of turning his back.
- **Block any time** (asked 2026-12-18: "you can block when under attack so you can defend
  yourself"): your block comes up the moment you press it, even mid wind-up (it cancels the
  attack), in a recovery, or in the second half of a stagger after being hit.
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

## Delta Heroes

Asked 2026-12-18, one after another: "a boss every 5 waves", then characters by name ("We're
gonna use my friends as characters"), then "like the owl, Krabir, Vatoctopus and all the Delta
Heroes: can be player or enemy", "each may have a funny power, saying quotes when they attack",
"in French". Then, 2026-12-18: "as a start, make the Delta guys enemies, so less organisation for
now": for now the six **Delta Heroes** are **enemies only** (playing as them or calling them in to
help comes later):

- **As a boss**: every fifth wave is a **boss wave**: one Delta Hero walks in through the
  far gate, his title across the ring, the crowd on its feet, with his helpers through the flank
  gates: two from the waves for most, and for Krabir his own crabs (asked 2026-12-18: "Krabir has
  crab characters with him, smaller crabs and a bigger crab"): three little crabs (quick, frail,
  twin pincers) and one big crab (slow, shielded, heavy claw). A big health bar with his name sits at the top of the screen. The chosen bosses take
  turns, each time round with 40% more health. Below half health a boss is **enraged**: 20%
  faster, his moves come round sooner, single shots become fans of three.
- **Fight a boss now**: pick one in the Opponents sheet and face him alone.

Every Delta Hero has **three special moves**, one of them a **funny power**. Each move has a tell
(the weapon glow, and for moves that hit all round a **red ring on the sand** that fills in
through the wind-up). When he uses a special he **shouts a line in French** in a speech bubble
over his head. Krabir's is his own ("Je suis le craaaaabe !!"); the others are placeholders
until Vikash sends his friends' real catchphrases.

Code: roster `lib/art/delta.ts`, moves `lib/art/melee.ts` (MOVES), models
`components/drive/crab.ts`, `octopus.ts`, `owl.ts` and `human.ts` (Ahmed, Tunnel Man,
Professeur X).

- **Krabir the Crab Man** (asked 2026-12-18: "one that looks like a crab man ... call it Krabir
  the Crab Man"): a huge red-shelled crab standing upright on thick legs, a wide spiky carapace,
  eyes on stalks, small side legs that twitch, a giant crusher claw and a smaller pincer. His
  shell guards his front like a shield. Line: "Je suis le craaaaabe !!".
  He comes with **his crabs** (asked 2026-12-18: "Krabir has crab characters with him, smaller
  crabs and a bigger crab"): three **little crabs** (crab men under half his size, quick, frail,
  pinching from the flanks) and one **big crab** (three-quarters his size, darker shell, slow,
  guards with its shell and hits hard). They always come with him, whatever enemy kinds you chose.
  - **Claw slam**: both claws up, then down into the sand: everyone within 2.6 m all round is
    hit hard. A block only halves it.
  - **Sideways scuttle**: he rears, then scuttles in sideways at 2.6× speed and snaps on arrival.
  - **Crab rave** (funny): he dances side to side clacking his claws; every enemy within 3 m
    can't help dancing along for 2 s (they stand still, bobbing).
- **Vatoctopus** (asked 2026-12-18: "do one called Vatoctopus"): an octopus man, a domed
  purple-grey head with big gold eyes, a body on a skirt of curling tentacles, two long
  tentacle arms. Lines: "Huit bras, zéro pitié !", "Encre-oyable !".
  - **Tentacle sweep**: he spins, both arms out: everyone within 3.2 m all round is hit.
  - **Tentacle pull**: an arm lashes out up to 3.8 m; a hit drags you in and holds you a moment.
  - **Ink spit** (funny): a blob of ink that **inks** whoever it hits: 60% pace for 2.5 s.
- **Ahmed, the King of Hong Kong** (asked 2026-12-18: "golden chain, perfect hair slicked back,
  golden watch, suited up, sunglasses"): a sharp dark suit, open white collar, a heavy gold
  chain, a gold watch, slicked-back hair, black shades, gold rings on his fists. Light on his
  feet: rolls out of swings more than anyone. Lines: "Inclinez-vous devant le Roi !", "Il pleut
  de l'or !".
  - **Make it rain** (funny): he flicks three gold coins in a fan, flying like bolts.
  - **Royal uppercut**: a long wind-up, then an uppercut that throws you far back.
  - **Call the guards**: he snaps his fingers and two robot guards march in on his side (at
    most once every 12 s, at most four standing).
- **Jim Bittar, the big owl** (asked 2026-12-18: "Jim Bittar as a big owl", "make the owl drink
  huge beers and throw beer on the people, as a long range special attack"): a tall barred
  brown-and-cream owl with ear tufts, a pale face disc, huge amber eyes, a hooked beak, big
  wings and dark talons. Lines: "Une petite bière ?", "Santé !".
  - **Beer toss** (funny, long range): he lifts a huge foaming stein and drinks (the tell), then
    flings the beer: it flies up to 12 m and splashes wide; anyone soaked takes a little damage
    and moves at 60% for 2.5 s.
  - **Wing gust**: wings out, one beat: everyone in a wide cone up to 5 m is blown far back.
  - **Swoop**: wings up (the tell), he flies in at speed, talons first.
- **Tunnel Man** (asked 2026-12-18: "one hero called Tunnel Man, who sends tunnel visions and
  matrix style powers"): a tall figure in a long dark coat and narrow black shades, wrapped in
  green light. Lines: "La cuillère n'existe pas.", "Bienvenue dans le tunnel.".
  - **Matrix**: time bends: for 5 s you move and swing at 30% speed; green code rains over the
    ring and the light goes green.
  - **Tunnel vision**: a tunnel of green rings shoots out at you: you are frozen for 3 s and take
    a hit (20; it never finishes anyone).
  - **Bullet dodge** (funny): he bends over backwards: for 1.5 s nothing can touch him, and his
    next blow is a counter.
- **Professeur X** (asked 2026-12-18: "Professeur X in doctor's blouse, brown hair, tall and slim,
  as another character"): a tall, slim
  doctor with swept brown hair, a long white coat, a stethoscope and round glasses. Fights with
  a scalpel. Lines: "Ordre du docteur !", "Dites aaah !".
  - **Stun potion**: a flask that bursts where it lands; everyone in the blue-green cloud
    (1.8 m) is stunned for 1.5 s.
  - **Syringe darts**: three darts in a fan, fast and stinging.
  - **Second opinion** (funny): he drinks a fizzing red tonic: he and his side within 4 m get
    15% of their health back.

## Choosing opponents

Asked 2026-12-18: "allow us to choose opponents before the game". The **Opponents** button opens a
sheet before (or between) fights, with:

- **Enemies**: which kinds come in the waves: Goblins, Cactus brawlers, Lizardmen, Robots (at
  least one stays on). Waves only bring the kinds you leave on.
- **Bosses**: which Delta Heroes come on boss waves (any, or none for no boss waves). They take
  turns in roster order.
- **Fight a boss now**: tap a Delta Hero to go straight into the ring against him alone.

The choice is kept on this device and **Fight** starts with it.

## Upgrades between waves

Asked 2026-12-18 (progress between waves, so every run plays out differently): when a wave is
cleared, three **upgrade cards** come up and the next wave waits until you pick one (tap a card,
or press 1, 2 or 3). Each can be taken up to three times; a maxed one is not offered. Your
upgrades last the whole run and are shown under your health; Fight again starts with none.

- **Sharper edge**: your hits do 15% more.
- **Combo flow**: the third, fourth and fifth cuts of a combo do 25% more.
- **Quick mend**: +2 health a second of regeneration.
- **Thick plating**: +30 full health (and heals 30).
- **Fire edge**: your sword burns: a hit sets the enemy on fire for 3 s, 4 damage a second (more
  each time you take it), flames streaming off them and off your blade.
- **Fleet wheel**: you move 10% faster and can dodge again 25% sooner.

## Arena life

- **Delta Clash** (asked 2026-12-18: "DELTA CLASH written above the gate, that will be the name of
  the game"): the game is called Delta Clash. The name is cut in big gold letters in a stone
  plaque above your gate, facing into the ring, and it is the title in the panel.
- **Your corridor** (asked 2026-12-18: "a deeper corridor to enter the arena with torches on both
  sides"): your gate opens onto a long stone corridor (about 10 m) with burning torches on both
  walls; you walk the length of it into the light. The camera follows you down it.
- **Fire jets** (asked 2026-12-18: "fire shooting big and up when you enter"): as you step out
  of your corridor into the ring, two great columns of fire roar up either side of your gate,
  several metres high, with a boom of light and a shake, then die down. They fire again for a
  boss walking in.

- **Crowd**: tiered stone stands rise behind the wall, packed with spectators who sway, and jump
  and wave when blows land, more for a kill, a cleared wave or a boss walking in.
- **Sandstorms**: on every third wave that is not a boss wave, a sandstorm blows across the ring:
  the air turns dusty and hazy so you see less far, and sand streams through in the wind. The
  panel says **Sandstorm**.
- **Gates**: the wall has six gates, yours nearest the camera and five for enemies all round,
  including two behind your flanks. Each wave picks its gates: one gate for the first three waves,
  then two, then from wave 8 three at once, so enemies come at you from different sides.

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

Guns and lasers, more enemies (orcs, hyena-men, little green aliens), choosing your fighter, and
fighting in the cities of the RPG mode.
