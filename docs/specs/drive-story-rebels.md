# The story: the bikers of the Rebel town

The mission after the Red Lamp Station (`drive-story.md`). Asked 2026-12-29 and 30 by Vikash:

> "in the rebel town … we're gonna have to do a bras de fer against one of the bikers, drink some shots of
> gasoline oil. Then the biker that drinks the shot with you like burps a little bit of fire, like with his head
> back. And a cool scene with the bikers, they all applaud … you're making friends with all the bikers, like they
> end up loving you … there's kind of a bike shop, this really cool bike shop with this mechanic dude with the
> mechanic jeans … it's like pants and jackets all in one."

> "a small race track in the desert that belongs to the bike gang … Doesn't have to be massive or perfect. You can
> pass again on … the lizard camp. Go around the lake, basically the small perfect lake with crocodile in it … It's
> your first race. And after that first race you get into a fight with one of the bikers. And you have to sort it by
> doing your punches in an arena. It's your first arena fight … When you win, you wreck him and he's down."

It stops there. Whether the gang joins Crocodile Jack or goes against him comes later, and nobody asks yet.
The names (Anvil, Bulldog, Hammer) and all words are proposals.

Five steps, each a save: `rebels`, `drinks`, `shop`, `lap`, `pit`, then `downed`, the end of what is made so far.
Rules, all pure: `lib/art/` `rebel-bar`, `arm-wrestle`, `rebel-shop`, `gang-race`, `rebel-pit`, `fist-fight`,
`fist-moves`, `stance`, `rebel-sound`. View: `components/story/StoryRebels.tsx`, `StoryRace.tsx` and
`components/story/rebels/`. The talk is that of `drive-talk.md`: painted plates, the camera on whoever speaks.

## 1. The bar (`rebels`)

The biker bar in the shipwreck (`drive-biker-bar.md`), with its own guests. You come in with the old bird and
nobody believes it: they drank to his grave, twice. Anvil does not believe stories, he believes arms.

**The arm wrestling** (*bras de fer*), on an oil drum with a candle on either side.

- One button: hold it to push. It costs breath; let go and it comes back. Out of breath you cannot push until some of
  it is back, and the button says **Breathe**.
- Anvil holds, pushes and tires in turn, and his body shows it. When he is tired you win ground; when he pushes, pushing back wastes your breath.
- Lost, he laughs and you put your arm up again, as often as you like. Each time he is a little weaker.
- Won, his hand goes down on the candle, and the room roars.

## 2. The shots (`drinks`)

Bulldog drinks with everybody who beats Anvil. You choose gasoline or engine oil, twice, and it is that colour in the
glass. After the third he waits, puts his head back and burps fire at the ceiling. Everybody
applauds. The leader says it is your bar now, and Hammer asks whether you can ride.

## 3. The bike shop (`shop`)

The gang's workshop: tools on the wall, frames, tins, a bike on the lift. **The mechanic** wears a one-piece denim
overall, sleeves rolled, with oil on it, a rag and a spanner at his hips. He grieves over your bike, listens to it, and
asks what you want:

- **Make it fast**: two reactors and long pipes. Quicker on the straights.
- **Make it hold the bends**: wings and fishtail pipes. Firmer in the bends.

You see it on the bike and feel it in the race. It is kept in the save (`tune`).

## 4. The first race (`lap`)

One loop of 4.9 km over open desert, a minute and a half or so: from the street of the Rebel town past the Red Lamp Station,
the lizard men's fire, once round the crocodile's lake, and home. Posts with rags on the crests and fires in drums show
the way. The other four: Hammer, the leader, Bulldog and Bell, each on a bike of their own.
(Three of them on a phone.)

- The ride's own handling (`drive-bike.md`), with **Leap** and **Boost**. No weapons.
- The others wait a little for you when they are ahead, and open up when they are behind: on the straights they stay in sight, and only the bends by the lake shake them off.
- Far off the line it says where the line is. You cannot get lost and you cannot fail.
- Any place goes on with the story. First home is kept in the save (`first`) and changes how the quarrel begins.

Asked 2027-01-02 by Vikash: "Ok keep that race cowboy but improve a lot like we btwn dunes on this track curved I to the
sand. Better sand better sand tracks behind. Etc..." and "More broken iron loops to pass Into also with bones from a
giant space dinosaur that we pass in between etc...". So:

- **The channel** (`lib/art/race-channel.ts`). The way lies down between the dunes: a flat bed 12 m wide, sides that
  curve up like a half pipe to a crest 7 to 12 m over it, higher outside a bend, and dunes that run out into the desert
  behind. You may ride up the sides and over them. It lies open at the town, toward the station, the lizard men's fire
  and the lake. Six rolls across the bed are there to fly off on the boost. Old cactuses stand on the dunes, none on the
  way.
- **The sand** (`components/ride/sand-close.ts`): wind ripples, grains, slides where it is steep, and the dunes' own
  shade. Every ride over these dunes has it.
- **The tracks** (`components/ride/ruts.ts`): each bike blows a double furrow with sand heaped up beside it, which stays
  75 seconds. You ride in the tracks of whoever is ahead. They end where a bike flies.
- **The iron rings** (`lib/art/race-wrecks.ts`): twelve broken rings of a fallen ship stand over the way, twice
  three in a row. Riding through one gives the boost back.
- **The giant**: the bones of a space dinosaur, 250 m from skull to tail, between the station and the lizard men's fire.
  Its horned skull with three round eyes looks at whoever comes, its claws reach out of the other side, and the way goes
  through its ribs. Iron and bones are solid where they come down into the sand, and the middle is always free.

- What is made of Mars is only what this loop sees (`drive-waiting.md`). From afar a rider is one merged piece.

## 5. The pit (`pit`)

Hammer picks a fight. First home, you cut him off at the lake; else you ride like a postman. The leader: not on his
street, in the pit, and with fists. A ring of sand between tires, planks and parked bikes, with the gang round it.

**The fight.** Relaxed, with few buttons:

- **Punch**: jab, cross, hook, uppercut, one after the other when you keep the rhythm.
- **Duck**: he shows every swing long before it comes. Under it, he swings at nothing and reels.
- **Wreck him**: there only while he reels. Everything in one blow. The last blow is always this one.
- Lost, you **Get up** and go on trying; each time he gives you more time.

Won, he is down, and he stays down: he sees three of you and likes all of them. The leader takes you in.

## Rules for all of it

- **Skip** goes past every film. **Leave** goes back to the story's first screen and loses only the step you are in.
- Nobody bleeds and nobody dies: they are robots, and sparks and dust fly.
- Keys: `drive-keys.md`. The special button appears only when it does something.
- The jukebox plays in the bar and the shop, and somebody kicks it on for the arm wrestling. The crowd is made of the
  game's own recordings.
- A phone has fewer guests, no shadows and a wider view. The number of lights never changes, and every shader is made
  before the first picture.
