# Drive: the jazz bars

A vintage jazz cellar under the Mars city, a bar on a roof above it, and the miners' bar. This page is about the cellar, the first of them you can walk into.

## Asked

Vikash, 2026-12-29:

- "Work on cool underground jazz bars one vintage under city. one future vintage on top like rooftop"
- "Mix vintage w 60s w neon"
- "And a communist bar" "In mines"
- "Yes n photographs bw sepia"

## The cellar

- It was the room the city was pumped dry from. A brick vault, a black and cream tiled floor, a great iron wheel that still turns, one turn to two bars of the music. "The Sump", its name in red neon, is a proposal.
- The band plays in the mouth of the great copper pipe: Solace with his saxophone, the Delta man on the steel guitar, the blue alien on the electric guitar (`drive-band.md`). The pipe carries them under every street.
- A bar with lit bottles along the right wall, six small tables with lamps, benches, a lamp made of horns, sepia photographs on the end wall. The lost saxophonist is in one of them.
- Robots at the tables and at the bar. Their heads go with the beat and turn to the band. A barman.
- Four of the Miami crew on their feet, two at the end of the bar and two by the pump (`drive-miami-crew.md`). On a phone two.

## What happens

1. The atom, "Down to the jazz cellar". Then the whole room from under the crown of the vault, and the camera comes down to your shoulder.
2. You walk, run and roll between the tables as everywhere else on foot. You cannot walk onto the stage, behind the bar or through a table. The camera never leaves the room.
3. **Listen to the band** (button, Enter or Space): you stop, and see the band as in a film, six slow pictures one after the other. **Get up** lets you walk on.
4. At the foot of the iron stair the button becomes **Up the stairs**. It leads up to the jazz court of the neon street (`drive-neon-street.md`), before its arch.

## The music

- One tune of our own, a slow swing in D minor, 100 beats a minute, three times round twelve bars: saxophone, then steel and electric guitar, then saxophone again. It goes round without a break.
- It begins at your first tap or key, as browsers ask, at the place the band has reached. The hands and the breath on the stage follow the same notes.
- Louder the nearer you are to the stage. Silent if you turned the sound off.
- The recorded notes need a credit: `public/sounds/ATTRIBUTIONS.md`.

## How it is built

- Page `/space-robots/jazz-cellar`, and a picture under "Free roam".
- `lib/art/jazz-cellar.ts`: where everything stands, where you can walk, the pictures while you listen. `lib/art/cellar-band.ts`: the notes. Both without three.js.
- `components/jazz/`: `scene.ts` puts it together on `bar-scene.ts`, which it shares with the bikers' bar (`drive-biker-bar.md`); `cellar.ts` is the room, `furniture.ts`, `neon.ts`, `photos.ts`, `skins.ts` what it is made of, `folk.ts` and `cellar-folk.ts` the guests, `cellar-band.ts` the stage, `music.ts` the sound.
- Drawn in metres for robots of 1.8 m and shown 1.62 times as big, because everybody in the game is about 3 m.
- The lamps hang still: shadows are made once, and none on a phone. Fewer lamps and guests there (four instead of twelve). Metal and glass throw back the room itself.
- Under 1,200,000 triangles on the phone setting, about 2,450,000 on a computer. Not measured on a real phone.

## Not yet

- The roof bar and the miners' bar: pictures only.
- Talking to anybody.
