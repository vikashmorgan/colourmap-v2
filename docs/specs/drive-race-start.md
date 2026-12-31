# Drive: the start of a race on Mars

Code: `lib/art/space-race-opening.ts` (the drone's shots), `lib/art/space-race-fans.ts` (who stands where),
`components/space/race-fans.ts` (the crowd, alive), `race-smoke.ts`, `race-flags.ts`, the film in
`components/space/scene.ts`, `RallyFilm` in `RallyHud.tsx`, the sound in `sound.ts`.

For both races: the Canyon Race and the Mars Rally. What comes after the last lap: `drive-race-finale.md`.

## Why

Asked 2026-12-29: "do a proper restart for the bike races in Mars. With like people with flags in front,
agitation, crazy fans … something epic from a movie, and cool like views from above of the whole scene.
Before the race begins, you get like this drone views of the track and the ambience around it." Then:
"same" for the race in the mines, and "fans with the red smoke like tifosi on the soccer stadiums …
on the parts on the start."

Seen, the same day: "no flags on the tifosi. They can have the fire stuff, the red fire stuff, but no flags,
or else it makes too much chaos." So the fans carry fire and nothing else, no banners either. Later, not
now: embassies of the racing teams on the left and right of the track at the start; both sides stay free
behind the crowd for them. (In the canyon since 2026-12-30: `drive-race-stations.md`.)

"Restart" is read as the start of the race. The rules of the race itself are untouched.

## The film before the count

In the Mars Rally five shots, 19 seconds, black bars above and below like a cinema's:

1. **Down the track** toward the start, the name of the race over it.
2. **From high above**: the grid, the crowd on both sides, the red smoke.
3. **Along the fans**, close.
4. **Between the riders**, ending on you, their names below.
5. **Down from the arch** until the drone is the view you race with. The little flag robots run in for the count.

**In the Canyon Race the third shot is another**: asked 2026-12-30, "you have to do like this video of the whole
atmosphere". The drone goes through the six teams' stations (`drive-race-stations.md`), four seconds in each,
left and right in turn: the Communists, the Blue Aliens, the Miners, the Dust Riders, the Robot Mafia, the
Pirates, the name of each below. Then the soldiers, their knee dance, the riders and down: 47.6 seconds.

Then 3, 2, 1, Go, as before. Nobody moves and the clock stands still while it plays.

- **One tap, Enter or Space goes straight to the count.** The words "Tap to start" / "Enter to start" stay
  on the lower bar. Escape still leaves the race.
- **After the first time it is 5 seconds** (shots 2 and 5) until you leave the game's page. Each race has
  its own first time.
- The drone never comes nearer the ground than 2.2 m, nor nearer anybody on the grid than 6 m: the pack is so
  tight that it passes before their noses and then over their heads.
- On a phone held upright the lens widens as it does for the race.

## The crowd

- **Dense, as in the Tour de France.** Asked 2026-12-31: "puts the crowd closer and the bikers closer at the
  start so that it's more dense. A bit like in the Tour de France, you know." Read as both races.
  - **The riders wait in a tight pack**, a wedge with you last: about 6 m apart from side to side, a length
    behind each other. Each takes its own lane only after the go. The dust they blow out is thin, so that you
    see all of them.
  - **Fans in four rows on both sides press in to 3 or 4 metres from the outer riders** (about 9 m from the
    middle in the canyon, 11 m in the Rally). Up the way they leave only a lane. Right at the line they stand
    wider, for the lights' fires, the little robots and, in the canyon, the soldiers, who hold them back.
  - **At the go they open like a wave** before the first rider, wide enough for every lane, and the soldiers
    step back with them.
  - About three times as many as before; on a phone the first two rows, every other one.
- They jump and wave. No flags and no banners among them.
- **Red smoke**: some hold a torch, and pots burn between the rows. Deep red, never pink; it leans with the
  wind of Mars, and glows from its own fire at night.
- **Little robots with flags** (below) are the only ones with flags. In the canyon the robot soldiers march
  before the riders during the film (`drive-race-parade.md`), in a shot of their own between the fans and the
  riders. Under it is the Epic Theme cut to the film (`start-canyon.mp3`): its opening, its marching part for
  the stations, one phrase for each, and its end on the count. All race sounds and effects together stay
  under 1.65 MB (1.5 before this film).
- **They never block the race.** Who a racer comes near to jumps aside. Three seconds after the go they walk
  back to the edges, clear of the ramps of the teams' stations, and on later laps the way is as wide as ever. Nobody can be hit.
- They are the canyon's own people (`canyon-crowd.ts`). Smoke, flags and shadows are one drawing each.

## The word over the canyon's start

Asked 2026-12-29: "Russian letters above … in neon above the start of the race in front at the gate of the
race. Not on the side, centered. Big, warm orange to give a vibe." The word is his pick of four: **КОСМОС**,
"Cosmos". Twelve metres high, it hangs on rods under the truss of the gate, low enough to be read from the
grid during the count, over nineteen metres over whoever rides under it. Only in the Canyon Race.
Asked later that day: "the Cosmos letters need to be much more Russian style. Right now they look like very
normal ones." They are the heavy letters of Soviet posters now, on dark tin, with a red star in the first O.
Code: `components/space/cyrillic.ts` (the alphabet of all signs there), `components/space/canyon-letters.ts`.

## The go

Asked 2026-12-29, of the film of the start: "the moment when they start the race is not epic enough. They're
stopped and they start, right? It needs to have like fire exploding, more fire behind their engines … like in
the spaceship drive races." In both races:

- **3, 2, 1**: the engines rev on each number, harder each time, and one pair of fire mouths beside the grid
  coughs up a small flame.
- **Go**: fire explodes behind every racer and rolls out behind them and to both sides, with sparks, a flash on
  the sand and brown smoke after it. Columns of fire run on ahead along both sides, faster than the racers,
  behind the crowd so that people stand dark before them. The view shakes and is thrown wide for a moment.
- **All race long** a tail of burning gas streams behind the engine of every bike and car: short at cruising
  speed, metres long with the flame lit, longest in the three seconds after the go. Your own ship keeps the
  fire it has.
- Fire thins out close to the eye, so your own explosion never hides the way. Nothing here changes the rules:
  nobody is faster or can be burnt.

Code: `lib/art/space-race-launch.ts` (when, where, how hard), `components/space/race-launch.ts` (drawn, with
the gas of `rally-fire.ts`), the flames in `race-pack.ts` and `rally-bike.ts`.

## The three lights and the little ones

Asked 2026-12-29: "keep those lights at the start of the race. That goes one, bum, bum. There can be just 3
lights on top horizontal, like boom, boom, boom … And I need little robots in front that run out when it
begins and that wave the flags"; and "3 lights at the start, when it's 1, 2, 3, each with a fire in front."
In both races:

- **Three big round lamps hang in one row** over the start: right under КОСМОС in the canyon, on long rods from
  the great arch in the Rally. Dark red until the count. On 3, 2 and 1 one more bangs on, left to right, with a
  heavy boom, a shake and a fire out of the ground before it. At the go all three blaze up from red to gold,
  their fires twice as high. After four and a half seconds they are dark, and stay so on later laps.
- **Six little tin robots** (four on a phone) with checked and red flags. They run in before the riders as the
  film ends, hop and wave, and at the last light run for their lives to both sides, out of every lane before a
  rider is there. Whoever still comes near makes them jump. Then they wave from the edge. In the Rally they
  march round before the riders during the film too, instead of the eight flag bearers of before.
- "No flags" was said of the fans, and stays: these few are the only ones.

Code: `components/space/race-lights.ts`, `lampsAt` in `lib/art/space-race-launch.ts`,
`lib/art/space-race-kids.ts` (where and when), `components/space/race-kids.ts` (drawn, each robot in one
drawing: `components/small-robots/one-skin.ts`).

## The sound

Fetched only when a race begins: a stadium's roar with claps, drums and air horns, louder the nearer you are;
and drums with low strings and horns whose beat quickens with each shot and lands on the count. The soundtrack
goes quiet under them. Skipping the film fades the drums. All made by our own script
(`public/sounds/ATTRIBUTIONS.md`).
