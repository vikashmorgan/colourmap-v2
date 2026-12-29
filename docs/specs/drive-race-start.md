# Drive: the start of a race on Mars

Code: `lib/art/space-race-opening.ts` (the drone's shots), `lib/art/space-race-fans.ts` (who stands where),
`components/space/race-fans.ts` (the crowd, alive), `race-smoke.ts`, `race-flags.ts`, the film in
`components/space/scene.ts`, `RallyFilm` in `RallyHud.tsx`, the sound in `sound.ts`.

For both races: the Canyon Race and the Mars Rally.

## Why

Asked 2026-12-29: "do a proper restart for the bike races in Mars. With like people with flags in front,
agitation, crazy fans … something epic from a movie, and cool like views from above of the whole scene.
Before the race begins, you get like this drone views of the track and the ambience around it." Then:
"same" for the race in the mines, and "fans with the red smoke like tifosi on the soccer stadiums …
on the parts on the start."

Seen, the same day: "no flags on the tifosi. They can have the fire stuff, the red fire stuff, but no flags,
or else it makes too much chaos." So the fans carry fire and nothing else, no banners either. Later, not
now: embassies of the racing teams on the left and right of the track at the start; both sides stay free
behind the crowd for them.

"Restart" is read as the start of the race. The rules of the race itself are untouched.

## The film before the count

Five shots, 19 seconds, black bars above and below like a cinema's:

1. **Down the track** toward the start, the name of the race over it.
2. **From high above**: the grid, the crowd on both sides, the red smoke.
3. **Along the fans**, close.
4. **Between the riders**, ending on you, their names below.
5. **Down from the arch** until the drone is the view you race with. The flag bearers run off to the sides.

Then 3, 2, 1, Go, as before. Nobody moves and the clock stands still while it plays.

- **One tap, Enter or Space goes straight to the count.** The words "Tap to start" / "Enter to start" stay
  on the lower bar. Escape still leaves the race.
- **After the first time it is 5 seconds** (shots 2 and 5) until you leave the game's page. Each race has
  its own first time.
- The drone never comes nearer the ground than 2.2 m, nor nearer anybody on the grid than 7 m.
- On a phone held upright the lens widens as it does for the race.

## The crowd

- **Fans in three rows on both sides**, thickest by the riders, spilling onto the way as at a mountain race.
  They jump and wave. No flags and no banners among them. Two of five come on a phone.
- **Red smoke**: some hold a torch, and pots burn between the rows. Deep red, never pink; it leans with the
  wind of Mars, and glows from its own fire at night.
- **Eight flag bearers** (six on a phone) march round in front of the riders until the count, in the Mars
  Rally: the only flags there are. In the canyon the robot soldiers march there (`drive-race-parade.md`), in
  a shot of their own between the fans and the riders, with the short Epic Theme under it
  (`start-canyon.mp3`): that film is 22.5 seconds.
- **They never block the race.** Who a racer comes near to jumps aside. Three seconds after the go they walk
  back to the edges, and on later laps the way is as wide as ever. Nobody can be hit.
- They are the canyon's own people (`canyon-crowd.ts`). Smoke, flags and shadows are one drawing each.

## The word over the canyon's start

Asked 2026-12-29: "Russian letters above … in neon above the start of the race in front at the gate of the
race. Not on the side, centered. Big, warm orange to give a vibe." The word is his pick of four: **КОСМОС**,
"Cosmos". Twelve metres high, it hangs on rods under the truss of the gate, low enough to be read from the
grid during the count, over nineteen metres over whoever rides under it. Only in the Canyon Race.
Asked later that day: "the Cosmos letters need to be much more Russian style. Right now they look like very
normal ones." They are the heavy letters of Soviet posters now, on dark tin, with a red star in the first O.
Code: `components/space/cyrillic.ts` (the alphabet of all signs there), `components/space/canyon-letters.ts`.

## The sound

Fetched only when a race begins: a stadium's roar with claps, drums and air horns, louder the nearer you are;
and drums with low strings and horns whose beat quickens with each shot and lands on the count. The soundtrack
goes quiet under them. Skipping the film fades the drums. All made by our own script
(`public/sounds/ATTRIBUTIONS.md`).
