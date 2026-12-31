# Drive: the end of a race on Mars

Code: `lib/art/race-party.ts` (every gesture), `lib/art/race-finale.ts` (who does what when, and the
camera), `lib/art/race-finale-cast.ts` (who stands where), `lib/art/knee-dance.ts` (the Russians' dance), `components/space/race-finale.ts` (the podium,
the cup, the gold), `party-shape.ts`, `party-figure.ts`, `party-body.ts`, `party-cast.ts` (the robots),
`finale-show.ts` (runs it in the game), `scripts/bake-party.ts`.

For both races: the Canyon Race and the Mars Rally.

## Why

Asked 2026-12-30: "when you win, they celebrate, they take each other in their arms, they do high fives, and
they like dance and they bring their arm up, and they like take you in their arms when you win." Then: "giving
a cup, after the end of the race, after the 3 laps. And you get like the different guys, the 3 different
winners and their teams like at the bottom, like applauding and everything."

## What happens

You cross the line for the last time and roll on for 1.8 seconds. Then the picture cuts, with black bars like
the film before the race.

**You won** (21.4 s):

1. Your team of four runs to you, arms up.
2. One of them takes you in his arms; two others hug each other; the fourth pumps his fist.
3. A high five between you and him, then everybody dances, each in his own way.
4. All five in a ring, arms over the shoulders, jumping.
5. The podium: first, second and third, their teams below, applauding. A general hands over the cup.
6. The cup goes up, gold flies, everybody goes wild.

**You came second or later** (9.6 s): only 5 and 6. Second or third, you stand on your step. Fourth or later,
you stand in front of the podium and applaud the winner.

**When the Russians win** (asked 2026-12-31: "a Russian army knee dance for the game celebration. When the
Russians win. Can also be used in the intro") there is a seventh part, 8 seconds more, whoever of them it was
and wherever you came in:

7. Four soldiers run in beside the winner's team. In one line before the podium they fold their arms and dance
   low on their knees: down on one flat foot with the knees open, the other leg kicked out to the side, a hop
   and the other leg, one on every beat; then they leap with arms and legs wide, turn their backs
   so that the red stars are seen, and leap round again. The winner holds the cup over them, everybody else
   claps the beat. Behind the result they dance on. Six in the line, on a phone five.

Asked the same day: "Improve Russian dance. Feet go below earth. Unclear." So no boot ever goes into the
ground, the drone sees the line from in front, and only short jackets dance: a long coat hides the legs and
would drag in the sand. Who wears one (the officer, the professor) claps at the ends of the line.

If **you** race as one of the Russians, your own team is the soldiers, and in part 3 you dance it too with them, in a long coat you clap.

Then the result is shown, as before, and behind it they go on dancing. In the Canyon Race on a hover bike you
first go to your team's station and set the bike for the next race (`drive-race-pit.md`); the lower bar then
says "Tap to go to your team".

- **One tap, Enter or Space goes straight to the result.** The words "Tap to see the result" / "Enter to see
  the result" stay on the lower bar. Escape leaves the race.
- The race stands still while it plays; nobody rides through it.
- The order on the podium is the order at the moment you came in, the same as on the result.
- If the robots' files have not come (a weak connection), there is no party and the result comes at once.

## Where

On the grid, before the start line, facing those who ride in, so that КОСМОС can be read right over the
podium: the party 16 m before the line, the podium 40 m, half as wide as 12 m. The crowd by the track is as
close as at the start. Nobody runs about with flags.

## Who

- **You** are whoever you raced as; your own robot is the one you built.
- **Your team**: four robots of the Rebel town. **The others'**: soldiers for the Russians (the Comrade and
  Ram in the canyon, Ox and Needle in the Rally), the Dust Riders for Hound and Buzzard, and whoever is left for
  the rest. No two on the podium share a team.
- **The main racers** (drive-bike-racers.md) stand there as they ride: Number Nine keeps his helmet on, and
  Velvet's gown hangs open to the shins.
- On a phone there are three of the winner's team and two of each other one.

## The gestures

All to one beat, half a second. Hands really meet: arms go to where the other's back, shoulder or palm is. No
flags in anybody's hands.

## How they are drawn

Each robot is one shape on its own bones, with a long shadow of the same shape. They come from files in
`public/models/party`, one for each robot, fine for those you see close and light for the others and for
phones. They are fetched while you race, so nothing waits at the line. After a change to their looks run
`bun scripts/bake-party.ts`.

## Sound

The drums of the start again (whole when you won, short otherwise), the crowd, the clap of the high five, and
applause of tin hands as the cup goes up. The knee dance
has the soldiers' march from the film before the Canyon Race, a kick on every beat.
