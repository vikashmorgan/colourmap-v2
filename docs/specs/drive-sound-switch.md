# The games: sound on and off

Asked 2026-12-31 (Vikash): "Add ability to turn sound off. When playing."

## The rule

- **One switch for all games**: the space battle, free roam, the rides, the fights, the story with its narrator, the towns, the
  bars and Space Race. Off is off for everything: effects, music, voices. Kept on this device (`space.sound`).
- **On the screen while you play**: a pill that says "Sound on" or "Sound off", beside each game's other buttons, on a phone
  too. In a film, a talk or a seat, when those buttons are away, it stands top right.
- In the space battle it stands under Menu. In Space Race: beside Keys on a computer, behind ⋯ on a
  phone, in the pause bar and under Settings. In Jack's morning yoga: beside the way out.
- **Key M** in every game, N in Space Race, where M is the map. It can be changed on the Keys page.
- It works at once, whatever plays. What plays goes on unheard, so when you turn the sound on again you are where the music is,
  and need no other tap.
- The space battle's Music switch and Space Race's Volume are their own: they only count while the sound is on.
- Delta Clash has no sound yet, so it has no switch.

## How it is built

- `lib/audio/sound-switch.ts`: the choice, and `speaker(ctx)`, the one way out for sound. A new sound in a
  game connects to `speaker(ctx)`, never to `ctx.destination` (a test looks for that).
- `components/keys/SoundButton.tsx`: `<SoundButton style={pill} />` in a game's header, `<SoundCorner style={pill} />` where the header is
  away. `KeyMap` hears the key.
