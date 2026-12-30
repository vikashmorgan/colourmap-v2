# Drive: the mafia's restaurant

An old Italian restaurant in the streets of the Mars city, where the Robot Mafia eats. Inside, everything looks like an old photograph.

## Asked

Vikash, 2026-12-29:

- "do an old school mafia restaurant for where all the mafioso are. That old school vintage Italian mafia vibes. Very good photography."
- "You can make it almost black and white when you're in there … a certain light that's almost black and white sepia. So it almost looks like an old school photograph."
- "When you're eating like this plate of spaghetti. You don't need to do the details of the spaghetti itself."
- "It will be in the streets of the main town, the big city."
- On the pictures: "No gold chain on the main Italian guy. Call him Don Gigio. … And the guy on his left, he's like writing notes. He's the bookie. He's the bookkeeper."

## The house on the street

- The quiet red brick house near the far end of the neon street (`drive-neon-street.md`). It is the only one without neon and without a sign.
- Dark wood, two windows with half a curtain on a brass rod, a low yellow light over them and hats against it. Two small cypresses, a plain awning and one lamp stand at the door.
- Before the door a button says **Into the restaurant**.

## The room

- A marble floor in black and cream, dark panels, a pressed tin ceiling, low lamps over the tables, a long counter with bottles, a fan, a coat stand, framed photographs. Late light falls through the blinds and lies in stripes over everything.
- At the end, in a recess, the round table of the Boss, Don Gigio, his back to the wall. The chair across from him is yours.
- On the left as you see it, the bookkeeper: round glasses, sleeves held up, the ledger of the house open before him. His pencil never stops for long. After seven lines he looks at you, and goes on at the top.
- Two who whisper, three at cards, one who only eats, one who watches the street, a waiter in white out of the kitchen, a barman. One stands guard with a Tommy gun, and a violin case leans on the wall.
- They are the Robot Mafia of `drive-robot-mafia.md`: plain machines in good cloth. The ribs of their speakers are dark here. No words on any sign, nothing taken from a film.

## The photograph

- You come in with the colours of the street. In about two seconds they go, and the picture is a warm black and white print: grain, dark corners, whites that never burn.
- Only what is really red keeps some colour: the wine, the sauce, a tie, the Boss's pocket square.

## What happens

1. The atom, "A table at the back". Then the whole room from the door, the Boss at the end of it, and the camera comes to your shoulder.
2. You walk, run and roll as everywhere else on foot, never through a table, behind the counter or into a wall. The camera never leaves the room.
3. **Sit down** (button, Enter or Space): you sit across from the Boss and see your own hand, fork and plate. You can look round a little.
4. **Eat**: the fork goes down, winds, and comes up. The heap gets smaller. Then you look up, and see one of six slow photographs of the room, a new one each time, and are back at your plate.
5. After five mouthfuls the plate is clean and the button says **Another plate**. **Get up** lets you walk on; the next time a full plate waits.
6. At the door the button becomes **Back to the street**. It puts you on the neon street, in the road before the door, with your back to it.

## The bodyguards

A big one in a black suit stands where you come in, two fingers on his earpiece; on a computer a second one stands by the arch, in place of the man with nothing in his hands (`drive-bodyguards.md`).

## The music

- One slow waltz of our own in A minor, 48 bars, for mandolin and accordion, as from an old radio in the kitchen. Quiet, louder near the kitchen door, silent if you turned the sound off.
- It begins at your first tap or key, as browsers ask, and goes round without a break.
- The recorded notes need a credit: `public/sounds/ATTRIBUTIONS.md`.

## How it is built

- Page `/space-robots/mafia-restaurant`, and a picture under "Free roam".
- `lib/art/mafia-restaurant.ts`: where everything stands, where you can walk, the six photographs, a mouthful. Without three.js.
- `components/space/restaurant-front.ts`: the front on the street. `neon-street.ts` puts it under its house.
- `components/restaurant/`: `scene.ts` puts it together; `room.ts` is the room, `skins.ts` and `tableware.ts` what it is made of, `guests.ts` who sits where, `photograph.ts` the print.
- `components/mafia/family.ts`: the Boss and his men at table, without guns, and your own hand. Two of a kind share one shape.
- Shadows are made once, on a phone only those of the blinds. Fewer lamps and guests there.
- Under 1,400,000 triangles on the phone setting. Not measured on a real phone.

## Not yet

- Talking to anybody.
