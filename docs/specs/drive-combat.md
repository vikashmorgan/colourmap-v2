# One way of fighting on foot

Asked by Vikash on 2026-12-30, after playing mission 1: "when you shoot randomly in the desert, it all goes
like horizontal, and you can't really aim. So it looks like there's no control." "A few sparks, but they
have to be subtle, not too much." "They need to like get hit and kind of come back … to normal." "I want to
be able to be free to move, basically." "I should be able to do punches. The idea is that all those dynamics
become one dynamic overall in the game for the combats."

So wherever you fight on foot, in the desert, on the toll road and on the way up to the radio tower, your
thumbs do the same things and a hit looks and feels the same. Shared rules: `lib/art/combat.ts` (hits,
fists, guns), `lib/art/sight.ts` (looking and aiming), `components/combat/Aim.tsx` (thumbs, cross, Punch
button), `components/mothership/ray-guns.ts` (light and sparks).

## Where you look, you shoot

- The left thumb walks you any way: ahead, back and sideways, while you keep your eyes on them.
- The right thumb, or the mouse, turns your look, up and down too. It works on the whole right half of the
  screen and on the Fire button itself, so one thumb aims and shoots.
- A small cross stands in the middle of the picture. The shot goes there. It warms up with somebody under it.
- A thumb is not a mouse: just beside somebody still counts, and while you hold Fire your look is drawn
  softly to whoever is almost under the cross. It never turns you to somebody you do not look at.
- On a mount and in the mothership's hangar the gun still finds its own target: there your thumbs ride.

## Free to move

- Nothing sticks to you and nothing holds you: no stone pulls you behind it, no row of enemies closes the way.
- You crouch and hide only by pressing for it (the way up, `drive-tower-cover.md`), and roll in the open.

## Your fists

- **Punch** shows itself over Fire when somebody is near enough. Key E.
- One, two, three as long as you keep pressing: jab, cross, hook. You step in to him by yourself, wherever you look.
- Each one stuns him, so he cannot do what he was about to. The hook sends him flying, and the world holds
  its breath for a fifth of a second. The heavy ones only feel the hook.
- The camera comes round to your side for it, so that you see your punches.

## Every hit is seen

- Whatever you hit goes along with the shot or the blow and stands straight again within half a second. Nobody
  stays bent, in the long second neither.
- A plain shot stops a light one in his step.
- Where a shot lands: three to five small sparks, eleven when something breaks. No rings, no flash that hides him.

## Your two guns

- **The ray gun** you begin with: one strong shot after the other.
- **The laser**, the big ray gun with five glass rings: a string of thin white-hot lines for as long as you hold
  Fire. A line, never a ball of light. In mission 1 it waits in the iron chest on the way up (`drive-tower-cover.md`).
