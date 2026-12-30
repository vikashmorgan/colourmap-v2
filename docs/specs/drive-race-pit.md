# The stop after lap one

In the Canyon Race (`drive-canyon-race.md`), on a hover bike.

## Asked

Vikash, 2026-12-30:

- "After lap 1, you can adapt the metrics of your bike, not the look, but just the metrics, and you talk to your team. So you have like your team, depending on the team you chose … more turn or more speed or stuff like that, and each thing you add reduces from the other."
- "You stop and you talk to your team, you have the feeling of the team and how they look, you know, like the Russian scientist or so on, each with their own station. The mafia guys, their vintage mafia station, etc."

## What happens

1. You cross the line after lap 1. The whole race holds still, for the rivals too: the clock stops, so nobody loses anything by talking or thinking.
2. You stand on your bike at your team's station. The camera shows the station, then whoever speaks for the team.
3. They tell you how the race stands, first or not first, and ask what you want: **More speed**, **Quicker turns**, **A stronger flame**, or **Leave it as it is**. The words are painted plates (`drive-talk.md`).
4. They say what they did, and what it costs you. Then the three levers are yours to change further.
5. **Back to the race**: three, two, one, and everybody rides on from where they were, as fast as they were.

"Leave it as it is" goes straight to the count, so whoever does not care is through in one tap. With the ship there is no stop, and in the Mars Rally neither: the stations stand in the canyon.

## The levers

Each lever lies between two things. Toward one is away from the other, so nothing is ever only better. It has five places: the middle is the bike as it was, and two to each side.

| Lever | One way | The other way |
| --- | --- | --- |
| Speed or turns | faster, with and without the flame | turns tighter, and leans from side to side sooner |
| The flame | pushes harder | burns longer |
| Weight | light: picks up speed sooner, jumps higher | heavy: rivals bounce off you, rock costs you less |

- The first answer moves its lever one place; the levers show it.
- It changes how the bike goes, never how it looks.
- It holds for the rest of this race. The next race begins with the bike as it was.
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

The stations and their people are the ones you see before the race (`drive-race-stations.md`). The Comrade, Captain Hask, Fathom, Velvet and Number Nine can be chosen once the main racers are in the game. Which racer belongs to which team is a proposal.

Clarity comes before style: every line says what the thing does. The team's manner is in how short, dry or grand it is.

## Rules

- Keys: 1 to 4 answer; up and down go from lever to lever, left and right move one, Enter goes back to the race. Escape leaves the race, as always.
- By thumb: tap the name at either end of a lever to move it one place that way.
- With reduced motion the camera cuts and does not travel.

## How it is made

`lib/art/bike-tune.ts` the levers and what they multiply; `lib/art/race-teams.ts` who belongs where and what they say; `lib/art/space-rally.ts` the phase `pit`; `lib/art/space-race-pit.ts` your bike's place there and the speaker's; `components/space/pit-view.ts` the camera at the station; `components/space/PitStop.tsx` the talk and the levers.

## Not checked

A real phone.
