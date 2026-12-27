# Robot builder

Build your own robot on Mars: `/robot-builder`.

## Asked (2026-12-27)

- "a robot builder, where I can build my robot, choose the colors of the paint, and there's a cool
  background to it, like Mars behind it, or like a planet behind … and you can spin him around, choose
  the paints and all that stuff, choose the body types, choose the head."
- "on his back we can add like jetpacks or … like our original first robot. And so different jetpacks …
  And also ability perhaps to make a big glass, transparent glass bubble around his head, like a proper
  space guy. Cosmonaut, astronaut vibes."
- On the slanted glowing eyes: "we can take them off the game". The red and white robot in a poncho is
  "a really cool robot".

- On the first pictures: "make Saturn clean, now we see both sides of the ring"; "ability to make
  background more sober, like visuals you gave me here" (the plain sand of the yellow robot's pictures);
  the menu "better designed in style like the robot itself".

- "make a cool cape in the wind or cape in motion when walking option."
- "ability to have the heads without that lower compartment, so they look a bit more smaller heads."
- From his phone: "chrome two bottles should be in paint like main paint"; "Make more bottle options
  lighter"; "Forget rings in the background"; "Ability to go up and down as well not just left right".
- With a picture of a rider on a jet bike (evening of 2026-12-27): "you can make your suit a clothing style
  that has this style. And we can also make a head that has a helmet and 3 different cowboy hats. One with
  … round sunglasses on it … not too much looking down … Another normal cowboy hat with a little bit of a
  different shape … And the third one with crocodile teeth all around … And also an army hat, you know,
  those American Vietnam army hats … And when you have a hat, you don't have the antennas like going
  through them. … Same with the glass bubble."
- "the choose your robot menu should be like the same menu as when you design your robot … And you can also
  randomize it. You can take some pre-made characters. And one should be that Chrome space robots, as we
  had, but adapted to the modern robot shape."

## The way in

"Build a robot" in the Rebel town, and the map of all pages. "Rebel town" leads back.

## What you see

- The robot stands on a round turntable in the sand, with a planet rising behind the dunes. The
  other places are the same in the evening, a deck in orbit, and plain sand: one soft sky into one
  floor, with nothing else in it, not even the turntable.
- No place has rings in its sky (they were there at first).
- Drag to the side to spin it; let go and it runs on a little. Drag down to see it from above and up to
  see it from below, never from under the sand. The arrow keys do both too. Pinch or use the wheel to
  come closer. Left alone for a few seconds it turns slowly by itself, but not for
  somebody who asked for less motion.
- The panel is a card on the right, or a sheet along the bottom of a phone (up to 760 px wide). Its
  areas: Start, Head, Body, Back, Clothes, Paint, Place. On Head the camera comes close to the head, on
  Chest and Arms to the chest; on Back the robot turns its back to you.
- "Walk" lets the robot walk on the spot, on the same feet as everybody in the towns
  (`components/space/walker.ts`); pressed again it stands at ease.
- The menu is made like the robot. Its frame wears the robot's main paint, old and chipped, held by four
  screws, and changes with it. What is in it is dark iron, with typewritten labels.
- You choose in it as in Sky Maps, Vikash's app ("use menu styles from Sky Maps for making the choices of
  gear"): one strip with a lamp for each area, folder tabs for the parts of the open area, and boxes for
  the choices of one part at a time, the chosen one lit from below. An area opens at the part you left.
  Paint's lamp has the colour of the robot.
- "Surprise me" makes another robot by chance, in the same place.

## Before a fight

`<RobotBuilder fight={{ label, onDone, build, leave }} />` is the same page as the "Choose your robot" menu.

- It opens on the ready-made characters, with "Your robot" first; the one you have is lit. "Surprise me" is
  in the header, and every part can be changed as in the builder.
- One main button over the panel, named by `label`, hands over the robot you see; "Leave" goes back.
- Your own robot is safe there: nothing is kept until you press "Make it mine", which shows only while the
  robot you see is another one.

## What can be chosen

All of it is listed in `lib/art/robot-build.ts`; a new part is one line there.

- **Start**: ready-made robots. The first one is Vikash's choice for the main robot, `YELLOW_ROBOTS.hero`
  of the Rebel cast: faded ochre, one glass eye, a round chest, thin metal legs with oval knee pads, no
  cables, and no discs on its shoulder plates. "Red Coat" is his second choice, `.coat`. "Red Cap" is the poncho robot with two glass eyes in
  place of the slanted ones.
  "Chrome" is the game's first main character on today's body: polished metal, the round helmet with a line
  of light round its glass, a lamp on his chest, two oxygen bottles.
- **Head**: the head, its size (whole, or small without the lower part), eyes, mouth and chin, ears,
  what is on top, and what is worn over it. A small head, and a head whose
  own shape is a mouth, take no other mouth. On top can be a glass dome too, empty or with a brain or a
  frog in it. Two heads are only a lamp: with them there is nothing else to choose but the
  bubble or a helmet.
- **Hats**, in Head: one thing at a time. Three cowboy hats (sand-brown with round copper goggles pushed up
  on it and a nearly level brim; dark and flat on top; black-brown with crocodile teeth in its band), a
  soft jungle hat and a steel helmet under a camouflage cover, a rider's helmet, a space helmet, or the
  glass bubble.
  - A hat takes the size of the head it is on, and works on every head but the two lamps. It takes the
    place of what is on top. Ears that stand up lie back under the brim.
  - The rider's helmet goes over the whole head: a round shell in the robot's main paint with one black
    glass from temple to temple. The space helmet is as good as a ball, with a thin line of the robot's light
    round its glass. While one of them is on, the rest of the head has nothing to choose; "Nothing"
    gives your head back.
  - The bubble makes itself big enough for all of the head.
  - No antenna is ever drawn under a hat, a helmet or the bubble, neither those of the ears nor those on top.
- **Body**: the chest, one of seven or one of the nine simple torsos of `components/robots/torsos.ts`
  ("not too complex and nice from behind"); the arms; painted or bare forearms; slim, classic or big. Cables from the head to
  the shoulders are "not necessary", so there is no choice of them.
- **Back**: nothing, the first robot's two oxygen bottles, four lighter ones (two slim, one slim,
  two small, one slung across), three tanks, all in the robot's own paint; a twin jetpack, a
  rocket or a wing pack; or one of eight capes in any of the jacket colours: long, short, over one
  shoulder, two tails, torn, the great cape, with a hood, striped ("the ability to wear different
  capes that work well with the movement"). Each pack sits on whatever covers the back, coat or metal.
  The cape is worked out as real cloth: it blows in the wind while the robot stands, streams when it
  walks, and swings out when you spin it. It takes the place of a pack.
- **Clothes**: the rider's suit, one piece from the neck to the boots in the colour you choose (it starts in
  ochre), with a black vest of hard pads, black gloves, knee pads and boots; with it the chest, arms and legs
  have nothing to choose. Or a jacket and its colour; loose trousers, trousers in boots, or thin metal legs; the cloth;
  oval pads on the knees. The poncho is one whole piece: the arms come out under it, not through slits
  ("Poncho can be improved cause it cuts robot"). Six biker jackets and gilets, in black leather or
  sun-bleached denim, keep their own colour; in place of a dye you choose the Dust Riders' sign for the
  back or none, and for the sleeves down to the hands or rolled up. With them go black leather trousers,
  jeans, and tall black boots (`drive-biker-gangs.md`).
- **Paint**: a main and a second paint, from twelve pots or any colour mixed by hand; old chipped paint,
  bare metal or chrome; the metal parts; the lights.

Left out: the slanted slots, the cracked face, eyes that look out sideways, and the trumpet ears. A red
crest is for a leader, so "Surprise me" never gives one.

## Where it is kept

`lib/my-robot.ts` keeps it in two places: at once in this browser (`robot-builder:robot`), and a
moment after your last tap in your account, when you are signed in (`user_prefs` in Supabase, key
`drive.robot`, one row per person behind `auth.uid()`). Each copy says when it was built, and the
newest one wins, so your robot is there on every device you sign in on. The game asks your account
for at most a second and a half, then goes on with the robot of this device. A newer robot that
arrives while you are already building does not take your work away. Whatever is read is checked, and
an unknown part becomes the first robot's. If the browser keeps nothing, the panel says so.

## You play it

"Make ability to play the robot we made. That's the one we use for the story mode" (2026-12-27). The
robot you built is the main character of the game: in the mothership, in both towns, on the lizard,
on the shark, and in story mode (`drive-mothership.md`, "Your robot"). Head, paint, coat, back pack,
glass bubble, size and cape all come with it, and it walks, runs, aims, shoots and rides as the
yellow robot does. Until you build one, you play the yellow robot, which is also what the builder
starts from.

- Riding, a long coat falls out over both sides of the saddle, behind the thighs.
- A poncho opens in front for the arm that aims; its back stays hanging.
- `components/mothership/your-robot.ts`: `yourBody(env, fine)` for whoever poses it, and
  `yourCape(body, env, fine)` once it stands; `buildYou('yellow', …)` does both.

## Parts for the rest of the game

- `components/robot-builder/Workshop.tsx`: the menu itself, for anything that is picked or built: the framed
  panel, the strip of areas, folder tabs, boxes and pots of paint, and the stage you spin with a finger. It
  takes any scene that is a `StageScene`.
- `components/robots/packs.ts`: the back packs. `PACKS.jets(site)`, hung at `behind(chest)`.
- `components/robots/hats.ts` (`hat` in a head's recipe), `components/robots/helmets.ts` (a recipe
  `{ helmet: 'rider' | 'space', … }`), `components/mothership/rider-suit.ts` (`riderSuit(bones, mats, dye)`, or `suit`
  in the choice of `rebelRobot`).
- `components/robots/bubble.ts`: `glassBubble(site)`, in the head's own space.
- `components/robots/cape.ts`: `buildCape(kind, …)` for any of `CAPES`, then
  `cape.go(dt, { wind, spin, floor })` after every pose; `floor` is the ground, or the back of what its
  owner rides. For anybody on the bones of `components/mothership/cowboy.ts`.
- `components/robot-builder/body.ts`: `buildRobot(build, env, fine)` gives a whole robot from choices.

## The same stage for a bike

The hover bikes have their garage on this stage and in this menu (`drive-bike.md`, "The garage").
`BuilderScene` takes what stands on its plate from `make`, how much of it to show from `viewOf`, and how wide
the plate is from `plate`; the robot's page uses its own.

## States

- Before the 3D is loaded: "Landing on Mars…". If WebGL is off: a message that says so.
- A new part is built a moment after the tap; quick taps only build the last one.
