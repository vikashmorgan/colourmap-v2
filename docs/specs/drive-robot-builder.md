# Robot creator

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
- On the menu: it "needs to look a bit like the robot designs itself, like a bit mechanical … it's the components
  of the robots themselves that create the blocks and the sections." Of three examples: ochre plates on top for
  the sections, "It slides and scrolls"; below them "when you're in heads and you see all the heads, that's good …
  And then you can zoom into the head or zoom back into the body"; "a feeling of having … an object that you
  show. And then there's an animation where you take the menu, like it looks at the hand and it picks it, and
  then you can see the menu on the machine"; an upper part that is "not just flat", without the little spring.
- "the robot does a few movements. Sometimes when you're looking at the body, it looks like a kung fu kick or like a
  punch or two, and like he puts his arms up, or … one fist, like showing his muscles, arms up, like a gorilla."
- With two pictures: "The orange one with the wheel around, and the beige one that's like a concept art. So we
  need this for when we choose a robot and when we create our robot."

- 2026-12-31: "ability to design your robot to go with you ship"; "a quick match the ship tool. For paints. And
  randomize with same paints palette"; "ability to save ur favourite ship and robot designs"; "Clear robot creator
  tab at starting menu".

- 2026-12-31, on that: "Show me robot creator. With aliens in it. When u randomize it also shows aliens"; "And
  option for clothing after"; with a picture of the shelves: "Brown chocolate bground blocks add confusion. Make it
  united" (one even background).

## The way in

"Robot creator" on the main menu (`drive-main-menu.md`), "Robot" beside the parts of your ship in the Space menu and at
the hangar's pod, "Your robot" in free roam, "Build a robot" in the Rebel town, and the map of all pages. The link at the
top leads back to the main menu, your ship or the hangar if you came from there (`?from=`), else to the Rebel town.
From the ship and the hangar it opens on Ship.
"Small robots" leads to the bench of the little ones (`drive-small-robots.md`).

## What you see

- It begins on a **drawing**. While you build, it is a sheet of squared paper: the robot in the middle, round it
  pictures and names of what it has on its head, chest, arms or back, and legs, with a thin line to each. They
  change with the robot. On a low phone only the upper two are there. While you choose a robot before a fight, it is
  burnt orange with the thin wheel of an instrument turning slowly behind the robot. The drawing is on the page;
  the 3D picture over it is clear, with only the robot's shadow.
- Other places, in Place: a day on Mars, on a round turntable in the sand with a planet rising behind the dunes;
  the same in the evening; a deck in orbit; and plain sand: one soft sky into one floor, with nothing else in it,
  not even the turntable. A robot kept on Mars before the drawing was there begins at the drawing.
- No place has rings in its sky (they were there at first).
- Drag to the side to spin it; let go and it runs on a little. Drag down to see it from above and up to
  see it from below, never from under the sand. The arrow keys do both too. Pinch or use the wheel to
  come closer. Left alone for a few seconds it turns slowly by itself, but not for
  somebody who asked for less motion.
- The panel is a card on the right, or a sheet along the bottom of a phone (up to 760 px wide, or any upright screen).
  A phone whose browser has "Desktop site" on says it is 980 px wide: held upright it gets the sheet too, with everything
  twice as big. The browser never stays zoomed in here (`lib/page-zoom.ts`). Its
  areas: Start, Clothes, Saved, Head, Body, Back, Paint, Ship, Place. On Head the camera comes close to the head, on
  Chest and Arms to the chest; on Back the robot turns its back to you.
- "Walk" lets the robot walk on the spot, on the same feet as everybody in the towns
  (`components/space/walker.ts`); pressed again it stands at ease.
- "Zoom in" goes to what you are choosing, or to the head; "Zoom out" shows the whole body, and stays there while you
  pick, until you open another area.
- **The menu is a machine in the robot's hands**, made in 3D of the same plates, screws, hoses and ears as the
  robots, in the paint and finish of the robot you see (`components/robots/machine.ts`). Its upper part stands out
  over the rest and has an aerial with a small light; the robot's thumbs hold it from below.
  - On top is a row of bolted plates that slides: one for each area, each with a glass eye. The open one is
    cream and its eye is lit.
  - On its screen are the parts of the open area (where there is more than one), then shelves with the choices of
    one part at a time. Behind all of them is one even dark wall; each row stands on a thin ledge in
    the robot's paint, with the names straight on the wall, and there are no more ledges than rows. On the shelf stands
    the part itself; a paint or a dye is a can.
    The chosen one has light behind it, and is in sight when you open the part. An area opens at the part you left.
- **He picks it up**: when the page opens, the robot looks at his open hand, takes the small machine from his hip
  and holds it before his face; there it grows out of his hand into yours. It takes under two seconds, and at
  most four on a slow phone. Who asked for less motion has the menu at once.
- **He moves**: when you look at the whole robot and leave it alone for five seconds, it shows its muscles, a kung fu
  kick, one fist up, or two punches, in turn. Not while you hold it, while it walks, close by, or for somebody who
  asked for less motion.
- "Surprise me" makes another robot or alien by chance, in the same place: two in five are aliens.

## Aliens

You can be one of the game's blue aliens (`drive-blue-aliens.md`) in place of a robot, and play as one everywhere.

- **Start** has Robots, Aliens, and "Then clothes", which opens Clothes: first who you are, then what you wear.
- Eight are ready-made, each dressed: Quiff, Dog ears, One eye, Pineapple, Long ears, Veils, Fin ears, Roots.
- **Head** has the eight faces, glasses (none, black sunglasses, speed glasses, welding goggles) and the glass bubble for
  the three whose hair fits in it. Another face keeps the clothes and comes in its own skin. No hats: there is hair.
- **Paint** has the skin: seven colours, the ones the aliens of the game have, blue to violet and two reds, never green.
  Hair, fins and ears change with it. Only a pack on the back is painted besides.
- **Clothes** and capes are the robots' own, but no bare metal legs or feet and no knee pads. In the rider's suit only the
  head shows.
- Surprise me gives an alien no Russian army clothes ("the Russians … are only robots"); you can still choose them.
- Shuffle, same paints: an alien keeps its skin; a robot that becomes one gets the skin nearest to its paint, and the
  other way round. Match ship gives an alien the skin nearest to the ship; the ship takes the colour of the skin.
- The machine in its hands is in the colour of the skin.
- Code: `kind`, `skin` and `shades` in `lib/art/robot-build.ts`; `components/aliens/worn.ts` puts the flesh on the bones.

## With your ship

- **With ship** hangs your ship over the robot; pressed again it goes. It is the ship you fly, in its own metal, light
  and fire, at a size that fits the picture. Both turn together under your finger, each on its own spot, so neither
  ever hides the other. It stays while you go through the other areas. Match ship and the Ship area bring it too.
- **Match ship** gives the robot the ship's paints in one tap: its colour, a second paint that stands out from it, the
  finish (a metal ship makes a metal robot, polished when the ship is clean), the metal parts, the lights in the
  colour of the neon, and the nearest dye for its clothes. Its shape stays.
- **Shuffle, same paints** makes another robot by chance in the paints it wears: head, body, gear and clothes change;
  paints, finish, lights, dyes, cloth and star stay. Clothes that have colours of their own never come. Mostly he
  wears no jacket, because the few dyes are all warm and it is his paint that goes with the ship.
- **Ship**, an area of its own: Match, with both ways (robot like ship, ship like robot), then the ship, its metal,
  finish, reactors, neon, neon lines, windows and, on an open ship, the front window. It is
  the same ship as in the Space menu, at the pod and in free roam
  (`drive-space.md`, "Round 40"), kept in the same place. Reactors shows them from behind.
- Ship like robot takes the nearest of the ship's colours; reactors, windows and the kind of ship stay.
- Code: `lib/art/robot-ship.ts` (who takes what), `components/robot-builder/ship.ts` (the ship and its pictures),
  `lib/my-ship.ts` (where it is kept).

## Your favourites

- **Save** keeps the robot you see, and the ship too when it hangs there. The button then says Saved; pressed again
  it takes that design out.
- **Saved**, the second area, has them in three rows: Robots, Together, Ships. A robot or a ship is put on by
  itself, Together puts on both. They stand there as they look, named by paint and head, or metal and ship.
- Thirty are kept, the newest first; then the oldest goes. The same design is there once.
- On this device at once, and in your account when you are signed in (`user_prefs`, key `drive.favourites`). What
  two devices saved is put together, and what you took out on one does not come back from the other
  (`lib/art/favourites.ts`, `lib/my-favourites.ts`).
- Before a fight the saved robots are there to choose from; there is no Save and no ship.

## Before a fight

`<RobotBuilder fight={{ label, onDone, build, leave }} />` is the same page as the "Choose your robot" menu.

- It opens on the ready-made robots, the aliens beside them, with "Your robot" first; the one you have is lit. "Surprise me" is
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
- **Hats**, in Head: one thing at a time. Four cowboy hats (the wide low one of whoever walks the canyon; sand-brown with round copper goggles pushed up
  on it and a nearly level brim; dark and flat on top; black-brown with crocodile teeth in its band), a
  soft jungle hat and a steel helmet under a camouflage cover, a hood, a racer's helmet, a rider's helmet, a space helmet, or the
  glass bubble.
  - A hat takes the size of the head it is on, and works on every head but the two lamps. It takes the
    place of what is on top. Ears that stand up lie back under the brim.
  - The hood is cut from the colour of the jacket. It fits any head but the two lamps, and like a hat it takes
    the place of what is on top.
  - The racer's helmet is the one of the old racers at the canyon's saloon: a worn shell with a stripe and a
    short peak, open at the face, with one bar of light behind black glass.
  - The rider's helmet goes over the whole head: a round shell in the robot's main paint with one black
    glass from temple to temple. The space helmet is as good as a ball, with a thin line of the robot's light
    round its glass. While one of them is on, the rest of the head has nothing to choose; "Nothing"
    gives your head back.
  - The bubble makes itself big enough for all of the head.
  - No antenna is ever drawn under a hat, a helmet or the bubble, neither those of the ears nor those on top.
- **Hat tilt**, in Head, only with a hat on. Asked 2026-12-29: "you can play with the tilt when you're defining
  your robot … a bit more tilted, to be a bit more loose and stylish". Loose (a little to one side and back, how
  every hat sits until you choose), to the left, to the right, pushed back, or straight. None comes further down
  over the eyes. The head goes up into the hat at the same angle, so no gap shows; an ear under the low side makes
  room.
- **Caps**, among the hats, asked 2026-12-29: "do a few communist Russian caps. With star … for robots these",
  and on the pictures "the others for the robots". A miner's helmet with a lit lamp, an officer's peaked cap, a
  soldier's side cap, a pointed felt cap with a big star, and a grey fur hat with its flaps tied up. The only
  sign on them is the star, in old red enamel; on the officer's cap two brass pickaxes cross behind it, because
  the generals of the robo-communists came up out of the mines. The Siberian hat belongs to the lizard (`drive-bike-racers.md`).
- **Body**: the chest, one of seven or one of the nine simple torsos of `components/robots/torsos.ts`
  ("not too complex and nice from behind"); the arms; painted or bare forearms; slim, classic or big. Cables from the head to
  the shoulders are "not necessary", so there is no choice of them.
- **Back**: nothing, the first robot's two oxygen bottles, four lighter ones (two slim, one slim,
  two small, one slung across), three tanks, all in the robot's own paint; a twin jetpack, a
  rocket, a wing pack or a traveller's bundle (a rolled blanket, bags and a pot); four leather bags and old air bottles (`drive-army-coats.md`); or one of eight capes in any of the jacket colours: long, short, over one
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
  jeans, and tall black boots (`drive-biker-gangs.md`). Four calm shirts of the late sixties, a
  fringed suede jacket and a sheepskin gilet keep their own colour too, with bell bottoms and corduroy to go
  with them (`drive-groovy-clothes.md`).
  Thirteen Russian army coats, seven old (a cosmonaut's suit among them) and six futuristic, four of them of fur, with their trousers and boots
  (`drive-army-coats.md`).
- **Paint**: a main and a second paint, from twelve pots or any colour mixed by hand; old chipped paint,
  bare metal or chrome; the metal parts; the lights; and a big faded star, none, on the chest or on the back.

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

- `components/robot-builder/Workshop.tsx`: the menu itself, for anything that is picked or built: the machine, the
  row of areas, shelves, cans of paint, and the stage you spin with a finger. It takes any scene that is a
  `StageScene`; with `handed`, one that has `pickUp` hands the machine over; without it the menu is there from the start. `behind` is
  drawn behind the canvas.
- `components/robots/machine.ts`: the machine for any size: `layoutOf(size)` says where its screen, its row and its
  foot are, `drawMachine(canvas, size, tone)` draws it. `components/robots/menu-parts.ts`: plates, tags, shelf
  and can as pictures, `menuPieces(tone, ratio, kinds)`.
- `components/robot-builder/moves.ts`: `strike(body, { kind, at })` for any body on the bones of
  `components/mothership/cowboy.ts`; `robot.take(true)` puts the small machine in his hand.
- **Pictures of the parts**: `public/robot-builder/parts/<list>-<id>.webp`, 256 by 216 pixels, made with
  `components/robot-builder/portrait.ts`. A new choice needs its picture; a test says which one is missing. Colours need
  none.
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
