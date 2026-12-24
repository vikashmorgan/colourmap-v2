# Drive: the tracks and what each one needs next

Asked 2026-11-21: "push this game to the next level with overall coherence, better menus and a clear
improvements list for each track". One section per track: what it is, then its improvement list in
the order we build it. Ticked items have shipped. The data behind the menus (colour, tagline,
timing, length, highlights) lives in `lib/art/track-registry.ts`; the worlds themselves in
`docs/specs/drive-game.md`.

**Order** (2026-11-22: "golden track on top of the menus. so we have an order from best tracks to
least cool"): Golden Track, the Symphony, Neon District, Canyon Race, Sky Canyon, Chinatown Run,
Night Rain, Coast Road, Mars, Salt Flat. The menus, the ring and the number keys 1–9 and 0 follow it
(`WORLDS`, lib/art/drive-design.ts); with nothing remembered the game opens on the Golden Track.

The whole platform's board, in build order, is `docs/specs/drive-roadmap.md` (2026-12-03).

Every track also gets the shared work from `docs/specs/drive-menus.md` (the track ring, the race
intro and grid, the results) and the design language in `docs/specs/drive-design-language.md`.

## Shared across every road track

- [ ] Tracks as data: the bends, rises, banks, jumps, gates and decor as JSON keyframes instead of
      formulas, checked by the track tests (the map, the intro flyover, Fable and the games site
      all read it).
      - [x] The format, its compiler and its checks (`lib/art/track-data.ts`): bends as heading
            waves plus curvature keyframes, rises as waves, repeating bumps and keyframes, width,
            lip, banking, terrain, walls, features (gates, start, jumps, wall-rides).
            `validateTrackData` refuses a bend tighter than 110 m, a bank past 0.45 rad, a slope
            past 30 %, a jump past 120 m, and names the problem in plain words.
      - [x] Coast Road, Night Rain, the Neon District and the Golden Track are JSON
            (`lib/art/tracks/*.json`), compiling to exactly the road they were by hand (tested to
            the last bit) (2026-11-22).
      - [x] `trackOutline`: the centre line, heights and banks for the ring's map and the flyover,
            traced as the physics traces it; works for every track, data or not.
      - [ ] Chinatown (its lanes and avenues), the Canyon (its passages and pipes) and Sky Canyon
            as data: needs width and pipe keyframes in the format.
- [ ] A start line and grid on every road: the gantry, six slots, the click to start.
- [ ] Laps on every road that can close (start/finish gate, lap count chosen in the menu); the
      endless roads keep their timed kilometres as a "Cruise" mode.
- [ ] Push and crash between racers: a shove that throws the other into the wall, a crash that
      bursts in its fire's colours, a respawn a second later (rivals and you alike).
- [ ] Slipstream: tucked in behind a racer, your boost charges.
- [ ] Boost meter: a big tank that drains while boosting and refills slowly.
- [ ] Slow motion (a key and a menu toggle).
- [x] Lean in the air: the body leans with the wheel while airborne (up to 1.2× its most on the
      ground), both car and ship (2026-11-22: "I need tilt to keep working when in the air").
- [ ] A continuous smoke trail behind the car, never puffs.
- [x] Gear rings, on every world (2026-11-23: "add boost circles visual like speed sound circle
      wall explosions for each gear u pass bigger and bigger"). `lib/art/gear-rings.ts`,
      drawn by `components/drive/shift-rings.ts`.
      - On each upshift a soft band of light bursts out round you, across your way, in your hull's
        colour, and slides back past you as it grows and fades.
      - Each gear's ring is bigger, brighter and lasts longer: second gear a 4.5 m radius,
        the top 22 m, with up to two echoes following.
      - The top gear is a full sonic boom: three echoes, a wall of rings, and a cone of light
        opening back from the nose.
      - Additive and at most 55 % at its peak. Never a flash over the screen.
      - A gear rings again only after 2.5 s, so a speed hovering at a shift never strobes.
        Downshifts never ring. Nothing rings in the menus' preview or while diving off a twist.
      - On a twist or in Undertown the rings turn with you.
      - The engine calls `onShift(gear, top)` at each ring, for the drive sound to use.

## 1. Salt Flat (`salt`)

Endless salt at sunset; the measured mile and the drift gates.
- [ ] Drift gates read as a lap in the ring's map (their loop drawn under the screen).
- [ ] A ghost of your best mile.
- [ ] Dust trail that hangs in the low sun.

## 2. Coast Road (`coast`)

Banked cliff road over the sea, timed every km.
- [ ] A closed lap version with a start/finish over a headland.
- [ ] Spray off the cliff on the windward bends.
- [ ] Gulls and a lighthouse as landmarks in the sightlines.

## 3. Canyon Race (`canyon`)

Red rock, quarter-pipes, two arches, crests that launch you.
- [ ] Low-sun lighting: one wall glowing orange, the other in violet shadow, light shafts through
      the arches.
- [ ] Sightlines: each bend opens onto a corridor framing the next arch; spires and mesas outside
      in two or three layers of haze.
- [ ] A slot canyon: walls past 100 m closing to about 12 m, then a burst into an open bowl.
- [ ] The jump: the 6.5 m crest at 3,550 m becomes a gap over a dry riverbed.
- [ ] A high road on a ledge up the left wall, faster and narrower, rejoining after the slot.
- [ ] Eagles, pebbles off the walls, an echo inside.

## 4. Night Rain (`night`)

Lamp rows in the rain.
- [ ] Deeper puddle reflections and spray off the rivals.
- [ ] Lightning far off now and then, lighting the towers for an instant (mellow, never a strobe).

## 5. Chinatown Run (`chinatown`)

Lanterns, lanes and avenues.
- [x] **The 22 km lap** (2026-11-24: "make whole chinatown run much longer … some parts with more
      tilt or also more up downs that are smoother not a sudden bump", "rows of fires shooting up
      as u pass", "make it all longer and think how it develops in fun ways with more tilt parts
      and more fire rows and explosions. and circle of fire to pass through. and a view over a
      beautiful city in the distance"). `lib/art/chinatown-lap.ts` (pure, tested): the street is
      still endless, but laid out as one 22 km lap that comes round again (about six minutes),
      shaped as an arc: a calm opening, a build, two climaxes, a release. Every feature of the run
      is placed there, in metres into the lap:

      | km | Section |
      |---|---|
      | 0 – 1.6 | The lanes: a calm opening, long gentle bends, level, nothing burning |
      | 1.6 – 2.4 | The first swell: a long rise of 6 m and down again |
      | 2.4 – 3.0 | The first fire row (2.45 – 2.75) on a tighter bend |
      | 3.0 – 5.4 | Undertown I: the fork at 3.0, the flip at 4.0, the lake city on the right at 4.49 |
      | 5.4 – 6.2 | Lake arcade I (5.46 – 6.06), the view left |
      | 6.2 – 8.0 | Balcony road I: the kicker crest at 7.5, mid-avenue, the deck on a straight |
      | 8.0 – 10.1 | The sweepers: four 48° bends right and left on the tilt, fire rows through two |
      | 10.1 – 11.8 | The rollers: up 8 m with fire on the crest, down into a dip with fire and three blasts |
      | 11.8 – 12.7 | The summit, 10 m up: the canyon parts on the right for the city across the lake (12.05 – 12.45) |
      | 12.7 – 13.3 | Four rings of fire (12.78 – 13.2), a blast beside each |
      | 13.3 – 15.7 | Undertown II: the fork at 13.3, the flip at 14.3, its lake city at 14.79 |
      | 15.7 – 16.4 | Lake arcade II (15.76 – 16.36) |
      | 16.4 – 17.95 | Balcony road II: the kicker crest at 17.5 |
      | 17.95 – 20.25 | The furnace: four sweepers on the tilt, fire down both edges all the way, ten blasts, three rings, a swell |
      | 20.25 – 22 | The release: the lanes home, a last swell and the city once more from its top (20.9 – 21.3) |

      - **Bends** (`CHINA_BENDS`): each eases in and out (curvature sin² across it) so the bank
        follows it smoothly; long gentle ones (radius 450 to 2,500 m) and the sweepers (300 m).
        Net heading over a lap is nil and it never swings past 70° off the lap's way, so the road
        never turns back on itself. Around Undertown the bends turn away from its lake city.
      - **Tilt** (`CHINA_TILT`): on the sweepers and in the furnace the bank is 1.7 times the
        street's, up to 0.51 rad (about 29°), easing in over 250 m (`TrackDef.level` past 1).
      - **Swells** (`CHINA_SWELLS`): cosine bumps squared, so slope and curve both ease to nothing
        at their ends; 400 to 500 m long each side. At 360 km/h a crest asks at most a quarter of
        the game's gravity, so nobody is thrown off one; driven flat out over the rollers the car never
        leaves the road. The old crest and dip every 2 km are gone: the two balcony kickers (4 m
        over 60 m) are the street's only sharp crests. The street is at its datum wherever another
        level is laid against it (Undertown and its underpass, the arcades, the balcony decks).
      - **Fire rows** (`LAP_FIRE_ROWS`, Design: Chinatown · Fire rows): a pair of burners every
        10 m down both edges, each shooting a column of flame for 0.6 s as you come within 22 m:
        the fire runs up the road just ahead of you, both sides at once. In the furnace every other
        pair burns red and they run its whole 2.1 km.
      - **Explosions** (`LAP_BLASTS`, Design: Chinatown · Explosions): lacquer drums beside the road
        that blow as you come within 70 m: a flash, a fireball rolling up, gold sparks flung high
        and falling, a shock ring racing out along the ground.
      - **Rings of fire** (`LAP_RINGS`, Design: Chinatown · Rings of fire): burning rings 6.4 m
        round standing over the road on two legs, their foot just clear of it, some to one side;
        fire licks out round them; through one you get the boost rings' surge and it flares
        white-hot as you pass. Gates, temple gates and strings of light keep 25 m clear.
      - **Overlooks** (`LAP_OVERLOOK`, `lib/art/chinatown-vista.ts`): at the summit of the rollers
        and of the last swell the canyon parts on the right for 400 m: no shophouses, signs, gates
        or strings there, the hillside falling away to a balustrade lit red with gold lights, the
        drop, the lake and a city of its own across it (as the arcade's, mirrored in the water).
      - Stage passages keep out of the fire rows and rings. The shophouses stand down to the lower
        of the ground at their middle and at their face, so their foot never shows on a swell or a
        bank.
- [x] **The side roads: the alley, the high road and the deep way** (2026-11-24: "a whole side road
      that goes on the left side of those tallest buildings. another side road that goes high and is
      longer with cool passages", "a tunnel u can enter on the left of main normal chinatrack which
      leads left and makes u have deep unique adventures"; the world: "the more u know the more u
      discover"). `lib/art/chinatown-roads.ts` (pure, tested). Three roads off the left of the street,
      found rather than signposted: no sign, no arrow, just a gap in the row of towers or a dark arch.
      - **How each is laid out.** Each road has keyframes along its length: the gap from the street's
        left edge, its half-width, its floor (over the street's crown, or level with its left edge)
        and its roof. Everything eases between keys (smootherstep), so the floor's slope and curve
        fade at each one.
        - At each end the road lies over the street's left lane (`ROAD_IN` 10 m), level with it and
          unwalled. You bear left onto it and it slides off; at the far end it slides back on.
        - Once off the street it runs out behind the front row of shophouses (`ROAD_OUT` 18 m past
          the edge), walled at both sides.
        - Within 80 m of the street's middle everywhere. Clear of Undertown, the balcony roads, the
          arcades and each other.
        - At 360 km/h its floor asks at most half of gravity, swells included.
      - **The alley** (後巷), 8.04 – 10.1 km: off the left through a gap between the tallest towers
        as the sweepers start, then behind them all the way. A second row of shophouses faces it
        across, and neon runs pink and cyan down both its walls. It comes back in at 10.1 km, right
        where the high road leaves.
      - **The high road** (天路), 10.15 – 12.83 km: up a long ramp off the left edge to 22 m over the
        street's crown. It rides the rollers' swells, on red columns, its rails gold, for 900 m on
        top (over three times the balcony road's height and five times its length). Six pairs of
        slim towers stand either side of it, a sky bridge over it between each pair. Three stage fire
        passages (`STAGE_FIRE`) burst up both its rails as you come. Down again past the summit, back
        onto the street's left lane as the rings of fire begin.
      - **The deep way** (深道), from 20.3 km into the next lap's lanes (3.76 km):
        - **The entrance.** Off the left at the end of the furnace, through a dark lacquer arch with
          only a faint red line round its opening, then down under the ground.
        - **Four chambers** (`DEEP_CHAMBERS`), wider and taller than the way between them:
          - The lantern cavern: rows of red and warm lanterns swaying under its roof.
          - The hall of the dragon: a giant gold dragon in lines winding down the hall, its spine in
            dots, two red eyes.
          - The flooded way: you drive on a sheet of water over a deep bed, the blue kerb lights
            mirrored under it.
          - The fireworks vault: shells shot up from the floor just ahead of you, bursting under its
            roof.
        - **The way out.** Up through a second arch and out onto the street 2 km into the next lap.
          The arches sit at its mouths; between them it is roofed.
        - **Windows onto the sea** (2026-11-30: "make that square tunnel have windows to the sea or
          be open to the sea and be more esthetic"; `SEA_WIN` in components/drive/track-view.ts).
          Under its roof the outer wall opens between a low sill (0.9 m) and a lintel: lacquer
          mullions every 8 m, a gold line down each, and beyond them the sea, a wall of water 34 m
          off, dark at the bed and lit toward the surface overhead, plankton lights drifting in it
          and now and then a pink jellyfish. In the flooded way the sill is barely over the water
          (0.25 m), the mullions 24 m apart, and the water runs on out to the sea. The wall still
          holds you where it stood.
      - **Physics** (`lib/art/track.ts`, `TrackDef.roads`, `onSideRoad`, `sideGround`):
        - Each road is a real surface. Where its floor runs over or under other ground, the body's
          height picks it: more than 4 m under a road's floor, you are not on it (`SIDE_PICK`).
        - Apart from the street, its walls hold you (flowing along them, as everywhere). Joined to
          the street, the street's left wall opens and the road's hold spans both.
        - The camera stays over its floor, and under the deep way's roof.
      - **Who takes them.** The autopilot takes the side roads it comes to on its own coin (`side` in
        `PathPick`, like its fork and balcony picks). Of the rivals, Lime knows them.
      - **Dressing:** in the design space as Chinatown's 'Side roads', worn by default (`DRESS`).
        - The surfaces, walls, roof, arches and water are drawn with the road
          (components/drive/track-view.ts).
        - The towers, the bridges, the columns and the alley's far row stand with the street's
          pieces (lib/art/night-course.ts `sideRoadPieces`). The left row of shophouses parts where a
          road comes through it (`roadThrough`).
- [x] **The lake behind the start** (2026-11-25: "AND WHEN U 180 ON THE START OF CHINATOWN U GO INTO
      THE LAKE AND HAVE WATER RIPPLES AND RAIN. AND DRIVE THROUGH IT AND HAVE PORTALS OF LIGHT ON THE
      LAKE AND A WHOLE WATER CITY RACING TRACK UNLOCKS", "BUT IT IS ALL THE SAME WORLD. SO WE BUILD IT
      AS RACETRACKS THAT KEEP ON EXPANDING… THE MORE U KNOW THE MORE U DISCOVER. AND ADD A KRAKEN IN
      THE LAKE. AND SHARKS JUMPING INTO THE AIR AND BACK DOWN"). `lib/art/chinatown-lake.ts` (pure,
      tested), `components/drive/lake-view.ts`; the physics through `TrackDef.behind`.
      - **Finding it.** Nothing points to it. On the grid, turn round and drive back past the start:
        the street runs on straight behind it (`s < 0`), at its width, between low walls with a thin
        teal line along their tops, and dips down a dark slipway (`SLIP`: level for 30 m, then down
        12.4 m over 250 m, eased at both ends, never steeper than 10 %) onto the water.
      - **The lake** (`LAKE`): level with the lake cities' water (12.4 m under the street's datum),
        2.4 km long past the slipway's foot and 1.64 km across, the quay across the foot with gold
        lamps, dim gold buoys along its far edges, which hold you (flowed along, like walls).
        - On the water a skim: 80% of the grip (`WATER.GRIP`, `Ground.grip`) and a little drag,
          but the turn 1.8 times quicker and sharper (`WATER.TURN`, `Ground.turn`: steering, yaw
          and the carve alike; 2026-11-30: "make ship turn faster when on the water lake"). No
          road holds you.
        - Spray streams off the car (more with speed); a ring spreads behind you every 5 m
          (`RIPPLE`); the rain falls round the camera and dimples the water; the storm's light is
          darker and its fog closes in teal as you go down the slipway (`storm`).
        - The water is one shader (`WATER_FRAGMENT`): slow swell, the rings, the rain's dimples, the
          storm's sky by fresnel, the portals' light pooled round their feet and streaked toward
          you, and Water City's towers mirrored under it, showing through.
        - On the far shore Water City stands lit in teal, deep blue, aqua and gold (`WATER_TONES`,
          the lake city's skyline with its own lights), mirrored in the lake.
      - **The portals of light** (`PORTALS`): seven rings of light 7.5 m round standing on the water
        in a long S, 300 m apart, out toward Water City. Through one (anywhere across its width,
        skimming its foot counts) it turns from cyan to gold and gives the boost rings' surge. Light
        all seven in one visit and **the city across the water is found**: its name comes up
        quietly (Nova City · 新城 · the far gate is open, the ZoneTitle card), remembered on this
        device (`drive.found`, `lib/art/drive-unlocks.ts`). Found again later, nothing more is said.
      - **The far gate** (`FAR_GATE`, 2026-12-17: "it was supposed to be connected to Chinatown on
        the other side of the water"): a great gate standing on the water 140 m before the lake's
        far edge, under the city on the far shore, 80 m wide and 34 m tall. Dark until the city is
        found (this visit, or before on this device); then it burns gold. Drive through it, out
        toward the city, and you cross into **Nova City** (docs/specs/drive-nova-city.md), on its
        crossing with Chinatown behind you across the water. Shut, you pass under it and nothing
        happens.
      - **The sharks** (`SHARKS`): two by each portal, each breaching every 6 to 10 s: out of the
        water nose up, an 18 m leap 7 m high over 1.5 s, back in nose down, a splash and a ring
        each time it breaks the water.
      - **The kraken** (`KRAKEN`, `TENTACLES`): it sleeps under the S past the third and the fifth
        portals. Within 330 m it wakes: seven tentacles rise over 2.6 s, two of them arching over
        your way from either side, their tips meeting 30 m up; the others curl and sway. Every
        4.2 s one lifts high and slams down where you were 0.9 s before (`SLAM_LAG`): a burst of
        spray and a ring; within 9 m of it you are nudged away (up to 9 m/s), harmless. 520 m past
        it, it sinks again. Faint aqua lights run down each tentacle.
      - **Back.** Drive up the slipway the street's way and you are on Chinatown Run at its start;
        the portals go dark and the kraken sleeps for your next visit. The rivals and the autopilot
        never turn round.
      - Not built yet: rain on the street itself; the portals as a timed run.
- [x] **Smooth banked edges** (2026-11-25, after the side roads: "the street's banked edge has a
      sharp kink on the tilt stretches … a car crossing there (and at the alley's ends) gets
      jolted"). The bank clipped at its most (0.3 rad) mid-bend, so off the centre line the road's
      slope broke: at 288 km/h a car 8 m out felt 26 G for an instant on the sweepers and in the
      furnace. Now (`TrackDef.smooth`, Chinatown only):
      - the bank saturates smoothly toward its most (`softBankFor`, within 0.1 % of the old bank
        up to half the most), and the tilt eases in on a smootherstep, so at 288 km/h no line across
        the road through the tilt stretches asks more than 1.5 G;
      - past the right edge (and the left where no side road runs) the ground carries on from the
        road's slope and eases into its own over 8 m (`EDGE_EASE`): no ridge or trough along it;
      - the left lip fades in and out where the alley, the high road, the deep way and the balcony
        road join the street (`SideRoad.join`, `Balcony.join`), never a step; the autopilot aims
        for a side road's far side while it is still joined, so it is well on before it parts.
- [x] **Longer, and a tall street canyon with many more publicity panels** (2026-11-24: "chinatown
      make it longer and really think how all the elements form the chinatown in the 3d city.
      check how streets look and check it to make a taller chinatown streets with more of those
      chinese publicity panels"). `lib/art/chinatown-street.ts` (pure, tested),
      `components/drive/chinatown-signs.ts`, the shophouses in `components/drive/track-view.ts`.
      - **From the City's Chinatown** (`lib/city-game.ts` tieredTower, towerSigns and the tower
        heights, `lib/city-chinatown-open.ts`, `lib/city-signs.ts`): towers storey on storey, a
        flared gold eave with swept-up corners on every other storey over a red fascia, a balcony
        rail and a lantern at the corners on those storeys, a pagoda crown of three roofs (five and
        a spire on the tall towers); one height band with a tall tiered tower about one in six;
        tall blade signs of one to four characters (ラーメン, 茶, 龍, 酒, 夢 …) standing out from
        both street walls at several levels, facing down the street, staggered so two never face
        each other; name boards high on the tall towers; strings of lights across the streets at a
        few heights; windows as grains of light; red, gold and lantern red with a little jade, all
        steady. And its lesson from 2026-11-14 ("too overloaded"): openings and air, so nothing
        crosses the road but light.
      - **Longer**: lanes 1,100 m (were 600) opening onto avenues for 900 m (were 600); the bends
        about 1.6 times as long (periods 3,100 and 1,500 m, were 1,900 and 900; the tightest about
        320 m across). Undertown first came after 1.3 km of street, then every 3.6 km (was 700 m,
        then every 2.4 km); since the 22 km lap (above) twice a lap, at 4.0 and 14.3 km.
      - **Taller**: shophouse towers shoulder to shoulder 2.5 m back from the lane's edge, six to
        eleven storeys (3.4 m each) along a slow swell of the roofline, so the cornices recede as
        one line; about one in six a tall tiered tower of 13 to 17 storeys with a spire. Two storeys
        more on the avenues, set further back. Where Undertown hangs over the street they stay at
        five storeys and a single roof (under 21 m), clear of its hanging houses.
      - **Panels**: blade signs at three levels up each tower (five on the tall ones, the higher
        ones bigger), lettered on both faces so they read the right way coming and going, each
        with a neon edge in its ink; horizontal boards flat on two faces in three, between the
        blades, on storeys without a balcony (中華街, 福星樓, 金龍, 夜市, 茶樓, 龍門, CITY OF DREAMS
        …); a name board on the roof of each tall tower, facing you as you come. Eight tones: gold
        on lacquer, lantern orange, dark red on gold, pale gold, warm white on red, amber, and a
        jade and a pink neon for a little neon. Glow steady, nothing flashes. No blade in a gate's
        beams.
      - Lit windows as points of light up every street face (about a third lit: warm, red, pale
        gold, a few jade). High strings of light across at 18 and 26 m every 90 m where both towers
        stand taller; none under Undertown.
      - Performance: every sign of a chunk is one mesh on one shared atlas (64 cells, lettered once
        on a 2048 canvas), the windows one cloud of points a chunk, built per 120 m chunk as the
        rest; decoration above the wet road's mirror cap has no mirrored copy.
      - Design's own tall signs are no longer worn on Chinatown Run (the street carries its own);
        still there to pick. Design's boards now read the right way round on both sides of the
        road (they were mirrored on the right-hand side and on the gates' plaques).
- [x] **More banking in the bends** (2026-11-24: "a bit more tilt on the chinatown track for basic
      moments"). The ordinary bends bank half as steep again: design speed 55 m/s (was 45), so a
      gentle bend's bank has 1.5 times the tangent, up to 0.3 rad (about 17°; the other street roads
      keep 0.2). The grid stays level: the bank is 0 to 120 m and eases in by 320 m
      (`CHINA_BANK`, `CHINA_LEVEL` in lib/art/track.ts; `TrackDef.level`). Steeper still on the
      lap's tilt stretches (above): `chinaBank`.
- [x] **Two paths at Undertown: the underpass** (2026-11-24, first "give option to keep going
      normal instead of doing the tilt … so there are 2 paths" (Main Street, level beside the
      flip), then "loop that goes to undertown add option to go to the right and take another road
      that doesn't go to undertown … but below the road of the main chinatown. so it is yet another
      plot twist", then "a big ass second track on the right with more emptiness around it").
      `lib/art/chinatown-paths.ts` (pure, tested); the two levels in `lib/art/track.ts`.
      - The way: bear right at the fork (1,000 m before the flip) and a second track 28 m wide
        (`LOWER.LANE` 14, nearly an avenue's width) peels off the road's right edge, out to 44 m
        right of its centre over 300 m, level until the median has formed. Then it dives 12 m
        under the street over 340 m (eased at both ends: at most 8% and gentle enough over its
        brow at full boost that nobody is thrown), swings in under the road over 260 m (its centre
        6 m right of the road's, most of its width under the road's footprint, its left kerb short
        of the road's left edge) and runs beneath the street from 220 m before the flip to 580 m
        into Undertown. Then it swings back out right, climbs out over 340 m (done before the
        median ends) and merges back 1,400 m after the flip began. In metres from the flip:
        peel -1,000 to -700, dive -790 to -450, in -480 to -220, back 580 to 840, climb 800 to
        1,140, merge 1,100 to 1,400 (`LOWER`, `underpass`, `underpassDepth`).
      - The plot twist: under the road the street is a deck over you (dark underside, lacquer
        columns along its far side, lanterns hung from it); then the flip lifts the roof off over
        your head and the void opens to the sky, the ribbon rolling over high above with the
        racers on it upside down (48 m over the floor), and comes back down beside you on the
        right as you swing out and climb.
      - Emptiness around it: once it is down, everything right of the street falls away with it
        into an open plain (the void, `voidLeft`, `overVoid`): the track between gold kerbs, a quay
        30 m past its far kerb, then the lake (below). No shophouses right of the street over the
        void; where it is shallow they stand back past its far edge plus 2.5 m, and up to 36 m more
        as it goes down (`LOWER.OPEN`). The street runs along the plain's edge on a lacquered
        retaining wall, a rail along its right edge lit violet.
      - Two surfaces over the same ground, the street on top and the floor below, told apart by
        the body's height as the balcony road's deck is: below while nearer the floor than the
        street (`belowStreet`; the physics' `World.ground` takes the body's height). Down there
        the track alone holds you, walled at its kerbs; up on the street the road holds you and
        the rail stops you at its edge over the void (`LOWER_RAIL`). The floor is flat across,
        level with the road's right edge at street level and sinking to 12 m under the street's
        datum, so it never rides the street's crests and dips (`lowerFloor`). The deck is 1.6 m
        thick; the roof is open once the road has rolled 0.02 rad (`lowerCeiling`, `lowerOpen`).
      - Down there you are drawn flat, never rolled with the road over your head (rivals too),
        and the chase camera stays over the floor and under the deck where it roofs the track.
        No UNDERTOWN title, no boost (that is the flip's).
      - Before the dive the two are walled apart by the median (`TrackDef.median`, `pathMedian`);
        before they part the road's edge has no lip on that side, so you cross onto the lane
        smoothly. On the ribbon, Undertown keeps its barriers.
      - Read at a glance: a gantry over the road 60 m before the fork's nose with **下町 UNDERTOWN ↶**
        (pink neon) over the road ahead and **地下街 UNDERPASS ↘** (gold on lacquer) over the lane;
        chevrons of light in the road before it, violet straight ahead, gold bearing right; the
        median's kerbs lit violet and gold. Down in the void: gold kerb lines, red lanterns on
        posts along the far kerb, lettered panels **地下街 · 灯 · UNDERPASS** along the retaining
        wall. The signs are four reserved cells of the street's sign atlas.
      - No span with posts (gates, temple gates) crosses the road where the void is down; strings
        of lanterns still do. Design's dressing, the gates and the stage passages keep out of the
        fork.
      - Rivals on the right of the grid bear right, the others go under; the autopilot takes one
        way or the other at each fork, the same all along it.
- [x] **The lake city** (2026-11-24: "THAT DISTANT LAKE AND REFLECTION AWESOME FOR THE DOUBLE SIDE
      STUFF. THAT'S WHERE U BUILD THE BIG CITY IN THE DISTANCE"). `lib/art/lake-city.ts` (layout,
      pure, tested), `components/drive/lake-city-view.ts`.
      - The "lake" was the night worlds' wet backdrop plain lying in the distance; around each
        Undertown it is now real water at the void's level (12.4 m under the street's datum),
        past the underpass's quay out to 240 m right of the road, and a broad sheet from 150 m to
        840 m out, 1,700 m along.
      - On its far shore, 620 to 840 m out, a big city: 72 lit towers, 45 to 240 m tall, tallest in
        the middle, crowns and spires of light on the tallest, windows in gold, lantern red, jade
        and violet; every tower and its lights mirrored under the water, dimmer, showing through
        it. Laid out in the road's frame at one point (490 m into the run), so the far shore never
        folds round the road's bends. Built while you are within 2.3 km of it.
      - On top you look out over the plain and the lake to the city; flipped under in Undertown it
        hangs over your head, city and reflection changing places.
      - The lake arcade (below) looks out over the same lake on the left, to a city of its own.
- [x] **The city across the water comes back to life** (2026-12-13: "that futuristic abandoned
      city … some parts of it light up, some parts are abandoned with like grass … growing over
      destroyed buildings … rusty … moss over bricks … with tiny lights, suddenly like life comes
      into the city"; "a game of shadows and light … something absolutely beautiful with few
      things"). The lake city's skyline, read left to right along its shore, runs from ruin to
      life (`LakeTower.life`, `lifeAt` in `lib/art/lake-city.ts`):
      - **Ruin** (the first third): dark rust faces with moss creeping up from the water, one
        window in twelve still lit, a cold dim light; most towers broken off, their tops stepped
        and jagged, no crowns.
      - **Waking** (the middle): rust and moss at the foot, the upper floors lit again, about half
        the windows.
      - **Alive** (the last third): the warm city as before, most windows lit, crowns on the tall,
        and on a few of the tallest a searchlight leaning up into the haze, so you see the light
        through the fog.
      - The borders between them are ragged (a tower can wake early or stay dark late), and the
        whole skyline is mirrored in the water as before. Monochrome dark with a few strong lights:
        the look is the light, not the detail.
      - **The works on the water** (2026-12-13: "industrial with those cool pipes coming up and
        tubes … half abandoned … one part that's still factories … over the water", "smoke
        coming up some of the chimneys"; `WORKS`, `lakeWorks`, `lakePipes`): nine factories on
        piles in the lake, 470 to 570 m out, in front of the skyline along its ruined and waking
        stretch, each a hall on a deck with one to three chimneys, joined to the next by one or
        two rusted pipes. Toward the ruins they are dead (rust, weed on the piles, dark); toward
        the living city they still work: a lit band of windows, a red lamp on each chimney's lip,
        and smoke rising and drifting along the shore, lit warm from below. Mirrored in the water.
      - **Fire, wheels and plasma** (2026-12-13: "fire will be an element of that city … big
        wheels … industrial things that are moving or pumping … an electric factory where you see
        the electricity or the plasma"; `LakeWorks.kind`): every other working factory burns a
        flare of fire on its tallest chimney; the one nearest the living city is the electric
        works, two pylons on its roof with plasma arcing between their tips in a cold blue-violet
        halo; the dead ones keep great winding wheels on A-frames over their road-side ends. All
        still for now; the wheels turning, the flares and arcs flickering come with the track.
      - **The Nova core** (2026-12-13: "at the core of the city is this Nova core … hot, warm,
        like pulsing … it feels like life … the heart of the city … it wasn't abandoned at all …
        the city itself is actually alive"; `NOVA`, `novaGlow`, `novaThreads`, `pulseNova`): a
        glowing heart hanging among the tallest towers in the middle of the skyline, 165 m over
        the water. A white-gold heart in a ball of fire in a wide halo in the haze, seen round
        from every side, two tilted rings of light round it, and threads of light down to the
        crowns of up to eight living towers, as if it were what woke them. It beats: a slow
        double thump every 2.6 s, swelling white-gold on the beat and sinking to deep red-orange
        between, never off. Every city's core beats together; mirrored in the lake.
- [ ] **Next: race through it.** The city across the water as its own track, reached from the menu
      and joined to Chinatown over the water: raised highways curving and banking hard between
      the towers, smoky and polluted stretches to drive through, side passages and tunnels,
      things that explode and parts of the track that change; the wheels turning, pumps working,
      flares and plasma flickering. A subtle touch of retro-futurist wasteland (Fallout) in the
      dead works: rust, round atomic-age shapes, faded signs.
- [x] **The neon tunnels** (2026-11-30: "neon tunnels from inspis i downloaded": a ribbed tube of
      magenta rings with blue light down its floor). `LAP_NEON_TUNNELS`, `NEON_TUNNEL` in
      `lib/art/chinatown-lap.ts`; drawn as Design: Chinatown · Neon tunnels, worn by default.
      - Two a lap: 0.6 – 0.95 km in the opening lanes, 21.42 – 21.86 km on the way home.
      - Magenta arches every 5 m springing 1.2 m past both edges, every third brighter with a
        violet ring inside it; pink rails low along both walls, a violet spine along the crown, a
        blue line down the middle of the road with a pool of blue light every 15 m.
      - Nothing hangs across the road through them (no gates, temple gates or strings of light).
- [x] **The far cities glow warm** (2026-11-30: "make that city in distance above water warm and
      glowing not grey buildings"). `components/drive/lake-city-view.ts`, for every lake city (past
      Undertown, the arcades, the overlooks) and Water City on the lake.
      - The towers' faces are warm amber, lit from the water and the streets at their foot and
        darkening toward their tops, never grey; drawn unfogged, so far off they still glow.
      - Their lights are all warm (gold, amber, lantern red, rose; Water City keeps one aqua), and
        78% of the windows are lit, brighter than before.
      - A warm haze of the city's light rises 320 m over each skyline (additive, two layers) and
        lies mirrored in the lake under it.
- [x] **The rain** (2026-11-30: "make rain more esthetic. in chinatown"). `lib/art/neon-rain.ts`
      (pure, tested), `components/drive/neon-rain-view.ts`.
      - It falls in the world round the camera now (4,200 drops in a 64 m box, 30 m high), not
        only as the oncoming motes (those stay at a third, a hint of speed).
      - Each drop slants a little in the wind and is streaked by how fast it passes you: short
        when still, long lines rushing by flat out (never past 5 m); bright at its head, fading to
        nothing along its tail.
      - Most are silver; 12% neon pink, 11% cyan, 9% lantern gold, as if catching the signs.
      - Splashes flick up off the road ahead of you and are gone in a fifth of a second.
      - A steady rain always on Chinatown Run, heavier in the Rain weather and out on the lake's
        storm (it replaces the lake's own grey lines); none under a roof (Undertown, the deep way).
- [x] **The lake arcade** (2026-11-24: "also in main china road add a whole part left that is
      below the buildings in a whole area with a wider view to the left").
      `lib/art/chinatown-vista.ts` (pure, tested).
      - Once after each Undertown, 600 m long, 60 m after its underpass has merged back (1,460 m
        after the flip begins; laid by the lap, so always, clear of the balcony roads:
        `vistasBetween`, `vistaAt`, `vistaLocal`).
      - The shophouses on the left stand up on a deck over the road's left edge: its underside
        9.5 m over the street, from 4 m inside the road's edge to 15 m past it, on red columns in
        two rows (1.6 and 14 m past the edge, every 9 m) receding down the arcade, lanterns hung
        from its underside between them, a gold line along its front edge, its faces lacquer red.
        On it, a row of 3 to 6 storey shophouses, their faces just over the road (no reflection in
        the wet road under them).
      - Past the columns the street's wall is gone: a paved terrace to a balustrade 18 m past the
        road's edge (lit red along its rail, gold lights on it), then the drop and the lake, the
        water out to 240 m and, on its far shore, the arcade's own city (a second skyline, seeded
        apart, mirrored in the water; `components/drive/lake-city-view.ts` on the left). Nothing
        stands on the terrace: the view stays open, perspective down the columns and out.
      - The right side stays the canyon. The road is unchanged: its own wall holds you at the
        columns' line; nothing stands on it. No gate, temple gate or high string of light through
        the deck; low lantern strings still cross under it.
      - Signed: **望湖廊 LAKE ARCADE** hung under the deck's mouth (a fifth reserved sign cell).
- [x] **The balcony road** (2026-11-24: "on the small jumps allow ability to jump go higher up left
      and ride a second slope on the left. that is above the normal slope. like a side track above
      the first floor of the buildings"). `lib/art/chinatown-paths.ts`.
      - At its kicker crests, twice a lap (7.5 and 17.5 km, mid-avenue, on a straight so its deck is
        level, `LAP_BALCONY`; were the street's crests every 2 km clear of Undertown), well clear of
        Undertown. A kicker on the left of the road (8 m of it, its inner
        side easing in over 3 m) rises 2 m over the last 36 m up to the crest's top and ends in a
        lip; the road's edge lip is off there, so you launch right to the edge.
      - Jump up-left off it onto a deck 9 m wide one storey up (6 m over the road's left edge as
        the bank carries it), its inner edge 0.5 m past the road's, running 240 m along the
        shophouse fronts, then a 100 m ramp down to the street and 120 m sliding back onto the
        road's left lane.
      - Ground you land and drive on (`TrackDef.balcony`, `onBalcony`): level across, its own road
        hold, an outer rail; its inner edge is open (you can drop back to the road). Coming over
        its inner edge you land on it if you are no more than 1.5 m under its top; lower, its edge
        stops you, and you are simply on the road below. The kicker is `TrackDef.kick`.
      - Lit: a gantry 140 m before the crest with **露台 BALCONY ↖** in jade over the left of the
        road, jade lights along the kicker's lip and its inner side, lanterns along the deck's rail
        and gold along its open edge, red columns under it, its faces lacquer red, its top the
        road's own colour. The shophouses on the left stand back behind its rail; no span crosses
        the road along it.
      - The rival furthest left on the grid goes for it; the autopilot takes it at about half the
        crests.
- [ ] Push and crash against the shophouse walls.
- [ ] More side roads, some of them above (2026-11-30: "side tracks more … more jumps side tracks
      above as well"): high roads over the street with gaps to jump, on the left where the lap
      leaves room (the furnace, 17.95 – 20.25 km) and, once side roads can run on the right, there.
- [ ] More jumps on the street: kicker crests on the gentle bends and straights, clear of every
      other level.
- [ ] The lake (2026-11-30): its fires become floating red lanterns; jumps and ramps on the water;
      a spaceship hovering over the water that you can jump over.
- [ ] **The Fire Circuit**, a track of its own (2026-11-30: "do a whole fire circuit. with red
      chinese lanterns flying. warm fires. fireworks. jumps between flaming towers or over flaming
      pyres. golden light ships etc... barques. steamships and others").
- [ ] Bridges built into the buildings and over the road, not floating.
- [x] **Undertown** (2026-11-23: "make racetrack two sided and at the edge there is a cool twist
      edge that makes it flip and u race the other way from under … mirrored … a different decor
      … called the undertown with undertown letters when u ride there"). `lib/art/undertown.ts`.
      - Twice a lap, at 4.0 and 14.3 km (`LAP_UNDER`, `underStart`; every 3,600 m from 1,300 m
        until the 22 km lap, every 2,400 m from 700 m before that), the road's left edge curls up
        and over: over 180 m it rolls half
        a turn about an axis 18 m above it, and you drive its underside upside down, mirrored
        (your left on the road's right), 36 m over the street, the shophouses hanging over your
        head. 620 m later it rolls on the same way, another 180 m, and you are back on top.
      - Built on the twist: the physics drives a flat road, and the road, the racers and the camera
        are drawn turned (`twistPose`, with the new `axis` and `under` on `TrackDef`). Gravity
        always holds you to the road.
      - Unlike a twist it keeps its barriers. They close in to the ribbon's edge (0.4 m past it),
        easing over 40 m, so nobody falls off and nobody is drawn hanging in the air. No straight
        road through its hollow: on the road you go under (since 2026-11-24 the underpass is the
        way past it, below). The boost out of a twist still comes at its end.
      - Where it flips, nothing crosses the road and nothing stands inside the sweep (the flip
        reaches out to the axis' height either side). Upside down, the street below keeps all its
        pieces.
      - The underside is darker: plum asphalt, crimson edges. Spray and sparks are not drawn while
        you are rolled over (they would show on the ground below).
      - Its own decor (the design cell **Chinatown · Undertown**, worn always on Chinatown Run):
        violet and crimson lights along the ribbon's edges that roll with it, strings of light
        across the road with their lanterns rising instead of hanging, shophouses with turned-up
        roofs in deep red and plum, signs (下町, UNDERTOWN, 夜, 影, 月, 逆), and a gate saying
        UNDERTOWN 30 m into the underside. Built in the road's frame: to the world it hangs under
        the road roofs down; to you, upside down, it stands the right way up.
      - Past halfway over, **UNDERTOWN** comes up on screen in big spaced letters (下町 · the other
        side of the road under it), holds, and fades over 4.6 s. Once each time you go under.
      - Not built: you keep driving the same way along the road, not back the other way. A road
        that runs back the other way under itself and then comes up on top again would meet the
        stretch you just drove (topologically it closes into a band), so it needs a second deck,
        a separate road. That is a bigger change to the track format.

## 6. Neon District (`neon`)

The City of Dreams in neon, mood rings.
- [x] **Less green** (2026-11-30: "there is too much green in neon"): the district's cyan is an
      electric blue (`NEON_DISTRICT`), and so are the road's edge lines.
- [x] **Six ring moods** (`MOODS`, `MOOD_ORDER` in lib/art/night-course.ts), in turn:
      - Gold; Fire (yellow to red).
      - Neon: pink, warm fire and a touch of purple, no blue or green (2026-11-30: "not pink and
        green but pink and warm fire like colours so it has something cool and a touch of purple").
      - Vintage (2026-11-30: "rings that do black and white with warm sepia with more darker screen
        contour like old photographs"): the lights go sepia and the picture to old film, its edges
        dark and rounded, darker than Mars's photograph (`VINTAGE_MOOD`), until a ring of
        another mood.
      - Toxic: the city pure green and yellow; Inferno: pure red, and flames standing up all along
        both edges while it holds (2026-11-30: "one … pure green and yellow. and one … pure red.
        with even more fire everywhere").
- [x] **More banking in the bends** (2026-11-30: "and more tilt on the turns"): up to 0.3 rad
      (as Chinatown), its design speed 66 m/s.
- [x] **Fire crosses** (2026-11-30: "rows where fire flames and explodes and crosses in X over you
      like a tunnel of shooting fire above you as you move forward"; Design: Neon · Fire crosses,
      worn by default; `NEON_FIREX` in components/drive/design-space.ts): twice in every 3.6 km
      (0.37 – 0.65 and 2.16 – 2.5 km), a pair of burners every 12 m down both edges shooting fire up
      and across so the jets cross in an X over you, fired as you come within 45 m; a blast beside
      the road every 60 m; the deeper into a row, the bigger, thicker and longer the fire.
- [x] **The glass tunnel** (2026-11-30, from the reference image: "long tunnel really cool like
      inside this glass feeling"; Design: Neon · Glass tunnel, worn by default; `NEON_TUBE`):
      800 m (1.32 – 2.12 km of every 3.6 km). A tube over the road from just past one edge to the
      other: a faint violet sheen of glass, violet seams along it, pink rings every 6 m (every
      fourth a double magenta), long pink streaks of reflected light sliding along the panes, a blue
      line and pools of light down the floor.
- [x] **Signs stand upright** (2026-11-30: "tilt of the hotel panels is strange … it seems to fall
      in diagonal"): a sign's two edges rise from the higher of the ground under them, so one beside
      a curled wall or a bank never leans (on a twist it still turns with the road).
- [x] **The high line** (2026-11-30: "after big jump u have to try to reach for a second higher
      track that has more jumps and u try to align all the jumps to keep on playing on that higher
      track. make wide at first then a bit thinner with more technique like having to jump from one
      side to the other of the main road below … and that higher road also goes higher";
      `DECKS` in lib/art/neon-roads.ts). Off the big jump, five open decks hang over the road
      itself: left, right, left, right, then the middle, 18 m wide narrowing to 8, their floors
      climbing from 11 to 30 m over the road's datum. Each climbs along its length to a kicker (3 m
      over its last 35 m); the next starts just under that lip across a 55 – 65 m gap, 11 – 14 m to
      the other side. No walls (`SideRoad.open`): miss one and you drop to the road below. The last
      holds 30 m up, then comes down to 4 m over the road and ends. Pink lights down every deck's
      edges, gold chevrons up each kicker, and under each gap a blast on the road below as you fly
      over (Design: Neon · Under-city and high line).
      - Physics: an open deck may hang over the road; a body is on it only near its floor (never
        one on the road under it), its hold reaching 12 m past its edges so you can ride off them.
- [x] **The under-city** (地下; 2026-11-30: "a tunnel that is below the main track like an
      alternate path. long"; `NEON_UNDER`): off the left lane at 1.15 km of every 3.6 km, through
      an arch and down to 12 m under the city, 1.5 km in all, 700 m of it roofed, and back onto the
      left lane. Violet-black walls, pink kerb lines, a ring of neon over its roof every 8 m (every
      third violet) and a blue line down its floor.
- [x] **The gauntlet** (2026-12-03: "skillful driving … exploding when u hit obstacle"): pylons on the
      main road beside the under-city, a slalom, staggered rows and the inside of the left bend,
      every 3.6 km; head-on at speed they blow you up, close they surge you. Placed to pass the
      fairness checks (seen 2 s ahead over the crests, a lane always open). Details in
      docs/specs/drive-game.md, "Skill and crashes".
- [ ] More technique on the high line: decks that cross over the road from one side to the other,
      and a second line further on.
- [ ] Pump-track flow (2026-11-30: "more flow in the ups and downs and jumps so they are more like
      a bit of a pump track"): rhythm sections of rollers to pump through.
- [ ] A wide side road in a big S: right, under the main road, left and up with deep tilts, one more
      turn back left rising to a mega jump to the far right over set pieces, fire exploding below
      you; blending with the higher roads; fire effects on the tilts as you turn.
- [ ] Elements that flash on as you come (2026-11-30): some pieces, the publicity panels first,
      light up block by block just ahead of you, as the world does going backwards.
- [ ] Bridges built into the towers and the road.
- [ ] Push and crash: shove rivals into the barriers; they burst in neon.

## 7. Sky Canyon (`sky`)

An endless canyon on three heights, lap doors.
- [ ] The lap door as the race's start line (the grid in front of it).
- [ ] Waterfalls down the walls between the light bands.

## 8. Mars (`mars`)

The salt flat on Mars.
- [x] Quicker, sharper turns and far more lean (2026-11-21).
- [ ] Dust devils in rust, a dust storm weather.
- [ ] A rover track and a lander as landmarks.

## 9. Golden Track (`gold`)

A road of gold dots under Saturn.
- [x] Dark sky in every weather; a real night sky and Saturn; hulls keep their colour at night
      (2026-11-21).
- [x] Steeper banking: up to 0.62 rad (≈ 36°; 0.34, then 0.46), design speed 85 m/s, so the
      tightest bends tilt most and gentle ones less (2026-11-22: "even more tilt to the roads on the
      turns", "some turns with even more tilt").
- [x] A level start: the first 140 m run straight and unbanked (a `straight` feature), so the grid,
      the gantry and the stage fire stand level and symmetric; the grid holds still until GO.
- [x] A smooth floor: the road is lit with the surface's own normals, not flat facets, and its grain
      is light, so it never breaks into shades of black (2026-11-22: "the track floor is not smooth
      some parts seem divided like shades of black").
- [x] Calm arches: the streams' head softer over a brighter rest, a 30 m tail, and the light sweeps
      over each arch foot to foot instead of lighting it all at once (2026-11-22: the light
      semicircles "flash too much. stressful").
- [ ] G-force bends: on some turns the outer edge curves up into a steep banked wall you can carry
      speed high along, still part of the track.
- [x] The long jump over the void (2026-11-22): at 1.9 km of every 6 km lap the road runs dead
      straight for 200 m, rises on a 140 m kicker 12 m high, and is gone for 140 m, road and
      ground both, down to nothing; the far side lands 8 m lower. Flat out you clear it with about
      2 s in the air; too slow and the void takes you, and you are put back 450 m before the gap
      rolling at 45 m/s, enough to make it with the throttle down. Rivals lost to it reappear just
      past it. The lips drop away as dark cliff faces; no lines or dots are drawn over the gap.
      Data: a `jump` feature in tracks/gold.json (`at`, `length`, `every`), limit 160 m.
- [x] Rings of fire on the arches (2026-11-22: "the flames need to be on those arches and be made
      of real big fire shots … big ass rings of shooting fires"; "shorter but more intense …
      different ones have different dynamics and aesthetics"): four short tunnels a lap, each a
      golden arch every 20 m carrying 11 burners round its curve. Each idles low and roars out as
      you reach it (from 90 m ahead, dying 30 m past). Styles (`fire.style`):
      - roar (0.8 km): great orange tongues out from the arch, billowing and lifting.
      - crown (3.5 km): white-hot jets in toward the middle, a ring closing round you.
      - wave (5.15 km): deep red fire swelling round the arch, foot to foot, slowly.
      - blue (9.3 km): long thin lances of blue gas.
      Nothing strobes. Data: a `fire` feature (`at`, `length`, `every`, `style`).
- [x] The twist (2026-11-22: "a side looping, as if the road did a full twist while still going
      straight"): at 2.7 km of every lap, 320 m long on a straight, the road rolls a full turn about
      an axis one half-width above it, easing in and out; at the top you ride upside down with the
      city of gold overhead, the edge lights tracing two golden helices. The physics drives a flat
      road; the road, the racers and the camera (its up turning with the road) are drawn through
      `twistPose` (lib/art/track.ts). Data: a `twist` feature (`at`, `length`, `every`).
- [x] The big twist (2026-11-22: "another one even bigger where your driving choice impacts the
      power of your speed, in the opposite sense"): at 4.1 km, 560 m, rolling the other way. Your
      line changes your speed: the right side runs downhill (up to a 0.14 slope, faster), the left
      uphill (`twist.dir`, `twist.surge`).
- [x] The choice at every twist (2026-11-22: "a choice to pass straight … but if you do the
      loopings you get a boost after it"): a straight lane 18 m wide peels off the right edge 420 m
      before each twist, runs 46 m out from the centre beside it (clear of the ribbon), and rejoins
      420 m after. Ride the twist on its ribbon from start to end and you get a boost out of it; the
      lane gets none (`twist.bypass`).
- [x] No rails on a twist (2026-11-22: "loopings without rail so if you exit out you fly into the
      void and dive into the stars below and accelerate and explode, and it says U FUCKED UP! race
      over"): once a twist has turned past 0.15 rad its barriers are gone and the road's hold lets
      you go. Ride off the ribbon (not onto the lane) and you are thrown out from its axis, diving
      ever faster into the stars (26 m/s²). You explode at 2.4 s; at 3.4 s the race is over: "U
      fucked up!", Race again or Tracks (lib/art/wreck.ts).
- [x] Curled walls past the edge (2026-11-22: "the top side of tilted roads on turns need to curve
      up higher … so you can drive up those tilts to boost back down"; "after the golden lines on
      the sides, so it feels like you are going off track and get back into it"): past the golden
      lines on the high side of a banked bend, a quarter-pipe that grows with the bank (radius up
      to 14 m at full bank, `curl`). The barrier stands back past its top.
- [x] Surf instead of walls (2026-11-22: "on some of those turns the car moves on the sides above
      the racetrack and has this awesome surfy flight pattern where it tilts even more and almost
      flips before coming back down … use that so you fly out of the track but gravity keeps you
      coming back, instead of the big black unaesthetic walls").
      - **The kicker:** on the Golden Track (`"surf": 4`) the curled wall on a bend's high side is
        cut to a kicker 4 m above the edge. Past its lip there is no ground to catch you; it is
        drawn as the flat beyond.
      - **The pull:** fly off and gravity stops pointing down. It pulls you back toward the road
        (just inside the edge, a little over it), so you arc out, up and back onto the track.
        The body rolls into the pull, near upside down at the top of the arc.
      - **Physics:** a drop of more than 3 m in one step is now flight, never a snap to the
        ground. The secret deck keeps its tall wall: that is the way up.
      - **Code:** `surfPull`, `SURF` in `lib/art/track.ts`; `World.pull`, `DROP_AIR` in
        `lib/art/vehicle.ts`.
- [x] Straight through the loop (2026-11-22: "straight road option below and inside, straight
      through the loopings"): every twist now gives three ways through.
      - **The loop:** ride the ribbon, get the boost after.
      - **The side lane:** the straight bypass beside the loop.
      - **The straight road:** a centre strip marked in gold for 300 m before the twist, with
        chevrons pointing in. Be on it (within 4.5 m of the centre) as the twist begins and you
        go straight through. You run flat along the ground, inside the loop, while the ribbon
        rolls up and over you. A gold-edged lane 14 m wide is lit through the hollow. There is no
        void to fall into, and no boost.
      Rivals choose the same way. Pure rules live in `lib/art/wreck.ts` (`STRAIGHT`,
      `choosesStraight`, `twistEntry`).
- [x] The secret high road (2026-11-22: "some place where you shoot up on the turn tilts and
      another road option offers itself, like driving on top of grandstands, with fire on the
      sides … a secret road"): from 1.03 to 1.44 km, on the high (left) side of the long left-hand
      bend at full bank. Ride hard up the curled wall and it carries you over onto a flat deck
      20 m above the road, reaching 30 m past the edge. Its wall and top are ridden, never launched
      from. Up there:
      - burners on both sides every 12 m shoot fire straight up, roaring as you pass;
      - its edges are lit in gold, with rows of light down the stands that fall away outside it;
      - gold chevrons climb the wall just before it, so you know there is a way up.
      Where it ends you drop back down to the road. Data: a `deck` feature (`from`, `to`, `side`,
      `every`).
- [x] The blazing deck (2026-11-22: "the fire on turn edges is amazing, add that even stronger on
      another one of the edges"): a second deck on the left-hand bend at 10.9–11.3 km. Its
      burners stand every 6 m, two rows a side, and shoot a taller, thicker, hotter fire that never
      dies right down (`blaze: true`).
- [x] The superloop (2026-11-22: "make second one a normal looping not a sideways rotation";
      "1st is side loop, 2nd is superloop"):
      the second twist, at 4.1 km, is now a vertical loop. Over 560 m the road climbs a circle
      (radius length/7.5, about 150 m tall), runs back over itself upside down at the top, and
      comes down where the straight carries on. It swings aside one way going up and the other
      coming down, so the two never meet where they cross. You and the camera tip over end over
      end with it. There is no straight through its middle; the bypass on the right is the way
      round, and riding it to the end still gives the boost (`twist` with `loop: true`,
      `loopShape`).
      Strong red fire runs down both its sides ("add strong red fire on sides of the second loop"):
      burners on each edge every 8 m ride the loop round, shooting long thick red jets straight out
      sideways, roaring as you reach them.
- [x] The dive (2026-11-22: "after superloop make slope keep shooting downwards, so it enhances
      acceleration, then it comes back up and a jump"; "u can make tracks longer"): just past the
      superloop, at 4.72 km, the road runs straight down a 700 m slope, 50 m deep at its bottom
      (steepest about 11%), with the wave fire tunnel down in it. Gravity pulls you faster all the
      way down. It climbs half back up into the kicker of a jump at 5.56 km, holds that height
      through the landing, then eases back to the road's own height by about 6.9 km (`dive`:
      `at`, `length`, `depth`, `hold`). To make room the lap grew to 12 km, the crossover moved to
      7.1 km, and the blue fire tunnel to 11.6 km.
- [x] The crossover (2026-11-22: "the track passes over the track so you can see it from above, or
      jump above it"): the lap is now 12 km (it was 10 km until the dive, 2026-11-22). At 7.1 km
      (5.7 km before the dive) a figure of eight: the road climbs 18 m
      through a 270° left loop, crosses over the road it came in on, comes down through a 270°
      right loop and passes back under that bridge (`crossover`). The bridge (2026-11-22: "more
      aesthetic … a cool bridge … a feeling of grandiose"):
      - only its deck is drawn, on a dark 1.6 m slab;
      - its edges are lit, with three lines of light under the deck;
      - tall golden pillars of light stand every 48 m, clear of the road beneath.
      The city keeps off the road where it loops back.
- [x] The STAY WILD portal (2026-11-22: "a kind of portal dome arch with stay wild written on top
      in golden letters at the end of the track lap"): at the end of every 6 km lap a dome of gold
      light spans the road, 60 m deep, its ribs rising to a crown and falling away, the words
      STAY WILD in golden serif capitals standing over the way in.
- [ ] The gate: blue gas fires along both sides, a ring above drawing the gas up, pulsing harder
      as you come closer; it becomes the start/finish of a lap.
- [x] The golden track in space (2026-12-24: "work on the golden track and on those bubbles, domes
      around the golden track in architectures … towers … factories … they have to be like in space
      so we can see the space below and above"). It takes the place of the black ocean once planned.
      - **Space below:** no dark ground and no mirror under the track any more. The night carries on
        below the horizon with its own stars. Saturn is drawn exactly as before, and on the first
        lap nothing stands in front of it as seen from the grid.
      - **The road floats:** its floor ends just past the edge (at the lip of a banked bend's
        kicker, over a high deck, or at the lane beside a loop), and nothing is left under a loop
        or a jump. A copper keel hangs under it with a sand rail along each side. What you can
        drive on has not changed.
      - **Seven kinds of station**, in the space game's worn copper with round warm windows: a rock
        with a town of domes and glowing ore; glass and copper bubbles joined by tubes; a tower that
        points down as well as up; a factory on a raft with tanks slung under it; a slowly turning
        ring of domes; a great copper ring the road runs through; and an open dome of ribs, 260 m
        across, the road runs through. All but the tower carry one golden dome, in one single gold.
      - **Where:** about 45 a lap, over, under and beside the road, never in it nor in the air a
        racer flies through (58 m of clear air beside, 45 m over, 22 m under). One floats far below
        each long jump.
      - **The gold dots stay:** the edges, arches, rings, spheres and portal as they were. One dotted
        tower in three is left, none inside a station, and the constellations drift over and under
        the road instead of lying on the ground.
      - **On a phone:** each kind is built once and copied. Past 560 m a station is drawn in a
        simpler shape, past 2.6 km not at all.
      - **Code:** `lib/art/gold-space.ts` (what floats where, the floor's edge),
        `components/drive/gold-space-view.ts` (the stations and the keel), `deepSpace` in
        `lib/art/drive-shaders.ts`.
- [ ] The rings change with a colour mode: fire rings, or a few neon ones.
- [ ] The track draws itself ahead of you; the dots breathe slowly with the music.

## 10. The Symphony (`symphony`)

A road made of mathematics, gold over deep violet (2026-11-24: "use maths and math beauty to create
a unique symphony track"). The full brief and what is built: `docs/specs/symphony-track.md`; the
maths: `lib/art/symphony.ts`.
- [x] The world and the road that never repeats: heading and height as sums of sinusoids in
      irrational ratios (1, φ, √2, φ²; 1, √3, φ²), shaped over a 16 km lap like a piece of music,
      the bank following the curvature, straight and level over the grid (2026-11-25).
- [x] Catenary bridges on a viaduct: spans 233, 377, 610 m, towers span / φ³ tall, Fibonacci
      hangers quickening toward the towers.
- [x] Golden-ratio ring gates: three rings nested by φ turning at φ speeds; through one while its
      gaps line up, a surge.
- [x] Golden-angle sunflowers of pillars, a golden helix of lamps, Euclidean fire rows (5 in 8
      against 3 in 8 …), as the design space's Maths category.
- [x] Space ripples: rings spreading through space from far ahead and from each gate you pass,
      bending the deck, the gates, the vehicles, the camera, the sky and the light, never the
      physics (2026-11-25).
- [x] Rainbows: after a rain stretch on two laps in five, a bow at 42° round the point opposite
      the sun, sliding as you turn; now and then a reversed second bow at 51°.
- [ ] The torus knot and the golden spiral climb.
- [ ] The gyroid tunnel and the linked-ring tunnel.
- [ ] The way in from the Golden Track's STAY WILD portal.

## Design space (2026-11-23)

> "create a design space for the golden racetrack. where u can play with elements u would add.
> mainly graphical context background constructions bridges. types of roads and road design.
> bridges or stuff like that inspired by system of city. move up for variation move right for
> another category of element." Then: "different ones of those arch tunnels with fire. different
> fires. fireworks. etc... love the fires shooting to the side as we slide on a turn", "use the
> actual universe of the track in question" and "put design menu on the track selecter on some
> part next to race button so i can check em from there."

**Where:** the track ring's **Design** button, beside **Race**, on every track world (not the Salt
Flat or Mars, which have no track). The autopilot drives the chosen track, in its own world, and
the chosen element is laid along the real road ahead in chunks of 150 m (built up to 1.3 km ahead,
dropped 200 m behind), placed through `twistPose` so it sits on the road as drawn: banking, rises
and the dive. Structures skip the twists, the loop, the jumps and the decks.

**Moving:** right/left is the category, up/down the variation, both wrapping (a new category keeps
the row when it has one). Arrows on the keyboard, swipes on a phone, the buttons, or a click on the
map of cells. **Space** or ☆ picks a cell; **Picks → Copy list** gives "Category · Variation" lines
to say which to build into the track for real. The cell and the picks are remembered on the device.
**Esc** or **Tracks** goes back to the ring.

**On screen (2026-12-18,** on a phone on its side: "that whole menu not good"**):** nothing covers
the road. What is showing sits small at the top left (the track, the category, the variation and its
number; its note only on a screen taller than 520 px). One slim bar along the bottom holds the four
arrows, Pick, Picks, Map and Tracks. The map of cells opens only from **Map** (or **M**), above the bar
on the right. The driving controls (speed, boost, handbrake, mirror, the menu button, the zone card,
the powers) are hidden while the autopilot drives.

| Category | Variations |
|---|---|
| Fire arches (every 120 m) | Ring of fire, Flame pillars, Blue gothic, Spiral tunnel (rings every 9 m, the burner turning round them), Dragon breath (jets across the road taking turns), Spark curtain |
| Slide fire (outside of the bends, lit as you pass) | Outer jets, Wave (both edges, riding with the car), Red wall, Blue tongues (trailing back), Fans, Geysers |
| Fireworks (rockets from beside the road ahead) | Chrysanthemum, Peony, Rings, Willow, Palm, Rocket arch (from both edges in turn, bursting over the road), Grand finale |
| Road surface (a new skin over the real road) | Gold dots, Glass lit below, Hex tiles, Light rails, Race tarmac, Black mirror |
| Road markings (on the black mirror) | Chevrons, Flowing dashes, Kerbs, Pulse rings, Light grid, Edge arrows |
| Bridges | Arcades, Suspension (towers every 260 m), Cable-stayed (pylons every 240 m), Bowstring (every 120 m), Truss, Golden rings (every 16 m) |
| Tunnels | Lattice tube, Ring of light (a pulse running through), Gallery, Pergola (φ-tall frames), Hex tube, Spiral ribbon |
| City backdrop (from the City chapter, beside the road) | Golden plan, Temples, Domes, Skyline, Solar tower, Sky lanes (ships white one way, red the other) |
| Gates (every 240 m, the gates' six looks; see Gates and pickups) | Fire spitters, Halo, Inner light, Old chrome, Rusty metal, Local fabric |

Structures are drawn in the City's grain language: gold lines, grains of light along them, dark
faces where solid. Fire, sparks and fireworks are one pool of glowing points (24,000) in the
flame tool's palettes. Nothing flashes; pulses and flames ease.

`lib/art/design-space.ts` (the catalogue, moving, picks; pure, tested) ·
`components/drive/design-space.ts` (the drawing) · `components/drive/DesignHud.tsx` (the controls)
· `DriveEngine` hands over its scene, the track and where you are (`stage3d`, `where()`) and calls
`onFrame` before it draws.

### The districts (2026-11-23)

- Two more categories, from the City's own districts:
  - **Chinatown**: red gate (中華街), lantern strings, tall signs, pagodas, a dragon of light, sky lanterns.
  - **Neon District**: neon towers, blade signs, sky bridges, docks, traffic, jump bridges.
- On their tracks, Design opens on the district's own category.
- **Chinatown Run** always wears the gate, lantern strings, sky lanterns and Undertown (its tall signs are its street's own since 2026-11-24). Across the road it stays light only: lanterns and strings are points of light, not solid pieces.
- **Neon District** always wears blade signs, sky bridges, traffic and jump bridges.
  - Sky bridges never stand over a jump's flight.
- **Neon jumps:** two a lap. The second lands on a downslope (`down: 30`):
  - steepest where you touch down, falling 30 m further over 380 m
  - easing back over 600 m
  - `down` is validated from 0 to 40 m
- Every jump has neon chevron frames up the kicker, a lit bridge across the void under the flight, and arrows down the landing.

## Gates and pickups (2026-11-23)

> "i want different awesome gates some spit fire some have a semi circle of light. some are filled
> with inner light. some are old chrome some are rusty metal. or local fabric. u pass through them
> and get the boosters and weapons."

**Where they stand.** On every road a gate stands every `every` m (the track's `gate` feature;
1 km on the tracks without one), nudged forward up to 600 m (at most half the spacing) off a twist,
a jump, a deck, a fire tunnel or a bridge so it always stands on plain road; a gate with no plain
road near enough is left out. The Canyon's stand on its four checkpoints (none past the finish);
Sky Canyon's every 1.5 km between the lap doors, 1.6 times taller so the top level flies through.
On the Salt Flat and Mars the drift course's twelve gates wear them.

**Six looks.** `{ "kind": "gate", "every": 1000, "style": "rust" }`: `style` is one of `fire`,
`halo`, `glow`, `chrome`, `rust`, `fabric`, checked by `validateTrackData`. Left out, gate k wears
look k of the world's own round:

| World | Round of looks |
|---|---|
| Salt Flat | chrome, glow, chrome, fire |
| Mars | rust, rust, fire |
| Golden Track | halo, fire, glow, chrome |
| Coast Road | fabric (sailcloth, sea-blue stripes), chrome, halo |
| Canyon Race | fire, rust, fire, chrome |
| Night Rain | glow, chrome, halo |
| Chinatown Run | fabric (red silk, gold disc and trim), fire, halo |
| Neon District | fabric (neon mesh, magenta and cyan threads), glow, halo |
| Sky Canyon | glow, halo, fire |

- **Fire:** two iron pillars, three jets each in toward the road (short of its middle, so the way
  through stays clear), two out to the sides, a plume off each top.
- **Halo:** a half ring of light in the world's colour, soft haze round it, a line of light across
  the road under it.
- **Glow:** a chrome arch filled with a soft sheet of light, brighter toward its rim, a slow drift
  inside.
- **Chrome:** old polished chrome columns and arch; the sky, the horizon band and the ground are
  faked in its gradients, with dull and pitted patches.
- **Rust:** a riveted girder portal, rusted through, old paint in patches.
- **Fabric:** poles and a crossbar hung with two banners and a valance of the place's cloth,
  swaying from the top.

The light is soft and steady: nothing strobes or flashes, the fire is a continuous stream.

**Pickups.** Driving through a gate (between its posts) gives what its orb shows, the same for
the same gate every time: a **booster** (warm gold orb) or a weapon charge: **dust shark** (teal),
**shot** (yellow), **laser** (red). Each look leans its own way: fire arms you with shots, halos
and glows push, chrome gives lasers, rust sharks, fabric a mix. A road's gate gives once a run;
the plains' loop gates give again 20 s later. The orb goes out once taken.

- **Booster:** a push ahead of 16 m/s² that comes in over 0.2 s, holds to 0.7 s and eases away by
  2.2 s (about 60 km/h), with the boost rings' flames and camera.
- **Charges:** up to three, oldest first; a weapon past three becomes a booster. The HUD shows them
  quietly under the clock (a coloured dot and the name each, then "x"), and names the pickup just
  taken for a moment. **X** fires the oldest charge that has a handler.
- **Sound:** through a gate, a soft rush of air (the boost's whoosh, a little quieter) and a warm
  swell for what it gave.
- **The weapons are the attack code's** (Mars: Dust Sharks, the yellow explosive shot, the laser
  with a crosshair). The engine only carries the charges and hands a spent one over:
  `engine.onWeapon(id, handler)` registers what `'shark' | 'shot' | 'laser'` does;
  `engine.fireWeapon(id?)` spends a charge of that weapon (or the oldest with a handler) and calls
  the handler with a `WeaponFire` (`weapon`, `t`, and the shooter's `x`, `y`, `z`, `h`, `vx`,
  `vy` in physics coordinates). A charge whose weapon has no handler stays held and shown.

`lib/art/drive-gates.ts` (where they stand, their looks; pure, tested) · `lib/art/pickups.ts`
(which gate gives what, the inventory, the booster's curve, the weapon hook's types; pure,
tested) · `components/drive/gates-view.ts` (the six looks drawn, and the gates stood on the track)
· the Design space's **Gates** category previews each look along the track.

### Stage passages (2026-11-24)

"love the fire sparking on the sides at start do more passages like that": every road (not Salt
Flat or Mars) carries a stage passage every 900 m where the road is plain: seven mirror pairs of
burners 18 m apart down both edges, like the start's. Each pair lights as you come within 110 m, so
the fire runs up the road ahead of you; the last pair stands tallest; gold sparks arc up and over
the road to cross the other side's. Also in Design: Slide fire · Stage passage.

## Vehicles and garage (shared)

- [x] Leopard hull with gold rims; the Space Racer (2026-11-21).
- [ ] A four-engine wing fighter (original design), four fires.
- [ ] Five turbine shapes to choose from (same fire for now).
- [ ] The hover ship's fire as real gas flame (the Art gas burner's look).
- [ ] More speedometers: geometric ones (hexagon, ring of segments, triangle).
