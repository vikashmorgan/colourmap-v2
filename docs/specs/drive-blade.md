# Drive: the light blade fight

Route: `/geometry-field/blade`. Rules: `lib/art/blade-duel.ts`. Moves: `lib/art/blade-moves.ts`.
What makes it a fight: `lib/art/blade-craft.ts`.
Sounds: `lib/art/blade-sound.ts`, `components/blade/sound.ts`, `public/sounds/blade`. Drawing:
`components/blade/{scene,body,rig,fencers,portrait,hands,clear,marks,lizard-man,light,signs,sand,slice,place,arena-place}.ts`. Movement between moves:
`lib/art/blade-flow.ts`. Walking: `lib/art/blade-gait.ts`. Places: `lib/art/blade-places.ts`.
Panel: `components/BladeDuel.tsx`, `components/blade/FightMarks.tsx`, `components/blade/PlaceMenu.tsx`.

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

Asked 2026-12-25: "the lightsaber's not touching the hands of our robot guys. So we need to mainly
improve that. The look of the lightsaber as well needs to be improved. Probably the fluidity of the
fights need to be improved a lot … how the blocks and attacks work. How like the combos look smooth
with like cool transitions where he's like swinging his sword like left and right in between … That
proper lightsaber continuous movement kind of feeling."

Asked 2026-12-25, later: "Improve light saber fights further and body poses and walking and double flips
higher"; "Hits leave mark of light on opponent."

Asked 2026-12-25, in the evening: "improve the sword phases when they are blocked sword to sword, make them
more dramatic with a clear focus on the best view angle behind to show landscape"; and, once seen: "make the clashes be longer … It starts with that
view, but then it goes to second view where it's really like from sideways … so you have a better view of the
background. Like a second phase in the standoff."

Asked 2026-12-25, of the walks: "when he walks to fight space crab the main character has a funny walk and main
boss as well we need to develop these funky walks"; "do different types of funky walks … a bit like a cowboy, or a
bit like loose … or a bit like in a funny way like you did at the start … categorized and kept as different
walking styles." And 2026-12-26, once seen on you and Eclipse: "The cowboy and prowl would be used for some
enemies, humanoid enemies, like some, I don't know, lizard man or something. Because it's a bit funny."

Asked 2026-12-26: "I need more like power pauses in between the fights … And maybe some of the where they hit
in the air against the other boss … and they jump and hit the sabers in the air. Their bodies need to react to
it as they move then back, because right now their bodies stay like straight up. And then maybe you can have
like the triple front flip, but also a double front flip, so it depends how many times you jump … Or just one
… So those are all different, a bit in design. And like sometimes when they're in the distance, they do those
like power pauses … the sword goes through their head, right? It blocks with their head, which is not
realistic."

Asked 2026-12-27: "make it that we can choose a robot for the lightsaber fights, and that the bosses have like
better bosses, like the one with the golden head, la tête en brosse, and the fur"; "more finishing moves, more
kind of attacks, stylish attacks, gestures in between the attacks when you move back into cool gestures"; and of
the square-faced pirates: "they need to have a more orange-red line, neon line for eyes. And we can put them … also
with the sword fights."

Asked 2026-12-29: "what would make it a really good sword fighting game?"; of a perfect block, a balance bar, clear
warnings and bosses with a rhythm of their own: "Yes, do that. The balance bar, all your ideas are good"; "more fun
than realism, so I like that some enemies are not diced in 2 seconds. But at some points in the game we can do
enemies that are weaker and we just have lots of them and we can just slash and hash"; "You have to remember some
combinations, and then boom, you have super cool combos … visual beauty, more than anything"; "one controls the
sand … a pulse as we had … or one that gets them like confused because they have sand in their eyes."

Asked 2026-12-29, once the craft of it was in: "Don't make that eclipse head, boss", and of the four heads shown for it:
"Hammer"; "Don't make that flower of life at the bottom in the temple fight"; "I like the balance bar idea. At some
point the enemies can be disoriented and they like move in a drunk fashion. Then you can strike them"; "it's all about
having a few simple buttons, but a very aesthetic, varied fighting experience. We have this in Assassin's Creed";
"there's a button that adds up and that does like special attacks or kicks or like cool stuff … the button appears
when you need it, but not too fast or else it becomes stressful. It's a bit more relaxing"; "it appears if your enemy
is out of balance or … you blocked his attack … Or if you're attacking him a lot and he weakens."

## Who you fight as

Asked 2026-12-27: "the choose your robot menu should be like the same menu as when you design your robot … You can
also randomize it. You can take some pre-made characters." So the page opens on the robot builder itself
(`drive-robot-builder.md`), titled "Choose your robot": the ready-made robots first, your own at their head,
"Surprise me" for a random one, and every part free to change. "Choose your arena" goes on to the menu of places.
What you choose here is for the fights only and never replaces the robot you built, unless you press "Make it
mine". It is kept on the device (`lib/art/blade-fighters.ts`); if it is your own robot, the fight goes on following
it when you change it. All fence and stand the same. A link that names a place goes straight in with the robot you
chose last. After a fight, "Another robot" brings the choice back.

## The fight

You choose who you are and where. Nine rounds: three space
crabs; the brute with two crabs; two robot lizard men; two living lizard men with lances; two pirate guards; **the Regent**; three guards; **Captain Hask**; then **Eclipse**, the rival: black
and red, taller than you, a wide hammer of a head on a bellows neck with one line of red neon across it, a cape, and a hilt that lights a second blade at two thirds of its life and
throws its own hung light at one third. Between rounds you mend a little. If you fall you get up in
the same round.

- **Strike.** Toward whoever you face, or with nobody there, the way you push the stick. Four cuts in a chain, the fourth long
  and heavy. Asked 2026-12-29: "a few simple buttons, but a very aesthetic, varied fighting experience … the fighting
  is simple, but the moves are really elaborate and cool and flow well and natural". So you press the same button, and
  six chains take turns:
  1. down, down, level, and a full turn;
  2. down, a level cut with the **back turned** on the way, a **rising cut** with a hand on the floor that ends pointing at
     the sky, and the **falling petal**: round on one leg, then down on one knee;
  3. the **flourish** (one hand, the other behind the back, the blade wheels up through them on one side and the
     other), down, down, and the **butterfly**: flat in the air, turning, the blade round twice;
  4. down, down, level, and a turnabout (the back to them, the blade out of nowhere);
  5. the rising cut, down, the back turned, the butterfly;
  6. down, back up the same line, down, round.

  Each begins where the one before it ends. The guards and robots keep the four chains they had, so that you can learn
  to read them: 1, 4, 6, and down, down, a lunge and a low sweep. Some of your new cuts take their time, so whoever
  raises a guard keeps it up until the cut has come. With the stick forward and a gap, a dash.
- **Strike, out of something else.** No new buttons. Out of a guard: a lunge, point first. Just after a push, with
  3 m or more between you: the blade is thrown, turns its way to them and comes back to the hand. With the stick
  away from them: a parting cut, struck as you leap back. With the stick to the side as a chain begins: a step
  round to their flank, cutting.
- **Last cuts.** Four ways to end somebody whose guard is broken, and they take turns: the leap with a full turn;
  walking through them, the back turned as they fall; lifting them with an open hand, held there, then one cut;
  and a flip over their head, cutting on the way. With no floor behind them, the leap.
- **Jump.** Once: high. Again in the air: a front flip (4.6 m up). A third time: a double (7.6 m), a fourth:
  a triple (10.2 m), however quickly you pressed. The turn takes the whole flight and opens out before the floor. Pulling back, the first
  press is a back flip. A cut out of each is its own move: drop cut, wheel cut (goes through a guard),
  comet (lands with a ring that throws everyone near), and out of a back flip, a shot back in.
- **Guard.** Hold it. Raised at the last moment it turns the blow back: the perfect block ("The craft of it").
- **Force.** A push that throws everyone in front.
- **Hung light** (the new thing). Every cut stays hanging in the air where you made it, up to five, for
  about three seconds. One Force press throws them all at whoever you face. The rival does the same to
  you late in the fight; a guard raised in time sends its light back.
- **The place.** Blows you land fill the ring round the Force button. Full, the push also wakes the
  place you fight in, each its own way. If Eclipse is calling the place on you, your full push takes
  it back.

## The craft of it

Before this, somebody who only tapped Strike won nearly every fight, Eclipse included. Now the weak ones still fall
to fast tapping, and the bosses are beaten by watching them. All numbers: `lib/art/blade-craft.ts`.

- **The perfect block.** A guard raised at most 0.22 s before the blow lands turns it back: a white star where the
  blades met, a ring over the floor, a moment held still, and you are free at once to answer. Too early it is still a
  plain block. Raised again and again at nothing, the moment gets shorter; a blow that meets it makes it whole
  again. Several in a row burn brighter and sound a step higher each.
- **Balance.** Everybody with a blade has it, you too: the thin pale line under a life, or over the head of whoever
  you face. A perfect block, a red blow jumped, sand and your cuts take it. Left alone it comes back, slower the
  more hurt they are. At nothing they stagger about like a drunk for 3.4 s, the head rolling after the body, and
  Finish comes up; with sand in the eyes they stagger too. On a boss that takes its life down to the next
  third; in the last third it is the end of it. Yours at nothing: you reel for a moment.
- **Warnings.** A glint on their blade says: block now. A blow that no guard holds glows red as it loads, has one
  sound of its own, and fills a red circle on the floor; when the circle is full it lands. Jump it, and they lose
  balance for having put everything into it. The ring round the Guard or Jump button closes as the blow comes.
- **Phrases.** Each boss says the same few things with its blade, in turn, so you can learn them, and says new ones
  at two thirds and one third of its life. The Regent dances one, two … three. Hask sets you up with a slow cut and
  brings the hammer. Eclipse mixes what both taught you.
- **Bosses answer.** After two of your cuts stopped in a row a boss turns the next one back, and it is its turn. The
  same combo twice within nine seconds is turned back too.

### The special button

One more button, **Special** (X), that is only there when there is something to take:

- somebody is off balance, staggering with sand in the eyes (on their knees, it is Finish, and the same button does it);
- you have just stopped their blow;
- five of your blows in a row have met the same one, or less than 40% of their balance is left.

It is calm on purpose. It fades in at its own place by the other buttons, stays 4 s whatever else goes on, and then is
gone for at least 5 s. While it is up nobody starts anything new on you. Missing it costs nothing.

What it does is another move each time, never the same twice running: a kick, the Silent Cut or the Cyclone. After a blow you stopped it is always a kick. A kick goes in under a
guard, follows whoever backs away, throws them far and takes 70 to 90 of what holds their guard, so it often leaves
them staggering. A foot cuts nobody in two: it leaves whoever it beats on their knees, for the blade. Crabs and other
beasts are not kicked; they get the blade.

The kicks are after taekwondo. Asked 2026-12-29: "makes the kicks more kung fu, more accentuated. They're really good,
but you can make them more accentuated, or like taekwondo kicks". Five of them:

- **Side kick**: side on, the knee to the chest, the foot out higher than the belt, the body tipped far away from it.
- **Roundhouse**: the leg comes round at the height of the head and takes them once round with it.
- **Axe kick**: the leg straight up past their own face, a breath up there, and down.
- **Spinning back kick**: round on the front foot, the back turned, and the heel comes up out of nowhere.
- **Flying side kick**, from 3 m or more: high, the other leg folded, the whole body lying along the leg.

Each comes up slowly enough to read, snaps out, and is held: the world slows for a moment as the foot lands. White
gold light runs behind the foot, and the blade is carried across the chest, so that nothing is in front of the leg.
Nobody leaps out of the way of one.

### Combos

The Combos button shows them, and the fight waits while you read. Each press within 0.95 s of the last.

| Name | Press | What you see |
| --- | --- | --- |
| Moonrise | Strike, Strike, Jump, Strike | They go up with you, guard or no guard, in a circle of light; then you come down in a pillar of it |
| Cyclone | Strike, Strike, Force | Three turns, low, level and high, a ring of light at each, and everyone near is thrown |
| Silent Cut | Strike, Guard, Strike | You walk through them and stand still behind; then a star of long cuts opens where they are |

The name is written over the fight as it goes off, and the camera goes aside to show it. Nobody breaks out of the
middle of one.

### Sand

For now in every arena, to try; in the story it is to be something you learn. Not in the mounds or the tower. You
hold up to three handfuls and begin with one; a perfect block or a red blow jumped gives you another.

- **Pulse.** A wave of sand out of the floor, all round you: whoever is within 6 m is thrown and loses balance.
- **Sand.** A handful into the eyes of whoever is in front, up to 7 m: for 4.5 s (a boss 2.4 s) they swing at
  whoever is near, each other too, and cannot guard.

### Measured

Forty fights each of four simulated players, won:

| Player | The Regent | Captain Hask | Eclipse |
| --- | --- | --- | --- |
| Only taps Strike (before: 95 to 100% everywhere) | 50% | 45% | 15% |
| Taps Guard and Strike in turn | 0% | 0% | 0% |
| Hides behind the guard | 10% | 0% | 0% |
| Answers what it sees, with a human's hand and some misses | 78% | 100% | 80% |

The crabs, lizard men and lances still fall to anyone who keeps cutting.

With the special button (thirty fights each, simpler players than above): it comes up four to six times a minute and
stays until it is used or its 4 s are over. Using it wins more: somebody who only taps Strike beats the Regent 63% of
the time, Hask 67% and Eclipse 10%; a clumsy player who blocks goes from 67% to 80% against the Regent.

## Where you fight

Then comes a menu of nine pictures, one for each place, with its name and what a full Force does
there (asked 2026-12-27: "a better menu where you can see the different arenas would be great"). It has the
look of the main menu's free roam page: three across on a computer, two on an upright phone. The arrow keys
go from picture to picture and Enter opens one. The pictures are taken in the places themselves, with two
fighters before the best view (`public/blade-places/`, 800 by 560). `?place=ball`,
`temple`, `mesa`, `dome`, `mine`, `ring`, `throne`, `halo` or `fire` goes straight in, as "Draw your light blade" does for the ball
room. When a fight ends, "Another place" brings the pictures back. The arenas are the eight in
`drive-space.md` ("The duel arenas"), at their real spots with their own surroundings, and are only
loaded once chosen. Winning in the mine clears it, and a small robot comes with you (`drive-small-robots.md`).

| Place | Full Force | What it does |
| --- | --- | --- |
| The Ball Room | Weightless | The great sphere wakes; everyone near floats, for you to cut |
| The Ring Temple | Ring fall | A gold ring comes down round your rival and holds it for two seconds |
| The Lone Stone | Sand wall | A wall of sand between you: no blow, push or thrown light comes through it, and whoever it hides you from can neither guard nor attack |
| The Golden Dome | Bell | A wave of sound runs out over the floor from you and throws whoever it meets |
| The Miners’ Market | Red jet | The old mine's red shoots up under your rival and throws it |
| The Broken Ring | Moonbeam | The great ring lights up and the moon's light falls on your rival and throws it |
| Dalí's Throne Room | Soft clock | A melting clock comes up under your rival and holds it for two seconds |
| The Red Halo | Nightfall | The great ring of light goes out for three seconds: nobody can see you, so they neither guard nor attack |
| The Ring of Fire | Wildfire | A flame runs over the ground from you to your rival, then all of it stands up and throws whoever is on the line |

From its second phase Eclipse calls the ring, the bell, the jet and the wildfire on you, at half the harm and at
most every nine seconds. The floor shows where before it lands: walk out of the ring or the jet, jump
the bell's wave (the Jump button comes up). The sand, the nightfall and the floating are only ever yours.

In daylight the wide sheets of light are held to half, so the blades stay the brightest thing there.

A place can also bring its own rounds, its own beasts and its own rooms: the mound hunt
(`drive-mounds.md`) is this same fight led through a termite mound.

## The bosses

Each fences in its own manner (`STYLES` in `lib/art/blade-duel.ts`), changes at two thirds and one third of its
life, and only falls to a last cut. Its name stands over its life.

| Boss | Looks | How it fights |
| --- | --- | --- |
| The Regent (round 6) | A copper head with one great eye, rays and fins; quick and thin | Point first. Throws its blade from afar, steps round you, and is gone again behind a parting cut |
| Captain Hask (round 8) | The golden head, the brown brush crest, the golden chest and the great fur coat (`drive-pirates.md`) | Slow and heavy. Light cuts do not stop him. He stays on the floor and brings the hammer down from over his head: it goes through a guard, and its ring throws you |
| Eclipse (round 9) | Black and red, the hammerhead, a cape | Everything: it leaps to meet you, throws its blade, sweeps low |

The guards are the square-faced robots of the Pirate town (`drive-towns.md`), each round a different one, with one
line of orange-red neon for eyes.

## Buttons that come up

They come up over whoever they are about: Finish (a broken guard: one leaping last cut),
Tap tap (blades locked: the faster hand wins), Jump (a push or a red blow is coming), Guard (a blow is coming), Push
(three or more cuts hang). The same button below lights up with it. No other words in the fight but
the name of who comes and the name of a combo.

Crabs fall in two in two light cuts or one heavy one, along the line the blade ran; the cut faces glow
and cool. Guards and Eclipse are cut in two as well. No blood.

## Blade on blade

- **When.** Two cuts that meet lock; so does your third cut in a row into a guard, and a second blow on a
  guard you hold. Then not again for 9 s. Only somebody with a blade of light, and never out of the air.
- **What you see.** The world slows as they meet. The camera goes low behind you, a little to the right,
  on a longer lens, and creeps in. Each place knows where its land is at its best (the sun through the
  stone arch, the ringed planet, the great wheel, the low sun over the valley): the two of you wheel round,
  blade on blade, until you face the nearest of them. The picture darkens a little so the blades glow.
- **Two parts.** After 1.7 s the blades grind home again, both start from the middle, and the pair turns on
  into profile while the camera goes round to their side: lower, farther off, two figures against the whole
  of the land. Nobody can win before 1.5 s of that, so a lock lasts about 5 s on the screen, slow moments included.
- **The bodies.** Blades crossed between the two heads. Whoever is winning leans over the other, who
  bends back and gives ground; both tremble. Sparks run off the crossing, more the harder it is pushed,
  toward the one giving way.
- **What you do.** Tap, as fast as you can: on the button low in the middle, or anywhere. Its ring is how
  far you have pushed. Everything else on the screen steps back. The loser is thrown, in a burst of the
  winner's light.

## Walking styles

Five, all kept in `WALK_STYLES` (`lib/art/blade-gait.ts`); who has which is one line, `WALKS` in
`components/blade/body.ts`.

| Style | What it is | Who |
| --- | --- | --- |
| first | The plain walk | you, the bosses, the guards |
| cowboy | Bow-legged and wide, toes out, in no hurry, the blade low like a holster | the drifter, the hunter |
| loose | Everything hangs and swings, the head most of all | nobody yet |
| strut | Bouncy, blade over the shoulder, turned once round like a cane | nobody yet |
| prowl | Slow and slinky, one foot across the other, the blade held away behind | the sneak, the stalker |

The funny walks belong to enemies on two legs, never to you or Eclipse. A style shows only with 3.6 m of
room; nearer than that, everyone walks to fight. A foot that is down stays put in all of them.

## The lizard men

Two of them, in round three (`components/blade/lizard-man.ts`). They have the head of the lizard you ride (open frame,
two camera eyes a side) and its worn copper, on two legs, with clawed feet in pale copper and a tail that trails behind each
turn and curls up at its end. The jaw drops when they strike or are struck.

- **The drifter** wears a hat and a rust neckerchief, is broad and pale, and walks like a cowboy.
- **The sneak** is thin and dark, with a crest from its head down its back and tail, and prowls.

They are in no hurry: farther off than 4.4 m they come at a walk, about half their speed. They fight as the guards
do. Which looks and which round are Claude's choice.

## The living lizard men

Asked 2026-12-27: "I also need some real lizard men. And they have lances. And they kind of fight and move like the
robot lizard men." Two of them, in round four ("Lances"), right after the robot ones and in the same group. They are
animals, not machines: one skin over muscles (`lib/art/flesh.ts`, `components/blade/scale-man.ts`), scales that
get bigger on the back and smooth on the belly, a tongue, eyes that blink, claws of pale horn. Desert cloth and copper;
no hoods, no masks.

- **The hunter** is broad, olive and sand, with a crown of horns, a rust scarf and a strap of teeth. He walks like the
  cowboy, the lance over his shoulder.
- **The stalker** is thin, red-brown with bands, with a sail of skin on its head and beads at its neck. It prowls, the
  lance long and low beside it.

Cut down, they fall in two along your cut like everyone else, and the cut glows. No blood. Names, looks and round are
Claude's choice.

## Lances

A wooden shaft bound in leather, three copper prongs and a point of light between them (`components/blade/lance.ts`).
The numbers of the moves are in `lib/art/lance-keys.ts`, how it is held in `lib/art/lance-moves.ts`, the rules in
`lib/art/blade-duel.ts`.

**What they do.** The point is always on you, and they stand off at 5.3 m, where your blade cannot reach.

| Move | What it is | Your answer |
| --- | --- | --- |
| Thrust, high thrust | Lands from 4.5 m, in a narrow line | Step aside or inside it, guard, or cut at it |
| Low sweep | Wide, at the legs | Jump, or guard |
| Pounce | From afar: down into the knees, up, and down behind the point. Goes through a guard | Get out from under it |
| The other end | Quick and weak, and throws you back | It comes when you are close: guard it |

**The sword against the lance.**

- Inside 1.95 m a thrust misses you: the point is behind you.
- A cut of yours that meets a thrust on its way beats the lance aside, the same as a guard raised in time.
- Light cuts do not stop a thrust that has begun; heavy ones do.
- A thrust never locks blades. The sweep can: your blade then leans on the shaft.
- **Your blade cuts the lance in two.** When its guard is broken, or at half its life, the shaft goes first. The foot
  falls and lies on the floor; it is thrown back, takes the front half in both hands and goes on fighting with
  it as with a short sword, by the same rules as the robot lizard men. Only then can it be opened for a last cut.

While you face one, the camera stands a little to the side, so the length of the lance can be seen.

## Blades that meet in the air

- **When.** You and somebody with a blade are both off the floor, near each other, and one of you cuts.
  Eclipse often leaps up to meet you when you come down on it. At most every 4 s.
- **What happens.** Both swing in, the blades touch between them and the world holds its breath. Then a
  flash, and each is thrown back: arms flung up, the chest bent back, the legs trailing. With 2 m or more
  under them they fold and turn right over backwards; lower, they only bend and come upright. They land
  low, a hand down, and slide to a stop still facing each other. It hurts nobody.
- On the ground too, a block now goes through the chest of the one who takes it, not only the arms.

## The moments in between

- **Held poses.** With room (about 4 m) and nothing asked of you, you take up a pose and hold it for 2.3 s;
  then the blade goes once round, and the next one. Yours: the blade level over your head with a hand out
  after it; low on a bent knee, the blade swept behind; upright, the blade straight up at the shoulder; side
  on, arm and blade one long line. Eclipse's: arms wide, come then; the blade behind it and a hand held out
  to take you; crouched long and low; drawn up tall with the blade over its shoulder.
- **When Eclipse stops.** It poses as it comes in, after blades met in the air, after a lock, and at most
  every 7 s when there is room: it steps off to about 5.6 m and stands there for two seconds. Come within
  3.2 m, or cut at it, and it is over.
- When the last one of a round falls you hold one more.
- **Gestures.** Step back from a foe after a cut, or stand with a little room, and the hands do something with the
  blade before it goes back to ready: a wheel at the side, a wheel over the head, a flick of the wrist that turns it
  round, a beckoning hand. Four of yours, which take turns; the bosses have two. Any press ends one at once: it
  never makes you wait.

## Never through a head

A blade that would run through a head, its own fighter's or the other's, goes round it, over the helmet
(`components/blade/clear.ts`). Overhead cuts pass beside the head and come down in front of it. Measured over
12,000 frames of simulated fights: a blade was in its own fighter's head in about one frame in seven before and
in none after, and in the other's in 241 before and 11 after, never deeper than 13 cm.

## Holding the blade

- Both fists close on the hilt, one under the other, through every move; only a push lets one go, and
  then the palm opens. Where two arms cannot both reach, the hilt comes to the hands, never the other
  way. A test measures it: under 2 cm in every move, for both kinds of body.
- The light starts at the hilt's mouth, right above the upper fist.

## The body

- **Walking.** A foot that is down stays exactly where it is on the floor until it lifts. A walk always
  has one foot down, a run has neither for a moment. The heel rolls up behind, the hips turn with the leg
  in front and the shoulders against them, and all of it leans into the way it goes. Sideways, the hips
  turn part of the way and the chest stays on the foe.
- **Running** with nobody near, the blade trails low behind in one hand and the other arm swings.
- **The spine bends** at the waist: hips and chest are two parts. The hips begin every cut and the
  shoulders follow; the weight goes over the front foot.
- **Flips.** Each number its own shape. One: long and open, one leg ahead and one trailing, arms wide. Two: folded, the
  blade out to one side so it draws the circle. Three: a ball, the blade held in front of the shins, a wheel
  of light. All open out to land, and from two on the floor answers with a ring. Out of a double or triple
  flip you come down on one knee, a hand on the floor, the blade swept out behind, unless you cut or walk
  on.
- **Cutting out of a front flip.** Asked 2026-12-29: "that trick where he does a front flip and attacks seems a bit
  like accelerated or small, very narrow … a bit too condensed … make it a bit more clean … a bit more fluid." The cut
  goes on turning at the pace the flip had, takes about three quarters of a second, stays as open as the flip, and
  comes down on whoever it is for, wherever they step.

## Marks of light

Every hit leaves a line in the metal of whoever was hit, along the way the blade ran: white hot, then the
striker's colour, then an amber ember that stays as long as they stand (up to six). On crabs, guards and
Eclipse alike. Yours, red, go out again after a few seconds.

## One movement

- **The chain is one line.** A figure of eight: down across from the right, back up from the left,
  level, then the full turn. Each cut ends where the next begins; the blade never stops between them.
- **Between moves** the blade keeps the speed it has and goes round to where it is wanted, never
  straight back. A cut nobody follows up swings home through a last loop.
- **Waiting** near a foe, the blade keeps swinging slowly from side to side. With nobody near it is
  held still, ready.
- **A block goes to the blow.** The guard has a place for each line of attack: to its left, its right,
  level, and high. The two blades really meet, in the air between the two bodies: the cut stops there
  and bounces back up the way it came, the guard is knocked the way the blow ran. From the bounce the
  next cut swings on.
- A foe that guards keeps its guard up while your cuts keep coming, and moves it to meet each one.

## Light

The blade is a solid thing: white hot through the middle, a tight skin of its colour, a soft halo. It
covers what is behind it, so it stays as clear in daylight as in the dark.


Warm only: yours white gold, theirs red. One slow swell of light along each trail, never lines. No
bloom pass; every glow is its own soft edge.

## Timing

Nine passes, each measured by a simulated player (3 to 5 presses a second, ten fights with Eclipse) and
by stepping the chain at 240 steps a second. "Still" is the share of the chain the blade moves under
3 m/s; "held" the share of the fight the world stands still on blows.

| Pass | A cut every | Still | Fastest | Held | Fight | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| 1. A third slower, late hand-over | 0.45 s | 11% | 89 m/s | 8.5% | 39 s | Stops between cuts |
| 2. A little slower | 0.36 s | 7% | 90 m/s | 9.5% | 34 s | Heavy, still stops |
| 3. A quarter faster | 0.20 s | 1% | 298 m/s | 12.9% | 21 s | The blade jumps, blows blur |
| 4. Nearly twice the hold on a blow | 0.29 s | 2% | 88 m/s | 14.9% | 25 s | Stutters |
| 5. Kept until Dec 25 | 0.29 s | 2% | 88 m/s | 11.3% | 25 s | One line of movement, a little hurried |
| 6. Longer swings, no stops | 0.37 s | 2% | 90 m/s | 10.0% | 25 s | You see the whole swing, and it runs on |
| 7. Two chains in turn, high flips | 0.37 s | 2% | 90 m/s | 10.1% | 26 s | The same pace, less the same every time |
| 8. Long locks in two parts, one or two a fight | 0.37 s | 2% | 90 m/s | 9.7% | 30 s | The same cuts, with a held breath in the middle |
| 9. Now: held poses, and one or two clashes in the air a fight | 0.37 s | 2% | 90 m/s | 9.4% | 33 s | Room to look at each other between the blows |

A press up to 0.3 s early still counts; in every pass about 95% of presses were answered. Your hand on
it decides in the end: the numbers are `MOVES` in `lib/art/blade-moves.ts`.

## Controls

Phone: left thumb walks, right thumb has Strike, Jump, Guard and Force, and above them Pulse and Sand. Keys
(2026-12-27, changeable: `docs/specs/drive-keys.md`): WASD or arrows, E, J or Enter strike, Space jump, Shift or K guard,
F or L Force, Q Pulse, R Sand. Ways in: LIGHT BLADE FIGHT in the space menu,
and "Draw your light blade" in the pirates' ball room.

## Rules

- Only which robot you fight as is saved, on the device. `?stage=0` to `7` starts at that round, with or without `?place=`.
- Sound is Web Audio only, under your own music, and follows the space game's Sound switch.
- Nothing stands between the camera and the fight: what stands round the floor is low enough to
  look over, and a wall of sand or a jet between the camera and you thins to a veil, and
  the near side of the falling ring dissolves.

## Not yet

- The sand wall and the sandstorm, learning powers in the story, rounds with a real crowd, boxing.
- Playing it offline.
