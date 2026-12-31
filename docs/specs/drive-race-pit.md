# Your team after the race

In the Canyon Race (`drive-canyon-race.md`), on a hover bike.

## Asked

Vikash, 2026-12-30:

- "After lap 1, you can adapt the metrics of your bike, not the look, but just the metrics, and you talk to your team. So you have like your team, depending on the team you chose … more turn or more speed or stuff like that, and each thing you add reduces from the other."
- "You stop and you talk to your team, you have the feeling of the team and how they look, you know, like the Russian scientist or so on, each with their own station. The mafia guys, their vintage mafia station, etc."

Vikash, 2026-12-31, once he had seen the stop after lap one: "Merge it all. But make race sliders at the end of the race for next one." So the race no longer stops; you set the bike after it, for the next one.

## What happens

1. You ride all three laps without a stop, cross the line, and the party plays (`drive-race-finale.md`). Its lower bar says that a tap takes you to your team.
2. You sit on your bike at your team's station. The camera shows the station, then whoever speaks for the team.
3. They tell you how it went, first or not first, and ask what you want for the next race: **More speed**, **Quicker turns**, **A stronger flame**, or **Leave it as it is**. They speak from the box of their team, in its letters, and the levers stand on the same box (`drive-talk.md`).
4. They say what they did, and what it costs you. Then the three levers are yours to change further.
5. **Done**: the result, with "Race again". The next race begins with the bike as you left it.

"Leave it as it is" goes straight to the result, so whoever does not care is through in one tap. With the ship there is no team, and in the Mars Rally neither: the stations stand in the canyon.

## The levers

Each lever lies between two things. Toward one is away from the other, so nothing is ever only better. It has five places: the middle is the bike as it came, and two to each side.

| Lever | One way | The other way |
| --- | --- | --- |
| Speed or turns | faster, with and without the flame | turns tighter, and leans from side to side sooner |
| The flame | pushes harder | burns longer |
| Weight | light: picks up speed sooner, jumps higher | heavy: rivals bounce off you, rock costs you less |

- The first answer moves its lever one place; the levers show it.
- It changes how the bike goes, never how it looks.
- It holds for every Canyon Race after that, until you change it again. Each racer has their own setting, for each has their own team.
- It is kept on the device, as the bike's paint is: a preference of the game, not personal data.
- The turning itself, before any lever, is the ride's own (`drive-bike.md`, "The ride"). The levers only multiply it.

## The teams

| Who you race as | Team | Who speaks |
| --- | --- | --- |
| The Comrade, Ram | the communists | the Professor, the Russian scientist with his notes |
| Captain Hask, Skink | the space pirates | Bragg, while Captain Hask stands by his throne |
| Hound, Buzzard | the bikers | Iron Jaw, the mechanic |
| Your robot, Fathom | the miners | Lamp, with Stoker beside him |
| Velvet | the blue aliens | Frond |
| Number Nine | the mafia | the Boss |

The stations and their people are the ones you see before the race (`drive-race-stations.md`). Which racer belongs to which team is a proposal.

Clarity comes before style: every line says what the thing does. The team's manner is in how short, dry or grand it is.

## Rules

- Keys: 1 to 4 answer; up and down go from lever to lever, left and right move one, Enter is Done. Escape leaves the race, as always.
- By thumb: tap the name at either end of a lever to move it one place that way.
- With reduced motion the camera cuts and does not travel.

## How it is made

`lib/art/bike-tune.ts` the levers, what they multiply, and how they are kept; `lib/art/race-teams.ts` who belongs where and what they say; `lib/art/space-rally.ts` rides with them; `components/space/scene.ts` (`pitTime`) says when you go there; `lib/art/space-race-pit.ts` your bike's place there and the speaker's; `components/space/pit-view.ts` the camera at the station; `components/space/PitStop.tsx` the talk and the levers.

## Not checked

A real phone.
