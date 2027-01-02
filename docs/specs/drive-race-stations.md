# Drive: the racing teams' stations

Beside the grid of the Canyon Race. The film that goes through them is in `drive-race-start.md`.

Code: `lib/art/space-race-stations.ts` (where each stands, where its bike floats, who talks to you, the
Professor's round), `components/space/stations/` (one file for each team, `plot.ts` the floor they share,
`people.ts` how they live, `index.ts` what is drawn when), the level ground in
`lib/art/space-canyon-land.ts` (`PITS`).

## Why

Asked 2026-12-30: "they will all have their own station, you know, their own quarters, their own tent or
something, each with its own atmosphere. On the left and right side on the gradin", and "before they start,
you have to do like this video of the whole atmosphere … definitely the Russian scientist, you know, taking
notes around his bike." Then: "the miner guy has like little miner robots and stuff like that", "the mafia
guys, their vintage mafia station", and "do what you feel and then we can adapt."

## Who and where

Three on each side of the grid behind the fans, 62 m from the middle, 27, 52 and 77 m before the line.

| Side | Team | What it is |
|---|---|---|
| left | The Communists | Half laboratory, half parade ground: a gold mosaic of happy workers, red banners, a board of sums, a star in the floor. The Professor, the chemist, and six of his favourite Russians |
| left | The Miners | A pithead of old timber: a mine mouth, a wheel, rails, lamps. Lamp, Stoker, ragged miners, six little miner robots |
| left | The Robot Mafia | An Italian garage of long ago: striped awning, chessboard tiles, a coffee machine, a laid table, a 9 in a circle. The Boss, a waiter, guards, two at cards |
| right | The Blue Aliens | One tent of violet, rose and orange cloth, carpets, cushions, a half circle of amplifiers, electric guitars, purple mushroom lamps all round. Everybody in sunglasses |
| right | The Dust Riders | Two containers and a sail, their sign, a red sofa, an engine on a chain |
| right | The Pirates | The ribs and skull of something huge, a throne, chests of gold, Captain Hask |

- **His favourite Russians** (2026-12-30: "1 3 4 8 10 11 for my favourite Russian dudes") are those round the
  communist bike: `FAVOURITES` in `communist.ts`.
- Every Russian has the big red star on his back (`drive-army-coats.md`).
- **The aliens' lamps and glasses** (2026-12-30: "you can make purple mushroom lamps all around the alien
  room, and they can also have [welding] glasses and speed sunglasses, or like black surf sunglasses. They all
  have sunglasses. They're all like really cool"): seventeen mushrooms with small ones at their feet, violet
  caps with pale spots (since 2026-12-31, "make mushrooms look like real natural things not iron base stem":
  grown ones, a crooked fibrous stem out of earth and moss, an uneven cap, lit gills; `mushrooms.ts`); black surf glasses, a mirror in sunset colours, or a welder's goggles, one-eyed for
  him with one eye.
- **The aliens' stage** (2026-12-31: "main tapis on aliens spot on the race make it a purple circle futuristic
  with black base and purple neons around 3 stairs levels", then "make it one purple moquette carpet. Without
  three circles"): in place of the biggest carpet, a round black base in three steps, violet neon round each
  (`STAGES`), and on it one thick, plain purple carpet with nothing drawn on it. Bike and crew stand on it,
  yours too when you stop there (`pitOf`).
- **The aliens' tent** (2026-12-31: "their tent full as one so pieces connect not open between colours"): the
  roof is one cloth from its peak to its rim, a colour to each side of it, sewn along the seams (`tent` in
  `cloth.ts`); its back wall is one cloth too, hung from the roof's edge. No gap between colours, in any wind.
- **The aliens' amps and guitars** (2026-12-31: "a few electric guitars on racks next to the amps. And the
  amps organized in a bit of a semi circle a bit convexe. Not square disposition"): twelve amplifiers on an
  arc round their players, highest in the middle, and a rack of three electric guitars at each end of it.
- Russians and mafia are robots only. The aliens are those of `drive-blue-aliens.md`, never the guitarist.
- Each team's racer has his own machine there (`racer`, `drive-bike-racers.md`): the Comrade, Fathom, Number
  Nine, Velvet, Hound, Captain Hask. It floats in the front of the station, its nose toward the way.

## How they live

- **The Professor walks round his bike**: from where he talks to you along it to its nose, writes there, and
  comes back. A foot on the ground stays where it is. In the film he sets off as the drone comes in.
- Everybody breathes, looks about and does something: one kneels with a tool, one salutes with his palm down.
  Some turn their heads to whoever comes near.
- **When you stop at your team** (`away`, `talking`) the bike's place is free for yours, and whoever talks to
  you looks at you. The Professor waits in his place.

## The ground and the race

- The ground is level there, without loose stones or bushes.
- A racer is held 48 m from the middle beside them, before the first ramp. The lanes are as wide as before.
- The fans leave a gap before every ramp once the riders are gone (before the go they press in on the grid, far
  from the ramps: `drive-race-start.md`), and go back only as far as the
  front of the stations.

## How heavy

The six houses are always there and light. People, bikes and fine things are drawn only in the nearest two
within 95 m, on a phone in the nearest one with fewer people: under 800,000 triangles. Only whoever talks to
you is drawn fine, and only on a computer.

## Not yet

The Mars Rally has no stations. Not tried on a real phone.
