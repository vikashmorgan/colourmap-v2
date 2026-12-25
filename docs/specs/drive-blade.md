# Drive: the light blade fight

Route: `/geometry-field/blade`. Rules: `lib/art/blade-duel.ts`. Moves: `lib/art/blade-moves.ts`.
Sounds: `lib/art/blade-sound.ts`, `components/blade/sound.ts`, `public/sounds/blade`. Drawing:
`components/blade/{scene,body,light,slice,place}.ts`. Panel: `components/BladeDuel.tsx`.

## Why

Asked 2026-12-24: "the core is the lightsaber fights … it has to look cool and fluid and natural. We
can use our main guy robots as the starter point … he can just cut crabs and leave like a trail of
light as he slices them in pieces of 2 after like a few hits … But then he fights like other robots
and then lightsaber people … Choose one character that you think is best … as his enemy"; "you jump
once, it puts you high, a second jump you do the front flip, then you can attack through it"; "make
buttons that appear and you have to press through the fight"; "force elements that push people back";
"what could be innovative that … no one's ever done before"; "some elements of the arena will be used
by the force … simple and useful, and … aesthetically beautiful"; "check different times that you
make it flow well".

## The fight

You are the main character, unchanged: the rim helmet, the two oxygen bottles, the chrome. The fight
is in the pirates' ball room, on a dark polished floor the blades show in. Five rounds: three space
crabs; the brute with two crabs; two pirate guards; three of them; then **Eclipse**, the rival: black
and red, taller than you, a cape, and a hilt that lights a second blade at two thirds of its life and
throws its own hung light at one third. Between rounds you mend a little. If you fall you get up in
the same round.

- **Strike.** Four cuts in a chain, the fourth a full turn. With the stick forward and a gap, a dash.
- **Jump.** Once: high. Again in the air: a front flip. A third time: a double. Pulling back, the first
  press is a back flip. A cut out of each is its own move: drop cut, wheel cut (goes through a guard),
  comet (lands with a ring that throws everyone near), and out of a back flip, a shot back in.
- **Guard.** Hold it. Raised at the last moment it turns the blow back and opens them.
- **Force.** A push that throws everyone in front.
- **Hung light** (the new thing). Every cut stays hanging in the air where you made it, up to five, for
  about three seconds. One Force press throws them all at whoever you face. The rival does the same to
  you late in the fight; a guard raised in time sends its light back.
- **The place.** Blows you land fill the ring round the Force button. Full, the push also wakes the
  place: here the great sphere, and everyone near loses their weight and floats, for you to cut. A
  place is a `Place` with a `Power` (`components/blade/place.ts`), so other arenas bring their own.

**Buttons that come up**, over whoever they are about: Finish (a broken guard: one leaping last cut),
Tap tap (blades locked: the faster hand wins), Jump (a push is coming), Guard (a blow is coming), Push
(three or more cuts hang). The same button below lights up with it. No other words in the fight but
the name of who comes.

Crabs fall in two in two light cuts or one heavy one, along the line the blade ran; the cut faces glow
and cool. Guards and Eclipse are cut in two as well. No blood.

## Light

Warm only: yours white gold, theirs red. One slow swell of light along each trail, never lines. No
bloom pass; every glow is its own soft edge.

## Timing

Five passes, each measured by a simulated player (3 to 5 presses a second, ten fights with Eclipse) and
by stepping the chain at 240 steps a second. "Still" is the share of the chain the blade moves under
3 m/s; "held" the share of the fight the world stands still on blows.

| Pass | A cut every | Still | Fastest | Held | Fight | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| 1. A third slower, late hand-over | 0.45 s | 11% | 89 m/s | 8.5% | 39 s | Stops between cuts |
| 2. A little slower | 0.36 s | 7% | 90 m/s | 9.5% | 34 s | Heavy, still stops |
| 3. A quarter faster | 0.20 s | 1% | 298 m/s | 12.9% | 21 s | The blade jumps, blows blur |
| 4. Nearly twice the hold on a blow | 0.29 s | 2% | 88 m/s | 14.9% | 25 s | Stutters |
| 5. Kept | 0.29 s | 2% | 88 m/s | 11.3% | 25 s | One line of movement |

A press up to 0.3 s early still counts; in every pass about 95% of presses were answered. Your hand on
it decides in the end: the numbers are `MOVES` in `lib/art/blade-moves.ts`.

## Controls

Phone: left thumb walks, right thumb has Strike, Jump, Guard and Force. Keys: WASD or arrows, J or
Enter strike, space jump, K or Shift guard, L or F Force. Ways in: LIGHT BLADE FIGHT in the space menu,
and "Draw your light blade" in the pirates' ball room.

## Rules

- Nothing is saved. `?stage=0` to `4` starts at that round.
- Sound is Web Audio only, under your own music, and follows the space game's Sound switch.
- Nothing stands between the camera and the fight: what stands round the floor is low enough to look over.

## Not yet

- The four arenas with powers of their own (temple, desert, dome, mine) as places to fight.
- Playing it offline.
