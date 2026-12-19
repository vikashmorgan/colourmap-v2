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
  the sun's side so part of it stays in shadow.
- **Two portals** (asked 2026-12-19: "a few portals with a few like mechanic stuff around them, with a
  few cool like … satellite-ish vibes around it"): big dark-metal rings, each held by four clamps
  with pistons and small lamps, a slow warm swirl inside, three small satellites circling it. One
  sits off to the side of the field, the other far out past the Raider dreadnought. They are
  linked (asked 2026-12-19, "Develop space game", with flying through the portal): fly through
  one and you come out of the other, 40 m past it, facing away from it, with a quick wide-angle
  rush and a flash at both ends. A portal will not take you back for 3 seconds. Only you warp;
  rocks are kept clear of both.
- **A chain of six hoops** high above the battle (about 380 m up), curving from your carrier's
  side toward the pirates: thin metal rings with four small lamps. Fly through one and it lights
  up warm, mends 10 hull and gives you a 2.5 second burst of speed. A short way to play with
  height between fights.
- **The battle**: six Ember fighters (one of each kind) fly with you against seven pirate
  gunships, six Sputniks and a dozen **mines**. Every fighter
  picks the nearest enemy, chases it and fires when it is lined up, and steers round rocks.
- **You** fly your Garage ship (its frame and parts) in chrome with warm red fire.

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
  big cream-white skull and crossbones on its back. Four turrets sit on it, two on top, two under.
- **Three escort cruisers** (no shield of their own): hammerhead prows, two engine pods, a skull,
  and a shield projector dish each, with a pulsing beam to the main ship.
- **Your carrier**: the **Wing carrier** (default: a flight deck with runway lights, outriggers on
  struts, forward-swept wings, an island tower, five engines), the **Ark** (a slab hull under a
  big turning ring on spokes, two engine pods), or the **Classic** (round 1-2).

## Mission and team radio

Asked 2026-12-19: "there's like a mission … destroy … their satellites, the defense system … they
don't have like the protection shield around the mothership … Then you have the turrets … And then
you can like try to destroy the core", "they're attacking our mothership", "a cool message box
where you get people speaking … Commander … one base guy that's at the station … use the robots …
with kind of like a color code". He then said the three big enemy ships hold the shield; read here
as: the three escort cruisers carry the shield projectors.

1. **Shields**: the pirate mothership sits in a faint amber shield bubble (80 m past its ends).
   Bolts that reach the shield spark on it and do nothing. Down the three escort cruisers (600
   hull each, they fire back within 600 m) and the shield drops.
2. **Turrets**: the hull is still armoured (bolts spark). Its four turrets (140 hull, fire within
   550 m) can now be hit; their heads track you.
3. **Core**: the hull is open and the core glows at the stern. Down the mothership to win.

- A **gold goal marker** points at the nearest target of the step (on screen, or pinned to the
  screen's edge toward it) with its name and distance. A gold line under the panel says the step
  ("Escort cruisers left: 2", "Shield down. Turrets left: 3", "Core open …").
- **Raids**: 45 seconds in, then every 75 seconds, up to four gunships leave the fight to make
  passes at your carrier for 40 seconds. The base calls you back; when they are down it says the
  carrier is clear.
- **The team radio**: one line at a time under the panel (4.5 s each, up to three waiting), in
  the speaker's colour with a round badge of their robot's initial: **Commander Warden** (gold,
  leads the attack: the briefing, each step, and a warning if you come near the shielded
  mothership before the cruisers are down), **Lumen** (pale blue, your wingman: cruiser and turret
  counts), **Orbit** (rust red, the base at the station: raids, telling you to mend when your hull
  is under 30%, the win).

## Sides (a plan)

Asked 2026-12-19: two sides, **Pirates** (white skull) and **Space Rebels** (his name for now, your
side). Later you can play either side, each with its own base, station and mothership.

- **Pirate bases**: dark inside, red, orange and sometimes yellow neon, tubes you fly through with
  neon light circles.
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
    its rim; and the biggest, beefiest one whose whole helmet is one glowing ball (his favourite).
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
  - **Scatter**: a short fan of five pellets, good up close, gone after under a second.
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
| Wingmen | All kinds, or all one of the six | the first wingman on the turntable |
| Pirates | Gunships and Sputniks (7 + 6), Gunships (10), Sputnik swarm (2 + 14) | a gunship and a Sputnik |
| Your carrier | Wing carrier, Ark, Classic | your carrier from its flank |
| Pirate mothership | Skull dreadnought, Classic | the pirate mothership from afar |
| Hull finish | Steel, Blackened, Rusted (both motherships' finish) | the pirate mothership |
| Space station | Ring, Twin rings, Spindle (stacked drums with dark solar wings) | swaying round its face |
| Portal | Ring, Hexagon, Twin ring (a second ring turning through it) | swaying round its face |
| Planet | Jupiter, Saturn (with rings), None | the whole scene from behind your carrier |
| Asteroids | Field (150), Dense (260), Sparse (70) | circling the biggest rock |
| Sky | Night, Warm haze (sepia sky, thicker fog) | the whole scene |

Your Garage ship flies your Garage frame and parts in chrome; every other choice is the ship as
shown.

## Next (round 5, asked 2026-12-19)

- Much better space stations; a **Nova Core** station with a fire energy centre, and factories on
  a comet.
- Choose your ship in a small menu before you fly.
- **Ship parts that break**: lose an engine and you fly slower, lose a wing part and you cannot
  roll; the Commander tells you on the radio what you lost, and you fly back to your mothership to
  repair.
- **The hangar** (asked 2026-12-19: "a garage in the spaceship that you can go inside with a cool
  tunnel with a warm orange neon lights"): fly through a warm orange tunnel into your mothership's
  inner hangar, a walkable garage where robots build round your ship, your ship collection stands
  around and you change ships. The game begins there, like the Arena but with the robots. Built in
  the interior style above, with each mothership's temple.
- **A supernova** in the battlefield (his pictures, colour-brain/racing-game/space/inspiration/
  round5/): a small fire ring like a burning Saturn, with a psychedelic glow round it. Everyone
  fights to hold it; near it gravity and the rules change, and the Commander warns that it is a
  dangerous area you can only stay in for so long.
- **Menu and titles**: dark circles and eclipses with thin, widely spaced capitals (in the feel of
  his "SPACE" and "ECLIPSE" posters; our own lettering).
- **A faction emblem**: an original white supernova-ring symbol, on symmetric flags either side of
  metal doors that open; doors as tall pills edged in orange neon.
- **Ship looks**: red neon lights like his crescent ship reference (not its shape); a room inside a
  ship under a big red-pink halo of light; one more mothership look, a white ringed hull with
  wings, kept beside the current designs.

## Later (a plan only, not to build yet)

- **The launch runway** (his pictures, inspiration/round5/rebel-runway-*; most likely in the Rebel
  mothership): a long bay with ships parked left and right and robots or Rebel guards walking
  about. Your ship lifts slowly, lines up, and boosts out into space. The bay's triangular mouth
  shows on the mothership from outside: your way home, and later a way into an enemy ship once its
  defences are down.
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
