# The Scavengers

Asked 2026-12-28 by Vikash: "for the wild enemies … It's going to be scavengers. Scavengers are like raiders in Fallout. It's like the wild people going crazy. So those are some of the enemies we're going to have to fight as we travel through the planets." Fallout is a mood only: every design is our own.

They belong to no town and to nobody. They are found on every planet, not only on Mars. They are not Rebels, Pirates, Robot Mafia or Dust Riders.

## How you know one

- Built from the robot pack (heads, chests, arms, trousers), like everybody else, then dressed in what they tore off wrecks.
- One arm came off another robot, in another paint.
- Old dirty paints, no two alike; torn cloth; tyres, chains and saws. No badge, no uniform.
- They crouch, bend forward, and cannot keep still: the head holds, then snaps round. Running, they throw themselves forward.
- One strong idea for each head. No cracks, no slanted eyes, no hair.

## The first five

Names are proposals. Who is who: `components/scavengers/cast.ts`.

- **Sawtooth**: half a circular saw for a crest, a piece of tyre on one shoulder, a circular saw on a pipe.
- **Hubcap**: a hubcap wired on for a face, a blade cut from a ship's hull, a ship's hatch for a shield.
- **Treads**, the big one: a digger's jaw, a tyre round the neck, an engine's cylinder for a hammer.
- **Siren**: an air raid siren for a head, a chain with a hook in each hand.
- **Magpie**: a lorry's grille before two lit eyes, the glass eyes of other robots on a string, rags on poles, a harpoon.

## Skulls and beasts

Asked 2026-12-29 by Vikash: "a few skull-looking heads … more like robot ones, and one that feels like a real one to make them badass. They can float above the neck, without the neck, if needed. And a few like wolf hats that feel like wolf skin … another one that's like a jaguar … a bit of that Viking vibe and that Inca vibe."

- **Skulls** (`skulls.ts`): Grin (bare steel, black glass, jaw on two rods), Furnace (no jaw, a fire inside), Cyclops (one great eye of black glass), Grille (a square skull with a radiator for teeth), and one of real bone with an ember deep in each socket. All but Grille float: no neck, an empty ring below, and they never hang quite still.
- **Beasts** (`pelts.ts`): a grey, a black and a white wolf, and a jaguar. The beast's face lies on the crown with its teeth over the brow and empty eyes; the rest of the skin lies on the shoulders, the front paws hanging on the chest. Any head of the robot pack, a skull too, looks out from under it.
- `masked.ts` shows each of the nine on a body. Which are kept is Vikash's choice; the hair on them is an animal's, the robots still have none.

## Plain faces

Asked 2026-12-29 by Vikash, on those who fight in the story: "there's no need for the guy with the wolf head. And the skulls are not good for me, they're too aggressive still. They're too overloaded with information. I was looking for something more simple … And I don't like that their head is floating in the air … all like rusty metal or dusty chrome."

- `calm-heads.ts`: smooth heads on necks, with one feature each: a slit, a seam, a ridge, one eye, or nothing. No teeth.
- Two paints only: rust, or chrome with dust on it (`rust.ts`).
- **Treads** has an engine for a head, one amber eye, motorbike exhausts at his ears and a crest of black tyre (his pick of 2026-12-29), and is rusty all over.
- The skulls and the beasts stay in the code, for elsewhere; none of them fights.

## Robot heads

Asked 2026-12-30 by Vikash, with eight pictures: "the robotic helmets are just ideas for the raiders, for the scavengers, for different more skull and more like robot heads. Don't imagine new robot shapes." Raiders and Scavengers are one group, called only Scavengers. The heads they already had stay.

- `helms.ts`: six heads on necks, one idea each: a slot visor over a bumper, steel with two portholes, a white ball with ringed eyes, an orange cap over a pale jaw, black glass under half a shell, a welder's shield.
- The slot visor is eaten by rust, the others have the desert's dust on them, and so has the rest of the robot under them (`rust.ts`).
- Taken off the same day, on his word ("not good and can just be taken off"): the riveted skull with red eyes and the tall bald one.
- `masked.ts` (`HELMED`) shows each on a body that was there before. Which ones fight in the story is Vikash's choice.

## How they fight

`lib/art/raiders.ts` (rules), `raid.ts` (bodies), `components/ride/raider-men.ts` (in the ride).

- Bats, wrenches, saws; one with a gun. They warn before each blow: the weapon goes up, then it lands. Who moves away in time is not hit.
- The gunner keeps his distance and shows a line of light before he fires.
- **Treads** is slow and hits hard, and he and the chief leap at you from further off, once they have gathered themselves. The **chief** of those in the station has a saw, and the old biker's jacket.
- They stay down where they fall.

## Rules

- Under 150,000 triangles each on a phone (`fine` off).
- The story's Red Lamp Station is held by them (`drive-story.md`). Where else they live is not decided.
