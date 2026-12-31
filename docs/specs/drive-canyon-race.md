# Drive: the Canyon Race on Mars

Route: `/space-play` (and every page with the space game), "Canyon Race" beside "Mars Rally" in the
launch menu and in the Menu. Rules: `lib/art/space-rally.ts` on `CANYON_TRACK` (`lib/art/race-track.ts`).
Layout: `lib/art/space-canyon-land.ts`. Looks: `components/space/canyon-*.ts`; racers of both races:
`race-pack.ts`. The Mars Rally itself (`drive-space.md`, "Round 25") keeps its ground, cars and times.

The film, the crowd and the flags before the count: `drive-race-start.md`.

## Why

Asked 2026-12-27: "a second racetrack that's a canyon race with like bridges above, like pirates with
rifles … standing guard, they're looking at the race or cheering the race", "behind that wall city …
when you go into that wall area, is you get the whole canyon race place that turns around, comes back
to the center". "Like Abandoned Mines vibes."

## Getting there

- **The button.** Choose your ride (your ship or a hover bike), then straight to the grid (`drive-waiting.md`, "Straight to Mars").
- **The passage** is clear of sand from wall to wall, and at its end a ramp goes up to the canyon's
  floor, so that in free roam any ride goes in there too (`drive-free-roam.md`). In the fight over Mars, fly low (under 190 m) into the passage of the capsule wall.
- **Leaving** sets you down over the canyon's rim, with sky all round, back in the fight.

## The lap (7.8 km, three laps, twelve gates)

Three laps since 2026-12-30 ("after the 3 laps"); it was two. After the race, on a hover bike, you go to
your team's station and set the bike for the next one: `drive-race-pit.md`.

1. **The friendly start.** The mine's shack with ШАХТА in big lit letters above its roof, a cluster of little shops and the old racers' saloon (see "The start"). Whoever watches here carries no rifle.
2. **The canyon.** Tall banded sandstone, old pipelines, bridges of rope, scrap and stone which are the
   gates. "Different options you can take, and pillars in the middle that you have to avoid … and
   jumps": shelves of sand make a high road along a wall, crests throw you, and in two places a long
   wall of rock splits the way so you choose a side. Nothing else stands in the middle since 2026-12-28:
   "too many pillars in the middle".
   It is 100 to 130 m wide, and the sand banks up in the turns, so you tilt.
3. **The broken mothership and the graveyard.** A long drum of a spaceship lies over the canyon, broken
   in two, a cable between the halves. You ride through it (see "Through the broken ship"). Then great curved ribs you race through. ("Graveyard needs to
   be before the cave entrance.")
4. **The round gates.** Three great rings one after another, with houses of stacked discs round them.
5. **The old mine.** Ribs, lamp strings, mine carts, tubes with bright liquid, and a bright stream that
   fills your flame. Holes in the roof let the sun in as rays in the dust. The crystals are rocky and
   metallic at first and clear further on. One hall is all yellow crystals on both sides, over still
   water that mirrors them. See "The race in the mine".
6. **Out of the mine and through the passage.** A great round mouth with rings of lamps, a jump over a
   wide gap, then a long abandoned tunnel with round windows, and back to the shack. See "The way out".

**Made longer.** Asked 2026-12-28 of the tunnel with round windows and the ship: "too short … lengthen
their segment without taking off from other spots. Lengthen track there." The lap grew by 620 metres in
those two places only: 300 at the ship, 320 at the tunnel. Each is one long bend to the left. All that
lies between them stands as it did, only farther south (`LONGER` in `space-canyon-land.ts`). The gates
moved with their bridges, so the two that span a long stretch are farther apart.

**Longer again.** Asked 2026-12-31: "Make track longer and dark part of tunnel longer in the race." The
lap grew by 1,120 metres, about 15 seconds, in two places:

- **560 metres of new canyon** between the graveyard of ships and the round gates. It winds left and
  right, with a bridge of scrap that is a gate, a pipeline across, bowls of fire, a jump, and a high road
  along the right wall.
- **560 metres more of the dark passage** ("What you feel in the mine"), with a bridge in it that is a gate.

All that lies between the two, the whole old mine with its yellow hall, stands as it did, only farther out
(`OUT_WEST` in `space-canyon-land.ts`).

## How fast

Asked 2026-12-28: "Racing is too fast in canyon race." Everybody, you and the rivals, goes at 0.65 of
what they can do there: about 275 km/h, 425 at most with the flame. What a wall gives back and how
high the fires burn are measured by that pace too, and you fall more softly, so every jump and the gap
after the mine still carry you as far as they should (`CANYON_PACE`). The Mars Rally was made
calmer after it, to 0.8 (`drive-space.md`, "The rally learns from the canyon").

## The race in the mine

Asked 2026-12-27: "improve again … the race in the mines". It is dark, with pools of lamplight, bright
rays and black water between; the dust shows less the deeper you are (`uMine`).

- **Two tunnels.** A wall splits the first part. On the right runs the bright stream, which fills your
  flame; the left is dry and dark and ends in a ramp.
- **The working mine** (`canyon-deep.ts`). Side tunnels framed in timber with a lamp in each, a train
  that still runs on trestles along the left wall, ore buckets riding a cable overhead, a great wheel.
  Seams of dark crystal split the walls.
- **The yellow hall** stays open and golden: crystals on both walls, still water from bank to bank,
  nothing standing in it and nothing across it. Giant crystals, a high road and darker light were
  tried and taken out again. (Asked 2026-12-27: "Crystal room cave was better before.")
- **The way out.** The last lamps flicker, then the dark passage ("What you feel in the mine") and a
  ramp up into the daylight.

## Closer to his pictures

Asked 2026-12-27, 22:28 UTC, with five pictures: "Use this as refs and develop". They give mood, shapes
and light; the designs and names are our own.

- **The canyon** is dark brown rock in tall blocks with joints between, not pale stripes. Rubble lies
  thick at the foot of the walls and thins out toward the way. Dry bushes stand in clumps along it.
- **By the start** the shack stands closer to the way, a ribbed dome and a low one by it, and across
  from it a huge rusty orange machine on tracks climbs down the slope (`canyon-hulks.ts`).
- **The graveyard** has a torn hull on its side, a field of small ships half under the sand, one great
  ship stood on end and a round one like a wheel with a hole through it. Behind the low walls dark
  factory towers stand in the haze. The domes and towers are the Mars Rally's own (`rally-mines.ts`).
- **The cave** has white capsules along its walls with gold light inside, six-wheeled rovers, small
  lamps on wires along the ceiling (`canyon-capsules.ts`), thinner tubes, and a stream of silver and
  gold. The yellow hall gets none of this: it stays as it was.
- None of it stands where they race, and stones and bushes are cut into stretches so that only those
  in view are drawn.

## Held together

Asked 2026-12-28: "the yellow lights … seem a bit destructured. They're a bit too loose. They can be
loose at some point, but it's cool to have a bit of structure in that cave. Like in some parts you
have wooden or metallic structures that hold the cave together … like you have in actual mines."

- **Frames** (`space-canyon-frames.ts`, `canyon-frames.ts`) go from wall to wall in straight beams with
  knees at the corners, beams along them and boards against the rock, some fallen. Steel where you come
  in and through the two tunnels, timber after them, a few old timbers in the working mine, steel again
  on the way out. Two have snapped in the middle.
- **The lights keep in line there**: lamps hang under the frames in two rows, and the tubes run straight,
  clamped to every frame. Where the timber ends they come loose and wander into the bare cave.
- None stand in the yellow hall, and their feet stand beyond where anybody rides.

## What you feel in the mine

Asked 2026-12-28, picked from a list of ideas: "Do the what u feel ones" (darkness, light, sound,
life); "a passage section of darkness"; "and some flashing ones like old broken lights".

- **The dark passage.** Right after the yellow hall the mine goes on for some 775 metres with no light at
  all, about nine seconds (215 metres at first; "dark part of tunnel longer", 2026-12-31). It winds a
  little, and the lit mouth at its end grows slowly before you. The lamps there are dead. Your own lamp lights a cone before you, and at the end you come into the lit mouth of the mine. It is one fixed place, always the same.
- **Veins of ore** run through the rock there, and a few in the working mine. They glow faintly and
  flare up as you pass, in a wave that runs along with you, so they also show the way. None in the
  yellow hall, which stays as it is.
- **Old broken lamps** flicker: one here and there along the frames, all of them on the last stretch
  before the dark, a few that still try inside it. Each keeps its own uneven beat, soft and slow (never
  three flashes in a second), so the picture as a whole never flashes.
- **Light in the dust.** Under some lamps a cone of light hangs in the dust. Pickaxes strike sparks.
- **Life.** Miners work along both walls: some swing a pick, some hold a lamp. When you come close
  they jump aside, toward the wall, and the lamps wave; then they go back to work. The ore buckets
  hang over the middle of the way and swing hard as you go under them.
- **Sound.** Everything rings in the mine, your engine too. Water drips, timber creaks under the
  frames, chains rattle under the buckets, picks ring near the miners. Once each time you ride
  through, an old siren wails far down a side tunnel, and a few seconds later a blast rolls through
  the rock and shakes you a little.

## Carts in the way

Asked 2026-12-29: "And more people with cartwheels, more robots pushing cartwheels out of the way. They
really give the mining vibes."

- **Some thirty robots push carts of ore** along the way, in twos and threes: most in the old mine, a few
  by the town, before the round gates and after the way out. None by the start, which has its own show,
  none in the yellow hall, the dark passage, on a ramp, in the water or in the bright stream.
- **Three carts**: a mine cart on four small wheels with a lantern in front, a hand cart of planks on two
  great spoked wheels, and a wheelbarrow. Each is heaped with rock and a few yellow crystals.
- **They work in the middle** and hurry aside when you are 115 metres away: out past you, or in toward
  the middle when you ride high on their side. So they never cross before you, and nobody is ever run
  over. Aside they let go, throw both arms up and wave; then they go back to work.
- They are robots of the canyon's own people, two new ones: bare arms, a miner's steel hat or an old
  lamp for a head (`hauler` and `carter` in `components/canyon/folk.ts`). A quarter bigger than whoever
  watches, so you see them from the saddle.
- Where they are and what they do: `space-canyon-carts.ts`. The carts: `canyon-carts.ts`.

## Over the water

Asked 2026-12-29: "a better view of the moment when you ride above the water on the crystal cave." The
yellow hall itself stays as it is; only how you see it changes.

- **The camera** falls back, sinks lower, moves a little to the side and opens wider as you come out over
  the still water, so the crystals above and their mirror below fill the picture and you see your whole
  bike. It eases in and out over some 80 metres, and you steer as before. Seen from the cockpit nothing
  changes (`space-canyon-shot.ts`).
- **You are mirrored too**: your bike or ship lies upside down in the water under you, pulled about by the
  ripples (`water-twin.ts`).

## The way out

Asked 2026-12-28, with a picture of a huge round tunnel mouth: "a place in another part on the exit of
the mine u jump out. Over large gap"; and "passage like tunnels with round windows and diagonal light
coming through. Sandy, abandoned."

- **The mouth.** The last 70 metres of the mine are a round plated tunnel with rings of warm lamps, its
  great stone collar in the cliff. The floor ends in a ramp: you fly over 200 metres of gap, past the
  stubs and piers of the bridge that once crossed it. Without the flame you still get over; whoever
  falls short lands on sand and rides up out of it.
- **The passage.** 540 metres of round tunnel (220 at first), half full of sand, its plaster coming off. Round windows
  on both sides, plain and open; eleven on its right wall are closed ("High on the outside of a bend"). The sun falls through them slantwise as rays in
  the dust and lies as bright discs on the sand.

- **The dome of glass** (`canyon-glass.ts`; one of five ideas, 2026-12-28 "Go all"). Over the place where
  you fly out stands what is left of a great dome of iron ribs and glass panes. Many panes are gone, some
  hang in splinters, and in front there is a great torn hole: you fly out through it. Nothing in it can
  be hit.

## Through the broken ship

Asked 2026-12-28 ("Go all"; "the tunnel you showed me with round windows could be the shipwreck"), then,
on seeing it: "make the floor curving down … so that I can use more like tilt and freeride feelings …
so that it's not so flat."

- The stern is 350 metres long and the bow 265, about twice what they were at first (see "The lap").
- A ramp of planks leads up into the stern of the torn ship: ribs, round windows, most with nothing
  across them, sun falling through them, sand on its floor. You fly over the break into the bow and out at its
  torn end (`space-canyon-ship.ts`, `canyon-ship.ts`).
- **Its floor is a half pipe** that also drops and sways from side to side. Its walls tilt you, up to
  about 50 degrees, and the outer one to 70; let go and you swing down and up the other side. High on the wall you turn back and
  lose nothing. In the air between the halves you are led to the bow unless you steer away.
- The sandy passage near the end is a round trough in the same way.
- Whoever does not take the ramp rides round the ship on the sand. The rivals always do.

## Fire and pipelines

Asked 2026-12-28: "Also fire and pipelines"; of the stone arches: "these look like pipeline metal, not
rock arches … make them pipes."

- **No stone arches.** Eight old pipelines cross the way where they stood, at least 20 m up, none level;
  two are broken in the middle and burn at both ends (`space-canyon-pipes.ts`, `canyon-pipes.ts`).
- Pipelines run along the feet of the walls on stands, with patches of other paint.
- Bowls of fire stand in pairs before some of the gates and go up one after another ahead of you, as
  in the Mars Rally, with its sound.
  The fire looks as it does on the Golden Track (asked 2026-12-29): soft balls of burning gas shot out of the
  bowl, white, then orange, then red (`rally-fire.ts`; "What the fire looks like" in drive-space.md).
- **Fire and lights that run ahead of you.** Asked 2026-12-28: "rows of fires that shoot as you pass in
  front of you forward, like one after the other, tack, tack, tack … some orange lights as well … create
  the racetrack feeling." On three stretches only: out of the town, into the mine, and the last straight
  before the finish. One straight line of smaller bowls down each side, 44 metres from the middle and 18
  metres apart, goes off pair by pair a little over a second ahead of you, about seven a second at full
  speed, each with a short crack. Between and past them stand low posts with orange lamps, nine metres
  apart, that flare in the same run; they also stand behind the passage (`space-canyon-rows.ts`,
  `canyon-rows.ts`). Evenly spaced, never loose. The flames are only to look at.
- **Three rusty blast furnaces** with open flames on their chimneys stand in a bay of the wall after
  the gap (`canyon-furnaces.ts`).

## Dust and light

Asked 2026-12-28: "improve the feeling of dustiness and light in the dustiness … to give it a dynamic or
fogginess or elements like this in a subtle way." (`canyon-dust.ts`, `sun-shafts.ts`)

- Fine grains hang in the air round you, brighter toward the sun. They whirl where a bike has passed.
- The shafts of sun in the ship and the passage breathe slowly and have drifting grains in them.
- **Sand behind the riders**, in both Mars races (asked 2026-12-29: "a bit of sand or trail behind the
  riders … not too much that it blinds you when you're behind"). A low trail of pale sand is sucked along
  right behind every bike, yours too, more in a slide and on a landing. It thins out before it reaches your
  eyes and is gone within about a second and a half, so the way ahead stays clear. None in the air or on
  water; in the ship and the pipes it lies on their floor. (`TRAIL` in `race-pack.ts`)
  Asked again the same day, "Add a bit of dust behind the racers": the trail is thicker, higher and longer now,
  gone within about two seconds, a cloud goes up as they pull away, and while they wait on the grid a little sand is blown out from under every bike.
- Thin haze creeps low in the passage, the ship and the graveyard, and opens where you ride.
- Now and then the wind takes a sheet of sand off the edge of a wall.
- All of it stays faint on the first lap.

## The storm

One of the five ideas ("Go all"). As the last lap begins you read "Last lap. The wind rises", and over
the first 900 metres it does: the far walls go away in brown dust, sheets of sand fly past, the lamps are
glowing dots. You always see the next turn. In the mine it is nearly still, in the passage weaker. In
free roam and on the first lap it never blows (`galeAt`, `canyon-gale.ts`).

## Sights along the way

From ten pictures of 2026-12-28 ("More ideas"); mood and shapes only (`space-canyon-sights.ts`,
`canyon-sights.ts`). None of it can be hit, and none of it hangs lower than 18 m over the way.

- **Three tall red pillars** at the feet of the walls, two on the right and one on the left, carry crooked wooden scaffolds, steep bridges
  over the way from one to the next, lit huts, and a windmill that turns faster in the storm.
- **An old rocket** stands at the end of the town's first yard. Somebody lives in it; the shops БОЛТЫ
  (bolts) and ПРОВОДА (wires) are at its foot.
- **A camp in a wreck** in the graveyard: half a hull, open to the way, three-cornered cloth for the rest
  of its roof, a flag, fires in bowls and people round them.
- **A cracked double dome** and **a mine's headframe**, half in a dune, with bent rails and a cart, stand on
  the open plain just before the start.

## Travellers

One of the five ideas. Small parties cross the sand on foot, two to five people with packs, blankets and
staffs, along six stretches at the side of the way. When you come near they stop and turn to look at you,
then walk on (`canyon-walkers.ts`). They are the pilgrim, the drover and the porter of "Its people".

## The start

Asked 2026-12-28: "Small shop orange light and cluster at start of race improve. Old racers Saloon."

- **Shops** (`space-canyon-start.ts`, `canyon-start.ts`): eight small ones on both sides, open in front,
  orange light on their shelves, an awning and a lit name: ДЕТАЛИ (parts), БЕНЗИН (fuel), СУП (soup),
  БАНКИ (tins), РАДИО, ЛАМПЫ (lamps), ЧАЙ (tea), РЕМОНТ (repairs). СУП is an old van, ЛАМПЫ an old truck and ЧАЙ has one on its deck ("Old trucks and vans
  as the shacks or tea shacks … vintage feel"; `canyon-vans.ts`). More of them stand in the town's market.
  Lamps on wires from house to house, never over the way.
- **The signs** are all Russian (asked 2026-12-29: "write Russian letters above the pipes, above the roof of the
  mine. For the bar on the left, and for the different bars, we need Russian letters there"). The mine says
  ШАХТА ("mine"), eleven metres high on legs above the pipes of its roof; the saloon САЛУН and under it СТАРЫЕ
  ГОНЩИКИ ("old racers"). One alphabet for all of them and for the gate (`cyrillic.ts`), cut like the letters of
  Soviet posters of the 1920s: thick posts, thin bars, cut corners and wedges.
- **The old racers' saloon** stands before the shack, after his pictures of the same day ("More vibes
  develop saloon like image I gave u last"): a bar cut into the side of a great lying tank, a hut of
  wavy iron on a deck over it, a rusty tower with a walk round its head behind, a second tank end on, a
  ribbed shed with a sofa under a big lit sign. Worn helmets hang in a row from the deck and one as big
  as a room sits on the hut; its name stands on the roof's edge in old yellow-green gas tubes, one letter
  dying and one hanging ("Saloon good. Just the sign"); faded race posters, old bikes parked outside and one hung from the tower.
  Retired racers stand on the porch and the deck and watch you line up.
- **Round houses** of pale plaster under wide roofs like discs stand next to the saloon
  (`canyon-rounds.ts`), asked with a picture of a desert cantina: "buildings next to it like this".
- **Crooked landmarks** among the shops (`canyon-landmarks.ts`), from the same pictures: PARTS is a small
  rusty round house with its hatch open, a hoist and trumpets for its smoke; TEA is a water tank on
  stilts over a stall; past the last shop a red lookout leans on crossed poles on a rock, with wheels,
  chains and a hanging cloth. The pictures give mood and shapes only; no sign or lettering is theirs.

## Where people live

Asked 2026-12-28: "dark metal domes with terraces in some part of the canyon, like a zone of
inhabitation, and buildings inspired by the images I gave you."

- **The town** (`space-canyon-town.ts`, `canyon-town.ts`) stands in yards cut into the walls before and
  after the second bridge: dark stacks of terraces, each under one great flat dome like a saucer ("those
  darkest flatter domes with terraces to shacks and tents below"), blocks of rusty machinery
  on legs with balconies and a crane, half domes high on the cliff with walks and ladders between them,
  and thin towers with saucers. Gold windows, lamps on wires from house to house.
- **Below the terraces** is a market: long pale sails from the lowest ledge down to poles, stalls, tents
  that come to a point, on crossed poles ("less square, more like triangular tents"),
  and sheds of scrap in their shade and out on the sand before them, lamps on a wire.
- **Haze.** The canyon's dust is golden and thicker with distance, so far walls go pale. Two broken ribs
  of a ship lean in over the way where the town begins and where it goes on, dark against it.
- Its people stand on the terraces and in the market, wave and cheer, and carry no rifles.
- Nothing of it stands where they race.

### The communists' ground

Asked 2026-12-29: "Show me commis HQ on black domes in mine canyon", "Commies have factories and abandoned
space launch station". `space-canyon-commune.ts`,
`canyon-commune.ts`.

- **It was a launch station once.** Where each stands, in the order you race past them: the headquarters in
  the town's first yard on the right, where the first black domes with tents below stood ("at the start of
  the line on the right where there's the black domes, with the tents below", the same day). Then, past the
  bridge, on the left a factory and the launch stand, and across from the stand two factories. Three more
  factories stand up on the rims, of which you see the chimneys, and two great dishes.
- **The headquarters**: three black fuel domes with a line of red light, and on the middle one a stepped
  black tower with a red star. Stairs with bowls of fire, red cloths, loudspeakers, and a great black
  miner with his pickaxe raised. Its gate stands open on a lit hall. A stuffed bear stands up on
  each side of it. Tents, vans and stalls camp under its
  step, on both sides of the stairs. The red star is their only sign.
- **The launch stand**: the last rocket never left. People live in it, it smokes from its nose, and a smith
  works in the pit. A booster lies half in the sand.
- **The dishes** (2026-12-29: "bigger satellite dishes"): 50 m wide beside the launch stand, 69 and 84 m on
  the rims, on braced masts. They look up over the way and listen to nothing.
- **The factories**: halls under a saw roof, red-banded chimneys, a dome, a belt for the ore. Old paint,
  bleached and rusted, one colour to a factory: oxblood, machine green, ochre, grey blue (2026-12-29: "the
  communist factory is not so dark black"). Only the headquarters and the stand are black.
- Nothing of it stands where they race, and the ground they race on is as it was.

### The cable car

Asked 2026-12-29: "one big cable car from left to right in the mine race at the exit, after the exit".
`space-canyon-cable.ts`, `canyon-cable.ts`.

- After the gap, past the dome of glass, a house of old painted plates hangs on each wall, a red star on its
  roof. Two thick ropes sag from the higher left one to the lower right one.
- **One big cabin**, 42 m long, red with a cream band of lit windows, goes over and back.
- As you come to the mine's mouth, still in the dark, it is set on its way from the left. So it is always
  over the way as you fly out, and you ride under it.
- Nothing of it hangs lower than 40 m over the way, and nothing of it can be hit.

## How it rides

Asked 2026-12-28: "SSX games for ride feeling, flow check." The snowboard games are the reference for
the feel, not for looks or names. The same for both Mars races, on a ship or a bike (`ride-flow.ts`).

- **Crouch and jump.** Hold Up (or the stick forward): you sit low. Let go and you jump, higher the
  longer you held it, and higher still off a ramp. A moment after the lip still counts.
- **Into the rock.** Asked the same day: "No need for trick flips with bike but good for when you hit
  walls that you start flipping." So there are no tricks on a key: in the air you only steer. Hit a wall
  hard and it throws you up and over, head first if you met it straight, sideways away from it if not;
  about a second later you are upright again and ride on. It costs speed and your flow and never holds
  you. A scrape along a wall does not do it, nor the outer wall of a bend, which is there to ride on.
- **Landing.** A long jump gives a little speed.
- **Flow.** Pipes, swings off a wall and long jumps count up to five, one after another; each makes
  you a little faster. A gate taken clean keeps it going, and it fades when nothing comes. It stands over the flame as "Flow 3".
- **Hills.** Down a slope you gain, up it you lose.
- The rivals ride as before.

### High on the outside of a bend

Asked 2026-12-28: "the tilt is very important … when the curve is going to the left, I need to go on the
right side higher up, so I can use this as a boost to come back inside the curve." In both Mars races.

- **Up the outer wall.** In a bend you can climb the outside: up to 15 metres in the ship and some 20 in
  the sandy passage, whose right walls are higher because both bend left; on the sand banks of the open
  canyon, the mine and the Mars Rally as high as they go. In the ship and the passage the bend itself
  carries you up if you let go. At the top you only turn: it costs nothing. You leave a wall only by
  jumping, never by riding over its curve.
- **The boost.** Dropping back to the inside gives speed for every metre you come down, more for each the
  higher you were: some 40 km/h for a small swing, 150 for a whole wall. It lasts about two seconds and
  fades. You read "Off the wall +90" and it counts for your flow. The inside wall of a trough gives less
  than half; braking gives nothing; under 4 metres up it does not count.
- **Closed windows.** Asked the same day: "a few windows … as if they had been blocked by wood … or just
  metal scraps". On the outer wall, in the middle of the passage and of both halves of the ship, some
  round windows are closed with planks or scrap sheets, so the wall can be ridden over. All the others
  stay open and the sun still falls in (`boarded.ts`).

## Several lines

Asked 2026-12-28: "Tracks and lines and side options." Besides the two walls that split the way and the
shelves along the walls, both races have pipes and high roads (`race-decks.ts`): seven in the canyon,
six in the Mars Rally.

- Each comes up out of the sand between two lamps, runs above the way and ends in the air. Where it
  comes up a pipe catches you from eight metres to each side and a road from three, so you need not hit it
  to the metre.
- **An old pipe** is narrow, holds you on its top and fills your flame while you ride it. **A high road**
  of planks is wide. Steer hard away and you go off the side.
- Under them and beside them the way is free. Only you ride them; the rivals stay on the sand.
- In free roam they are there to look at, not yet to ride on.

## The five you race

Since 2026-12-30 the main racers of the game (`drive-bike-racers.md`, "The six"), on machines of their own: Number Nine in his red speeder (fast), Captain Hask (heavy), The Comrade (quick in the bends), Velvet (turns best), Hound (shoves), and Fathom, who shoves too and stands in for whichever of them you race as.
They lean into their turns as you do and go round what stands in the way.

## Everybody who watches

Some 290 robots: on guard with their rifles, cheering, waving, at ease or on foot. Nobody buttoned up,
nobody in cartoon colours: the dust has taken the strong colours out of everything.

### Its people

Asked 2026-12-28, of the simple figures that stood here first: "The robots you made are actually really
cool, but can you make those heads with the robot pack we've already designed? … And you add just their
clothes and the new heads you made and so on, and the helmets, etc." So all of them are built from the
robot pack (`drive-robot-heads.md`), with one bar of light for a face (`components/canyon/folk.ts`):

- **Guards**, with rifles, on the bridges and the high stands: the watch, in a hood and a long dark coat;
  the sentry, bareheaded with two antennas, in an officer's coat the colour of rust.
- **Old racers**, at the saloon and among those who cheer: the ace and the veteran in striped helmets and
  racing jackets, the marshal in a long coat and a hat with goggles. They carry no rifles.
- **The town**: the keeper of a tea shack in a poncho, the old racers, and travellers who rest.
- **Travellers**: the pilgrim in a hood, the drover under a wide hat, the porter in a poncho, each with a
  staff and a bundle on their back.

Up close each is some 100,000 triangles, so the crowd is drawn from a file made of them once,
`public/models/canyon-folk.bin` (under 2 MB, kept for playing offline): in some 8,000 triangles for the
nearest fourteen (five on a phone), in some 2,000 for the rest, and nobody who is behind you or farther
than 620 m. Until the file has come nobody stands there. After a change to their looks run
`bun scripts/bake-canyon-folk.ts`; a test fails while the file is older than they are. The cloth of each is
dyed a little differently, the heads follow the race, hems move in the wind.

Among the crowd are whole robots with a place of their own (`POSTS`, `canyon-cast.ts`), who turn their heads
after you. They are of `drive-canyon-crew.md`; the three guards of `drive-pirates.md`, and which of
those three stay is still open:

- **Semaphore** on an ore crate just past the line, with the flags; **Halo** and **Ingot** in front of
  the shack.
- **Cinder** and the six miners along the walls of the old mine.
- **Bragg**, **Fathom** and **Splint** with ray rifles, one in the middle of a bridge each.

Each is 100,000 triangles or more, so only the three nearest are drawn, one on a phone, where only
some of them come at all.

## By night

Mars has a night (`drive-space.md`, "Round 48"). The canyon goes dark with it: sun, sky and the rays in
the cave turn to moonlight, while the lamps, the sign, the liquid and the clear crystals burn on, and
the bikes light the way.

## The little ones at play

Asked 2026-12-28: "They play with stuff on the road. Gathering objects and run out when u approach. (Small ones)". Small
robots play at four places on the way and run up the scree before you are there (`drive-small-robots.md`, "On the road").
They stay clear of the fires, the low pipes, the travellers and the yellow hall, and nobody can be hit.

## Rules that must hold

- Nothing over the way hangs level: every bridge has one end higher and bows or sags.
- Bridges leave at least 20 m of air. The way's arms never come within 300 m of each other.
- Round windows have nothing across them.
- A racer can always get through: whatever splits the way leaves room on both sides.
- The desert's far mountains stay out of the canyon.
- The mirrored cave under the water is only drawn from places that see the water.
- Nothing stands in the yellow hall or crosses it.
- A phone gets fewer stones, bushes, crystals, motes and puffs of dust.

## Later, not now

A story mission before the race (asked 2026-12-27: "for now, that's just the story time"): enemies
hold the canyon; blow up their settlements and some rocks, and the place is lived in and raced again.
