# Drive: Space (the fleet battle)

Route: `/geometry-field/space`. Rules: `lib/art/space.ts`. Design space: `lib/art/space-design.ts`. Ships: `components/space/fighters.ts`.
Big ships and things in the sky: `components/space/props.ts`. Scene: `components/space/scene.ts`.
Panel and controls: `components/SpaceFlight.tsx`. Reached from the Drive menu's Tracks tab
(**Space battle ›**, under Track ring) and from the app's Play hub.

## Why

2026-12-19, Vikash: "a spaceship that is for when we're gonna take the game to space", "having
satellites and meteorites and meteorite fields. Space stations, enemies flying", "fights in the
sky". Then: "start with like an empty sky, like a sky in the night with like asteroid fields, maybe
2 big motherships and different ships doing a battle, kind of Star Wars inspired with the big
battleships and the fights between the different spaceships". This is the Star mode of the game
vision (travel in your spaceship) as a first playable battle.

## What it is

- **The sky**: night, nearly empty. A thin dust of stars, one far warm sun low on one side, a
  faint warm haze. No neon. Monochrome and atmospheric (his taste: few lights, no noise).
- **Two motherships** face each other about 1.8 km apart: yours, the **Ember** carrier, and the
  pirates' main mothership, the **Skull dreadnought** (see "Motherships" below). The Classic
  designs of both (round 1-2) are kept in the design space: each Classic has a long dagger keel under it, trench lines along the hull, turret domes with twin barrels,
  masts with slow red tip lights and a stern engine bank with rows of engine bells. Each fires slow heavy bolts at
  enemy fighters that come close. Each launches its fighters again a few seconds after they fall.
- **An asteroid field** runs across the middle between them, with a few big rocks to hide behind.
- **Satellites** drift with dark solar panels and one slow red blink each; one **space station**
  (a ring on spokes round a hub, a few warm windows) turns slowly off to the side.
- **Jupiter** (asked 2026-12-19: "you can just do Jupiter as the first planet in the distance"):
  big and far off ahead of your start, banded cream, ochre and rust with its red spot, lit from
  the sun's side so part of it stays in shadow. How it looks up close: Round 25.
- **Two portals** (asked 2026-12-19: "a few portals with a few like mechanic stuff around them, with a
  few cool like … satellite-ish vibes around it"): big dark-metal rings, each held by four clamps
  with pistons and small lamps, a slow warm swirl inside, three small satellites circling it. One
  sits off to the side of the field, the other far out past the Raider dreadnought. They are
  linked (asked 2026-12-19, "Develop space game", with flying through the portal): fly through
  one and you come out of the other, 40 m past it, facing away from it, through the energy tunnel (see
  its own part). A portal will not take you back for 3 seconds. Only you warp;
  rocks are kept clear of both.
- **A chain of six hoops** high above the battle (about 380 m up), curving from your carrier's
  side toward the pirates: thin metal rings with four small lamps. Fly through one and it lights
  up warm, mends 10 hull and gives you a 2.5 second burst of speed. A short way to play with
  height between fights.
- **The battle**: six Ember fighters (one of each kind) fly with you against seven pirate
  gunships, six Sputniks and a dozen **mines**. Every fighter
  picks the nearest enemy, chases it and fires when it is lined up, and steers round rocks.
- **You** fly your Garage ship (its frame and parts) in the paint you chose (chrome at first) with
  warm red fire.

## The ships

Asked 2026-12-19: "use the designs we had for the spaceship, for the racing ships, the modern ones,
as some of the spaceships, but then you can also create more designs … only with Chrome, … maybe
with like wings on the sides, or maybe wings that are like des parenthèses left and right, or like
X-wings", "For the moment, focus on just warm red, like fire behind them".

Every Ember ship is **chrome** with **warm red fire** (the Blaze fire):

- **Manta** and **Dart**: the racing ships as they are.
- **Saucer** (asked 2026-12-19: "the saucer, the flying UFO, as a classic one to have in the space
  stations"): the Garage's UFO Classic in chrome, grown to a fighter's size. Two more sit docked
  on the space station's hub.
- **Talon**: the Dart with long swept wings on the sides.
- **Bracket**: the Manta with two curved blade wings standing left and right of it, like ( ).
- **Cross**: the Classic with four thin wings open in an X, a cannon at each wing tip.

The pirates (reference he sent: a heavy grey gunship with four glowing engine pods) are a
**Raider** gunship: a dark arrow-shaped hull pointed forward with a **white skull and crossbones**
painted across its back, a short spine aft, a rust plate, a dark canopy with a thin warm slit, twin
cannons under the nose, and four armoured engine pods (two high, two low) on swept blade wings.
Each pod has a hot neon intake ring at the front, armour bands, a fin on the top pods, and the Drive
game's own white-hot flame out of the back, longer the faster it flies. (Round 3 made the arrow
hull; round 4, asked 2026-12-19: "the four rotors are not so good … more cool", "the fire … from
the Drive video game", "a skull painted on it … so we understand it's the pirate".)

## Motherships

Asked 2026-12-19: "improve the mothership like with wings, more elaborate … design more
motherships, different ones, and the main one", "some have no shield, and then there's a main
mothership, and there's 3 like big ships from the enemies. The main mothership has to be really
big … a proper entity you have to fly around", "the mothership has a big skull painted on it in
white". Every big engine burns the Drive game's fire shader (warm red Blaze for your side,
white-hot for the pirates).

- **Skull dreadnought** (the pirates' main mothership, default): 840 m long, more than twice your
  carrier. A long dark dagger with stepped decks, a keel, trenches with warm neon lines, rust
  plates, rows of windows, great swept wings with an engine at each tip and a neon trailing edge,
  forward canards, raked stern fins, a bridge tower with masts, a stern bank of six engines and a
  big cream-white skull and crossbones on its back. Four guns sit on it, two on top, two under,
  and two control towers on its spine.
- **Three escort cruisers**: hammerhead prows, two engine pods, a skull, a comms dish, and on
  their backs two guns and a control tower each.
- **Control towers** (asked 2026-12-19 after a play-test: "attack the turrets and the towers of
  the control towers of the different big ships"): a dark column under a wide bridge with a band
  of red windows and a mast with a blinking red lamp. Two stand on the dreadnought's spine (drawn
  1.8 times bigger), one on each escort.
- **Your carrier**: the **Wing carrier** (default: a flight deck with runway lights, outriggers on
  struts, forward-swept wings, an island tower, five engines), the **Ark** (a slab hull under a
  big turning ring on spokes, two engine pods), the **Halo carrier** (a white low-gloss hull under
  a great ring with a red neon line, swept wings with red neon edges and tip engines, a glowing
  orange triangle launch hatch on its nose), or the **Classic** (round 1-2). The Wing carrier, the
  Ark and the Halo carry the **Rebel emblem** on their decks: our own design (a cream ring, a
  small sun, a tilted orbit and a four-point star), not a copy of his reference logo.

## Mission and team radio

Asked 2026-12-19: "there's like a mission … destroy … their satellites, the defense system … they
don't have like the protection shield around the mothership … Then you have the turrets … And then
you can like try to destroy the core", "they're attacking our mothership", "a cool message box
where you get people speaking … Commander … one base guy that's at the station … use the robots …
with kind of like a color code". He then said the three big enemy ships hold the shield; read here
as: the three escort cruisers carry the shield projectors.

After a play-test (2026-12-19) he asked: "make ability to attack the turrets and the towers …
of the different big ships … you destroy them little by little … the energy field, I don't like
it … no need for an energy field for now … make the main destroyers too powerful for us. And the
comment from the captain saying this is too powerful, you have to move back when you get too
close." So there is **no shield** any more.

1. **Escorts**: every escort cruiser carries two guns (140 hull, fire within 550 m) and a control
   tower (260 hull, heavy shots every 2.4 s). Shoot them off one by one; an escort falls once its
   guns and tower are gone, or when its own hull (600) gives out, which takes its guns with it.
2. **The destroyer's guns and towers**: the dreadnought's four guns (hard hitting: 14 a shot,
   within 760 m, every 0.8 s) and two control towers can be hit any time, but its hull is armoured
   (bolts spark) until its escorts are gone and its guns and towers are shot off.
3. **Core**: the armour is down and the core glows at the stern. Down the mothership to win.

- A **gold goal marker** points at the nearest target of the step (on screen, or pinned to the
  screen's edge toward it) with its name and distance. A gold line in the panel, under the ship's parts, says the step
  ("Escort guns and towers left: 5", "Destroyer guns and towers left: 3", "Core open …").
- **Raids**: 45 seconds in, then every 75 seconds, up to four gunships leave the fight to make
  passes at your carrier for 40 seconds. The base calls you back; when they are down it says the
  carrier is clear.
- **The team radio**: one small line at a time in the bottom-left corner (on a phone held upright,
  under the top panel, where it covers neither the buttons nor your ship), so it never covers your
  view (asked 2026-12-19: "you don't block my view with his texts. They have to be in small in
  the corner"), 4.5 s each, up to three waiting, in the speaker's colour with a small round badge
  of their robot's initial: **Commander Warden** (gold, leads the attack: the briefing, each step,
  and, whenever you come within 260 m of the destroyer before its core is open, "That destroyer is
  too powerful for us, pilot! Pull back …"), **Lumen** (pale blue, your wingman: guns, towers and
  cruisers down, and how many are left), **Orbit** (rust red, the base at the station: raids, telling you to mend when your hull
  is under 30%, the win).

## Sides (a plan)

Asked 2026-12-19: two sides, **Pirates** (white skull) and **Space Rebels** (his name for now, your
side). Later you can play either side, each with its own base, station and mothership.

- **Pirate bases**: dark inside, red, orange and sometimes yellow neon, tubes you fly through with
  neon light circles.
- **LIGHT BLADE FIGHT** in the space menu, under WALK THE MOTHERSHIP, opens the blade fight (`drive-blade.md`).
- **RIDE THE LIZARD**, under it, opens the lizard ride on Mars (`drive-lizard.md`).
- **The pirates' ball room** (his picture, inspiration/round5/pirate-ball-room-*): walking inside
  the pirate mothership, a hall around a great ball sits nearly dark. Press a button there and the
  whole room lights up at once in a reddish glow.
- **Rebel bases**: desert vibes, rust and chrome, like old abandoned stations.
- **Rebels** (his pictures, inspiration/round5/), two kinds; their robots wear the same colours:
  - **The Nomad**: a hooded desert wanderer in a brown cloak, glossy dark helmet, rust and chrome
    gear, holding a tall lance straight up, topped with a red electric spade of light. Nomads
    stand guard either side of the doors inside the Rebel mothership.
  - **The Hunter**: a wide-brimmed desert hat, a dark helmet with a glowing orange visor slit, a
    worn leather coat, in a dusty sepia haze.
  - **The Lantern** (his OK on the name): a pilot in a dark, bulky, worn spacesuit with a glowing
    helmet, in three kinds: a visor filled with solid orange; a dark visor with a neon glow round
    its rim; and the biggest, beefiest one whose whole helmet is one glowing ball (his favourite
    then; since 2026-12-24 it wears the neon rim helmet, see drive-mothership.md).
- **Interiors** (his 10 mood pictures, project files colour-brain/racing-game/space/inspiration/):
  super modern, round porthole windows, dark with light effects, never blue; an orange field
  filling the round windows or orange neon round windows and doors, stairs with lit edges; a bit
  darker than the pictures.
- **A temple inside each mothership**, each different: one like the pictures (arches, light), the
  other alien, mysterious and dark, with a shining golden god figure in the centre.

**Every fighter, round 3**: each Ember ship has two small running lights at its widest points
(warm left, red right) that blink together. Every fighter leaves a thin fading engine trail (warm
for your side, orange-gold for the pirates, dim red for Sputniks) that stays a few pixels wide far
away so dogfights read on a phone. A fighter under 40% hull trails dark smoke. A downed fighter
throws tumbling metal pieces; a downed mothership throws big ones.

**Sputniks** (asked 2026-12-19: "little balls, like satellite balls. Having that old school Russian
satellite vibe"): small polished balls with four long swept-back antennas, drifting in loose packs
near the rocks. They are on the pirates' side, slow, and they come at you and fire a weak bolt
now and then. Easy to down, worth one point each like a gunship.

**Mines**: dark spiked balls with a red light, scattered through the field. A mine sits still
until you come within 170 m, then drifts toward you (its light blinks faster). If it reaches you
(9 m) it goes off and costs 25 hull. Shoot it first and it goes off harmlessly. A spent mine comes
back home after 20 seconds. Only you set them off.

## Playing

- The ship always flies forward. **Steer**: arrow keys or WASD (up and down pitch, left and right
  turn); on a phone, drag anywhere on the left of the screen (a thumb stick appears where you
  touch). Pitch stops short of straight up or down.
- **Fire**: Space, or hold the Fire button.
- **Guns** (asked 2026-12-19: "different types of attacks … different categories that I can
  activate"): **Q** or the gun button (it shows the gun's name) switches between:
  - **Lasers** (the default): twin bolts from the nose, quick.
  - **Missiles**: one slow missile a second that homes on your lock and hits hard (45); with
    lock-on off it flies straight. Missiles leave a line of smoke.
  - **Stasis**: a slow pulse that freezes or shocks (round 8 below). The old Scatter is now
    Lasers' *Spread* choice.
- **Boost**: Shift, or hold the Boost button. Thin warm streaks rush past you while you boost.
- **Barrel roll** (asked 2026-12-19: "ability to barrel rolls"): **R**, the Roll button, or a quick
  double tap of left or right. Your ship spins a full turn in 0.6 seconds and slides about 15 m to
  that side; bolts slip past you while it spins. It rolls the way you are steering (else the other
  way from last time) and is ready again 1.6 seconds after it starts.
- **Lock-on** (2026-12-19: "the ability to lock on the target or not, maybe that's one of the key
  elements"): it can be on or off (the Lock button, or **L**; on by default). When on, the
  nearest pirate ahead of you (inside a 35° cone, under 900 m) is locked by itself. A red diamond marks it with its name, **HOSTILE**, its distance and its hull; it stays inside
  the screen's edges so its label always reads. Your bolts
  bend toward a locked target that is nearly lined up (within 10°), so the fight works on a phone.
  **Tab** (or the Next target button, shown under Lock while it is on) jumps to the next pirate ahead. When off, there is no
  marker and no help: aim by hand.
- **Playful with few things** (2026-12-19: "with not so much elements, we can make it very
  playful … because there's heights, it's much more playful, much more space to move around"):
  the fight is fully 3D, up and down as much as round.
- Rocks hurt: hitting one bounces you off and costs hull.
- Your hull is 100 and mends 4 a second once 3 seconds pass without a hit. At most three pirates
  chase you at once. When it is gone you are down; **Fly again** starts the battle over.
- A short note shows under the top panel for a moment when you go through a portal, take a hoop
  ("Hoop 2: +10 hull, burst") or meet a mine ("Mine hit: -25 hull", or "Mine cleared" when shot).
- **Kill streak** (asked 2026-12-19: "a thing that writes … but it has to be aesthetic … you've just
  killed 4 enemies"): pirates you down less than 5 seconds apart make a streak; from the second one
  a large warm italic line shows for a moment ("4 in a row"), with no box.
- **Being chased** (asked 2026-12-19: "you start being chased"): when two or more pirates within
  450 m are on your tail, a note with a red outline says so ("3 on your tail"), at most once every
  10 seconds.
- **Repair** (asked 2026-12-19: "places where you have to go to get life back"): the space station
  sits in a soft warm glow 110 m round; inside it your hull mends 30 a second ("Repairing at the
  station").
- Pirates downed count up top. When the pirate mothership's hull is gone, the battle is won.

## Phone

He plays on Android in portrait. The panel is small along the top; Fire (big) and Boost sit
bottom right, Roll just above Boost, and Lock, Next target and the gun button above them; the left 58% of the screen is
the stick (it starts below the panel). The game covers the site's bars like the Arena does. The
camera is wider in portrait (74° tall) than in landscape (60°) so you still see the fight.

## Design space

Asked 2026-12-19: "do the design thing like we had for the city … you move right and you have all
the categories of elements of design, and you move up and you have the variations. Do that for the
space stations, the spaceships, or all the … elements of the space stuff video game."

**Design** (top left, or **E**) pauses the battle and shows one element up close; **Fly** (or Done,
Esc, E) goes back and the battle starts over with the new design. Right and left (arrow keys, the →
and ← buttons, or a swipe) go through the categories; up and down (arrow keys, Up and Down, or a
swipe) through the
shown category's variations, round the ends. Each choice applies at once and is kept on this
device (`drive.space.design`).

| Category | Variations (first is the default) | Shown |
| --- | --- | --- |
| Your ship | Your Garage ship, Manta, Dart, Talon, Bracket, Cross, Saucer | on a turntable above the field, Jupiter behind |
| Ship colour | Five metals, fifteen shades (Rounds 24, 40), and sand, chrome and copper in one, the story's ship | your ship on the turntable |
| Ship finish | Clean, Worn, Damaged | your ship on the turntable |
| Ship hull | Black, Same metal, No hull | your ship on the turntable |
| Ship reactors | Turbines, Open rings, Flat slits, Clusters, Four, One big | your ship on the turntable |
| Neon colour | Fire, Gold, Amber, Red, Rose, Cream, Ice blue | your ship on the turntable |
| Neon lines | Edges, Stripes, Flow, Chevrons, No neon | your ship on the turntable |
| Ship windows | Black, Same metal | your ship on the turntable |
| Wingmen | All kinds, or all one of the six | the first wingman on the turntable |
| Pirates | Gunships and Sputniks (7 + 6), Gunships (10), Sputnik swarm (2 + 14) | a gunship and a Sputnik |
| Your carrier | Wing carrier, Ark, Classic | your carrier from its flank |
| Pirate mothership | Skull dreadnought, Classic | the pirate mothership from afar |
| Hull finish | Copper, Dark bronze, Rusted (both motherships' finish; round 24) | the pirate mothership |
| Space station | Six-sided wheel, Needle, Two shells (Round 34), Round ring, Twin rings, Spindle (stacked drums with dark solar wings) | swaying round its face |
| Portal | Each its own (Round 34), Round ring, Hexagon, Twin ring (a second ring turning through it) | swaying round its face |
| Planet | Jupiter, Saturn (with rings), None | the whole scene from behind your carrier |
| Asteroids | Field (150), Dense (260), Sparse (70) | circling the biggest rock |
| Sky | Night, Warm haze (sepia sky, thicker fog) | the whole scene |

Your Garage ship flies your Garage frame and parts; every ship of yours wears the colour and finish
you chose, chrome and clean until you do.

## Round 5 (built 2026-12-19)

- **The SPACE menu**: before you fly, a dark eclipse with a thin burning rim over "SPACE" in thin,
  widely spaced capitals and "REBELS AGAINST THE PIRATES". Pick your ship with the arrows
  (keys: left/right or A/D; Enter or Space launches); your ship turns in the showroom behind;
  its power is written under its name. LAUNCH starts the fight. "Walk the mothership" opens the
  walking mode (docs/specs/drive-mothership.md). Arriving from the mothership's pod skips the menu.
- **Each ship flies a little differently** (asked 2026-12-19: "each ship has like a bit of
  different powers"), as shares of the Manta's: **Manta** all-rounder; **Dart** fastest (118%
  speed) with a light hull (80%); **Talon** hits hardest (130% damage, guns 12% slower);
  **Bracket** heavy armour (145% hull, 90% speed, rolls 20% less often); **Cross** rapid fire
  (guns wait 70%, 90% damage, 95% hull); **Saucer** rolls twice as often (95% speed). The Garage
  ship flies as a Manta.
- **Ship parts that break**: engine, wings, guns (40 each). Every hit on you also wears one part,
  in turn. A broken engine caps you at 62% of cruise with no boost; broken wings stop the barrel
  roll; broken guns fire at half rate. The Commander says what you lost; a line under the hull bar
  shows each part, struck through in red when broken. Within 70 m of your carrier's hull its crew
  mends your parts and hull ("Mending"); when all are whole the base says so.
- **The supernova** (far up and to the left of the fight): a smaller hot core in a billowing
  corona, two tilted rings of moving fire with a rose edge, and faint slow psychedelic halos. Toned
  down on 2026-12-20 so it reads as a fire Saturn ring (his picture), not a white blaze. Inside its 280 m
  zone it pulls you toward the core (harder the closer you are) and your heat builds (a "Supernova
  heat" bar); full heat burns you and the core kills. The Commander warns as you enter and when
  the heat is critical. Idle pirates drift toward it. Hold the zone for 6 s and its fire
  **overcharges** your guns (160% damage for 25 s, "Overcharged N s").
- **Nova Core**: a station of two drums round a burning heart, with fins and a dish, facing the
  supernova and drawing a beam of fire from it; a rough comet with factory blocks, chimneys and a
  tail circles it.

## Round 6: the fight over Mars (built 2026-12-20)

Asked 2026-12-20: "a portal to Mars and another space fight above Mars landscape", "with those
satellite fields on Mars", "make each turret have some life, so you can destroy it and explode
it. Enemies have a bit more life … so I have to follow them, chase them".

- **The Mars gate**: a portal ring off the Ember side of the field with the Mars desert, its orange
  sky and moon showing inside. Fly through it and the fight starts over **low over Mars**: you come
  out of the gate home (it shows dark space and stars inside), the Commander radios "Pirates over
  Mars. Stay low by the dish fields, and mind the sand." Through the gate home you are back in
  space ("Back with the fleet"). Start over keeps you where you are.
- **Over Mars**: a rust desert floor 320 m below the fleet, flat-topped mesas on the horizon, five
  fields of radio dishes (twice the racing map's size, a red lamp blinking on every third), two
  Rebel carriers landed in the sand, the huge orange moon ahead, a dusty orange sky. No asteroids,
  no supernova, no Jupiter. The same fleets, mission, hoops and mines.
- **The sand and the dishes**: you can skim the sand freely; a steep dive into it (nose more than
  about 15° down) costs 10 hull, slows you and bounces you up. Each dish is solid like a rock. The
  pirates keep 70 m above the floor.
- **Guns and towers with life**: once hit, a gun or tower shows a small life bar over it (amber,
  reddening as it empties); past half its life it smokes; when it falls it blows apart in a big
  fireball with a spray of pieces.
- **Tougher pirates**: a gunship takes about seven laser hits (95 hull), a Sputnik two (22). A
  gunship with you on its tail (within 380 m, your nose on it, from behind) weaves side to side
  and up and down, so you have to chase it.

## Round 7 (built 2026-12-21, from his pictures)

- **Clockwork round the gate** ("high-tech stuff around, like clockwork"): the Mars gate wears thin
  dark-metal rings turning at their own speeds (one each way), a geared ring, a ring of ticks with
  every sixth lit amber, broken arcs, and four still brackets with small blinking lamps.
- **The warp tunnel** (now the energy tunnel, see its own part; "tunnels with that distant like halo ring … it should be orange"): flying
  through the gate, you ride 1.8 s down a tube of torn orange light toward a glowing halo ring
  round a dark centre. The fight holds while you ride; the other place is swapped in behind the
  tunnel (0.45 s in), and it fades out over you as you come out of the far gate.
- **The ship's intelligence** ("geometric cool shapes … takes shape … when you lock onto an enemy,
  when you approach an enemy mothership … subtle"): round your lock a thin cream reticle builds in,
  layer after layer flying in from wide (arcs, a turning tick ring, a dashed ring turning the
  other way, four brackets, crosshair stubs, a small diamond), about 120 px across, 60% strong. A
  new target builds it again. Within 700 m of a mission target on a big ship, a larger gold one
  closes round its marker.
- **Guns as three warm rings** (his "low kick, mid snare, hi-hats" picture): Lasers / Rapid,
  Missiles / Seek, Scatter / Spread, side by side; the gun in hand burns bright, the others
  smoulder; tap one to take it. Q still steps through them. A pattern to reuse for menus (Sky Maps).
- **Pirate paint** ("more black, more dark … dark red … red lines … white lines … like hornets …
  square, rectangular, angular"): gunships wear one of three liveries by number: black with red
  stripes, dark red hornet with black bands, black with bone-white stripes; two thin lines down
  the back, two bands across the tail; squared pods with square collars and square neon intakes.
  The Rebels stay chrome and rounded.
- **The alien swarm** ("a ball of light … alien intelligence … light shapes … a tunnel that goes
  through them … at some moment they turn against you … a lot of tiny ships that are easy to take
  down"): off the field's upper right, a white ball of light with 48 small glowing rings of light
  holding a slow-turning tunnel (six rings of eight) that opens toward the fight, faint threads to
  the inner rings. Calm, it is scenery: fly through. The base radios when you first come within
  380 m ("Unknown lights ahead. They seem peaceful."). 14 s later, or at once if you shoot one,
  they turn: they flicker red for 2.2 s ("They are turning on you!"), then every drone hunts you,
  weaving round you 34 m out and firing small bolts (3 hull) every few seconds within 220 m. One
  hit downs a drone. When all are down the ball dims ("Swarm cleared"); 45 s later it wakes, calm.
  Space only (not over Mars).

## Round 8: feel, arms and voices (built 2026-12-21)

Asked 2026-12-21 (after the deep reflection, claude.ai/artifact/VwEknuDL1NiUXxQ9YKxECf): "the
attacks, how they look … when you boost … break the speed of sound and have that whole circle …
when you're broken, you don't necessarily explode. Maybe you break a wing, you rotate 2 or 3 times,
and then boom … it says you got wrecked … more messages from the mothership commanders … as you
enter zones … not taking too much space on the phone … our ship should be closer … different
views … 3 different types of lasers … different types of attacks for each, and you can choose …
the pirates have green rays or red rays, the rebels that orange yellow glow … electricity …
freeze, electrify the enemy ship … they stop moving … or move on a straight line", "explosions in
the battlefield … you have to navigate around them … see them in the distance", "the enemy
commander can speak on the radio … trash talk you … not too cheesy … badass", plus the squadron,
the X-Wing's moving wings and the cockpit from the reflection.

- **Closer camera and three views**: the chase camera sits 11 m behind and 3.6 m over your ship
  (was 15 and 4.6), so your ship reads bigger. **V** or the View button steps through: *Chase*
  (that one), *Far* (the old one) and *Cockpit*.
- **The camera breathes**: on boost it falls back 3 m and widens by 10°; in a hard turn it swings
  out to the turn's outside (up to 2.5 m); a hit shakes it for a moment.
- **Space dust**: 500 small specks live in a 160 m box round you and stream past as you fly; they
  stretch into short lines the faster you go, so speed reads even in empty space.
- **Sound barrier**: when a boost brings you to 95% of top speed, once per boost, a white ring of
  light bursts out round your ship and a vapour cone wraps the nose for 0.6 s, with a short
  widening of the view. It comes again only after you drop back near cruise.
- **Wrecked, not just gone**: a fighter whose hull runs out breaks a wing and spins 2 to 3 turns
  for 1.6 s, trailing fire and smoke along its last heading, dropping a little, then explodes. You
  too: when you are down a line shows in large thin caps, one of: WRECKED · TORN APART · SCRAP METAL
  · SPUN OUT · THAT ONE HURT · GROUNDED FOR GOOD.
- **Three gun schools, each with three choices** (all by name on screen since round 23, one tap
  each, or **X**; your choices are kept on this device):
  - **Lasers** (orange-yellow): *Rapid* (as before), *Twin* (two heavier bolts side by side,
    slower) or *Spread* (the old scatter fan).
  - **Rays**: *Echo*, *Lance* or *Nova* (they took the missiles' place in round 23, below).
  - **Stasis** (pale amber, takes Scatter's place): a slow pulse that hits for 6 and: *Freeze*
    locks the target in a pale crystal shell, it drifts straight for 3 s and cannot shoot;
    *Shock* wraps it in violet-white lightning for 2 s, it tumbles on, burns 8 a second and cannot
    shoot; *Chain* is a Shock that jumps on to two more pirates within 160 m.
- **Pirate fire has its own colours**: gunships fire green rays, sputniks red ones, and now and
  then a sputnik fires an electric bolt: a hit jams your guns for 0.9 s with lightning round your
  ship.
- **The squadron** ("call the squadron … they fly ahead of you … they move with you"): **C** or the
  Wing button calls three Rebel fighters from your carrier. They join and fly ahead of you in a wide
  V, 35 to 60 m out, banking with your turns; in a fight they keep the V but shoot the nearest
  pirate ahead. A shot-down wingman leaves; the call is ready again 60 s after the last one fell.
- **X-Wing wings**: the Cross flies with its four wings closed nearly flat; they open into the X
  when you fire, lock a target or are chased, sweep back on boost, and lean into turns (the inside
  pair folds in, the outside pair spreads). Warm lights burn at the four wing tips and stretch into
  thin fire trails while you boost.
- **The battlefield is at war**: far off round the two fleets, big slow explosions bloom every few
  seconds; three flak fields round the pirate dreadnought burst now and then (a burst within 45 m
  costs 12 hull), so you fly round them.
- **Voices**: the commander speaks as you enter a zone (the asteroid belt, the supernova, the Mars
  gate, the alien lights, close to the dreadnought, back home), at most once every 40 s per zone.
  The pirate captain, **Captain Hask**, cuts in now and then, cold and short: when you come close,
  on your streaks, when your hull is low, when you are down, and once in a while. One line at a
  time, in the same small box bottom-left, in his dark red.

## Round 9: a bigger battlefield and the travel drive (built 2026-12-21)

He asked for "the distance is bigger … so you feel you travel".

- **Scale.** The whole battlefield is `WORLD` = 2.5 times its first size. That covers the two fleets, the portals, the gate, the station and its repair field, the supernova, the alien lights, the asteroid belt, the hoops, the mines, the satellites and the edge of the arena. The ships keep their size, so the fleets now sit about 4.5 km apart. Mars is its own place and keeps its size.
- **Haze.** The space haze is thinner (density ÷ √WORLD), so the far fleet reads as a silhouette in the haze.
- **Sky.** The far sky (stars, the sun, the warm haze and Jupiter) rides with the camera, so you never reach it.
- **Travel drive.** Hold Boost with no pirate within 500 m and no hull within 250 m. After 1.2 s the drive cuts in and pulls you up to 480 m/s. A note reads "Travel drive".
  - The dust stretches into long streaks.
  - The camera widens by 16° and sits 5 m further back.
  - It drops out at once when you let go of Boost, fire, or a pirate or a hull comes near. Your speed falls back to cruise within about two seconds.
  - It never runs over Mars, with a broken engine, or during a hoop's burst.
- **Camera.** The camera rides with your ship and then springs to its spot, so your ship stays close on screen at any speed.

## Round 10: giant motherships and the trench run (built 2026-12-21)

- **Giant ships.**
  - The pirate dreadnought is now 1 km from its middle to either end (`RAIDER_HALF` 1000, radius 167).
  - Your carrier is 400 m from its middle to either end (radius 72).
  - The escorts hold station further out in proportion.
  - Fighters launch clear of the bigger hulls.
- **Deck kit.** The dreadnought's decks carry a kit of blocks and lit window strips, so its size reads as you fly along it.
- **Trench.** A walled trench runs down the dreadnought's spine (`lib/art/space-trench.ts`). It runs from amidships to the vents at its stern: 56 m wide, from 0.09 to 0.16 of the half length above the keel line. Buttresses line its walls, neon runs along its lips, and a lamp line runs down its floor.
  - Down in it, the hull does not push you out. The destroyer's heavy guns and turrets cannot see you.
  - Six wall guns along the lips fire at you within 320 m, for 5 damage every 1.6 s.
  - Slipping into a wall below its top puts you back in and costs 4 hull.
  - Notes read "In the trench" as you drop in. The commander calls the trench the first time.
  - Bolts fly down the channel without hitting the hull.
- **Vents.** The core is now the vents at the trench's end. Once the armour is down (the core stage), a hit within 60 m of the vents does three times the damage ("Vent hit: triple damage").
  - The core-stage line tells you to drop into the trench.
  - The destroyer's bridge, its tower and its guns over the trench sit on the trench's lips, clear of the channel.

## Out of the triangle gate (built 2026-12-25)

Asked: "from inside the mothership to outside through the triangle gate … so that it flows well". The
plan is `lib/art/departure.ts`, the gate `components/space/launch-gate.ts`, the same one as inside.

- **You fly out of your carrier.** Boarding in the hangar and LAUNCH in the menu both start in the last of
  the launch tunnel. You burst out of the gate, slide to your own place beside its line and ease down to
  flying speed exactly where the fight begins: 3.4 s, then the controls are yours. A race goes straight
  to Mars as before.
- **The gate stands on your carrier's prow** all through the fight, filled with light, as long as the
  carrier flies.
- **Your squadron** flies wide of the tunnel and closes in round you as you come out.
- The fight holds and the panel is hidden until you are out.
- Coming from the hangar, the light over the screen thins only once the tunnel is drawn behind it.

## The energy tunnel (built 2026-12-29)

First an amber tunnel and a hyperspeed passage, then (2026-12-25) "the deep dive", a winding shaft of rock
or jungle that took 6 s. Asked 2026-12-29: "the tunnel from space to Mars is way too long, way too complex,
too fast on the turns. So really we just need something like orange lights, energy tunnel, speed, and
like 2-3 seconds max", then "or give me what you think is necessary to load more at the right speed. And
give it the time it needs for me." The plan is `lib/art/gate-tunnel.ts`, the view
`components/space/gate-tunnel.ts`.

- **Every gate** leads through it: the Mars gate, the desert and jungle doors, and the warp portals. Chosen in
  a menu, Mars comes without it (`drive-waiting.md`, "Straight to Mars", since 2026-12-28).
- **Straight.** No turns, no ledges, nothing in the way. The view never turns.
- **Orange lights and energy**: rings of orange lamps, long lamps let into a dark copper wall, threads of
  energy running ahead of you, sparks rushing past, and one warm light at the end in the colour of the
  place you come to. No more than three rings pass in a second, so it never flickers.
- **You always see your ship**, in front of you the whole way, engines at full. (In the cockpit view you
  sit in it, as always.)
- **In and out without a cut.** The haze that hangs in the gate thins round you into the tunnel, in 0.45 s;
  at the end you see the far place through it and fly out into it.
- **Timing**: 2.6 s. The fight holds, and target markers and the attack buttons are put away. The far
  place is swapped in at 0.6 s, out of sight. If it is not ready yet, the tunnel simply goes on until it is.
- **So it seldom has to wait**, Mars is made ready before: in the start menu and the design space a
  little in every frame, and in the fight as soon as you fly at its gate from within 2.6 km. Elsewhere
  nothing is built in a fight: it would make it stutter. The jungle is made in its tunnel only.
- **Light to draw**: a few shapes, and the world is not drawn while you cannot see it.

## The Reaver and the big Sputniks (built 2026-12-21)

Asked: "a variation on the Chrome spaceships, but a bit more angular … that Warhammer feel … the
edges come out more metallic … put some neons on them". Then, seeing it: "keep them just black,
gray, black, no scratches", "don't make the body of the spaceships have that flat shape … a cool
angular shape or a shape like the chrome ones … no painted flags on it", "make more of those
Sputniks, like bigger ones, some with a bit of wings … a Sputnik with parenthèse wings, delta wings".

- **Pirate bodies**: the gunship and the Reaver have solid chiselled bodies like the chrome ships'
  (an eight-sided profile lofted from a pointed nose to a deep middle), not flat plates. No skulls
  or other painted flags on the fighters; the gunships keep their livery as raised hornet collars,
  a ridge line and collars on the pods.
- **Black that stays visible** (asked: "kind of black, but that it still looks visible"): the pirates' black is a satin charcoal that catches the light on every facet, lifted a touch from pure black, so they read against space. (His fallback if black never reads well: dark green.)
- **The Reaver**: plain black paint and grey metal, no scratches. Cranked blade wings with raked
  fins at the tips, grey metal on the chines, the wings' leading edges, the nose cap and the fins,
  armour plates set a little crooked, thin red neon lines on the wings' trailing edges and the
  flanks, a red slit on the canopy, two square engines with the pirates' fire.
  - Four launch with the gunships (three with the gunship-only choice, none with the Sputnik
    choice). 60 hull, speed 76, red twin rays, and it weaves away when you sit on its tail.
- **More Sputniks**: eight small ones now (was six), and four **big Sputniks**: the ball drawn 2.3
  times bigger, by number with **( ) wings** (a chrome arc each side), **delta wings** (a swept
  triangle each side with a red tip light), or none. Winged ones fly level; the plain ones turn.
  - A big Sputnik has 64 hull, speed 46, one heavier red shot (7) every 1.5 s, a 5.5 m hit radius
    and a bigger blast. The Sputnik-only choice brings six of them, the gunship-only choice none.

## Mars: the gigafactories and the dome city (built 2026-12-21)

Asked: "on Mars, you need to build those gigafactories … the shape of the factories that were in
the city app … super big towers … towers in the dust", "big tubes and pipelines … that industrial
kind of Warhammer feel … factories with smoke, those atomic factories", "pass through them with the
ship, or the big bridges on top so you can pass through and below", and "domes that have light
inside them … connect to bigger domes with bubbles … in the air … tubes going around, connecting
roads". The plan is data in `lib/art/mars-city.ts`; the view is `components/space/mars-city.ts`.

- **The works** (east of the dish fields): the pulse factory (Round 26, below) round a 100 m wide,
  165 m high arch (Round 53) you fly through along x, with three cooling towers (210 to 240 m) steaming.
- **Pipelines**: big pipes on trestle legs, high (120 to 200 m) out to the towers.
- **Towers in the dust**: the City app's five designs built huge (480 to 720 m): Twist, Setback,
  Tubes, Diagrid and Blade, each with lit bands and a blinking red lamp on top.
- **Bridges**: a viaduct at 150 m on pillars every 140 m from the works to the towers (fly under
  between the pillars, or over), from a copper drum at the works into the first tower, and two sky bridges hung between towers at 330 and 470 m. (Their shapes: Round 53.)
- **The dome city** (out toward the moon): five domes in full gold, the middle one 220 m in radius, and
  five golden balls floating above them, bobbing gently (they were glass until 2026-12-25; see
  "the golden dome city" below). Glass tubes with lit rings arc between the
  domes and wind up round each dome to its bubble; lit roads run on the sand beneath, and one runs
  to the works.
- **Solid**: towers, the works, the gate's deck, coolers, bridge decks, pillars, pipes, domes and
  bubbles all bump you like rocks (pushed out, half speed, 8 hull) and stop bolts. The arch's gap
  and the space under the bridges stay open. Pirates climb over a building in their path. Glass
  tubes are scenery you can fly through.

## Mars: the old city grown (built 2026-12-22)

Asked 2026-12-22: "develop the city", "that mix of like rocks and structures and glass … the use of
neons", and "don't make that too yellowy yellow … more reddish yellow, orangey yellow".

- The city's lit bands, roof edges, rails and panes burn the warm orange neon of the gates; the
  lamps along the bridges keep the lighter amber as the odd touch of yellow.
- Three glass skyways run high between pairs of towers, each with four neon rails. They are solid:
  fly into one and you bump; above and below it is open.
- Neon dashes run down the middle of every street between the city blocks, wherever no tower
  stands.
- South of the works stands a crag the city has built into. Rebuilt in round 24 ("the rock house"
  below).

## Mars: the cliff city, the crater city and the mesa towns (built 2026-12-22)

Asked 2026-12-22: "develop the city and show me the other cities as well", "that mix of like rocks
and structures and glass … the use of neons as well … and natural rocky elements", then "merge all
the stuff for the cities and the new Mars developments". Plan in `lib/art/mars-towns.ts`, drawing
in `components/space/mars-towns.ts`.

- **The cliff city**, south-west of the fight: a long wall of red rock about 500 high. Rebuilt in
  round 23 ("the copper cliff city" below).
- **The crater city**, north-west, and **the mesa towns**, south-east. Rebuilt in round 24 ("the
  rest of Mars in copper and rock" below).
- Neon is the gates' warm orange, never yellow; lamps on tower tips and spires blink red.
- The rock, the towers, the saucers, the spire and its dome are solid: fly into them and you bump,
  like the old city. Nothing starts inside them, and the sand is levelled under them.
- Everything that stands still is merged, to keep the draw count low on a phone.

## Mars: the great gates (built 2026-12-22)

Asked 2026-12-22: "big arcs or huge like gates … made of stone, and the metallic gate … a thing I
can pass through", and "the use of neons … the use of textures, of metals, of glasses and rocks".

- Three great gates stand in the open desert west of the dish fields, in a row you can thread at
  speed: a **stone** gate, a **forged** gate and a **steel** gate. Their look is round 24's.
- Each carries warm orange neon on both faces of its opening, which chases round like a hoop's and
  flares when you fly through.
- Flying through the opening counts as a hoop: +10 hull and a burst of speed, with the note
  "Stone gate", "Forged gate" or "Steel gate".
- The ring and its foot are solid: fly into them and you bump (hull lost, pushed out), like the
  city's buildings. The opening is clear right out to near its edge.
- Only over Mars; the fight in space keeps its nine hoops and no gates.

## Mars: the air, the land and the lights (built 2026-12-21)

Asked: "Do deep improvements on mars atmosphere cities etc". Code: `lib/art/mars-light.ts` (sun,
shade, storm), `components/space/mars-air.ts` (sky and haze), `mars-land.ts`, `mars-skin.ts`,
`mars-life.ts` and `bake.ts`.

- **One air.** A small pale sun hangs low behind the towers with the cool halo Mars's own sunsets
  have. The sky runs from pale gold on the sun's side to dark rust away from it, with long bands of
  high dust and a few stars overhead. Everything far takes the colour of the sky right behind it.
  Dust lies thick on the ground and thins as you climb.
- **Storms.** Every two minutes a dust storm rolls through for 45 seconds: the air thickens, sand
  streams over the floor, then it clears. You always arrive in clear air. It changes only the look.
- **The land.** Wind ripples, craters and snakes of blowing sand; buttes in layers of rock with
  skirts of fallen stone; one great volcano far off; boulders in the dips; three dust devils walking
  the open plain (scenery you can fly through). The sand is levelled under the city and the dish
  fields, so nothing floats. The moon has seas, craters and a dark side, and sinks into the haze.
- **Shade and light on the sand.** Every building throws its real shadow away from the sun, and the
  domes, the works and the streets spill amber on the ground.
- **The city, deeper.** Four more giant towers (610 to 960 m) stand behind the first five. City
  blocks (26 to about 170 m) fill a street grid at their feet, solid like the rest, with streets at
  least 30 m wide to fly down. A far clay town climbs a hill on the horizon in the sun's glow, out of
  reach (it was a megacity of dark towers until 2026-12-24).
- **Walls.** Plates and seams, rust streaks, dust at the foot and on the roofs, and lit amber
  windows that clump by floor. Far off, the fine detail melts into its average so nothing crawls.
- **Life.** Craft fly lanes between the towers, down the streets and out to the domes (warm lights
  coming, red going); searchlights sweep the dust; steam and smoke lean on the wind; a gas flare
  burns at the kilns; street lamps and red warning lamps.
- **Light on a phone.** What stands still is merged, and each kind of moving thing is one drawing.
  The whole city costs under 90 draws.

## Round 11: dogfights that flow (built 2026-12-21)

Asked: "cooler lock and chases … like the WWII Spitfire style … the flow, not jerky".
Code: `lib/art/space-dogfight.ts`.

- **Eased turns**: every AI fighter turns and pitches with eased rates. The turn rate builds toward
  what it wants (more the further off its aim, capped), so it rolls into a turn, holds it and rolls
  out; its bank follows the turn rate, so it never snaps from frame to frame.
- **Manoeuvres**: a gunship or Reaver you hold on the tail of for a second throws one of four
  manoeuvres, mixed across the pack and over time, turning 1.7 times tighter while it lasts:
  - **break**: a hard turn to one side, dropping a little (2.2 s);
  - **loop**: pulls up steeply, then comes back over the top the other way (3.4 s);
  - **scissors**: hard turns one way and the other across your nose (3 s);
  - **split-S**: rolls and dives, then pulls out the other way (2.8 s).
  Then it rests 2.2 s (weaving if you are still there) before the next. A note says what it did:
  "Bandit breaks hard", "Bandit loops over the top", "Scissors: stay on him", "Bandit dives away".

## Round 12: the Ring-drive carrier and the red ring light (built 2026-12-21, from his pictures)

Asked 2026-12-21 with four pictures: a long white ship with a huge glowing ring engine ("the
mothership, one of the ways it could look like"), a ringed-orbit logo ("the logo for the rebels,
like inside of their ships, but made of neon light"), and a dark crescent ship whose engine glows as
a red-orange half ring ("I want that kind of red light inside the mothership").

- (Round 24 repainted every big ship in copper: where this says white, read pale copper.)
- **The Ring-drive carrier** is a new design for your carrier, and the default; the Orbit ship,
  Wing (the one he liked of the old ones), Ark, Halo and Classic stay in the design space. White decks are stacked with dark floors between them,
  full of small lit windows. Slim fingers of deck run out past the prow, and great white swoops rise
  over and under the stack. At the stern sits the ring engine: a white collar round a turbine of
  dark slats, a red-orange ring of light and a white-gold heart, with a soft flame out of it.
- **Its wings** (his play-test: "it's a ring … more like wings and fins"): swept wings either side
  of the middle deck with red-orange neon trailing edges and tip lamps, fins on them and small
  canards forward.
- **The Orbit ship** (he confirmed: make the emblem's ring into a really big spaceship with wings
  and panels): a new carrier design. A huge ring of deep dark metal stands across your path, clad
  in panels with a band of lit windows. A glowing amber sun floats free in its heart, and a tilted
  Saturn band of deck sweeps through it with lamps and a neon rim. Swept wings reach from its
  sides and fins stand top and bottom. His play-test (2026-12-21: "a more deep dark metallic
  colour and no the cross and 4 turrets") took off the four spokes and the four engines.
  His next word (2026-12-21: "make the inner light of the circles … like the yellow core, and
  make the core more pulsing, kind of a bit more warm") made every window and lamp on its rings
  the core's own warm gold, and the sun now breathes slowly, swelling and warming from deep
  orange to gold, with a wide faint amber halo that breathes a beat behind it.
- **The emblem in neon.** Our own Rebel emblem (ring, small sun, tilted orbit, four-point star;
  never a copy of his picture) is drawn in neon tubes. Its star stands out beyond the ring and
  never touches it. It glows on the Ring-drive's swoops, over the hangar door (with no ring of
  light round it, at his word) and on the command-room wall.
- **The red-orange ring light.** Three great half rings of red-orange light arch over the hangar
  behind dark slats.

## Round 13: sound (built 2026-12-21)

The improvement plan of 2026-12-21 found the game silent. Every sound is now made in code by the
browser, no files to load (rules lib/art/space-sound.ts, player components/space/sound.ts).

- **Your engine** hums low under everything, rising with speed, with a deep rumble under boost.
- **Guns:** your laser is a bright zap, full and centred. Pirate guns are a lower, harsher zap and
  wingmen's a lighter one, each heard from where it is.
- **Hits and booms:** a short crack on a hit, a hard thump when a pirate hits you, a boom of
  filtered noise and a falling low tone for a downed ship, and a long deep boom for a big one.
- **Moments:** a whoosh and crack through the sound barrier, a rising sweep through a portal or
  into the travel drive, a chime for a hoop, a repair or a streak, a crackle and beep before a
  radio line, and a buzz when your guns are jammed.
- **Where it comes from:** each sound is panned to its side and fades with distance (half at
  about 160 m, nothing past 1400 m; big booms carry five times as far).
- **Limits:** at most 14 sounds at once, and the same sound only once per 0.03 s.
- **Space itself:** under everything, very low, a deep three-note chord that breathes slowly and a
  faint airy hiss.
- **With your own music** (asked 2026-12-21: "make it so I can still listen to my Spotify
  music"): the game never stops or ducks music from another app. It plays only through Web Audio
  (no media player, so the phone's music keeps its focus), asks the browser for an 'ambient' audio
  session where there is one (mix in, never interrupt), and its whole mix sits at half volume,
  under the music.
- **Starting and stopping:** sound starts on your first tap or key (browsers ask for one). The
  Sound pill or the M key turns it off and on, and the choice is kept on this device.

## Offline (built 2026-12-21)

Asked: play it with no internet ("yes do without internet first"). Code: `app/space-play/page.tsx`,
`public/space-sw.js`, `public/space.webmanifest`, `components/space/offline.ts`.

- **Its own page**: `/space-play` is the space game alone, full screen, with its own home-screen
  manifest ("Space", opens full screen on `/space-play`; never the Brain app's `/day`).
- **Kept on the phone**: opening it once online registers a service worker for that page only.
  It keeps the page and every built file the page names, and keeps any file the game asks for
  later the first time it loads.
- **With no network**: the page and its files come from what was kept, so the game starts in
  flight mode. With a network the page is fetched fresh, so updates still arrive.
- **The rest of the site** never goes through this worker; links out of the game (Drive) still
  need the internet.

## Round 14: phone speed (built 2026-12-21)

Item 2 of the improvement plan: smoother play on Android (rules lib/art/space-quality.ts).

- **Phones draw lighter.** On a touch screen the game draws with no antialiasing and no kept
  frame, at sharpness (pixel ratio) 1. Other screens start at up to 1.5.
- **Sharpness follows the frame rate.** The game counts frames each second. Below 45 frames a
  second for two seconds in a row, it draws a step less sharp (1.5, 1.25, 1, 0.85, 0.7). Above 57
  for five seconds in a row, it climbs a step back, never above where it started. A long pause,
  such as a hidden tab, does not count.

## Round 15: play-test fixes (built 2026-12-21, from his phone play)

- **Your squadron flies with you** ("our ship is always with a team of ships around"): every
  wingman starts in formation on you, at your heading and speed, and when the call cools down
  (20 s) the squadron launches again on its own. The call is no longer a button.
- **A calm screen** ("too much info … less stuff on screen"): along the top only your hull and
  "N down". The rarely used pills (Drive, Design, Sound, View, Lock) sit in one Menu pill. The
  carrier and mothership percentages, Call wing, Next target and the PIRATES / HOSTILE tags are
  gone; the gun rings are small, with the gun's name under them.
- **The aim in red** ("all in red or light dégradé"): the lock reticle, its diamond, the target's
  name, its life bar (red into light red) and range are all red to light red.
- **Going down is a clean shot**: while you fall, every button and line is hidden.
- **Real explosions** (also when you hit others): a fireball of many lumpy puffs (flash, fire,
  a shock ring, sparks, then smoke that lingers), bigger for bigger ships; yours shakes the screen.
- **The big hangar windows** no longer flicker with thin grey lines on phones (the star glass is
  worked out at full precision).
- **Hangar**: the darker floor everywhere, and three round stairs with neon edges on each ship's
  landing circle.
- **The glass-helmet robot** (preview only, a choice in the character list, not in the game): a
  plain chrome egg head with one amber line and an antenna, under a clear glass dome.

## Round 16: the battlefield pass (built 2026-12-21)

Asked: "deep improvements on the battlefield. Distances etc", "have my squadron w me", "squadron
gets taken out over time. But start with them. And my life should be longer", "boost rings better
design for impulse feeling", "cool bar for my life", buttons "a bit bigger", and "longer trace
behind ships more faded as it gets longer but still leaving trace so it makes calligraphies".

- **Distances**: the pirates' skull mothership sits further back (1200 x WORLD out, was 900), so
  its escorts and fighters meet you mid-field while it looms on the horizon. The battle's edge
  and the far portal moved out with it. Fighters launch 160 m clear of their carrier's prow, so
  the first view is open space with your squadron, not a hull wall.
- **Your squadron in sight**: a tight V round your ship (the lead 52 m ahead and above, two at
  your wingtips 11 m out), so all three stay on screen even on a phone held upright. You start
  with them; they fall one by one in the fight, and a fresh squadron comes only 90 s after the
  last one is down.
- **Longer life**: your hull is 180 (was 100).
- **The life bar**: HULL and the number over a row of 12 slanted cells lit amber to gold from the
  left with a soft glow; the last lit cell dims by how much of it is left; under a third it all
  turns red and pulses.
- **Bigger buttons**: Fire 104 px, Boost 78, Roll 68, the gun rings 44, the Menu pill larger.
- **Boost rings** (the sound barrier): three thin rings, pale gold then amber, burst out round
  your ship one after another and slide back along the hull as they widen. The old filled vapour
  cone (a grey disc from behind) is gone. Flying through a hoop does the same, with the view
  kicking wide.
- **Hoops**: nine (was six), wider (20 m), a dark metal ring with 12 amber light segments chasing
  round it, two thin inner rings turning against each other, and a funnel of three smaller rings
  behind its face, pulsing the way you fly. It flares amber when you pass.
- **Trails**: about five seconds long (120 points), bright at the ship, falling fast, then a faint
  line that lingers to the end, so a dogfight writes calligraphy in the sky. Trails fade out within
  70 m of the camera so none crosses the view as a band.

## Round 17: the Shock ray and your shield (built 2026-12-21)

- **Shock is a ray.** He asked: "transform stasis shock to an electricity ray that can echo rebound
  to multiple enemies and stuns them". The stasis gun's Shock choice no longer fires a slow pulse.
  It fires an instant crackling ray, three tangled strands of electric light. The ray is tight at
  your nose and goes wild where it strikes. It hits your lock, or else the pirate nearest your nose,
  within 420 m and a narrow cone. If nothing is there it crackles out into empty space.
- **The echo.** After a short beat (0.14 s) the shock jumps on to the nearest pirate it has not yet
  hit, within 220 m. Then it jumps again, up to four times, one beat apart, each jump a little weaker
  (80% of the one before). Every pirate it touches is stunned: it tumbles and burns, as before. It
  fires about once a second. Chain stays as it was: a slow pulse that jumps twice the moment it
  lands.
- **Your shield.** He asked: "an additional layer of shield that stops enemy to fire. And has its
  own health bar". A layer of 90 over your hull takes pirate fire first. Only what it cannot hold
  reaches the hull, and while it holds, a pirate's electric bolt cannot jam your guns. Rocks, mines,
  scrapes and the ground still hit the hull directly. After 4 s with no pirate fire on you, it fills
  again, at 12 a second.
- **How it looks.** His word on the first look: "a thin layer above my ship that kind of looks like
  the ship … energy that receives when they hit me … I only see it when they hit me". The shield is
  a thin skin of energy in your ship's own shape, standing just off the hull (7% larger). You can't
  see it until pirate fire lands on it. Then it lights up, brightest at its edges, with a ripple of
  light running over it, and fades in half a second. It is stronger when full and only glimmers when
  worn, and it flares red once when it gives out. It is warm yellow energy (his pick on
  2026-12-22: "the protection fields in yellow warm look good"; blue stays in the code). Its bar is a thin pale-amber line above the hull cells, slanted the same
  way, labelled SHIELD with its number, or DOWN.

## Round 18: the sound pass (built 2026-12-21)

He said: "all the sounds are shit, so we really need to improve the sounds for the laser. It's like
more powerful, more impressive".

- **Your laser** is now three sounds at once. A hard snap starts it. Then comes a snarling beam: three
  slightly detuned saws diving from high to low through a resonant filter that closes as they fall,
  driven for grit. Under it is a deep punch for weight. Wingmen's lasers are the same, a little
  lighter. Pirate rays are lower and buzzier, a growl with a wobble.
- **Hits** ring like metal: a ping with sparks. A hit on you lands as a heavy thud with crackle.
- **Explosions** start with a crack. Then a roaring body darkens as it fades, a deep thump runs
  under it, and debris pops for a moment after. The big ones last longer and roll on.
- **The sound barrier** builds up as rushing air, then breaks with a double crack and a deep boom.
- **The space they sound in.** The sounds share a dark, wide reverb. Booms ring on in it a lot,
  lasers a little, and the radio stays dry. A gentle limiter sits last in the mix, so big moments
  hit hard without clipping. The whole mix still sits under your own music and never interrupts it.
- When gunfire fills every voice, explosions, hits on you and the sound barrier still play.

## Round 19: the soundtrack (built 2026-12-22)

Asked 2026-12-21: "can you do like a soundtrack, like a background soundtrack?" Then, on the
first take: keep the alien background, make it longer, the fast notes "can be just at the start"
and come back "but not all the time", and "I need something deep in some parts". On the second
take: "Perfect. Just put it into the video game", and "do another one that's more soft,
psychedelic … echoes behind … long drones … voices or murmurs or alien animal sounds in the
distance". Made in code with Web Audio (`components/space/music.ts`), no audio files.

- **Pulse** (the default): a slow, warm synth pad through four chords in a desert scale, a far-off
  sliding flute, echoes. A 48-bar form: the fast plucked notes play in the intro, then return for
  four bars once a cycle (the flute rests then); two deep passages a cycle (a low boom, a sub-bass
  drone and a growl), never in the intro.
- It builds with the fight: the heat is the live pirates within 500 of you (four is full). Calm, the
  pad and flute float alone; as it grows the low pulse, the arpeggio and soft drums come in, over a
  few seconds.
- **Drift**: soft and psychedelic. Long wandering drones, the slow pad, sparse glass bells heard
  mostly in long echoes, and now and then murmuring voices and a creature's call far off to one
  side. It stays calm in a fight, with the same deep passages.
- **The Music switch** in the menu, its own beside Sound: Music: Pulse, Music: Drift, Music off,
  round again, kept on this device. It never touches the effects, and Sound off never stops the
  music. The music sits under the effects, and like all the game's sound mixes in with your own
  music app rather than stopping it.

## Round 20: bigger Sputniks (built 2026-12-22)

Asked 2026-12-22: "make some of those drones, satellites, those Sputniks bigger. They're a bit too
small". The small Sputnik drones are drawn 1.6 times their model (hit radius 2.4 → 3.8), and the
big Sputniks grow from 2.3 to 3.6 times (hit radius 5.5 → 8.6), so a big one stays more than twice
a small one.

## Round 21: copper domes and mining stations (built 2026-12-24)

Asked 2026-12-24: "use those worn sand copper tones to create domes and some buildings", "mining
stations on asteroids in the main space place", "some sort of warm neon lights … subtle ones", "simple
tools that create powerful visual impact", and "it matters that we don't burn too much energy".

- **One metal.** Every piece is worn sand copper in four shades (sand, copper, burnt, dark iron):
  broad panels with thin seams, long stains, pale sand blown over whole flanks, copper rubbed bare at
  the edges. The only light is the warm orange neon, in thin lines and small windows.
- **Three domes.** The split dome (a slice left open on amber glass), the lantern dome (stacked
  tiers with light leaking between them) and the shell dome (ribs and a lit lantern on top).
- **Buildings.** A finned tower, a vaulted hall with a lit mouth, tanks, a stepped block, a landing
  pad, a dish on a mast, ribbed tubes between them, round mine mouths in the rock.
- **Four stations**, each on its own asteroid between the two fleets:
  - **Copper town**: domes and buildings on a flat-topped rock, mine mouths glowing in its flank.
  - **The drill**: a tall braced tower over a bright bore, its drill turning, a belt out to a hopper.
  - **Ring mine**: a copper ring clamped round a rock by four arms, each biting it with a hot cutter.
    (Its rock is now one copper building: see "The metal heart of the ring mine".)
    You can fly between the ring and the rock.
  - **Split rock**: an asteroid opened like a book on glowing ore, a smelter ball held in the gap on
    bridges. You can fly through the gap.
- **Solid.** Rock, domes, tower and ring bump you like any asteroid, stop shots, and other pilots steer
  round them. Drifting rocks, hoops, mines and launches keep clear.
- **Copper stations** in the design space: all of them (the default), any one alone, or none.
- **Light to run.** Each station is at most seven drawings. Shadows, dark corners and the warm pools
  round lamps are worked out once when it is built, never per frame, and no pictures are loaded.

## Round 22: the flat domes (built 2026-12-24)

Asked 2026-12-24: "cooler domes that were a bit more flat, so not completely half circle", "connected
to towers or … the lower parts of the buildings", "a neon light in the middle or round windows with
warm orange lights", "how they cluster to combine", "on meteorites or … on some spaceships", and
"antennas … with the cup around them", "tubes, cables".

- **Never a half circle.** Every flat dome is well under half as tall as it is wide.
- **Six ways to use one**: a neon line round the middle, a ring of round windows, one big round
  window, two stacked with windows between, a tower growing out of one, and small ones clustered round
  a big one.
- **What joins them**: ribbed tubes from dome to dome, pipes over the edge into the rock, cables from
  the tower, cup antennas on braced masts, and thin whip antennas.
- **Flat domes**: all of it as one settlement on an asteroid of its own.
- **Dome ship**: a copper hull with three flat domes on its back and one below. The stern is round: a
  copper shoulder closing like a dome, three engines clustered in it, each in its own cowl. It holds
  its place.
- Same metal, light, solidity, drawing limits and design-space entry as the copper stations above.

## Round 23: bigger stations, new rocks and the copper cliff city (built 2026-12-24)

Asked 2026-12-24: "make some of those space stations even bigger in proportions … more space to move
around them … just expand the sides"; "you made some new rocks … really cool, and some of the old
ones are still there, they're not as good"; "an area of domes on one side of this" (the ring mine);
"Mars parts like that" (the split rock); and, of the old Mars cliffs, "this part weakest of all".

- **Bigger.** Each copper station stands about twice its first size, what is solid with it, and moved
  so all keep clear of each other, the fleets, the portals, the hoops and the mines. The ring mine's
  ring is also wider for its rock, so there is more room to fly between them.
- **A side of domes** on the ring mine: its rock is cut level on one side for a cluster of flat domes
  round a tower, with cup antennas, whips and a pipe over the edge.
- **One stone everywhere.** The drifting asteroids are the stations' own rock: broken faces, bowls and
  ridges. One in four shapes is split open on glowing ore. The big ones are drawn finer than the small.
- **The copper cliff city.** The wall is layered rock: buttresses with dark cracks between, hard and
  soft beds, a ragged top, sand piled at its foot and fallen blocks before it.
  - A **canyon** splits it, its walls glowing with ore. A copper smelter hangs across it with a bridge
    above and one below. You can fly through, over or under the smelter.
  - The four saucers are **flat copper domes** on bowls, held by braced arms, one of each kind.
  - **Homes** gather round each dome: round copper pods with warm windows, half sunk in the rock, and
    small flat domes on round shelves. The rock between is left bare.
  - Domes, towers and masts stand on top, against the sky.
- Rock, domes, smelter, bridges and what stands on top are solid.

## Mars: the golden oasis (built 2026-12-24)

Asked 2026-12-24: "a zone where there's an oasis and palm trees … golden domes and the water is like
turquoise and deep, like a blue hole … from deep blue to like super light tropical blue"; and "add
these zones to the map so they kind of create a larger map".

- **Where.** In the empty desert past the dome city (x 2400, z 2400, 800 m across each way from its
  middle), so there is a reason to fly out there. The base says a line on the radio as you arrive.
- **The water.** Almost clear at the sand, then soft green-blue over a pale shelf, then deeper teal,
  and in the middle a **blue hole** 300 m wide with ledged walls going down into the dark. Its colours
  are calm and take the desert's gold light and dust (it was a bright turquoise until 2026-12-24, "too
  saturated, out of context"). You see
  down into it: it sinks as you fly over. Weed and coral on the shelf, sunlight playing on the sand,
  thin foam at the shore, and the domes and the sky mirrored in it. You skim it as you skim the sand.
- **Golden domes**, in the stations' own worn metal but gold: one great ribbed dome with a round door
  over the water, a cluster, a tower, and one each of the eye, the stacked and the split dome round the
  shore, and one on an islet. Four round houses stand on legs over the shallows, joined by a pier.
- **One more floor** (2026-12-25: "this one's fine as it is, but others can have like one more layer
  below with like windows"): the eye, the stacked and the split dome, and two of the houses on legs,
  stand on an extra floor of round windows with a ledge and a line of light. The great dome does not.
- **Palms**: groves leaning over the water, thinner up the sand, moving in the wind and more in a
  storm, with grass and tufts at their feet. You can fly through them and the pier; domes are solid.
- The pale sand fades into Mars's red, with the same red stone at the waterline.
- The leaves are a dry olive green, not a bright one, and hold no sand.
- From far off the palms are drawn plainer.

## Mars: the golden dome city (built 2026-12-25)

Asked 2026-12-25, of the glass domes and the glass balls over them: "do them in full gold … we don't
necessarily need to see what's inside … a bit geometric, triangles shape … those balls of gold".

- **Shells.** Flat gold triangles in paler gold bars, in the gold of the oasis's great dome. Each
  triangle takes the low sun its own way. Round warm windows sit in a regular pattern of triangles.
- **Domes** stand on a wall of round windows, two floors of it under the greatest, with a line of light
  under each ledge and a small lantern on the crown. Places and sizes are as before.
- **Balls** wear a belt with a thin line of light, a spire, and a collar where the glass tube arrives.
- Nothing is drawn inside any more. The tubes, roads and lamps between them stay.
- Solid as before, the walls of windows too, and they throw a full shadow on the sand.
- From far off each is drawn plainer.

## Mars: the mounds (built 2026-12-25)

Six termite mounds built by aliens stand at (1350, 3500), 210 m round, on level sand: `moundField()` in
`components/mound/field.ts`. What happens in them is `drive-mounds.md`, and so are the aliens that
leap onto your ship in flight.

## Mars: the desert town (built 2026-12-24)

Asked 2026-12-24, of the lake and the dark box towers that stood behind it: "too saturated, out of
context"; "make it more desert town with an adapted architecture and style".

- **Where.** On the sunward side of the oasis (x 3500, z 1990, wall 345 m from its middle). A street
  runs from the citadel through the gate toward the lake, with palms along the way.
- **How it is built.** Sun-baked clay in the game's own sand and copper tones: thick walls that lean in
  as they climb, flat roofs with low walls round them, rows of beam ends, small deep arched windows.
  About a hundred houses in five rings, taller toward the middle: plain, stepped, domed, wind
  towers with open slots at the head, and round granaries. No two stand quite alike.
- **The citadel** has the one golden dome, between four wind towers. A slim tower with a lamp gallery
  stands by the gate and is seen from across the lake. The old wall is worn, with two breaches.
- **The light** is a few warm lamps, lit windows and the market's lanterns under its cloths.
- Houses, wall, citadel and towers are solid. Palms, cloths and the head of the gate are not, so you
  can fly in through the gate and up the street.
- **The far town** on the horizon has the same shapes in the same clay, with very few lights.
- From far off the town is drawn plainer.

## Round 23: the rays, the lock and the Shockwave (built 2026-12-24)

Asked 2026-12-24: "right now I just have 3 attacks, and the missiles in the middle is not cool … I
don't know how I move to the other ones"; "maybe for the missiles we can use it with other attacks …
I think we had ideas designed"; of the electric one, "it feels like I'm shooting into the unknown,
but I love how it looks"; and "when you shoot a few pirates, then you have a special attack … you go
in the middle of pirates and do like an explosion … it shocks all the people around, or it destroys
all the ships around … you have to get close to them".

- **Every attack in sight.** The three guns are rings with their names under them. Over them, always,
  are the three attacks of the gun in hand, by name. One tap takes a gun, one tap takes an attack.
  Nothing hides behind a second tap on the same ring.
- **Rays in place of the missiles**, from the looks designed on 2026-12-22:
  - *Echo*: a liquid ray, violet at its heart, then pale blue, cream and orange, that flows as one
    for as long as you hold Fire, with a dense round bloom of light where it lands (45 a second).
  - *Lance*: one gold strike with soft rings only at the gun; it goes on through every fighter in its
    line (60, every 1.4 s).
  - *Nova*: a ball of light that flies to your lock and bursts over 60 m (90 at its heart, every 2 s).
- **What the diamond holds is what you hit.** Rays go to your lock as far as the lock reaches (900 m),
  Freeze and Chain pulses curve to it, and the Shock ray (its look unchanged) always strikes it; it
  used to stop at 420 m. The Shock ray holds on to the pirate while you both move. With no pirate to
  strike it only sputters at your nose.
- **You see it take hold**: the diamond turns pale violet and says Shocked or Frozen while it lasts.
- **The Shockwave**: four pirates down fill it (the pill over Fire fills, and a note says it is
  ready). It says "Get close" until a pirate is within 240 m, then how many are. A tap (or **F**)
  sets it off round your ship: the camera is thrown back, a wall of liquid light races out,
  fighters within 110 m are destroyed and the others in reach are shocked. Alien drones in reach fall
  too. It cannot be wasted on empty space, and its own kills do not fill the next one. It does not
  hurt motherships, guns or towers.

## Round 24: your ship's colour and wear (built 2026-12-24)

(Round 40 made the shades balls to swipe and calls this Worn finish Damaged.)

Asked 2026-12-24: "in the start when I choose my spaceship, like let's say for the rebels, then I can
also choose like the tone of color that I want for the ship … a worn or not worn effect and the
different like color shades, so I can choose my color."

- **Sixteen shades** as two rows of dots under the ship's name, light over deep: Chrome, Bone, Copper,
  Amber, Ember red, Dusty rose, Sage, Pale blue; Gunmetal, Sand, Rust, Umber, Oxblood, Plum, Olive,
  Night blue. The chosen one is ringed and named.
- **Clean or Worn**. Clean is satin paint (chrome stays a mirror). Worn has sun-faded patches, stains
  drawn back by the flight, soot by the engines and paint flaked to the metal, most at the nose;
  chrome tarnishes brown instead. No thin scratches. Glass, engines and lights stay as they are.
- In the SPACE menu, at the mothership's pod and in the design space. A tap paints the ship at once;
  the battle does not start over. It works on every ship, stays when you change ship, flies with you
  into the fight, and is kept on this device with the rest of the design. The default is clean chrome.
- The menu: the arrows alone change ship (the row of ship pills is gone, to leave the ship in view), the
  flying controls are hidden behind it, and on a phone held sideways it stands in two columns either
  side of the ship, so LAUNCH is always on screen.
- Only your ship is painted: wingmen, parked ships and pirates keep their own looks.

Asked 2026-12-24: "make the windows of the spaceships like either black, like for the UFO, or the same
metal as the spaceship. And make it that the spaceships look more weathered as they get destroyed and
weak."

- **Windows**: no more mirror canopies. Every Rebel ship has glossy black windows; for yours you can
  choose **Black** or **Same metal** (they then take its colour and finish), next to Clean / Worn. The
  Garage's own glass choice does not apply in space. The third choice is **No hull** (Round 39). The pirates' cockpits were dark already.
- **Damage shows**: every fighter on both sides weathers with the life it has lost: paint flakes to
  the metal, stains spread, burnt patches grow. Repair cleans it off again. It adds to your Worn finish.
- The big ships do too: an escort by the guns and towers shot off it, the pirate mothership by its
  guns or its hull, your carrier by its hull. Their marks are drawn larger, to their size.

## Round 24: the rest of Mars in copper and rock, and copper motherships (built 2026-12-24)

Asked 2026-12-24, of the weaker Mars buildings: "you can improve all of that … develop that now with
those kinds of architectures and textures"; "improve … where there's a mixture of rocks … and
buildings"; of the glowing rock, "a pulse … through the land", and factories that harness it "through
webs of tubes, tunnels, cables"; four pictures of sulfur lakes, "always working in harmony" with the
red, "in other areas, not just one"; "how can the motherships on Mars have that kind of
architecture"; and "all the other like motherships around … in those tones of color and not like flat
gray". Plans in `lib/art/mars-towns.ts`, `mars-ships.ts` and `mars-sulfur.ts`.

- **The pulse.** The ore in the rock beats: a front of heat climbs the veins and fades behind itself.
  Glass conduits held in copper rings carry the same beat along them, from the ore to the buildings.
  One clock drives them all, in space and over Mars.
- **The great gates.** Rock gates are **one arch of rock, all one piece**, with beds running round it
  and a foot that spreads into the sand ("don't make like pieces of rocks added together, but make
  one coherent arc of rock"). The stone gate wears two copper collars; the forged gate has a copper
  crown set into rock legs; the steel gate is a plated copper ring. Names, neon and rules stay.
- **The rock house.** The crag is layered rock with one great round window, round copper rooms sunk in
  its face, a split dome at its foot and an eye dome and masts on top.
- **Round windows** hold only warm light, brighter in the middle, with dust settled round the edge and
  thicker at the foot. No bars or target in them (his ask).
- **Sulfur lakes** lie in five zones: under the cliffs, in the crater, by the dome city, by the rock
  house and among the mesas. Green and lime water, pale crusts between the pools, beige salt mounds and orange split rocks. The sand lies level
  under them.
  They are great lakes ("the Green Lakes can be much bigger", asked 2026-12-24): from about 270 to
  460 m from middle to edge, wherever the ground is free. Their shores bend round what stands there:
  the dome city, the landed mothership, the rock house and the mesas. Pump stations stand in the water.
  The desert's own sand pales toward the water "in 3 progressive steps" (asked 2026-12-25): warm
  yellow from about 145 m, pale yellow from 90 m, near white in the last 40 m, each melting into the
  next with the sand's ripples showing through. The water has "a very light touch of blue" where it
  is deep; the lakes stay green.
- **Two landed motherships** replace the old grey hulls: worn copper hulls half sunk in the sand, a
  town of domes on their backs, aground on glowing rock. A trench runs down the back to fly along,
  and a ring engine stands at the stern to fly through. The one by the gates lies in their row.
- **The crater city.** The rim is one ring of layered rock, cut open on ore at its tunnel, with homes
  in its inner face and domes on top. Domes and towers stand round the sulfur lake; a tower stands on
  a rock in the middle of it, with a lit bridge out to it. The way in from the tunnel is open.
- **The mesa towns.** Three drums of layered rock, a dome town on each, homes round their upper half,
  the pulse running up an open seam, and a long lit arch from each to each of the others. Every arch
  lands on the rock well in from the edge, on a copper gate with a ramp down into the town, and a
  strut out of the cliff holds each end up (asked 2026-12-24: bridges "actually connecting all the
  way across the different mesas").
- **Copper motherships.** Every big ship in the sky wears the domes' plates, stains and settled sand:
  yours pale copper, the pirates' darker rusty copper, the Orbit ship deep bronze. No grey, no white
  paint; the skull and the Rebel emblem stay cream. So do the pirates' guns and towers, the portals,
  hoops, satellites and the old station. The finishes are Copper (default), Dark bronze and Rusted.
- **Sand chrome.** Your motherships' plates are polished: the sky slides over them in warm sand tones.
  The pirates' are half as shiny. Seen from behind or far away, no big ship reads as flat grey.
- **Light on a phone.** Each town and landed ship has a second, coarse copy of its copper that stands
  in from about 900 m past its edge, without the portholes, ribs and cables too small to see.
- Rock, domes, towers, hulls and ring engines are solid; trenches, tunnels and openings are clear.

## Round 25: the planet (built 2026-12-24)

Asked 2026-12-24, with a picture of the plain striped ball behind the fight: "Improve the planet in
the background".

- **Real clouds.** Jupiter's belts have ragged, folded edges and fine streaks along the winds, never
  straight bars. Cream, ochre, rust and umber: the same family as the copper stations.
- **The great red storm** turns the belts round itself, in a pale hollow, with a string of small pale
  storms further south.
- **Light with depth.** Most of the face is lit. Day falls to night through copper red, cloud tops
  catch the low sun, and a thin line of warm air glows on the sunlit edge only.
- **It moves, barely.** The planet turns and its belts slide past each other, too slowly to notice in
  a glance.
- **Behind, not in front.** It stays darker than the ships' engines and the aim, so the fight still
  reads in front of it.
- **Saturn** gets the same light and softer, paler clouds, level with its rings. Its rings are one sheet
  of hundreds of fine ringlets with the dark gap between the two broad ones (rebuilt 2026-12-25). The
  planet's shadow lies across them, and theirs across its clouds.
- **Light to run.** The clouds are painted once when the scene is built. No picture is downloaded.

## Golden accents (built 2026-12-24)

Asked 2026-12-24: "Those golden domes are amazing, and we need a few more, like in the space stations
in some parts … and on Mars. It's just like some places can have a golden dome."

- **One gold dome in a place, never all of them**: the copper town's great split dome, the one on top
  of the ring mine, the lantern dome on the split rock, a stacked dome on the flat-dome rock, and
  the split dome on top of the Mars cliffs. Everything round them stays copper. The dome ship is
  copper all over (asked 2026-12-24: "Keep this one like the ship not gold").
- **One single gold for each of these domes** (asked 2026-12-24 about these domes: "one colour
  golden"): shell, rings, ribs, the open slice and the gaps between tiers are all the same gold, with
  no pale or orange bands. Only the iron foot, bars and cap stay dark, and thin neon and small
  windows stay lit. Shapes are the same as before; what is solid does not change.

## Round 25: the Mars Rally (built 2026-12-24, from his pictures)

Asked 2026-12-24, with five pictures of cars racing over a red desert: "Does this give u idea for
drive game / I like the large race ground with diff cars. Does it offer elements for mars planet",
then "ideally it should be part of the 3d map. But race able in spaceship drive mode".

- **Part of the map**: a wide plain of cracked red sand on the Mars place, south of the cities, with
  a 7.5 km loop between layered red buttes, four dunes to jump, a shallow lake and five copper dome
  camps. You see it from the fight above and can fly down over it. The sand and the rocks are solid
  to ships and bolts.
- **Drive mode**: your own ship drops to the sand and drives. It floats just over the ground, slides
  in the turns, flies off the dunes and skims the lake (it had a torn red flag at its tail; taken off
  2026-12-25: "No flag on my ship"). The fight
  waits, out of sight, until you leave.
- **Three rivals**, each its own car: **Rust** (a teal muscle car, even at everything), **The Ox** (an
  armoured truck on six wheels: slowest flame, never minds water or a shove) and **Needle** (a low
  black wedge: fastest, and the lake slows it most). They wait on the grid whenever you are over Mars.
- **The race**: a count of three, two laps through ten gates of red flags. A gate you miss must be
  gone back for; the gold ring shows the next one. Far off the way you are told to turn back.
- **Flame**: a tank that burns for about 3 seconds and fills again by itself in about 11; each gate
  gives a little back. Without it you come last, with it well used you win.
- **The look**: long low shadows, dust trails (since 2026-12-29 also a low one right behind each racer, see
  "Sand behind the riders" in drive-canyon-race.md), tyre tracks pressed in the sand that the wind fills in
  again, spray in the lake, which mirrors the sky and the nearest rocks. No streak lines while racing.
- **What you race on**: since 2026-12-27 you choose at the start, your own ship or one of the hover bikes
  (`drive-bike.md`, "In the Mars Rally").
- **How it rides** since 2026-12-28 (crouch and jump, flow, thrown over by a wall you hit, pipes and high roads):
  `drive-canyon-race.md`, "How it rides" and "Several lines". It is the same in both Mars races.
- **How you get in**: **Mars Rally** in the launch menu or the Menu, or fly low through the start
  under your carrier in the middle of the fight. From space the menu
  takes you straight to the grid (`drive-waiting.md`, "Straight to Mars").
- **The screen**: your place, the lap, the clock and km/h along the top; **Flame** and **Brake** for
  the thumb, the flame left over them. Guns, roll, hull, shield and the mission line are hidden. Keys:
  left and right steer, Shift flame, Space or down brakes, V view, Esc leaves.
- **The end**: your place, your time and the order, with **Race again** (Enter) and **Fly on** (Esc),
  which puts you back in the fight, climbing away with your squadron. The start will not take you in
  again for 8 seconds.
- **Light to run**: buttes are four shapes repeated and drawn by quarter; a phone gets coarser rock,
  fewer stones and fewer puffs of dust. Nothing is loaded.
- Not yet: choosing one of the cars for yourself, and best times kept.
- Code: rules `lib/art/space-rally.ts`, ground `lib/art/space-rally-land.ts`, pictures
  `components/space/rally*.ts`, screen `components/space/RallyHud.tsx`.

## Round 26: real sounds (built 2026-12-24)

Asked 2026-12-24: "the sound effects are really shit, so they really need to be improved for the
lasers". It was the second time, so the sounds made in code by the browser (rounds 13 and 18) are
gone. Every effect is now a small recording, mixed beforehand from real blasts, metal, glass and
thunder. This section replaces what rounds 13 and 18 say about how each sound is made. Where a sound
comes from, how many play at once, the Sound switch and living alongside your own music stay as
they were.

- **Your lasers.** Rapid is the classic film blaster: a struck steel cable, whose highs arrive before
  its lows, over a recorded blast and a knock. Twin is a heavier cannon with metal in it. Spread is
  three cables a hair apart, a tearing sound.
- **The other weapons.** Echo is one endless liquid tone, so held fire flows without a beat. Lance is a
  great string struck once that rings away. Nova is pushed out of the hull with a deep thump. Freeze
  is glass and cold air, Shock is a crack of lightning chewed by arcs, and the Shockwave has its own
  slam with lightning rolling out.
- **Theirs.** Pirate rays are lower, torn and growling, so you know without looking who is shooting.
- **Hits and explosions.** Armour rings under a hit; a hit on you knocks the whole hull. A ship goes up
  in a crack, fire, a deep weight and falling wreckage. A mothership cracks first, holds its breath,
  then goes.
- **Your engine** is a recorded engine that rises with speed, with real fire under boost.
- **Never the same twice.** The sounds you hear most have two to four takes that play in turn, each a
  touch higher or lower.
- **Distance dulls.** A far explosion loses its highs as well as its loudness.
- **Made for a phone.** Deep sounds carry overtones a small speaker can play. All the files together
  are about 500 KB. They load on your first tap and are kept for playing with no internet.
- If a file cannot be loaded, that one sound stays silent and the game goes on.

## Round 27: the crystals (built 2026-12-24)

Asked 2026-12-24, after 24 single crystals to pick from: "The warm yellow burst … would be my first …
in some areas you get those more yellow crystals, in others there's more red crystals … explosions of
crystals … you get this whole sort of landscape of colors that work with the overall universe and
that blend in a beautiful way … the dark cubes are amazing … in some parts they even float above the
sky in Mars … creates entire areas and constructions, but they have to blend in with the environment
… maybe those deep blue pyramids can be somewhere in the game as well."

Changed 2026-12-24, after seeing them placed: "The copper colour crystal the only one that really
works. The others look too disconnected … They would only be cool as entire meteorites of one
crystal. Big".

- **Copper is the only colour that grows on things.** Clear copper bursts stand at the foot of the
  Mars cliffs and round the crater wall, on the split rock and the drill rock, and on the biggest
  drifting rocks, tumbling with them. No other colour grows on Mars or on a rock.
- **Crystal meteorites.** The other colours come only as meteorites that are each one whole crystal,
  about as big as a station: gold near your start, then red, amber and deep blue further out. Each is
  a core with steps of the same crystal round it, all pointing one way, and turns slowly about its
  long axis.
- **The fallen one.** One amber meteorite struck Mars, far in the west. It stands out of the sand,
  tilted, with a little copper round it.
- **They belong to the ground.** On Mars, sand gathers at each foot, broken stones lie round the big
  bursts, and all of them fade into the dust.
- Light bends and bounces inside each shard. Far bursts are drawn with fewer shards and a simpler
  light, so a phone can keep up.
- The meteorites, the big bursts on Mars and those on the two stations are solid. The small ones, and
  those on drifting rocks, are not.
- None stands in a flight lane, a lake, a building or the ground kept for the desert race.

## Round 28: the works along the track (built 2026-12-24)

Asked 2026-12-24, for the wide Mars track: "play with those crystals, with the crystals and with the
factories, as some factories pump stuff, and with the lakes, like a whole ecosystem that's coherent
and graphically beautiful. And definitely using pipelines as an element, a graphical element,
pipelines, but also tubes and cables".

- **One story you can follow while racing**: pumps nod on the shore of the race lake and draw from
  it, a tank gathers it, and a double pipeline carries it beside the track to the factories.
- **The pipeline** lies on low stands about 97 m from the middle of the track. In three places it
  climbs and crosses over the track on a lattice bridge, 40 m up: you race under it.
- **Slow pulses of light** run along the pipes, away from the lake, all in one beat.
- **Three factories** beside the line: a long hall with lit windows, tanks, a dome, tubes over the
  roof, two stacks that breathe slow smoke, and a nodding pump on each side.
- **Cables** hang between a row of pylons after the first jump.
- **The last of it leaves to the east** as one wide tube, up to the edge of the plain.
- **Copper crystals, one colour only.** Seen on Mars in many colours, the answer was: "The copper
  colour crystal the only one that treally works. The others look too disconnected." So bursts of
  that one crystal grow where the water is: the greatest on the lake's far shore, others beside the
  pipeline and the factories, fewer on the way home.
- **Never stuck**: held against a pipe or a rock for 2.5 seconds, you are put back on the track, before
  the gate you still have to take.
- **The lake** is a copper lake: warmer water, with pale rings of salt along its shore.
- **Solid**: pipes, factories, pumps, pylons and the big crystals stop ships and bolts. None stands on
  the track or within the room you race in.
- **The look**: the same worn copper, sand and rust as the domes. No new colour.
- Code: where it stands `lib/art/space-rally-works.ts` and `lib/art/space-rally-crystals.ts`, how it looks
  `components/space/rally-works.ts`.

## Round 29: the rocks of Mars, and moss (built 2026-12-24)

Asked 2026-12-24, with three photos of orange lichen on a grey stone: "improve overall rock game on
mars and use these mousses as vegetal life on the planet. With lighter on the outer parts to give it a
vibe". Then: "show me rocks on mars and rock formations. And how u blend it with the sand vibes. And
how u can use cool geological styles"; and, with a photo of a desert rose, "rose des sables vibes
interesting as well". Plan in `lib/art/mars-formations.ts`.

- **Sixteen rock formations in seven real styles**, in families over the open desert: hoodoos (spires
  under hard caps), natural arches you can fly through, yardangs (ridges the wind has cut, all pointing
  much the same way), cross-bedded sandstone (dunes turned to stone), honeycomb rock, basalt columns and
  desert roses. Each is one piece of rock, never blocks put together. They are solid; the way through an
  arch is open.
- **Rock and sand are one ground.** Sand is banked against every foot and lies on ledges, in the
  floor's own colour and with its ripples, so there is no line where rock meets sand. This goes for
  the cliffs, the crater, the mesas, the gates and the loose rocks too.
- **Moss is the plant life of Mars, in big patches.** A patch is one growth, 50 to 100 m wide: dark
  and crumbled in the middle, orange folds, a pale rim that keeps a little light of its own in the
  shade. A few patches in some stretches of land, on rock and on the sand round the formations, and
  bare ground everywhere else. Never small spots (asked 2026-12-24: "small it looks more like illness,
  and big it looks like something interesting"), never on glowing ore, and never on
  the basalt pillars or the sand at their foot (asked 2026-12-24). The race ground stays clean too.
- **Cliffs are one wall in long layers** (asked 2026-12-24: "it's too divided … coherent from left to
  right, as long stripes, like a geological structure. Maybe with a bit of diagonal"). Every bed runs
  from end to end with a slight dip, hard ones as ledges, soft ones worn back, and carries on from one
  cliff to the next. No upright cracks cut the wall into blocks. The same goes for the canyon walls,
  the crater, the mesas and the rock house. The homes on the wall stay where they are.
- **Better loose rocks.** The boulders and the blocks fallen from the cliffs are broken stone, no
  longer boxes. The far mesas have beds, ledges and gullies, in a browner red.
- **Light on a phone.** Past about 700 m a formation changes to a coarse copy, and moss drops its
  smallest patches and its fine folds.

## Round 30: one world (built 2026-12-24)

Asked 2026-12-24: "what other things we can do that give the world coherence and beauty and something
that looks visually amazing", then "All of them" to a list of eight ideas. Where this differs from
"Mars: the air, the land and the lights", this is right.

- **One light.** Over Mars a broad golden sun hangs low behind the towers. Every building, rock and
  dome throws a long shadow on the sand (the ground picture now covers the cliffs, the crater, the
  mesas and the ring), and anything with the sun behind it wears the same thin gold rim.
- **One dust.** What is near stays crisp; what is far goes pale in layers. Three ranks of mountains
  stand on the horizon, each more dust than the one before. Ships fade into the colour of the sky
  behind them, gold toward the sun and umber away from it.
- **Everything touches the ground.** Sand banks against the foot of whatever stands on Mars and lies
  on its ledges and roofs. It is matt, even on copper, and takes no rim. Rock lays its own
  sand, rippled like the desert, so no edge shows where they meet; glass stays clean. The race's
  plain and the oasis keep their own ground, and run out into the same desert sand.
- **Real dunes.** The wind blows from the sun's side, so each dune has a long lit back and a steep
  dark lee, with ripples over it. They lie down where things stand. Craters are few and worn.
- **One story.** The city's windows, the glow in the domes and the light they spill on the sand
  breathe in one slow wave that goes out from the works, on the same beat as the ore (6.25 s).
- **Empty desert, one giant landmark.** The north is left to the dunes and **the fallen ring**: the
  wreck of a copper ring ship, 1.1 km across, half sunk in the sand. The orange
  moon hangs whole inside it, clear of both its arms, from the northern dunes where you ride and fight
  (asked 2026-12-26: "the composition is not perfect … So that it fits and it has a cool mood"); from
  other sides the two part. It broke near the top. Some windows are still warm and the pulse
  runs round it to the break. The band is solid; fly through the middle or the gap. The moon is
  paler and calmer, in the sand's own colours.
- **Moments that move.**
  - *The storm has a front.* A wall of dust over a kilometre high rolls across the field from the
    sun's side. The air is clear until it passes you and thick after. Same times as before (45 s,
    every two minutes), and still only a look.
  - *Sand streams* off the dunes' crests, more in a storm.
  - *The sun sets behind Jupiter.* Every five minutes over the fight in space the sun slides across
    the sky and goes behind the planet, whose edge burns as one thin ring for 16 s; then it comes
    back. The light dims with it. You always arrive in full light. With no planet in the design
    space, the sun stays put.
- **Light on a phone.** The dunes come from one small picture made on the device; the mountains are
  part of the sky. The wall, the streaming sand and the ring (with a coarse far copy) are the only
  new drawings. Nothing is downloaded.

## The metal heart of the ring mine (built 2026-12-24)

Asked with a picture of the ring mine: "What if this rock was just one metallic structure. So the
rock becomes buildings or copper stuff or windows etc... for unity keep the buildings on it". This
replaces the rock at the middle of the ring mine; the other stations keep their rocks.

- **One building the size of the rock.** Long copper decks run all the way round, one over another
  like beds of stone, stepping in and out in broad bays. It is one body, never loose blocks.
- **Warm windows, low light.** Dark decks set back between the broad ones carry long rows of lit
  windows; tall ones stand in groups higher up. No part outshines the domes.
- **The buildings stay.** The gold dome, the lantern dome below, the quarter of domes on its side
  and the ring keep their places. The side domes stand on a round deck let into the body, and the
  four arms plug into copper collars instead of biting stone.
- **New on it:** a tower and low blocks on the roof, three flat domes on the other flanks.
- What is solid is unchanged, and the station stays as light to draw as before.

## Still to come (round 5 plan)

- **Ship looks**: red neon lights like his crescent ship reference (not its shape).
- **The hangar tunnel** from space: fly through a warm orange tunnel into your carrier (the walk
  inside is built: docs/specs/drive-mothership.md).

## Later (a plan only, not to build yet)

- Flying into an enemy ship through its triangular mouth once its defences are down (the Rebel
  launch hall itself is built: docs/specs/drive-mothership.md).
- **The Rebel world** (his pictures, inspiration/round5/rebel-world-*: dish arrays under a huge
  orange moon, landed hulks before dusty towers, a domed city with ships skimming the sand, a
  long-winged ship over an orange planet): turn the Drive game's Mars world into it step by step,
  so the racing and space worlds merge.

Asked 2026-12-19: "Maybe later we'll do a menu with different planets … a solar system … each has
like a different kind of like station in the sky above. And then you can go down and like attack
the cities with their turrets … attack and conquer them."

- A solar system menu: pick a planet to fly to.
- Each planet has its own station in the sky above it.
- You can dive into a planet's atmosphere and attack its cities and their turrets, to conquer them.

## Round 31: the two great motherships rebuilt (built 2026-12-24)

Asked, of the Halo carrier and the Ring-drive: "improve both motherships of the designs we've made
for the rest". They are built like the domes and stations, in `components/space/carrier-hulls.ts`.

- **Halo.** A long round hull in place of the square block, belted, with two rows of round windows
  down each side and pipes along its shoulders. Its stern swells into a round shoulder that closes
  like a dome over three cowled engines. Flat domes stand on its back and hang below. The great ring
  is sixteen rounded copper hulls on a dark core, eight of them with a dome, on four braced arms.
- **Ring-drive.** The same ship: stacked decks with lit floors, long fingers past the prow, the ring
  engine. The decks have soft edges, the backs over and under them are whalebacks with a great dome
  on the crest and others stepping down to the bow, and the engine sits in a deep ribbed collar.
- One dome on each is golden: the Halo's second, the Ring-drive's greatest.
- **Wings** on both are thick, rounded in front and thin behind, with neon along the back edge, domes
  on top and a pod at each tip. The emblem, the launch hatch and the flames stay.
- Both weather as they are hurt, and have a coarse copy for far away.
- **No grey from far off.** Distance washed the copper hulls out to grey, the pirate mothership most.
  They keep their warmth now. The Nova Core station, its comet's factories and the clockwork round
  the Mars gate are copper too.

## Round 32: the pulse factory (built 2026-12-24)

Asked: factories that harness the pulse in the land "through webs of tubes, tunnels, cables", that
"pump stuff", with "pipelines as an element, a graphical element, pipelines, but also tubes and
cables", so lakes, ore and works read as "a whole ecosystem". The plan is data in
`lib/art/pulse-works.ts`; the view is `components/space/pulse-works.ts`. It replaces the plain halls
of the works.

- **The reactor gate.** Two copper legs hold a deck, and on it a copper ball round the pulse (a triumphal
  arch since Round 53). You fly under it, along a glowing crack in the ground.
- **The halls.** Two long copper vaults with great round-topped windows, and a pump house whose three
  pistons ride up slowly and fall with the beat, one after another. Four tanks, three smoking
  chimneys, three cooling towers and a flare stand round them, joined by pipes, cables and domes.
- **Pump stations** stand on legs in three of the sulfur lakes (rock house, dome city, mesa towns).
- **Pipelines** run from each to the works: two pipes and a glass conduit with the pulse running in
  it, on trestles, stepping up into square gates 96 m wide and 84 m high to fly under. They keep
  clear of every other building and of the dishes.
- **Cracks in the land** carry the pulse from the rock house and the dome city to the gate, with
  broken lips of rock (from the desert it comes as a river of magma, Round 33). The ground is levelled along them.
- One clock: ore, cracks, conduits and pistons follow the same slow beat.
- **Light on a phone.** The works and each pipeline have a coarse copy that stands in from far away.
- Legs, reactor, halls, tanks, chimneys, pump stations and pipes are solid; gates are open.

## Round 33: the magma (built 2026-12-24)

Asked 2026-12-24: "fire being pumped around the pumps on the factories in some of those cities, and
more places with that flow, that magma field to be developed". The plan is data in
`lib/art/mars-magma.ts`; the view is `components/space/magma.ts`.

- **Three magma fields.** The great one, 780 m across, lies on the plain before the pulse factory;
  one between the great gates and the way in from space; one between the dome city and its landed
  ship. Dark plates of crust drift on the melt, crack and glow, inside banks of burnt umber rock that
  thin out over the sand. Deep orange to amber, never yellow or white.
- **Rivers** run from them: under the reactor's gate, past the pump house, along the foot of the cliff
  city and out through its canyon, across the open desert, round the crater's lake, down from the
  mesas to the long vault, straight through the city of towers as a canal, and round the domes. They
  flow, and the pulse runs along them on the same clock as the ore, the cracks and the pipes.
- **Copper spouts** pour it out of the cliff city, the crater's wall, two mesas and the pump house
  into pools at the heads of the rivers.
- **Wells**: five ribbed copper collars that throw magma up with the beat, 64 to 120 m high. Sparks
  rise off the fields.
- **It feeds the factory**: a fourth pump station stands in the great field, with its own pipeline to
  the pump house.
- It keeps clear of every building, dish, rock formation and the race ground, and the desert lies level
  under it. Only the wells and the pump station are solid; the magma itself is floor like any other.
- **Light on a phone**: all the magma is one drawing, and so are its copper, its sparks and each of its
  three kinds of stone.

## Round 34: rings with corners, and stations of their own

Asked 2026-12-24: "unique angular rings", stations and motherships in the sky as well as on Mars,
and golden domes, "we need a few more, like in the space stations in some parts".

- **Three portals, three shapes**, all cut from straight copper beams with round warm windows and
  thin light, and each with one golden dome. **Plates**: a hexagon of six heavy plates with a piston
  at each corner. **Brackets**: two great halves with open space between them, a truss and the pulse
  behind each. **Horns**: a thin twelve-sided ring with three long blades; this one is the Mars gate.
  The opening you fly through is as wide as before and nothing stands in it.
- **Boost rings with corners.** Along the chain they go six sides, a diamond, eight sides, five
  sides, then round again. Their light still chases round, now along straight sides, and the pass
  counts exactly as before.
- **Three sky stations.** The **wheel** (home, where you repair) is six-sided and turns round a
  drum. The **needle** is a tall stack of angular drums with a square ring turning at its waist. The
  **two shells** turn round one great eye. The two that are not home each stand beside a warp portal,
  and rocks keep clear of them. The wheel and the needle have one golden dome each, the shells none.
- A station's body keeps still and only its ring turns, so its sunny side stays the sunny side.
- The first station and portal shapes stay in the design space.
- Far away each portal and station is drawn simply, so a phone can keep up.

## Round 35: the deep mine and the harvest terraces (built 2026-12-24)

Asked 2026-12-24: "a deep mining town in Mars … huge like craters going down", with machines that spin,
pump and drill, "the pulse of light … on the cables", and ore that "blends with the sand" in "a
progressive transition"; "glass tubes that have the color of the liquid", "a bit alien color between
green and blue"; and, as a place of its own, terraces "like the rice fields" where "they're harvesting
the liquid". The plan is data in `lib/art/deep-mine.ts` and `lib/art/deep-mine-town.ts`; the views are
`components/space/deep-mine.ts` and `components/space/harvest-terraces.ts`.

- **The mine** is a pit 1400 m wide and 430 m deep behind the crater city. One haul road winds down it
  five times. Out on the desert the sand turns to plates of ore bit by bit, and the walls grow darker
  and more metal the deeper you go. On one side a river of sand runs in over the edge.
- **It never stops.** A great bucket wheel cuts the wall, a drill hangs from a bridge over the middle,
  beam pumps nod one after another, lifts and ore trains go up and down.
- **The town** is round windows and pods sunk in the walls, copper domes on the road and the rim, and
  one golden dome.
- **The liquid is red** (picked 2026-12-24 over green-blue and amber: "I prefer the red through the tubes
  and the red for the terraces"). It lies in a lake 540 m wide at the bottom, under drifting plates of
  dark crust, and climbs the walls in glass tubes to tanks on the rim.
  Veins of it pulse in the rock, and the foot of the pit is warm orange and red all through. Some
  stretches of every tube run hotter and glow.
- **The harvest terraces** are a hill of nineteen steps, each a chain of shallow pools with mud walls,
  dark at the crown and bright at the foot. Water wheels and slow arms work the pools, and glass
  carries the liquid between the hill and the mine. Part of the hill stays plain sand.
- **The planet breathes** (asked 2026-12-24: "the pulse … goes deep … softer in some parts … Like the
  planet is breathing"). One breath, about every six seconds and deeper every fourth time, is shared by
  all of Mars (`lib/art/mars-breath.ts`). In the mine it starts at the lake, which rises and glows, and
  climbs through the beds of rock at 36 m a second, so three or four bands of light stand in the pit at
  once. It is stronger deep down and softer in some places. Fires, springs, gears and lamps all take it.
- **Light makes the place** ("the most important thing of it all"): rays standing over the lake in the
  dust, four beams sweeping from the drill's house, lamps strung down the whole road that light up as the
  breath climbs past, and a crack that burns all the way round the rim.
- **Fire** ("around the circular mine on Mars there must be fire"): a ring of great burners, low flames
  between them, more on the lake's shore, and chimneys that pump fire and smoke.
- **Machines on springs** ("comme avec des ressorts"): rams that pump on coiled springs round the lake
  and on the rim, sprung collars on the chimneys, and rows of meshing gears on the walls.
- **Funiculars** ("comme des funiculaires"): two cars on one rope carry glowing ore up the side, one line
  ending at a dock on the rim for the high railway, and glass tubes carry capsules up and down.
- One set of numbers colours the liquid everywhere (`pour()`).
- **You can fly down into it**, under the bridge and beside the drill to the pool. Walls and hill lift
  you as the ground does. The wheel, drill, bridge, pumps, headframes, domes, tanks, chimneys, burners, rams
  and funicular lines are solid.
- **Light on a phone.** The ground, the copper and each machine have a coarse copy for far off, and the
  small machines are not drawn from afar.

## Round 36: the high railway (built 2026-12-24)

Asked 2026-12-24: "a Mars train … that goes on rails that are high up … this railroad that's up in
Mars connecting things", with "stuff moving up, stuff moving down", and above all: "the light effects
are the most important thing of it all. They create the atmosphere the best." The plan is data in
`lib/art/mars-rail.ts`; the view is `components/space/mars-rail.ts`, its light
`components/space/rail-light.ts`. (Round 35 is the deep mine's.)

- **The line.** One loop of 17 km, 140 to 225 m over the sand, two tracks side by side on tall copper
  piers with arches between them. It keeps clear of everything built on Mars, and the dunes run on
  under it.
- **Seven stops**: the mesa towns, the city of towers, the oasis, the dome city, the crater, the mine
  and the cliff city. Each is a ribbed copper hall with amber glass, open along its roof, on a tower
  with round windows. Two lit lifts ride up and down each tower. One small golden dome stands at the
  towers' stop.
- **Eight trains**, four each way. They slow down, wait at each stop and pull away; once round takes
  about five minutes. Half carry people, in round-windowed cars; half carry what the mines give:
  glowing ore in open wagons and red liquid in glass.
- **The light runs with the trains.** The line sleeps in ember. Beads of light run on ahead of a
  train, the edges of the deck burn amber under it, and they cool to red behind it. As it passes, the
  same light drips down the piers, hangs under the deck as rays in the dust, slides over the sand as a
  warm pool and falls on the copper round it. Each lamp throws a long beam, thicker in a storm, and
  sparks fall from the wheels. Light stands over the roof of each hall and grows as a train comes in.
- Trains follow the clock alone, so what you see and what you bump into always agree. The deck, piers,
  halls and trains are solid; you can fly under the arches and through the halls. Pirates climb over
  the line but do not mind the trains.
- **Light on a phone**: the line is cut into pieces, each with a coarse copy for far away, and cars far
  from you are drawn simply. Each kind of light is one drawing for the whole railway.

## Round 37: the jungle side of Mars

Asked 2026-12-24: "the other side of Mars … connected by a hyperspeed passage … and a door", a deep
alien jungle with stone temples "with our own twist", super clocks, "red liquid through the tubes and
red lakes", "very deep mines … with whole ecosystems in them", a city "on many levels … almost like
it's flying rocks", big shapes "like from the Nazca lines from above"; then of the clock temple: "make
that one be above a whole complex of those temples … stairs … water running down … bridges above …
it can be golden liquid … the stone above is a bit too big and disconnected", with towers on both sides
and "a massive golden bell".

- **A second door on Mars**, a stone ring in the desert, leads through a passage of red light to the
  jungle, and the same door leads home. It is a place of its own, like space and Mars. If its code
  is still on the way, the ride lasts until it is there. (The passage is now the energy tunnel.)
- **One plan from the sky.** A red lake in the middle, straight ways and circles round it, and the
  same left and right: the great temple north, the door south, the city west, the mine east. Six
  engraved figures lie between the ways and mark ground for what comes next.
- **The great temple.** Seven levels climb from the lake to the clock temple, on one straight line,
  so every fall and arch stands over the last. **A blue-green river** comes out from under the clock,
  falls at every level and meets the red in the lake; a thinner stream falls down each side. It is
  one unbroken sheet of water: it fills its bed, curls over each lip, draws out into threads as it
  falls and marbles the red where it enters the lake. White foam boils where it lands, drifts on as
  lace and lines the banks; spray stands at the foot of every fall and low mist lies on the water.
  (It was liquid gold until 2026-12-25: "make the river blue-green, not golden … an element of
  foaminess and fogginess around the river a little bit".) Great stairs run beside it. A
  small bridge crosses above every fall, and three great arched bridges span from temple to temple.
  Two lesser temples stand on each level, in three kinds: a hall of columns with a gold dome, a
  small clock with wheels in its ring, a stepped pyramid. The highest pair of pyramids has flat,
  open roofs.
- **The golden bell** hangs over the river in the highest bridge. A small crystal stands in a gold
  claw on the crown of the clock temple. Two pairs of tall rock towers stand behind it, and a temple
  of blades on either side.
- **One clock.** The planet of seven rings hangs over the great temple, on its line. The three rings
  in the temple's clock lie as the planet's three innermost do, read off the world's own time, so on
  every full hour they all lie in one circle, for everybody at once, and the golden bell swings
  wide.
- **Carving.** Circles in circles run in bands along every edge, and a flower of circles lies in
  walls and floors. A golden light climbs through the carving with the breath of the planet.
- **The city** stands on flying rocks at many heights, joined by bridges that reach rock at both
  ends.
- **The mine** is a cavern you can fly down into: jungle on its ledges, fires, springs and wheels,
  cars that ride the tubes, and a lake at the bottom.
- **One breath** with the desert side: the same slow beat (Round 35) runs in the red, the fires and
  the machines.
- **Solid**: stone, temples, the bell, great bridges, rocks, towers and the cavern's walls stop a
  ship. The line up the river is open, under the great bridges, and so is the way out through
  the clock.
- **Lighter on a phone**: fewer plants and lamps, and simpler trees sooner.
- **Kept out of the first load**: the jungle's code comes only when you first ride there.

## Round 38: the super clocks

Asked 2026-12-24: "huge rings coming into each other … an entire huge planet in the distance that's
like that … a higher, more intelligent clock. And also in space". The time is data in
`lib/art/super-clock.ts`; the view is `components/space/super-clock.ts`.

- **Seven rings**, one inside the other, each hung on axles in the ring outside it: a breath, a day, a
  year, a life, a city, a forest, a planet. Each is made of what it counts: plain gold, day and night,
  twelve months, one wandering line, towers with lit windows, trees, cracked rock. An ember burns in the
  middle.
- **Goldsmith's work.** The flat sides of all seven rings are one gold, never dark: a twisted cord along
  both rims, a row of beads inside each, and a flower for every mark with scrolls curling to the next.
  (Asked 2026-12-25 of the "black and yellow borders": "should be golden … artisan workmanship around
  it".)
- **It tells the real time.** The inner ring turns once in nine breaths of Mars (56.25 s) and each ring
  outward takes twice as long, so the outer one takes an hour. On every full hour all seven lie in
  one circle, for every player at once. Each ring has one gate; then the gates stand in line and a beam
  runs out through all of them. At a quarter past and to, five rings are home; at half past, six.
- **The breath goes outward.** A golden river runs round every ring and brightens a little later the
  further out it is, on the same breath as the ground (`lib/art/mars-breath.ts`).
- **In space** the open clock hangs a quarter turn from Jupiter. **Over Mars** its rings are broad belts, a
  planet cut open, pale with the air in front of it. Both are too far to reach.
- **Shadows and shafts of light** between the rings are exact: every ring is a slice of a ball.
- **On a phone** there are fewer towers, trees and steps through the light.

## Round 39: the light on things (built 2026-12-25)

Asked 2026-12-25: "Check if you can improve it all for the video game … the aesthetics of it, maybe the
light, reflections. The sky seems to be pretty good." So the sky stays as it was.

- **Ships mirror where they are.** Chrome, paint and glass on every ship reflect the place's own sky,
  sun and ground: gold and copper over Mars, soft green in the jungle, one warm sun in the dark of space.
  Buildings keep the light their golds were chosen in. (`components/space/place-light.ts`)
- **A soft glow** round the sun, fire, engines and polished edges, and shafts of sunlight that break
  round whatever stands before the sun. It is laid on the finished picture and never burns anything out
  to white. (`components/space/glow.ts`)
- **Your ship touches Mars.** Its long shadow runs over the sand away from the low sun and meets you as
  you come down (gone 130 m up), and its engines light the sand when you fly under 45 m, more on boost.
  None over the deep mine; in the race your racer keeps its own shadow. (`components/space/ground-light.ts`)
- **On a slow device** the glow is the first thing to go, and it stays off until you start again.

## The duel arenas (built 2026-12-24, two more 2026-12-26)

Asked 2026-12-24: "one fights above one of the pyramid temples with the rings above you … another
fighting arena in the sand … above one of the stones … on a station in the sky in a copper golden dome.
And it could be in a mine as well", and "some elements of the arena will be used by the force … It has
to be simple and useful, and think about how it can be aesthetically beautiful". These are the places;
the fight itself has its own part of this spec. The plan is data in `lib/art/duel-arenas.ts`; each place
is one file, `components/space/arena-*.ts`, and `components/space/duel-arenas.ts` puts it in its world.

Asked 2026-12-26, of the fallen ring and its moon: "That could also be an arena there. So we have this
view in the background. That's a really good view for a fighting arena", and "Salvador Dali's room is
also an arena for fighting. It looks great."

Asked the same day, of the mine: "I don't really like the arena in the mines. We're gonna have to
redefine it. To look more sober"; places "transformed by time into something they weren't meant to be …
like the old mine that becomes an arena"; "cloth on the roofs … toit de tôle … survival shelter vibes".
From three pictures the market was chosen, "but there's still an arena in the center. And there's like
gradients [gradins] around … those old school like dusty arena for fighting", with "an area for … the
important people … with like fabric over their heads to protect them from the sun", "dusty … good
lighting that creates a real atmosphere", and "everything has to be good photography, good composition".

Asked 2026-12-27, of the picture made for the main menu (the great red ring round a dark planet, low over
the dunes at night): "New menu is also an arena. Great for lightsaber fights".

Asked the same day, with a picture of a car burning at night and two dark figures before it: "this is the
kind of vibes I want for when I see fire … proper fires. Could also be one ring surrounded by fire. As an
arena that's surrounded by fire".

- **One floor, eight places.** Every arena has the same flat round floor, 26 m across, clear for 12 m
  above it, with room for the camera to 22 m from the middle. The fight plays by one set of rules
  everywhere. Each arena stands at a real spot in the game and is built at a fighter's size.
- **The Ring Temple** is the roof of a stepped temple in the jungle city. Four gold horns carry seven
  turning rings overhead, in the planet's own rhythm: the inner one turns in nine breaths, each outer
  one in twice as long, and all lie flat on the hour. A small sun in their middle throws their shadows
  over the floor as the hands of a clock. Its floor is plain: flagstones in rings round one smooth keystone
  with a thin gold line (asked 2026-12-29: "Don't make that flower of life at the bottom in the temple").
- **The Lone Stone** is the flat top of a rock 150 m over the desert: a garden of combed sand, one brush
  stroke cut in the bare stone, and one arch that frames the sun. Its edge is bare, dark rock.
- **The Golden Dome** is a station of its own, closed behind you and open on space. Nothing crosses its
  great window (asked 2026-12-25: "just a window to space without those 4 yellow lines … I need to be
  able to see the stars, and I need to be able to see the planet as we have, but with Saturn rings around
  it"). Saturn hangs in the middle of it, before clear stars and one soft band of far light. A polished
  floor with a star laid in it, and a golden bell under the round light at the top.
- **The Miners' Market** (in place of the Red Lake) is the bottom of a dead mine's round shaft, 68 m
  across, that people moved into. Its own plan is data, `lib/art/miners-pit.ts`.
  - **The ring** is trodden dust over old slabs, with the iron plate of the old lift in the middle and one
    worn copper line round it. A low kerb of old sleepers closes it, open at two ways.
  - **Stone seats** go all the way round in six rows, cut by the two ways. Some 300 hooded people sit on
    them, some with miner's lamps. They jump up at a heavy blow and when the jet comes.
  - **The box of honour** stands among the seats just left of the slot as you start: a timber floor hung with
    rugs, a bench for five, two guards, and three lengths of cloth over their heads against the sun.
  - **The market** rises behind the last row: stalls and scaffolding under corrugated iron and patched
    cloth, burgundy faded by the sand, with small warm lamps. The cloth moves a little.
  - **One light.** The sun comes through one gap in the cloths high over the pit and lies as a broad stripe
    over the ring, up to the box, with dust hanging in it. All the rest is deep shade and lamps.
  - **Six bowls of fire** stand outside the kerb, two beside each way and one on each side (asked the same day:
    "fire is always cool and always useful … from like the arenas, the feeling of fire as you move"). A
    flame leans with the air of whoever runs, rolls or is thrown past it, is blown back and flares at a
    blow nearby, and its light falls on you when you are near. It hurts nobody. Rules: `lib/art/fire-bowls.ts`.
  - **The one red thing** is the last of the mine's liquid, a thread falling down a slot in the far wall.
  - Behind you the second way ends in a timbered tunnel mouth, 3 m by 2.6 m, with rails for ore carts.
- **The Broken Ring** is the piece that broke off the fallen ring. It lies in the dunes like the back of
  a whale, with tall bent ribs at both ends of a round deck, and faces the ring it came from: the whole
  moon inside it, the elephants crossing before it now and then, the low sun behind you. The deck has the
  same picture laid in it: a ring, open where the great one broke, round a worn moon.
- **Dalí's Throne Room** is his own room, unchanged (`drive-dali.md`). You fight on the still water
  before the arches, over the chequered floor, and he watches from his throne. The water shows both
  blades a second time. Great golden eggs hang far out over it on the other sides.
- **The Red Halo** is the place in the main menu's picture: the night dunes, and one ring of red light
  standing on the horizon round a dark planet. The plan of the ring is data (`HALO` in
  `lib/art/duel-arenas.ts`).
  - **Ember, not neon.** The red leans to orange and is held back, so the blades are the most vivid thing
    there (asked 2026-12-27: "a bit more desaturated, a little bit more orange, and a bit less vivid. But it
    looks cool").
  - **One light.** The ring is the only lamp. It lays a red path over the combed sand to your feet, gives
    everyone a lit edge, and throws their shadows long over the ground toward you; the shadows follow
    every step and jump. It stands whole in a phone's upright picture as you start.
  - **Around it** seven worn stones and far tables of rock stand as outlines, never before the ring. Behind
    you they are lit from the front, under a few stars.
  - **The edge of the floor** is the halo once more: one thin line of its light, lying in a groove.
- **The Ring of Fire** is a dry field at night that burns all round you, 24 m out, with a low line of flames
  where the fight ends. The fire is the only light: everyone is a dark figure with a burning edge.
  - **One strong thing**: behind your rival, a little to the side, an old ship lies on its side and burns
    the highest, dark against its own fire. Its smoke leans over the field, lit from below. A line of old
    poles stands behind it; dry grass stands black before the flames and lit behind them.
  - **It feels the fight**: at a heavy blow all of it flares, and its light with it.
- **One Force button, and the place decides what it does.** Temple: a gold ring falls and closes round
  the rival. Stone: a wall of sand rises just in front of the rival, on your side, and they lose sight
  of you; it hurts nobody. Dome: the bell rings and a golden wave runs over the floor, which a jump
  clears. Mine: a jet of red liquid breaks up through the ring. Broken Ring: light runs
  round the whole great ring to its break, and moonlight falls through it on the rival. Throne room: a
  soft golden clock comes up out of the water under the rival, its hands slow to a stop, and it holds them. Red Halo: the
  ring goes out from its top down to the sand, the stars come out, only the blades are left to see by, and
  for three seconds nobody knows where you are; then it wakes again from the sand up. It hurts nobody.
  Ring of Fire: a small flame runs over the ground from the caller to the rival, then the whole line stands
  up; step off the line and it misses you.
- **You always see it coming.** The floor draws where it will land for 0.5 to 0.9 seconds first, so
  either fighter can call it and either can get away.
- **The floor answers blows**: a ring of light runs out from each through its seams, lines or cracks.
- **The blades are the brightest thing there.** The floors are dark and their shine is held down.

## Round 39: your ship's back, no hull, and the Drive game's lean (built 2026-12-25)

Asked 2026-12-25, from the Mars Rally on a phone: "No flag on my ship. And more tilt to the movements of
ship like in the drive game same dynamics as drive game. Two vertical fins at back of ship same colour
as ship. No hull should be an option in ship design at start and nothin behind the ractorz. So it leaves
space for fire. If not clean make reactors longer than back of ship".

- **No flag** on your ship in the rally. The flags at the gates stay.
- **Two upright fins** at the back of every Rebel ship, in the ship's own colour and finish, standing
  between the reactors. They replace the tail chosen in the Garage, in the space game only.
- **Only fire behind the reactors**: their mouths open just past the ship's back, so no wing, fin or hull
  lies under or behind the flames. The Saucer's two thrusters reach out past its rim and always glow.
- **No hull**: a third choice beside Black and Same metal windows, now under the name Hull. The middle
  body and cockpit come off, and the wing, the reactors and the fins fly on. The Cross keeps a thin blade
  and the Saucer its disc.
- **The Drive game's lean**: in the rally and in free flight the ship leans up to about 60 degrees into a
  full turn (it was 29 and 40), with the same numbers as the hover ship on the Drive's Mars. A turn
  swings in and out instead of starting at once; on the sand the ship also tips with the ground; in a
  jump it leans further and its flight bends with the stick. The camera takes a third of the lean. A
  wide ship rises a little as it leans low over the sand, so no wing cuts into it.
- The race itself is unchanged: speeds, flame, rivals and track.
- Code: `lib/art/ship-feel.ts`, `components/drive/ship-frames.ts` (`pairFins`), `components/space/fighters.ts`.

## Round 40: the start menu, metal balls, reactors and neon (built 2026-12-25)

Asked 2026-12-25: "show me diff reactor types for the ships. And how we do a good start menu where I can
spin ship full way also a bit up down rotations. Loves the diff metal balls we had at the start for
mars. That we swiped left right and texture we had. Not full worn but textured metal we had. So clean
worn and damaged is the last one (current worn)", "And diff neon light variations for each ship."

- **Spin it.** In the start menu a drag anywhere round the ship turns it, all the way round and as often
  as you like, and tips it up to 34 degrees up or down. A flick runs on and settles. Three seconds after
  you let go it turns slowly by itself again, tipped a
  little toward you.
- **Four parts under the ship**, one at a time so it fits a phone: Metal, Reactors, Neon, Hull. On
  Reactors the ship turns its back to you.
- **Metal balls.** Every metal is a ball drawn in the ship's own material and light. Swipe the row left
  and right: the ball that stops in the middle is your metal. A tap works too. Four bare metals are new:
  old chrome, gold, bronze and pyrite. The balls wear the chosen finish. Without 3D they are plain colours.
- **Three finishes.** Clean. **Worn**: whole metal with a soft hand-beaten surface and warm darker shades,
  no flakes, stains or scratches. **Damaged**: what Worn was until now. A ship saved as Worn before this
  opens as Damaged, so it looks the same.
- **Six reactors**: Turbines (each ship's own), Open rings (a hoop with a spike in it), Flat slits (one
  wide flat flame), Clusters (three small bells each), Four, and One big on top. On every ship, with
  only fire behind them. The Cross has four already, so its Turbines and Four are the same. They change
  the look, not how the ship flies.
- **Neon**: seven colours, Fire being the flame's own, in four ways: the frame's **Edges**, **Stripes**
  across, **Flow** along, or **Chevrons**. The lines are placed by the ship's own shape, so each ship
  wears them differently. The Saucer's rim lamps take the colour too. No neon puts every line out.
- **Robot**, beside the four parts (asked 2026-12-31: "design your robot to go with you ship"), opens the robot creator
  on this ship (`drive-robot-builder.md`, "With your ship").
- The hangar's pod has the same four parts. Everything is kept on this device, like the rest of the design.
- Code: `lib/art/ship-stand.ts`, `components/space/ShipPaint.tsx`, `components/space/metal-balls.ts`,
  `components/drive/reactors.ts`, `components/space/ship-paint.ts`.

## Round 41: the rally in the look of Mars (built 2026-12-25)

Asked 2026-12-25, with a picture of a race lost on empty sand behind a gate that was never found:
"develop mars rally with mars game style". The race ground takes on what Mars has become since: cracked
rock, magma, copper and a little gold, pale shores. This replaces what round 25 says of the gates.

- **You can see the way.** The track is paler, packed sand with a rim of dark burnt rock on each side,
  cracked into plates. Light glows in the cracks and runs ahead of you round the loop, on the one slow
  beat of Mars. Small copper lamps stand along both rims and brighten as it passes them.
- **Nine copper arches** stand over the track in place of the bare flag poles. The one you must take
  next is lit in gold, the others are dim. The torn red flags fly from their feet.
- **The start is golden**, and so is one dome along the way. All other domes stay copper.
- **Magma beside the track**, in five places: dark crust drifting on fire, embers over it and four small
  wells that throw. In one stretch it lies on both sides. Skim it and your flame fills in under two
  seconds: the wide line that pays. It never hurts you.
- **A gate forgives.** Pass one outside its feet, up to 260 m from its middle, and it counts, only
  without the bit of flame it gives. Go on without it and you are put back before it: "You missed a
  gate". The finish still has to be driven through.
- **The lake** pales toward the water in three soft steps like the green lakes, and the rocks' mirror
  image in it has a soft edge.
- **Solid**: the feet of the arches and the wells. The lamps are not.
- Code: where it lies `lib/art/space-rally-land.ts`, how it looks `components/space/rally-way.ts` and the
  sand in `components/space/rally-land.ts`.

## Round 43: the dust walkers (built 2026-12-25)

Asked 2026-12-25: "And Salvador Dali's elephants walk through the desert in the distance. But sometimes
you can see them, but generally more like shadows. You know, the elephants with the tall, long legs",
then "there's 3 elephants, one behind the other. So they create this atmosphere".

- **Three in a line**, one behind the other, about 500 m tall on legs as thin as reeds. Our own animals:
  small worn bodies, domed heads, long trunks, and knots in their legs. None of them carries a light
  (changed 2026-12-29, Round 53).
- **Four such lines**, one on each side of the map, so there is one to find wherever you look: north
  before the moon, east before the low sun, south behind the race, west past the crystals.
- **Shadows, mostly.** They are the colour of the sky behind them gone dark, with dust drifting across
  them and their feet lost in it. Once in each crossing the dust opens for about half a minute and you
  see their hide, their tusks and the gold light on them.
- **Slow.** A step takes about 14 seconds. A foot that is down never slides. Trunk and ears swing.
  They come out of the dust, cross in about three minutes, go back into it, and later return the other way.
- **Always far off.** Come nearer than 1300 m and they begin to go; at 650 m there is nothing there. So
  they are never in the way of a ship, a shot or a race. A storm hides them.
- **Long shadows on the sand**, away from the low sun: the whole animal, body, trunk and all, lies
  there, softer at the edges the higher it falls from (changed 2026-12-26).
- **Round, not flat** (2026-12-26, "Shadows look too flat for these elephants"): as shadows in the dust
  too they have a lit back, a dark belly, dark hollows behind the ears and between the legs, a warm
  edge on the sun's side, and far legs paler than near ones.
- The same walkers cross the desert of the lizard ride (`drive-lizard.md`).
- Code: `lib/art/dust-walkers.ts` (where, which foot, how clear), `components/space/dust-walkers.ts`.

## Round 44: golden eggs over the sand (built 2026-12-26)

Asked 2026-12-26, of the eggs in Dalí's throne room: "the golden eggs are really cool, so we can put more
golden eggs floating around on the surface of Mars."

- **Fifty-three polished gold eggs** float low over the open desert, in small families: a great one, up to
  86 m long, with its little ones round it. They rise, sink and nod very slowly.
- **Their gold mirrors Mars**: its sky, the low sun and the sand below. It never shines brighter than
  the domes, and a storm darkens it.
- **Where:** by the gate home, over the middle of the plain, beside the race (one family ahead of the grid), round the oasis, west past
  the crystals, and east where the elephants cross behind them. A family of small ones hangs
  ahead of the start of the lizard ride.
- **Solid:** a ship that hits one bumps off it. None is in the way of the race, the railway, a gate or
  the elephants. Their shade lies on the sand.
- Code: `lib/art/mars-eggs.ts` (where, how big, what is solid), `components/space/mars-eggs.ts` (the gold).

## Round 45: bugs cleaned (built 2026-12-25)

Asked 2026-12-25: "Clean all bugs". What must hold from now on:

- **A held button lets go** when the finger lifts anywhere, when the window is left, and when the button
  goes away under the finger. Crossing the line on the flame used to leave it burning in the next race.
  Held keys let go too when the window is left. Code: `lib/hooks/use-hold.ts`, also for the hangar's Fire.
- **Buttons answer while the other thumb steers** (2026-12-26): Roll, Shockwave, the weapon rings, View
  and Lock in flight, and every button on the mothership. A phone makes a click only of a finger that is
  alone on the glass, so they act as the finger comes down. Code: `lib/hooks/tap.ts`.
- **The stick answers again** after the design space was opened with a thumb on it.
- **A whole hull is a full bar** for every ship, also the light Dart.
- **Straight to the race**: no radio line on how to find a race you are already in.
- **Start menu on a wide screen**: title and ship's name on the left, its parts and Launch on the right,
  the ship between them. Before, the menu lay over the ship.
- **Small phones** (360 px): the race's speed and the hangar's buttons stay on the screen, the cockpit's
  dials stand over each other clear of Roll, and its frame lies under the panel and the buttons.
- **No target ring** over the ship or the station you look at in the design space.
- **Sparks keep their size on sharp screens** (magma, rails, the jungle's mine, the arenas): measured
  against the picture's height, not in pixels. Code: `components/space/true-size.ts`.

## Round 46: no more freezes (built 2026-12-25)

Asked 2026-12-25: "Think about coherence and flow of the game, so it works with less bugs, because now
it's starting to bug a lot more." The game had grown heavier with every new place. What must hold from
now on, however much is added:

- **The way to Mars never stands still.** Mars is built and made ready to draw in small pieces: in the
  start menu and the design space while you look at your ship, then as you fly at its gate, the rest
  in the tunnel, which goes on until the far side is ready. Elsewhere in the fight nothing is built. The
  jungle comes the same way.
- **New things on Mars or in the jungle** hand their slow parts to `later`, so they too come in pieces.
  A test fails when one piece grows too long. Code: `components/space/slices.ts`, `arrival.ts`.
- **A ship asks only about the walls near it**, by the square of ground it is over. Before, each of
  thirty ships checked all 3,000 walls of Mars eight times a frame. Code: `lib/art/solid-map.ts`.
- **A trip back is quick**: the ships and props that are built again take over the old ones' shaders.
- **Sharpness settles.** When the game stutters it draws less sharp, and climbs back once. If it cannot
  hold that, it stays where it runs well, rather than changing up and down for ever.
- **Leaving a part of the game lets go of it.** Every part gives its place on the graphics card back, as
  a phone has only a few. Code: `components/space/let-go.ts`, used by every scene of the game.

## Round 47: eagles and cactuses (built 2026-12-26)

Asked 2026-12-26: "maybe a few flying eagles in the sky doing circles, big eagles in the sky. That could be
nice. Or falcons, whatever you think is better. Just for aesthetics, it looks cool. It gives a desert vibe.
Maybe a few cactuses as well. Just normal cactuses. Later we're gonna do that. Some of those cactuses can
fight."

- **Golden eagles**, not falcons: broad wings with the long feathers spread like fingers at the ends, a fanned
  tail and a golden nape. The low sun shines through their feathers.
- **They circle** two or three together, one above the other, leaning into the turn on still wings. Now and
  then one gives a few slow beats. None ever flies through a building, a rock or another eagle.
- **Where:** four groups over the lizard's dunes, the first of them before the moon as you start, 27 to 34 m
  from tip to tip. Five more where ships fly, 47 to 62 m: between the gate home and the city, ahead of the race's
  grid, over the oasis, east before the sun and west past the crystals.
- **For looks only.** They do not attack, cannot be hit, and a ship passes them.
- **Normal cactuses**: ribbed saguaros 5 to 14 m tall with their arms up, dusty green with real spines, and
  small families of barrel cactuses with gold fruit on top. Twenty-three on the lizard's dunes, most of
  them alone, and seven taller ones (up to 34 m) beside the start of the race.
- **Soft colours** (asked 2026-12-26: "keep the cactuses a bit desaturated"): their green is greyed, still green
  against the orange sand but never bright, and the fruit and spines are paler to match.
- **Long shadows** lie from each over every rise of the sand, away from the low sun.
- **Solid on the dunes:** the lizard goes round a trunk, or leaps it if it is low enough. Those by the race
  stand more than 100 m from the middle of the track and are not solid to ships.
- Cactuses that fight come later.
- Code: `lib/art/mars-eagles.ts`, `lib/art/mars-cacti.ts` (where, what shape), `components/space/mars-eagles.ts`,
  `components/space/mars-cacti.ts` (how they look).

## Round 48: night on Mars (built 2026-12-26)

Asked 2026-12-26: "we also need to do night mode … Also for Mars", "everything has to be good photography, good
composition when you see it", then for the green: "Maybe in the middle of the night, it all lights up in green",
with "zenith to have that warm desert feel. Then the sun goes down, you get normal sunset."

- **The day turns by itself**, on the world's own time, so everybody on Mars shares the same hour. A whole day
  takes 20 minutes: 11 of golden day, a 2 minute sunset, 5 of night and a 2 minute dawn.
- **Sunset is red**: embers low over the sand, rose above them, deep blue overhead. The day looks as before.
- **Night is blue and lit by lamps.** The small white moon comes up where the sun went down, so all the long
  shadows on the sand stay true. The great orange moon stays in the fallen ring. Stars, and a river of them across
  the sky. Rust goes to slate in the dark. Windows, lamps, fire and lava keep their colours and burn brighter,
  more windows are lit, and the light they spill on the sand spreads further.
- **The green moment.** Once a night, at its heart, curtains of green light fill the sky for about a minute,
  tallest over the fallen ring, and the sand, the rocks and the water glow green with them. A muted green, never
  neon. Which hour it belongs to is his to choose from pictures.
- **Never too dark to play**: the moon always leaves the sand, the walls and the ships readable on a phone.
- **Where:** the whole of the Mars you fly over, the dunes of the lizard, the petit vélo and
  the hover bikes, and the mounds’ desert. The story tells its own evening, whatever the hour. Space, the jungle,
  the duel arenas, the Rebel and Pirate towns and the insides of places keep their own light until their lamps are made for it.
- **One number.** Anything new on Mars reads `AIR.uNight` (0 day, 1 night), or in GLSL `marsLit(colour)` for a
  colour painted for the day. A thing in `inAir()` needs nothing.
- **Costs no memory**: nothing is downloaded, no picture and no shape is added. The stars and the curtains are
  only worked out while they show.
- Code: `lib/art/mars-night.ts` (the hours), `components/space/mars-night.ts` (the light),
  `components/space/mars-air.ts` (sky, stars, curtains).

## Round 50: fire in the rally, and nothing flat over the track (built 2026-12-26)

Asked 2026-12-26, by voice: "fire is always cool and always useful … in the space Mars rally", "Especially
when you go fast and you get the fire that blasts as you pass. Or that blasts in front of you forward". And:
"some of the structures above you were too flat … if it's a bridge, if it's too flat, horizontal, it looks a
bit bad. If it has a bit of curve or diagonals, it gives it that … feeling. Being part of something that's
dynamic". This replaces what round 28 says of the lattice legs and round 25 of the beam over the start.

- **Fire mouths**: copper bowls in pairs on both edges of the track, six pairs in a run, 40 m apart. Six
  runs, each leading up to a gate: the start and every other arch. The long stretches between stay without
  fire, so it stays strong. A small flame always burns in each bowl; a low pipe along the edge feeds them.
- **They blast in a run ahead of you**, one pair after another, each 1.3 seconds before you reach it. The
  faster you go, the higher: a cough when you crawl, over 50 m at top speed, leaning the way you race. Rivals
  set off smaller ones.
- **A ring of fire**: above 138 m/s (you need the flame for that) your next arch bursts into fire. It runs up
  both legs, meets at the top, shoots out all round the arch and in toward its middle, then draws back where
  you come through.
- **What the fire looks like** (asked 2026-12-29: "right now it looks like lava, and the fire we had from the
  golden race and the drive game was better … I mean the fire that explodes on the sides"): as on the Golden
  Track, many soft balls of burning gas shot out of a nozzle, nearly white at the mouth, then orange, then a
  thin red that tears apart. Each blast is a straight shot with a ball of fire bursting at its foot and sparks
  flying in an arc. No threads or cracks of light, which read as lava. It hides a little of what is behind it,
  so it stands out against a bright sky. The bowls, the arch and the fire off your nose are all made this way.
- **Fire as you move**: near top speed tongues of fire peel back off the front of the wings, and sparks fly
  past you.
- **It never hurts, slows or helps.** The rules of the race are the same.
- **Heard**: a low thump with each pair, a boom with the wall.
- **Nothing over the track is level.** The three pipe bridges are arches now: both pipes sweep up from one
  side and down on the other, 80 m further along, on a crescent of lattice whose braces lean. Each end stands
  in a round copper foot. The start has a copper crescent between its golden towers in place of the beam.
- **Light for a phone**: the fires are four drawings, with fewer cards on a phone.
- Code: `lib/art/space-rally-fire.ts` (where and when), `components/space/rally-fire.ts` (how it looks),
  `lib/art/space-rally-works.ts` and `components/space/rally-land.ts` (the arches).

## Round 51: room for more (built 2026-12-26)

Asked 2026-12-26: "what's like the limits in terms of capacity of memory", with two towns full of people and a
story still to come. Mars took about 800 MB, half of it a second copy of every shape. What must hold:

- **Nothing looks different.**
- **One copy of a shape.** Once the graphics card has a big shape of Mars or the jungle, the page lets its
  own copy go. Such a shape can be drawn but no longer read or changed while you play. One that changes says
  so (`DynamicDrawUsage`), and one kept from one visit to the next is marked with `keepCopy`.
- **The jungle goes when you leave it** and is made again in its tunnel. Mars stays, as making it again would
  hold you in the tunnel far longer.
- **If the phone takes the graphics card away** (a call, another app) and gives it back, the place you are in
  is made again.
- Code: `components/space/spare.ts`, `arrival.ts`, `forget` in `scene.ts`.

## Round 52: slopes and dark mines in the rally (built 2026-12-27)

Asked 2026-12-27: "improve the Mars rally #1 with more tilt on the slopes, because right now
everything's flat, and more buildings that are like mining equipment and so on. And those cool like
mining sort of dome buildings … that are darker and cool from all the inspirations I gave you."

- **The land has hills.** The loop climbs and drops by more than 50 m, over long hills crossed at a
  slant, so the ground tips you forward and sideways. Off the way lie dunes with a long back and a
  steep lee. It all lies down toward the lake, the plain's edges and the pipeline's way out.
- **Bends are banked.** The outside of a bend rises, up to 34 m in 100, with a crest past the edge
  of the way. Your ship, your bike and the rivals lie along it; the camera takes its share.
- **You stay on the sand.** Over a long hill a racer holds the ground; it flies off the four jumps
  and the sharpest crests only. The jumps lie in dips, so you land on the hill beyond.
- **Six dark mines**, in soot and umber with rows of gold windows (`MINES` in
  `lib/art/space-rally-land.ts`, drawn in `components/space/rally-mines.ts`): a great ribbed dome on
  its rams past the first bend, a bucket wheel digger whose wheel turns, a shaft tower with silos and
  belts, two drill rigs, a village of domes with a dish and chimneys, and a hulk of towers that
  stands before the low sun as you come down the first straight. Each stands on ground made level,
  where the way turns your eyes. The camps and the factories are as dark; one golden dome stays.
- Everything you can reach is solid. The six mines are about 15 drawings together.
- **Nine factories of the communists** (asked 2026-12-29: "I meant a factory area around … mars race") stand
  round the loop too, the kind `foundry`: halls in old bleached paint with red-banded chimneys that smoke. Two stand
  before the low sun past the second gate. Far off they are drawn without their small parts.

**Done when** the way climbs more than 50 m, bends rise on the outside, all four racers finish two
laps without being thrown off, and nothing of a mine reaches the way.

## The rally learns from the canyon (built 2026-12-28)

Asked 2026-12-28: "use the improvements we made for the race in the mines to the other race on Mars". The
Canyon Race (`drive-canyon-race.md`) had been made slower, longer in its good parts and dustier that day.
What of it fits an open desert:

- **Calmer.** Everybody goes at 0.8 of the speed (`RALLY_PACE`), still quicker than between the canyon's
  walls. You fall more softly, so the dunes throw you as far as before. The boost off a bank, the fires and
  the wall of fire are measured by that pace. (Crash flips and no tricks on a key came with the canyon's.)
- **Two long wrecks to ride through**, after the third gate and after the sixth, each nearly 300 m: planks
  lead up into it, its floor is round, the wall on the outside of the bend goes higher, sun falls through
  its round windows, and you jump out of its torn end. They lie up on the bank, so more than 30 m of sand
  stay open beside them; the rivals go that way. They are solid from outside.
- **Rows of fire in a quick beat** before the start, the fifth arch and the ninth: ten small pairs, 24 m
  apart, in place of the big ones there. The other three runs stay big and far apart.
- **Orange lamps** every 12 m on both edges on three stretches: out of each wreck, and home over the line.
  They flare one after another ahead of you.
- **Dust**, while you race: grains in the air that whirl behind you, sand creeping low over the way, haze
  on the floor of the wrecks.
- **A storm on the last lap.** "Last lap. The wind rises": the sky goes brown, the hills go away and sand
  flies past. The next arch can still be seen.
- **The middle stays open**: nothing stands in the way but the two wrecks on its one side.
- Code: `lib/art/space-rally-ship.ts` (where), `components/space/rally-dust.ts`; the looks are the canyon's
  own (`canyon-ship.ts`, `canyon-rows.ts`, `canyon-dust.ts`, `canyon-gale.ts`).

**Done when** all four finish two laps, both wrecks can be ridden from the ramp to the far end, no pipe over
the way touches them, and out of the race the dust and the storm are gone.

## Round 53: arriving in the Mars city (built 2026-12-29)

Asked 2026-12-29: "in the city, when you arrive in Mars, can be better because of the bridges. The big
bridges between buildings can be more original, more interesting. That big door at the start of Mars is very
interesting, but it's very square now. You can make it a bit of an Arc of Triumph vibes, keeping its spirit.
And also maybe you start a bit behind … And then I want the shot to continue with the 3 elephants in the
distance. And there's no need for a light on one of those elephants. What we can do is one elephant with a
lighthouse that wanders on its own and isn't always there", then "make the arrival epic with a sense of
perspective and greatness".

- **The triumphal arch.** The reactor gate is 240 m high to its roof now, with the reactor on top: a round
  vault 100 m wide and 165 m high to fly through, mouldings, a cornice with teeth, and an attic whose
  shields are round windows. Kept from the old gate: the worn copper, the round windows, the pulse climbing
  its corners, the cables and the copper ball. Two cloaked robots about 78 m tall stand guard at each end.
  The tanks, chimneys and the great vault beside it stand 22 m further out to make room.
- **Three bridges with shapes of their own.** *The Lyre*, the viaduct from the works to the first tower:
  round arches under the deck, and three lyres over it, each taller than the last, with strings of light.
  *The Eye*, at 330 m: two long lids and a ring in the middle, 68 m wide and open, to fly through. *The
  Crescent*, at 470 m: a new moon of copper over a street of little domes, lanterns hung under it.
- **Solid as they look**: arms, lids, ring, moon, homes and lanterns. The strings and hangers are not.
- **You start further back.** The gate home over Mars stands 600 m further from the city, about 2.4 km
  before the arch and pointed at it. As you come out, the camera lets your ship run ahead and rises, holds
  the wide view, and closes up again within 9 seconds. You fly all the while. (Not in the cockpit view, for
  races, or from the jungle's door.)
- **The three elephants come as you arrive.** Their hour is set as you come down from space or from a menu
  into free flight: the three to the east are shapes in the dust beside the city, under the sun, and stand
  clear about a dozen seconds later. They go on as in Round 43.
- **The lighthouse elephant** walks alone: a little bigger than the others, slower, a banded lighthouse on
  its back with two beams turning once in 15 seconds. It is there a bit less than half of the time, each
  time in another of four empty places (behind the mesas, the west, before the moon, the south).
- Code: `lib/art/mars-arrival.ts` (the camera), `lib/art/mars-bridges.ts` and `components/space/sky-bridges.ts`,
  `components/space/triumph-gate.ts`, `components/space/prism.ts` (walls with a round cut),
  `lib/art/dust-walkers.ts` (`meetingAt`, `lonerAt`) and `components/space/dust-walkers.ts`.

## Round 54: open ships, with your robot driving (built 2026-12-31)

Asked 2026-12-31: "Add ability to make ships without hull so u see the robot in it. Driving. Décapotable.
With small window round in front as option".

- **Open top**: a fourth choice under Hull, on every kind of ship. The hull stays and its top is off: a hole
  with a padded leather rim, a dark well and a seat, where the windows were.
- **No hull** (Round 39) has a seat on the bare wing now, with a bar for the feet, so the robot shows whole.
- **Your robot drives.** The one you built in the robot creator sits there with both fists on the yoke. It
  turns the yoke, leans and looks into a turn, and bends lower the faster you go. It wears no cape in
  the seat. You see it in the space game, the Mars Rally, free roam and the start menu.
- **The seat is empty when the robot is somewhere else**: beside the ship in the mothership's hangar until the
  launch, under it in the robot creator, and in the wreck of the story.
- **Round front window**: on or off, offered only on an open ship. One small round pane of amber glass in a ring of the
  ship's metal, before the robot. Off until you choose it.
- Only your own ship opens; the wingmen keep their black windows. The shield's skin leaves the robot out.
- Code: `components/space/open-cockpit.ts`, `lib/art/space-paint.ts` (`ShipGlass` open, `ShipScreen`),
  `components/space/fighters.ts` (`board`).
