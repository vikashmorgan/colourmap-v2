# Drive: three buildings that stand alone on Mars

Code: `lib/art/lone-buildings.ts` (where they stand, what is solid, how the birds fly),
`components/space/lone-buildings.ts` (drawn). Part of Mars in the ship game and in free roam.

## Why

Asked 2026-12-28, with three pictures of other artists' work: "Three cool buildings for another area or
isolated spots". Read as: three buildings of our own in that spirit, each alone in the empty land, far
from every town. The pictures gave the mood only: a pigeon loft on stilts, a rusty round station with
red lamps, a tower of scrap round old walls.

## The three

- **Sky Post** (3520, 1060), in the east. A post office for tin birds, 74 m high: four blue legs, a deck
  with a sorting room, washing on the rail, and lofts with rows of round-headed doors under tin roofs,
  two dishes and an aerial. Sixteen tin birds circle it, each with a letter. You can walk in under it.
- **Red Lamp Station** (3700, -100), in the far east. A round tower in old rust
  and ochre with a wide cap and a great snorkel, pipes up its front, a turbine that turns, a slot of
  orange light over the door, and rings of red light on posts. (It was teal at first. Asked 2026-12-29:
  "it's not green in color, it's more like old rust".) Before its door lies a filling station of the
  1960s, half American, half Russian: a wing of a roof with a red tube round it over two round pumps,
  one of them still lit, a sign with МОТОР on it and two of its letters dead, a kvass machine, stacks
  of tires, and a row of bikes nobody came back for. The story's second mission happens at a station
  just like it (`drive-story.md`).
- **Scrap Tower** (1600, -2930), in the south. Two slabs of an old wall, 50 m high, with a village of
  sheds on top, a plane's wing for a roof and poles that go on into the sky, 112 m in all. A bridge joins
  it to a smaller tower with a yellow pod: you can ride through beneath it.

### The scrapyard

Asked 2026-12-29 by Vikash: "the pipelines, I imagine them going left and right, so that the station's by the side of the road … the road is covered in dust … like an old broken road. … The bikes at the station are broken bikes and wheels … piles of wheels, un peu comme dans une décharge … an old rusty truck … and an old broken space truck … half buried in the sand." And: "light and dust effects".

- The road goes by the station's front and on, cracked, with holes, and sand over it. Pipelines go off to both sides.
- Round it: heaps of tyres, wheels lying about, an old truck, the space truck half under a dune, a row of the game's own bikes, rusted and broken (`scrapyard.ts`).
- A red beam goes round over the desert, three rings of light lie round the tower, lamplight stands in the dust, sand blows low over the yard (`red-lamp-light.ts`). All of it is drawn light: no lamp is added.

## Rules

- Nothing else stands within 300 m of any of them.
- They are solid to ships and riders, throw their shade on the sand, and the sand lies level round them.
- Their fronts look into the low sun; lamps, windows and halos burn by day and night.
- From more than 620 m only their big plates are drawn.
- Each is a place to start from in free roam (`drive-free-roam.md`).
- Nobody lives in them yet.

**Done when** every ride starts at each of them and drives off, the way under the Sky Post and the Scrap
Tower's bridge is open, and each is under 60,000 triangles close by.
