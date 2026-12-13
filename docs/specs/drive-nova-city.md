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
- Reached from the track ring (tier `dev` until it is finished); joined to Chinatown over the
  water later.

## Steps

- [x] **1. The bare track** (2026-12-13). The road's data, the world (`WORLD_CFG.nova`), the menu's
      entry (`TRACKS.nova`), its gates and motes. The lap test: the autopilot drives a lap clean,
      ship and car (`lib/art/nova-city.test.ts`; about 70 s a lap).
- [ ] **2. The city round the road.** The ruins, waking and living towers, the works on the water
      and the Nova core (from the lake city) along the lap, each section in its own light.
- [ ] **3. Smoke and pollution.** The fog thickens and thins by section: thick in the works, clear
      in the living city. The first piece of the atmosphere kit.
- [ ] **4. The set pieces.** Fire rows from the flares, the tunnel with its side lights, side
      passages through a factory hall, fuel tanks that explode, the spiral lit round the core.
- [ ] **5. Movement and change.** The winding wheels turning, pumps working, flares and plasma
      flickering; pieces of the track that change between laps.
- [ ] **6. Joined to Chinatown.** Driving across the lake from Chinatown into the city.
- [ ] **Later.** A subtle touch of retro-futurist wasteland (Fallout) in the dead works: rust,
      round atomic-age shapes, faded signs.
