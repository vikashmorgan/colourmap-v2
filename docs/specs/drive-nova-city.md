# Drive: Nova City

Asked 2026-12-13: "try to create another track that's inspired by all the things I say, and then it
connects to the world of Chinatown … the city over the water", "a futuristic abandoned city …
some parts of it light up, some parts are abandoned … with tiny lights, suddenly like life comes
into the city", "industrial with those cool pipes … smoke coming up some of the chimneys … some
parts that are more polluted than others … passages … tunnels … objects to explode and things
that can be transformed in the track", "at the core of the city is this Nova core … the city itself
is actually alive", "tilt is the most important thing in the game for the feeling of it … we can
even tilt it even more in that new map".

The city across the lake from Chinatown (the lake city, `docs/specs/drive-tracks.md`, Chinatown
Run) as a track of its own. A game of shadow and light: a monochrome city in fog and rain, and a
few strong lights. The lap tells the city's story, from ruin to life.

## The lap (8 km, `lib/art/tracks/nova.json`, `NOVA_CITY` and `NOVA_LAP` in `lib/art/track.ts`)

| km | Section | What it is |
|---|---|---|
| 0 – 1 | The crossing | Level and calm over the water, the city growing in the fog ahead |
| 1 – 2.5 | The ruins | A raised highway climbing 14 m, hard banked bends; debris to weave through at 1.75 – 2.05 km |
| 2.5 – 4.5 | The works | Low between the factories on the water: smoke, fire, pipes overhead |
| 4.5 – 6 | The waking | Down 10 m under the city: the long tunnel, lights rushing past |
| 6 – 8 | The living city | Two turns of a climbing spiral (36 m) round the Nova core, then home |

- Banks to the limit any track may (0.7 rad, about 40°), at 70 m/s design speed: the hardest
  tilt in the game. The first 160 m are straight and level for the grid.
- Night, wet, in rain and fog: Night Rain's look until the atmosphere kit gives it its own.
- Reached from the track ring (tier `dev` until it is finished), and from Chinatown over the
  water through the lake's far gate (step 6).

## Steps

- [x] **1. The bare track** (2026-12-13). The road's data, the world (`WORLD_CFG.nova`), the menu's
      entry (`TRACKS.nova`), its gates and motes. The lap test: the autopilot drives a lap clean,
      ship and car (`lib/art/nova-city.test.ts`; about 70 s a lap).
- [x] **2. The city round the road** (2026-12-13: "build all that, and make sure that you get the
      cool tilt on the roads"; "like you're driving through the rivers … the half pipes … half
      sewer pipes … the underground of it … an ecosystem being created and being fun to drive
      around"). `lib/art/nova-city.ts` (layout, pure, tested), `components/drive/nova-city-view.ts`.
      - **The city**: a block each side every 64 m, square to the world (a city grid the highway
        curves through), 46 to about 230 m out, clear of every stretch of road (a later bend or a
        loop of the spiral too). Ruined, broken and mossy in the ruins; waking in the works and
        under the city; alive, crowned and with searchlights round the spiral. Open water on the
        crossing, a few blocks only. All of it stands in dark water and is mirrored in it.
      - **The works**: factories both sides every 230 m, dead in the first half, working in the
        second (flares, an electric works last; wheels on the dead), smoke into the haze; pipes
        crossing over the road every 170 m, 9 m clear of it, a warm lamp under each.
      - **The Nova core**: over the middle of the closing spiral, 70 m above its top, beating;
        threads of light to up to ten living towers round it. The road goes on lap after lap, each
        lap's spiral somewhere new: the core stands over the spiral ahead of you.
      - **Curl and channels**: the high side of every banked bend curls up into a wall you can
        ride (`curl` 14 m, as the Golden Track); a river canal over the crossing (220 – 880 m,
        16 m quarter-pipes both sides) and a sewer under the city (4.56 – 5.94 km, 18 m), the road
        running down a concave channel (`NOVA_CHANNELS`, `novaPipe`).
      - Streamed in chunks of 640 m from 500 m behind you to 2.6 km ahead, one new chunk a frame.
- [ ] **3. Smoke and pollution.** The fog thickens and thins by section: thick in the works, clear
      in the living city. The first piece of the atmosphere kit.
- [ ] **4. The set pieces.** Fire rows from the flares, the tunnel with its side lights, side
      passages through a factory hall, fuel tanks that explode, the spiral lit round the core.
- [ ] **5. Movement and change.** The winding wheels turning, pumps working, flares and plasma
      flickering; pieces of the track that change between laps.
- [x] **6. Joined to Chinatown** (2026-12-17: "it was supposed to be connected to Chinatown on the
      other side of the water, and there was the city behind when you went on the water track").
      - **From Chinatown**: light the seven portals on the lake behind Chinatown Run's start and the
        far gate opens under the city on the far shore (docs/specs/drive-tracks.md, "The far
        gate"). Drive through it and you are in Nova City, on the crossing.
      - **Chinatown behind you** (`CHINATOWN_SHORE`, `chinatownShore`): across the water behind
        the crossing's start, 600 to 900 m back and 1.3 km along the shore, Chinatown stands lit:
        a front row of low shophouses, 14 to 40 m, on the water's edge, red lanterns strung along
        it, and taller towers behind, 60 to 150 m, in Chinatown's own lights (lantern red, gold,
        jade, rose), all mirrored in the dark water. Kept clear of the road on every lap. You see
        it on the start's grid shot, in the mirror, and over your shoulder in the crossing's bends.
      - **The chase camera on the hardest tilt**: on a bend banked to 0.7 rad the low side lies
        metres below the centre line, so the camera holds itself over the road where it is
        (`cameraFloor`), not over the centre line; held over the centre it looked straight down
        in the sewer and the spiral.
- [ ] **Later.** A subtle touch of retro-futurist wasteland (Fallout) in the dead works: rust,
      round atomic-age shapes, faded signs.

## The look: Vintage, Mist, or Neon (2026-12-17, 2026-12-18)

Asked 2026-12-17, on Nova City and the lake: "maybe without lights and neons we could work on
atmosphere better, now it looks tutti frutti", "monochrome feel"; on Chinatown Run's street:
"reduce noise and random stuff". He liked the gate on the lake: the warm amber haze, the gold
pillars, the ship's violet thrusters.

Asked 2026-12-18: "Nova city to vintage bw as I thought", with mood boards for Drive: a foggy
brutalist office block in amber haze, a snowy road under a few warm lamps. Read from them: one tone,
fog for depth so the big buildings stand as silhouettes, a few small lights instead of neon.

`lib/art/water-look.ts`, chosen in the menu's World tab ("Water city": Vintage, Mist, Neon),
remembered with the design (`waterLook`). It covers Nova City and all of Chinatown Run, the street
and the lake.

- **Vintage** (the default, 2026-12-18): black and white like an old print, from charcoal to warm
  paper grey (`VINTAGE.SHADOW`, `VINTAGE.LIGHT`), no colour kept (`VINTAGE.KEEP` 0); the hottest
  lights (the ship's thrusters, a burning gate) keep only a hint of theirs (`VINTAGE.HOT`). A soft
  film grain that steps slowly (`VINTAGE.GRAIN`). Heavier grey fog than Mist (`VINTAGE.FOG`,
  `VINTAGE.FOG_COL`), so the towers fade into shapes. The bloom at 40 %, a quarter of the rain's
  streaks and under a sixth of the flying motes.
- **Mist**: near monochrome, one warm tone from dark sepia ink to amber
  (`MIST.SHADOW`, `MIST.LIGHT`), a tenth of the original colour kept (`MIST.KEEP`); the hottest
  coloured lights (the ship's thrusters, a burning gate) keep theirs, so the ship still reads as
  itself. Thick fog in the same tone (`MIST.FOG`, `MIST.FOG_COL`). The bloom at 45 % so lights glow
  in the haze rather than blaze; the lake's orange glow becomes a soft amber. A third of the rain's
  streaks and a fifth of the flying motes. Graded in the last screen pass (`vintage-pass.ts`).
- **Neon**: everything in its colours as built.
