# Drive: the roadmap

Asked 2026-12-03: "think about deep pipeline for improvements and how we organise them for the whole
driving racing platform". This is the one board for Drive. Each item has a size (S: one session,
M: two or three, L: more) and one line for when it's done. The details stay in the specs it links to:
`drive-game.md` (driving, camera, sound, skill and crashes), `drive-tracks.md` (each track's list),
`drive-menus.md` (ring, intro, results), `drive-design-language.md` (the look).

## How we work it

- **Bottom up.** The lanes are in build order: a lower lane makes everything above it cheaper.
- **Rhythm: one shared item, then one track item.** Shared work (the race loop, data, the world)
  stalled while the set pieces grew, so they take turns now.
- **Every PR passes three gates:** the track's lap test (the autopilot runs it clean), the `/play`
  smoke test for that track, and the frame budget. Until lane 0 builds the last two, the lap test
  and a live look in the browser.
- **Ticks live here and in the track's spec.** Shipped items move to the spec's history; this board
  only holds what's open.

## Lane 0: Foundation

- [ ] **Split the three big files** (M). `track-view.ts` into one file per track, `engine.ts` into
      loop / camera / race / effects, `design-space.ts` into one file per district. Done when no Drive
      file passes 1,500 lines and behaviour is unchanged (tests untouched).
- [ ] **Frame meter and budget** (S). A dev key shows the frame time; each track has a budget
      (16.7 ms on a mid laptop). Done when a test fails a track that blows its budget in a scripted run.
- [ ] **`/play` smoke test per track** (S). Playwright opens `/play?world=<id>`, drives 10 s, and
      fails on any console error or a blank canvas. Done when all ten tracks run in CI.
- [ ] **Jump-to-distance for testing** (S). A dev-only `?at=<m>` that starts a track at that distance,
      so a set piece can be checked without driving to it.

## Lane 1: The race loop (shared by every road)

- [x] **Obstacles, crashes and near misses** (2026-12-03): docs/specs/drive-game.md, "Skill and
      crashes". The Neon gauntlet is the first use.
- [ ] **Start line and grid on every road** (M): the gantry, six slots, the click to start.
- [ ] **Laps** (M): a start/finish gate on every road that closes, lap count in the menu. The endless
      roads keep timed kilometres as "Cruise".
- [ ] **Boost tank** (S): a big tank that drains while boosting and refills slowly. Near misses and
      the streak then fill it instead of surging.
- [ ] **Slipstream** (S): tucked in behind a racer, your boost charges.
- [x] **Side push, barrel roll, slams and the blast** (2026-12-05): docs/specs/drive-game.md,
      "Moves". Q / E on every road; walls blow up whoever meets them past 16 m/s; takedowns.
- [ ] **Rivals that fight back** (M): rivals push and roll too (when you sit beside them by a wall,
      or to defend their place), so the danger runs both ways. Their aggression set in the menu.
- [ ] **Touch moves** (S): a quick swipe left or right is a push, two a roll.
- [ ] **Landing skill** (S): landing lined up with the slope keeps speed and adds to the streak, nose
      first loses speed, very steep is a crash.
- [ ] **Obstacles on more tracks** (S each): Golden, Symphony, Canyon (only if wanted: Canyon and
      Coast were asked to stay clean on 2026-11-17), each passing the fairness checks.

## Lane 2: Tracks as data

- [ ] **Width and pipe keyframes in the format** (M), then **Chinatown, Canyon and Sky Canyon as
      JSON** (M each). Done when every road track compiles from `lib/art/tracks/*.json` to the road it
      was, tested to the bit.

## Lane 3: One world

The vision (2026-11-24): "it is all the same world … the more u know the more u discover".

- [ ] **The world graph** (M): one file listing every place, how it links to the others, through
      which secret, and what it unlocks (builds on `lib/art/drive-unlocks.ts`). It is also the
      discoveries log players never see.
- [ ] **One new connection at a time** (S each): Golden Track's STAY WILD portal into the Symphony;
      Neon's under-city out to Chinatown; Chinatown's lake to the Fire Circuit.
- [ ] **The Fire Circuit** (L), found rather than given (drive-tracks.md, Chinatown).

## Lane 3b: Combat and pickups

Asked 2026-12-05: "we will need the lasers. explosions. protection fields. electric shocks. or
different attacks u can do on your opponents. and unlock through the course by popping bubbles or
diamonds or losange shaped rings". Built on what exists: gates already hand out weapon charges
(`lib/art/pickups.ts`: shark, shot, laser; X fires; three carried) and Mars has the attacks drawn.

- [ ] **Pickups you pop** (M): bubbles, diamonds and lozenge rings floating over the road, placed
      on a line you have to choose (the risky inside, a jump's top, beside a wall). Popping one
      gives a charge; each shape is one family (bubble: shield, diamond: weapon, lozenge: boost or
      a secret). They respawn after the pack passes.
- [ ] **Weapons on the road** (M): the laser (a straight beam, hits the first racer ahead, it
      spins and slows), the shot (a homing charge that blows a racer up if it lands), the shark
      (a missile on the ground). A hit uses the blast. Aiming is your line, never a cursor.
- [ ] **Protection field** (S): a shell round the car for 4 s: a laser or shot bursts on it, a
      push bounces off, a wall still flows. One hit and it is gone.
- [ ] **Electric shock** (S): a ring of lightning out from the car; racers within 12 m lose
      their steering for a second and drift, so one by a wall slams it.
- [ ] **Mines and the dropped trap** (S): left behind you; a racer that hits it blows up.
- [ ] **Unlocks through the course** (M): popping every lozenge on a lap, or a hidden one, opens a
      side road, a secret, or a car part (builds on `lib/art/drive-unlocks.ts` and the world graph).
- [ ] **The rivals use them** (M): on you and on each other, so a race has its own fights.

### What the genre teaches us

Mechanics from other racers worth bringing over, made our own (never their names, tracks or look):

- **Anti-gravity racers**: weapons and shields from the same pickup, so firing costs you defence;
  absorbing a pickup for energy instead of using it; a health bar that walls and hits drain, with a
  pit lane that refills it (a softer crash model than one-hit blasts, a menu choice).
- **Future racers on rails**: a boost that spends the same energy that keeps you alive, so the
  leader takes risks; side attacks and spin attacks (our push and roll) as the main way to fight.
- **Kart racers**: pickups weighted by place (the back of the pack gets the stronger ones) so the
  race stays close; a mini-turbo from holding a drift; a small hop that starts a drift.
- **Crash racers**: takedowns as the score; slow motion and a replay of a great takedown; your
  wreck still sliding so you can steer it into a rival ("aftertouch"); a rival that holds a grudge
  after you take it down.
- **Stunt and time-attack racers**: ghost of your best run; instant restart; a perfect landing
  bonus; medals per track; track pieces that flip gravity or slow time.
- **Arcade drift racers**: drift chains that score, cut-off score when you touch a wall.

## Lane 4: Track content

- [ ] **Fiji, the next world** (L): docs/specs/drive-fiji.md. Glass roads over clear water,
      aquarium tunnels, Atlantis, beach and jungle, the volcano and the lava cavern; a surf-track
      road with big tilt and runoff aprons; psychedelic mode. Eight steps, each a PR. Step 1, the
      road, is in (2026-12-05).

Each track's own list stays in `drive-tracks.md`, in the order of the menus (Golden, Symphony, Neon,
Canyon, Sky, Chinatown, Night, Coast, Mars, Salt). The biggest open pieces:

- Neon: more technique on the high line, pump-track rollers, the big S side road, panels lighting up
  as you come.
- Chinatown: more side roads above, more kicker jumps, lanterns and ramps on the lake, bridges built
  into the buildings.
- Golden Track: G-force bends; the gate's gas fires, the ocean, colour-mode rings, the self-drawing
  track.
- Symphony: the torus knot and golden spiral, the gyroid and linked-ring tunnels.
- Canyon: low-sun light, sightline corridors, the slot canyon, the riverbed jump, the ledge road.
- Sky Canyon: the lap door as the start line, waterfalls. Coast: the closed lap, spray, landmarks.
  Night Rain: reflections, far lightning. Mars: dust devils, the rover track. Salt Flat: ghost of the
  best mile, drift gates in the ring's map.

## Lane 5: Feel and polish

Small items that fit between the bigger ones.

- [ ] **Time of day** (M), asked 2026-12-05: "night or day mode with diff sunsets or visual
      effects … the sun moves faster than normal and u see the full cycle". A World menu row:
      Day, Sunset, Night, or Cycle (the sun crossing the sky in a few minutes, so a race shows
      dawn, noon, sunset and night). One shared sun (direction, colour, sky gradient, fog,
      ambient) that every world's sky reads instead of its fixed one; night switches on the car
      light and the glowing pieces each world already has. Several sunsets (dusty Costa Rica,
      red desert, violet neon, gold). Fiji is built for it first, then the others one by one.
- [ ] Slow motion (a key and a menu toggle; the crash's breath is its first use).
- [ ] A continuous smoke trail behind the car, never puffs.
- [ ] Sound for crashes, grazes and near misses, and the fire-arch whoosh (needs engine hooks).
- [ ] Garage: the four-engine wing fighter, five turbine shapes, gas-flame ship fire, geometric
      speedometers.
