# Drive: inside the motherships (walking mode)

Route: `/geometry-field/mothership`. Rules: `lib/art/mothership.ts`. Rooms: `components/mothership/rooms.ts`.
Characters: `components/mothership/rebels.ts`. Scene: `components/mothership/scene.ts`. Panel: `components/Mothership.tsx`.

## Why

Asked 2026-12-19: "work on more of it. Like the inside universe … different rooms. And you make
those rooms big. Like focusing on the Rebels base … the main ship room. Like a command room …
gates between them … A secret, sacred room with stairs. And you activate them, and then you have the
temple down there. With a figure and holy light"; "the main hall with the ships and the triangular
portal to get out … The ships are on the sides, like aligned, left and right"; "in the main hall,
the takeoff zone … the triangle and the distance and the perspective. I want like the circular pod
from which you take off, and that's where you can like choose your ship … you get a different ship
on the pod … each ship has like a bit of different powers."

Look, from his pictures (space/inspiration/round5/): super modern, round porthole windows, never
blue; dark with light effects; orange fields filling round windows or orange neon round them and
round doors; lit stair edges; a bit darker than the references. Doors are tall pills edged in
orange neon with symmetric banners carrying the Rebel emblem on both sides.

## What it is

You walk as **your robot**, the one you built, or the yellow robot until you build one (see below), in third person; the camera follows
behind and above you. A header names the mothership and the room; buttons switch between
the **Rebels** and the **Pirates** mothership and go to **Space**.

### The Rebel mothership

All rooms run along one line, joined by corridors with orange floor lines and pill doors that slide
open as you come near (and shut behind you). Two Nomad guards with upright shock-fork lances stand at
each door.

1. **Takeoff hall** (68 m wide, 170 m long, 34 m high): ribs overhead, round orange windows down
   both walls, two lines of runway lights, ten ships parked on pads aligned left and right (every
   Ember kind), and at the far end, in perspective, the **triangle gate** (second pass from his runway pictures,
   2026-12-20), rebuilt 2026-12-25 with a real tunnel behind it: see "The triangle gate" below. Rows of
   cream lights run along both floor edges. A Hunter and two Lanterns pace the hall;
   three Garage robots (Spindle, Rusk, Orbit) work round your ship.
2. **The launch pod**: a big round lit pad in the left row of parked ships, so the hall's middle
   stays a free walkway to the gate (asked 2026-12-21: "make sure that the main corridor is free").
   As your ship lines up to launch it slides out over the middle. Your ship sits on it. Stand by
   it and a picker shows the ship's name, its power (the same traits as in Space: see
   docs/specs/drive-space.md) and arrows to change it; the ship on the pod swaps.
   Under them are the same metals, finishes, reactors, neon and hull as in the SPACE menu, painted on at once. **Board your
   ship**: it lifts, slides out, lines up with the gate and boosts through the triangle and down the
   tunnel behind it, and you come out in the Space battle with that ship (no menu).
3. **Command room** (round, 30 m): a ring of round orange windows, consoles round a holo-table
   showing the battle, a dais with lit stair edges, and the great **red-pink halo** of light under
   the ceiling. Commander Warden (the Garage robot) stands here and briefs you.
4. **Sacred room** (round, 22 m): dark, columns, neon-rimmed windows, and a great **seal** in the
   floor with the Rebel emblem. **Open the seal**: it slides apart and stairs of light lead down,
   their edges lighting one by one, between two walls. The camera stays above the steps all the way
   down, and the stair comes out through an opening in the temple's wall.
5. **The temple** (20 m below): arches filled with an orange glow round a pedestal with a golden
   figure under a shaft of holy light. **Kneel before the figure** and the light pours down.
   In the arch to the right of the figure hangs **Dalí's golden door**: step through and you are in his
   throne room; the ship stands still until you come back (`drive-dali.md`).

### The pirate mothership: the ball room

You come in down **the neon tube** (asked 2026-12-21: "show me … the corridor inside the pirate
ships"): a round dark metal tube 70 m long with a flat deck, red and orange neon circles every 5 m
pulsing toward the hall, a red line down each side of the deck, always dimly lit red. Down the
middle runs a **moving walkway** like an airport's (asked 2026-12-21: "a speed carpet … so u move
faster through it … automatic on both directions"): two dark belts with thin red edges and amber
chevrons sliding along. Keep right: the belt on your right carries you in toward the hall, the other back out, at
7 m/s on top of your own walk; standing on a belt is enough to ride it. It opens into
a dark grey round hall (46 m) with a huge sphere floating over a broken ring platform. On the far
wall stands the **launch portal**: the clockwork gate (as in Space) with stars inside, on a
platform, the way out to space (a look for now). It starts
dark; **Light it up** at the switch and red neon rings, the sphere's red glow and the windows all
come up at once.

In front of the ring stand **the pirates** (asked 2026-12-26: "yeah, all of them"; `drive-pirates.md`):
Captain Hask, Dray, Tamber and three robot lizards. In the dark you see them only by a low warm lamp
and their own lights; it comes up with the switch. They breathe, turn their heads to you when you are
within 14 m, let nobody closer than 1.9 m, and **Talk to …** within reach says their one line.

From the ball room, "Draw your light blade" opens the light blade fight (`drive-blade.md`).

### The Rebels

- **Desert people, but not Dune** (2026-12-26: "Rebels are a bit like desert people. But we have to
  make it like differentiated from Dune … Desert cloth."). Layers of woven, striped, mended cloth in
  faded burgundy, ochre and old cream, dulled by the sand, with sewn patches and fringed hems; worn
  leather, bronze and chrome. Never black body suits, nose tubes or plain beige robes. One set of
  dyes for all of them: `DYE` in `components/mothership/cowboy.ts`.
- **Hunter, the cowboy** (rebuilt after 2026-12-26: "we already have a cowboy in the rebels, but he's
  not super well done"). From his picture: a wide worn hat with a pinched crown, curled brim, band
  and buckle; a dark plated mask with one glowing orange line across the visor (it takes the place of
  the ski goggles he wore) and round ear pieces; a big turned-up collar over a wound, striped
  burgundy scarf; a long leather coat with a short cape, rubbed pale at its edges, torn at the hem
  and mended with two sewn patches. A belt of lit cells
  across his chest, a pistol low on his right, boots with spurs. The line
  of light always shows under the brim. The coat is split in front and behind and swings with his
  legs. `components/mothership/cowboy.ts`.
- **His laser machine gun** (2026-12-26: "his laser machine gun … on his back, so he looks cool for
  when he walks"). Slung across his back, muzzle over his left shoulder: six thin barrels round a rod
  of amber light, a flared muzzle, a drum of lit cells, a leather stock. A torn strip of burgundy
  cloth is tied behind the muzzle. It rolls a little with each step, the cloth lifts as he walks and
  its light breathes. He wears it for now; he does not fire it. `components/mothership/back-gun.ts`.
- **Nomad** (rebuilt with him): a deep hood filled by one face of black glass, with
  no goggles and no gap: the glass runs up to the cloth all round (2026-12-26: "it's all black glass,
  and goes to the top where it meets with the tissue on top"), an ochre cowl, a long woven cloak pinned at his right shoulder over a worn jacket: burgundy
  with ochre and cream bands that follow its fringed hem, patched where it tore; belts and pouches, steel on his forearms. He holds his lance in a closed fist, straight up, its foot on
  the floor: a dark shaft bound in leather with an electric fork on top. He guards the
  doors. `components/mothership/nomad.ts`.
- **His shock fork** (2026-12-26: "just like 2 bars, one shorter than the other … some kind of a
  2-bar fork that can kind of like electrify the people. But it's like warm orange electricity"). It
  takes the place of the red spade. Two steel bars on a bronze yoke, copper wound round their feet; a
  thin orange spark climbs between them and leaps off the short one. To strike, he brings the lance
  down at someone in front of him and the electricity jumps there and crawls over them. Nobody in the
  mothership is struck yet: he only stands guard. `components/mothership/shock-fork.ts`.
- **The bare robots** (2026-12-26, with a picture of the Hunter: "Show me more robot heads like that
  without the cowboy hat … without clothes under the jacket, so it's all like robotic breastplate, and
  without the scarf"). Five heads from the Hunter's, always a dark visor, plates on the jaw and round
  ear pieces: 1 plain, 2 two swept antennas, 3 a crest, 4 glass up over the forehead, 5 a heavy brow
  and one long antenna. "keep the antennas straight." The warm line of light on the visor can be left
  off ("without the yellow line to see how it would look"). Number 6 is gone ("the one I like the
  least"), and so are the open ribs, the belt button and the yellow light on the chest; two of them
  have a small disc of black glass there instead.
  - Crests of number 3: a **Roman brush** ("much more like a Roman helmet with the red brosse on top"),
    stiff bristles in a bronze holder along the crown, as high in front as on top
    ("has to be higher on the front part") and shorter down the back. The holder starts well above the
    brow and the front bristles reach forward from there, so the forehead is bare ("a bit more
    forehead … the top part stays up as it is"). Most are sand-coloured or the brown of the fur
    jackets; red is for a leader ("we don't need as many ones with the red one"). It fits any head
    whose middle line it is given (`roman-brush.ts`); or a **fish's
    fin** ("needs to look more like fish fins"), bronze spines with a skin of metal between them and a
    notched edge, in three shapes: sail, spines, tail.
  - Where they are: five in the Rebel town (`drive-towns.md`), and a captain who walks the hangar in place
    of one of the Lanterns. Uncle Jim, the boss, comes out of the robot builder and wears a hat, so nobody has the
    red crest now; the captains have the chest
    of bands under their long coats; the grille and the pistons are kept for others.
    `components/mothership/rebel-cast.ts`.
  - Jackets, always open, "more straight, more loose", in one fall from the shoulder: a **captain's
    coat** on 2, 4 and 5 ("a bit like a blazer but more pirate, like captain style of jacket"), whose
    lapels run down the whole open front into long tails, with folded cuffs and dull bronze buttons; a
    **pilot's jacket** on 1 and 3 ("Second World War Air Force sort of jackets … with the fur on the
    sides"), short and gathered at the waist, with sheepskin on its collar, edges, cuffs and hem, and
    no badges.
  - An **officer's coat** (asked 2026-12-27: "the jackets have to be opened with un col haut. A bit 1800
    Napoleon armies … le col relevé"), `coat` in a `RobotChoice`: the same coat with a stiff collar standing up
    to the jaw, wide facings with six buttons a side, cut away from the waist, and whole sleeves with wide
    cuffs. The robots of the Pirate town and the outpost wear it (`drive-towns.md`, "People").
  - **Thin robots** (2026-12-27, for the yellow hero: "thinner, like lower bodies, like from the
    inspirations … oval pads on the knees, not too low … maybe 1 or 2 cables from his shoulders").
    Parts anybody on these bones can wear (`thin-robot.ts`), off unless asked for: metal legs with a
    wheel at the hip and two slim shells (`legs: 'thin'`, the one case without trousers), trousers and
    waist taken in (`slim`), an oval pad whose middle is on the knee joint (`pads`, in the robot's paint
    or ribbed leather), cables that follow the arm (`cables`: two into the arm, one ribbed hose, or one
    down each side of the neck), and forearms in the robot's own paint (`hands: 'paint'`, or `'two paints'`).
    Thin legs have a shin a quarter longer than the thigh, so the knees sit high ("make the lower legs a
    bit longer to give it a bit more of a robo feel"). Their thighs are widest at the hip, on the upper and
    outer side, where the shell runs up over the wheel ("the hanches need to be a bit thicker"). The round lids on the shoulder plates of the shield
    chest can be left off (`discs: false`).
  - **The yellow robots** (`YELLOW_ROBOTS` in `rebel-cast.ts`; 2026-12-27, picked from four). `hero`, the
    default: a block head with one glass eye, the shield chest, no coat, no lids on the shoulder plates
    ("I just delete the 2 pads on the side"). `coat`, the second choice: a crate head with lines of light,
    in the long burgundy coat. Neither has cables ("not necessary … not so good right now"). `hero` is the main character
    you play until you build your own: "our main guy to be an ochre yellow paint robot instead". On a
    phone he is built with less detail.
  - **Your robot** (`your-robot.ts`; 2026-12-27: "make ability to play the robot we made"). The robot of
    the robot builder (`drive-robot-builder.md`, "You play it") takes the yellow robot's place, with all
    it wears and carries.
  - **His ray gun** (`pocket-rays.ts`, `hand-guns.ts`; 2026-12-27, about the big ray gun: "make it just a
    pistol. The space gun that he carries is too big. It doesn't look cool", then "they need to look more
    like ray guns and laser guns"; picked from four: "This one a little bit bigger"). The old space gun,
    for one hand, about 38 cm: a drop in his own chipped paint with one fin, three rings on a glass tube
    of light, a brass ball where the ray leaves. It stands in for the ray gun in his hand; for the machine
    gun he has the same one, longer, with five rings. They shoot exactly as those do, with a smaller light
    at the mouth. His fingers are shut round the grip, the first one along the trigger guard. The other
    characters keep the big ray guns.
  - **His cape** (`rebel-cape.ts`, `CapePick`; 2026-12-27: "add the ability to wear different capes that
    work well with the movement"). It is the cape your robot was built with; one button in the
    hangar and the towns goes round the eight of `components/robots/cape.ts`, and changes your robot, so
    the choice holds everywhere. A cape takes the place of a back pack, which comes back after the last
    one. It is real cloth: it hangs when he stands, streams with his own speed, stays behind
    when he turns, and lies on the back of what he rides. Only your own robot has capes.
  - **Torsos** (`components/robots/torsos.ts`; 2026-12-27: "More torso options that are not too complex
    and nice from behind"): drum (a hatch with a wheel behind), pebble (all one paint, a yoke seam), wedge
    (a V), coin (a round lid on both faces; "no need for eyes on the back", no fan, no great glass), motor (engine vents), beetle (wing cases), twin (two tins) and
    tortoise (six-sided plates). A plain front, one thing behind, flat enough for a coat or a pack.
    `torso` on a robot's choice; `body` still says which arms. For the robot builder.
  - The lapel of the captain's coat is narrow enough that its whole edge shows beside the arms
    (2026-12-27: "the blazer part … in leather, is disappearing into the arms … make that a bit thinner").
  - All of them wear trousers (2026-12-27: "Give robots pants rather than letting them look like they're
    wearing a Speedo"): one piece of desert cloth from a plain belt to the hem, with no gap or edge where
    the legs meet the body. Straight and loose, turned up over metal two-toed feet, on 1 (sand), 3 (the
    leader's burgundy with a stripe down the side) and 4 (dark brown); blousing into bucket boots, with
    quilted knee patches, on 2 (ochre) and 5 (faded stripes). `components/mothership/rebel-trousers.ts`.
    Between the legs they are cut like jeans: the middle stays whole down to a short level piece,
    low, never a high sharp V (2026-12-27: "a bit of a horizontal line … a little horizontal gap that's
    a bit lower"), and not baggier for it. The middle goes half with each thigh, so it follows when
    they sprint or sit astride. Every pair on a robot is cut so, whoever makes it.
  - Knee patches sit on the knee itself and bend with it (2026-12-27: "I need the knee pads to be a bit
    higher towards the knees in general").
  - **Ponchos** (2026-12-27: "Sometimes more simple, just beige. Maybe with a bit more dirty below or a
    few holes"): one plain cloth, longest in front and behind, frayed and dirty at the hem, with a V at
    the neck ("a bit of a v-neck, like ponchos usually have"), a hole or two and a slit each side for the arms, which carry it when they lift. The free arm hangs under it, never hand on hip: the elbow came through. One in four has two burgundy
    bands. `components/mothership/rebel-poncho.ts`.
  - **Bare hands and forearms** like the detective's (2026-12-27: "amazing … we can use that for some
    robots"): two shells over a dark core, a ball for a wrist, a filled hand ("not this empty square frame": one painted shell over a dark palm), under
    rolled-up sleeves. `components/mothership/rebel-hands.ts`.
  - **Painted heads and square chests** (2026-12-27: "Maybe the rebel robots can be the ones with the
    paint heads, a bit more angular shapes with paint on them"): any head of `drive-robot-heads.md`, with
    chest, shoulders and feet in its paint; the square chest has a hatch with one round glass.
    `components/mothership/rebel-crate.ts`.
  - Other chests, each with its own bare arms (his set of robot drawings and long coats: "Inspirations.
    Arms and breasts are cool. Don't copy them exactly"), for any of the heads: **grille**, two shells
    that meet on a slant with a round grille over one breast; **shield**, one smooth plate with a lip and
    a single slot, and bells on the forearms; **bands**, plates that lap over each other under a slanting
    belt, the forearms wound in burgundy cloth; **pistons**, short plates round an open breastbone, slim
    two-boned arms. All but the bands have a narrow waist of rings. With a jacket, its sleeves are rolled
    up so the arms show. `components/mothership/rebel-body.ts`.
  - On a phone the sheepskin and the brush have fewer, wider hairs. `components/mothership/rebel-heads.ts`, `rebel-jackets.ts`, `rebel-robot.ts`.
- They all stand on Lantern's bones, with knees and elbows, a little shorter than you. Their leather,
  folds and armour come from `components/mothership/tailor.ts`.
- **Feet on the ground** (2026-12-26: "I love the way the robots move together … Work on the ways the
  boots, the feet, and how it connects to the sand a little bit"). A foot that is down stays on its one
  place in the world until it leaves, whatever the speed; it lands on its heel, lies flat on the slope,
  and pushes off over its ball. In sand it sinks in about four centimetres, leaves its own print (a
  boot's tread, or a robot's two toes) with a lip of pushed-up sand, and a small puff of dust. On rock
  and in the hangar there is none of that. For anybody with hips and knees:
  `lib/art/footfall.ts` (where the feet are), `components/space/walker.ts` (the legs, the prints, the
  dust).
  - The body over them ("the body looks very rigid. It can have a bit more contrapposto style, you
    know, not too much, but a little bit more. More natural feeling of movement"): the hips go over
    the leg that stands and rise on its side, the shoulders tilt and turn the other way, a little
    late, the arms swing after them, and the head stays calm. Coming to a halt, the weight rests on
    one leg; the other foot is loose, a little in front, toes out. Each has their own amount of it
    and their own timing, so nobody marches in step (`lib/art/carriage.ts`). Whoever aims goes steady.
  - In the game: the Rebels who pace the hangar, and you wherever you go on foot: the hangar, the towns
    and the outpost, the desert. The detective keeps his own walk and his coat's swing, in time with
    these feet. The walkway in the pirate tube carries your feet along; standing on it you stand.
- **Your walk and your sprint** (2026-12-27: "better, like, walking fast movement. Now it looks like his
  whole legs are tense and moving the whole leg forward … if you run for a long time, it runs faster and
  he goes like sprinting and he does long jumps with his arms moving properly, like back and forth. And
  his head a bit forwards … after a few seconds of moving, he accelerates"). For whichever robot you
  built, Lantern and the detective.
  - **How fast**: you set off at a quick walk (4 m/s in the hangar, 4.4 in the towns, 6.5 in the desert,
    where it is a light run). Keep going for 2.4 s and you work up, over 1.8 s, to a sprint (11, 14 and
    11 m/s). With Shift held, or the stick pushed all the way, it starts after 0.8 s. Letting go, backing
    away or running into something starts it again. In the desert you do not sprint while you fire, or
    with anybody to fight within 45 m. `lib/art/on-foot.ts`.
  - **How it looks**: the faster, the more it is a run. The heel comes up behind, the knee comes through
    high and bent, the foot rolls off its toes. In a run both feet leave the ground between two steps;
    in a sprint these are long jumps, one leg reaching out and the other stretched behind. The elbows
    close, the arms drive back and forth against the legs, the body leans into it and the head goes
    ahead of it. The body is ahead of the legs, never left behind them (2026-12-27: "his body's very
    back and his legs are very front … his legs almost finish when they're vertical … when he runs, he
    can be even more like bending forward"): from a quick walk on, each foot lands nearly under him and
    pushes off well behind, and in a sprint he bends about thirty degrees forward. A foot that is down still never slides. The speed at which a walk turns into a run goes
    by the length of the leg, so the townspeople, who stroll, are as they were.
- **Your roll** (2026-12-27: "you roll and you give the direction and he rolls like backwards, sideways,
  left, right, or forward"), for whoever you play and wherever you are on your own two feet: the
  hangar, the towns, the outpost, the desert. Press Roll (R) and hold a direction; with none he rolls
  forward. When the stick points between two, the sides win over forward and back.
  - He keeps facing the same way, and so does the picture: you get clear without losing sight of who is
    in front of you. It takes 0.75 s and goes about 5 m; out of a sprint, forward goes further and he
    runs on at the same pace. Out of the others he stands. 0.2 s on his feet, then he can again.
  - Each way is its own: forward he dives over one shoulder, arms first; backward he sits down and goes
    over with his hands by his ears; to a side he drops that shoulder and lays that arm across his
    chest. Whatever part of him is lowest lies on the ground, and a cape comes along.
  - In a roll nothing gets hold of him: claws and bites snap where he was. He doesn't fire either.
  - A wall stops him as it does on foot. In a talk or a film there is no rolling.
  - Not in it: the radio tower and the light blade fights, which have their own poses.
- **Lanterns**: dark bulky suits; one with a solid orange visor, one with a neon rim round a dark
  visor, and you: bigger and beefier, with your own warm light. Their suits are
  rounded, not boxy: twin air tanks on the back, a round chest plate with a small glowing lamp,
  a padded waist ring.

- **Your helmet** (2026-12-24: from behind the chrome and "those 2 bottles of oxygen" looked "super
  cool … so simple", "but that golden bubble around his head was not great"; he picked this one from
  eight, "This one great"). It replaces the glowing ball: a round chrome helmet with a black glass
  face inside a thin line of warm light, small dark discs at the ears and a chrome neck ring. From
  behind it is plain chrome with one thin line of light at the nape. No halo round the head. The
  two tanks and the warm light on them stay as they were.
- **Your body** (asked 2026-12-26: "the design of our robot guy's body is not the same as in the arena …
  it feels very simple still … wider lower legs and bigger forearms"). One body everywhere: the
  hangar, the light blade fights and the lizard, all from `components/mothership/lantern-suit.ts`.
  Dark padded suit under chrome: one breastplate with the lamp in it, a ribbed belly, capped shoulders,
  big forearms that narrow at the wrist, wide lower legs over round boots, and one thin line of
  warm light at each wrist and shin. He has knees, elbows and closing hands: his knees fold as he
  walks and one foot is always on the floor. No boxes anywhere on him. The rim helmet and the two
  bottles are as they were.

- **Lantern** is one tap away: the big one, in the neon rim helmet.
- **Gone**: Shades, the man with round glasses and a black shirt (asked 2026-12-27: "Forget the
  first guy from the game").
- **Swapping**: you are always your own robot when you come to the game. One small button under the
  room's name goes round the three: "Play as the detective", "Play as Lantern", "Play as your
  robot". In
  the hangar you change on the spot. The swap also holds on the robot lizard (`drive-lizard.md`) and
  the golden shark, and only for this visit: nothing is kept on the device. In the light blade
  fight there is no such button: your robot and the detective cannot fence yet, and Lantern
  takes the blade for them.

### The robot detective

Asked 2026-12-26, by voice: "design him in 3D, without the hat, with that cool detective coat but
badass futuristic … and he's a robot with half of the brain a bit open", "he's this robot, but he
feels things so humanly", then "our new robot's main character. Also seen from back, the different
characters also seen from back, so then you can play them". An original character in the mood of a
noir detective, not a copy of anyone else's.

- **A new look** (asked 2026-12-26 and 27: "I really don't like Nick Valentine's head. I think it needs
  to be much more robot-y", "his shoulder plate doesn't work", "it needs to have a proper … col, a bit
  like a blazer … a bit like a captain coat", "I love the hands for Nick Valentine. Just his back has to
  be … just cloth"). It replaces the human face, the gears in the skull and the open spine.
- **Seen from behind**, as you mostly see him: whole brown cloth from the collar to the hem, split
  behind over his legs. No spine, no plates, no lights. He has no hair: "hair is not for robots".
- **His head**: a dark steel barrel with three round black lenses in bronze rings and big round ears
  like headphones. Nothing human in it.
- **His hat**: the tilted detective's hat, low and plain, dark brown felt with a black band and a wide
  brim (asked 2026-12-27: "brown jacket and wider hat"), no gear on it.
- **His coat**: a long captain's coat, always open: brown leather, a blazer collar all the way round,
  wide pointed lapels in glossy darker brown with a thin bronze edge, four flat buttons, shorter in
  front than behind.
- **Under it** (chosen 2026-12-27 out of three: "Old paint and black glass"): one square chest plate in
  old, chipped green paint with a round black glass in a bronze ring, over a dark ribbed waist. No tie.
- **More machine**: big bronze hands, open forearms with rods and red cables, and knees and shins of
  bare metal in old, chipped green paint.
- **He walks his own way**: heel first, rolling off the toes, arms heavy; from about half speed he
  leans in and runs. The coat follows his legs: the leg in front pushes it open, the calf behind
  lifts it, speed streams it back. Standing, he puts his weight on one leg, looks about, and his
  left hand trembles now and then.
- He is as tall as Lantern, holds the same guns in a closed right hand, and rides the lizard and
  the shark with the coat laid over the saddle.
- He is one mesh of under 40,000 triangles on a skeleton, in a file of under 1 MB
  (`public/models/detective.bin`) that is also kept for playing offline. Until it has come, the rest
  of the scene is there and he is not. Code: `components/mothership/detective.ts`; the walk:
  `lib/art/detective-walk.ts`.

### His amber (asked 2026-12-21, from his ski-goggles picture)

One orange for the Rebels: matte amber, yellower toward the edges, no white shine
(`components/space/amber.ts`: deep #b8521c, body #d9741f, edge #f2ac3a).

- **Visors**: the Lantern visors glow in the amber. Nobody wears the ski goggles any more: the
  Nomad's came off on 2026-12-26 for a face of black glass.
- **Windows**: every orange porthole fills with the amber, deeper in the middle, yellower at the rim.
- **The hangar (the shooting station)**: big round windows (15 m across) on both walls, every 24 m,
  looking out to space (stars through amber haze). Ceiling lamps run in a line, one after another,
  toward the triangle gate.
- **Triangles**: the hangar gate's ledges burn from gold at their inner edge to deep amber at their
  outer, and the carrier's triangle mouth seen from space is the amber too.

### The triangle gate (rebuilt 2026-12-25)

Asked: "from inside the mothership to outside through the triangle gate, and on the stairs that walk to
the spaceships … make that mothership gate more beautiful, feeling of depth when you go out of it".
Before, the gate was a flat picture of nested triangles, the launch camera flew through a parked ship,
the pod flashed back for a moment after the launch, and Space began with a cut.

- **A mouth of three deep ledges** of amber, stepping back into a triangle that goes on: a real launch
  tunnel, 210 m long, that shifts as you walk. Dark frames with a thin line of light stand all the way
  down it. Fine ribs of light run away from you toward space, and it warms from red to pale gold at its
  far end, where you see stars and a banded planet.
- **Its light is in the room**: a glow and faint grooves on the wall round it, and the whole gate
  mirrored in the dark floor. Never white, never blue.
- **You can walk in**, 34 m down the tunnel, and board your ship from there too.
- **Every ship has its own three steps**, 0.32 m each (yours 0.4 m), lit along their edges and clear of
  each other. You walk up them, and so do the crew and the crabs; nobody wades through them. The
  command room's dais is the same.
- **The launch is one shot**: the camera drops in behind your ship down the hall's free middle and goes
  after it through the gate, opening wider as you speed up. The panel is put away.
- **No cut into Space**: deep in the tunnel its light fills the screen, triangles streaming past, and
  goes on while Space is being built, however long that takes. Then it thins and you are in the last of
  the tunnel, flying out (docs/specs/drive-space.md, "Out of the triangle gate").
- With reduced motion set, the light is still.

### Air in the rooms (asked 2026-12-21)

Every room has air you can see: dust drifting slowly up and swaying, and soft shafts of light that fade toward the floor. The hangar has a line of ceiling lamps every 8 m, each with its shaft, and a pulse of light runs down the line toward the gate. The command room's holo-table throws a fan of light up from the table, with a polar grid of light. Over it hangs the commander's hologram (asked 2026-12-21: "a big Saturn planet, big as a hologram in the center … I don't need those rings going up and moving … maybe spaceships flying around the planet so that … we understand that it's a hologram"). It is a big banded Saturn drawn in warm light, bright at its rim and crossed by drifting scan lines that flicker a little. Its tilted ring is made of bands. Six small light-drawn fighters circle it on three tilted lanes, each lane a faint dotted orbit. The whole hologram turns slowly. The three climbing rings are gone. In the sacred room light falls on the seal, and when the seal opens, light rises from the stairs as they light. The temple has golden dust turning in the holy light. The pirates' ball room has six red shafts round the sphere and embers drifting up; both stay dark until the lights come on.

## Space crabs (asked 2026-12-22)

"When I'm in the main house of my motherships, I want to have like space crab invasions … make the
space crabs cool from the arena game … we have to like shoot them with lasers with our main guy. It
doesn't have too many crabs at the start … a cool like ray gun or ray machine gun."

Rules: `lib/art/space-crabs.ts`. Crabs: `components/mothership/space-crab.ts`. Guns and shots:
`components/mothership/ray-guns.ts`. Sounds: `lib/art/crab-sound.ts` (the space game's own sounds;
its Sound switch turns these off too).

- **Where**: the Rebel takeoff hall only. Crabs never leave it and the gun is out only there.
- **Waves**: the first comes after 6 s in the hall, with three small crabs. Each one after comes 14 s
  after the last is cleared, a little bigger: a brute joins from the third. Never more than five
  crabs out at once and eight in a wave. The clock holds while you choose a ship at the pod or are
  in another room.
- **The crabs** are Krabir's kind from Delta Clash, grown up in space: his speckled shell and claws,
  eyes on stalks under a glass bubble, a chrome jet pack, amber light in the shell's seams.
  **Scuttlers** are low and wide on eight legs, in three crab colours; **brutes** are upright like
  Krabir and stand well over you. They drop from the roof ahead of you, land with sparks, scuttle at
  you sideways, rear and snap.
- **Their eyes** (asked 2026-12-25: "give some of them even bigger eyes, a little bit higher as well,
  so it's to have space … longer antennas"): of every three scuttlers, one keeps its small eyes in
  one bubble, one has eyes twice as big on long antennas, and one has eyes three times as big, higher
  still. Each big eye has a glass bubble of its own, the two lean apart, and they sway as the crab
  runs. The same crabs come in the lizard ride and the light blade fights. Brutes keep theirs.
- **Golden crabs** (asked 2026-12-26: "golden crabs that really look like crabs, because the ones we
  have are a bit robot crabs … rare real crabs that are not robot crabs. And that walk like real
  crabs"): one takes a small crab's place in every
  fourth wave, from the second. A real animal: toothed fan-shaped shell, eyes on
  short stalks, feelers, mouth plates, eight jointed legs; no bubble, jets or lights. It runs
  **side-on**, four feet down while four swing, and a foot that is down stays put on the ground. It
  darts, stops dead, and darts again. While it stands it waves its big claw, feeds itself, wipes its
  eyes, pushes up on its toes or clacks its claws. To strike it turns to face you, rears with both
  claws spread, then lunges and shuts them. Tougher and quicker than a scuttler. In the hangar and
  on the lizard ride; not in the light blade fights yet. Code: `components/mothership/golden-crab.ts`,
  `lib/art/crab-gait.ts`, `lib/art/crab-moves.ts`.
- **The brute's moves** (asked 2026-12-26: "the big ones still look a bit rigid. Also how they
  attack"): it breathes, shifts its weight, and rolls over the leg it stands on with its arms
  swinging late. It lands heavily, rocks back when hit, and beats its claws together as it gives
  ground. It has three blows and never throws the same one twice running: a **hook** that swings the
  crusher right round, a **slam** with both claws from over its head, and a **jab** of the thin claw
  from a crouch. When a blow lands and what it does are as before.
- **A snap only shoves you back.** There is no life to lose here.
- **Ray gun**: one strong beam that goes through every crab in line; light rings at the muzzle close
  into one clean laser. One shot bursts a scuttler. **Ray machine gun**: six spinning barrels, about
  twelve thin white-hot laser lines a second. Where they land: a few small sparks, no rings (`drive-combat.md`).
- **Aiming**: the gun finds the nearest crab in front of you by itself, and can catch one in the
  air as it drops. While you fire without
  steering, you turn toward it.
- **A burst**: the shell flares white-hot, swells, then bursts into shell chips, sparks and a glow
  on the floor.
- **On screen**: a round **Fire** button (hold it) and the gun's name above it (tap to change), and
  how many crabs are left under the room's name. By your ship the picker takes the gun buttons' place,
  unless crabs are out. Keys: Space fires, G changes gun.

## Controls

- Keys: W/S or up/down walk, A/D or left/right turn, Shift runs; E or Enter act (Space too, outside the
  hangar, where it fires); at the pod
  Q and R change ship.
- Touch: a thumb stick, as when flying (asked 2026-12-21: "a rolling thing, not arrows"). Put a
  thumb down anywhere on the lower left and roll it: up walks, down backs off, sideways turns,
  pushed all the way runs. A faint ring shows where it sits when idle. The action button
  bottom-right appears when something is in reach and says what it does.
- A long press never selects text or opens the phone's Copy menu, here or in flight.
- A line of what is said (the Commander, the seal, the light, the crabs) shows near the top
  and goes once there was time to read it.

## Rules

- You stand only on floors: the hall, corridors, round rooms, and the stair once the seal is open
  (over the open stair, only the stair holds you). A step up or down of more than 1.3 m is a wall;
  you slide along walls. A shut door blocks you.
- Things in reach (6 m; your ship 15 m; the gate 18 m): your ship, the triangle gate, the Commander, the seal (until opened), the
  figure, the ball room switch (until thrown). Nothing is in reach during the launch.
- The launch takes 6.4 s: lift (1.8 s), slide out and line up (1.8 s), boost. Each part runs into the
  next. The light starts to fill the screen 0.6 s before the end.
- No crabs come while you stand at your ship or at the gate.

## Not yet

- The ship collection to walk round and robots building ships in the hangar's side bays.
- Flying into the mothership through a warm orange neon tunnel from space.
- The alien temple with the dark golden god figure (pirate side), more pirate rooms.
- Entering enemy ships through their triangle once their defences are down.
