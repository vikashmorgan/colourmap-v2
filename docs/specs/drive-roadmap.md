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
- [ ] **Push and crash between racers** (M): a shove that throws the other into the wall, a crash
      that bursts in its fire's colours, a respawn a second later, using the obstacle crash. Includes
      Chinatown's shophouse walls and Neon's barriers.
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

## Lane 4: Track content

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

- [ ] Slow motion (a key and a menu toggle; the crash's breath is its first use).
- [ ] A continuous smoke trail behind the car, never puffs.
- [ ] Sound for crashes, grazes and near misses, and the fire-arch whoosh (needs engine hooks).
- [ ] Garage: the four-engine wing fighter, five turbine shapes, gas-flame ship fire, geometric
      speedometers.
