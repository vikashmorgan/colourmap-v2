# Garage

Asked for 2026-11-19: "a space to design your car or spaceship, like a dope space garage, with a
circle raised in the middle of the room and the spaceship or car or bike on top; you can rotate the
circle and check your ride." Also "user-pickable colours, chrome and gold included". Step 2 of the
unity plan: one saved ride, the same in every place.

Route: `/geometry-field/garage` (on the map under Play, and the tree's Worlds limb). Reached from
Drive's Design panel ("Open the Garage ›") and the shared tab.

## The room (components/garage/scene.ts)

- A pad in the gold-dots-on-dark look: a near-black polished floor 12 m across, edged with a thin
  line of light, a raised dark metal platform with a ring of gold light round its rim, fine gold
  rings on its top (turning with it, so the turn reads), rings of softly breathing gold dots round
  it, short warm beacons round its edge (a cool one every fourth).
- **Mars around it** (2026-11-23: "make garage have the mars context around"): rust regolith to the
  horizon under the Drive world's Mars dusk (butterscotch low down, dusty rose, a dark umber
  overhead, a small white sun in a blue halo, Phobos), low dunes, flat-topped mesas in a broken
  ring on the horizon, an old rusty lattice mast with a steady warm lamp, a rusted tank lying on
  its side; fog the colour of the dust; a low warm sun and a rose sky light. A gradient dome and
  plain meshes, so it stays cheap. The same room shows in Drive's menu under Garage.
- Light: a soft key spot from above with soft shadows, a cool rim light set high (lower, its gleam
  glared across the floor), a dim fill. The room environment lends the chrome and gold their
  reflections; the floor takes only a faint sheen of it.
- The ride is the one Drive builds (components/drive/vehicles.ts), centred on the platform.
- **Flamethrowers** (2026-12-17: "you could also have like fires around … a bit flamethrowers
  around that create that cool context for the garage … for decoration, but it has to look cool"):
  six squat dark-metal burners on the floor, each with a glowing gold ring at its mouth and round
  its foot, standing behind and beside the platform, never between the ride and the camera
  (`TORCHES`). Each burns a small licking pilot flame in the ride's fire colours with a soft glow;
  **Hold to rev** makes them roar into tall jets with a bright bloom, each a little out of step
  (`torchFlame`). Changing the fire recolours them.

## Moving it (lib/art/garage.ts)

- Drag sideways turns the platform; let go and it carries the fling, easing back to a slow idle
  spin the same way round (never dead still). A drag that had stopped before letting go is not a
  fling. Drag up and down tilts the view (0.04–0.7 rad); the wheel zooms (7–18 m).

## The panel (components/Garage.tsx)

- **Ride**: Car or Hover ship. Picked here, it is the ride in every world (`rideEverywhere`).
- **Hull**: Chrome, Gold (new), Rust, Red, or Paint: your own colour from a picker, a glossy
  clear-coated paint (`Design.paint`, `hullOf`).
- **Fire**, **Flames**, **Speedo**, **Mode**: the same choices as Drive's Design panel.
- **Hold to rev**: the fire and the speed flames at full while held.
- **Drive ›** takes the ride out.
- **On a phone** (2026-12-17: "the menu blocks the view in phone mode … push the menu below and
  the ship a bit above … so that it kind of fits together"): the panel is a sheet joined to the
  bottom bar, full width with rounded top corners and a small grip, at most 44% of the screen. Each
  row is one line of choices you swipe sideways, and Hold to rev and Drive stay pinned at its foot.
  The camera frames the ride in the space between the title and the sheet and steps back until it
  fits across the screen (`framing`); the hint line is hidden. Wide screens keep the card on the
  right, as before.

Everything is the one saved design (lib/art/drive-design.ts), so Drive and the Garage always agree.

## Bodies (components/drive/bodies.ts)

Asked: "also a motorbike", "make cars inspired by the 50s Ferrari GTO, and then the same but
futuristic". The car's **Body** row (Garage and Drive's Design panel; `Design.body`). The physics
stay the car's; no badges, names or logos.

- **Wedge**: the car as it was.
- **Classic GT**: a long rounded bonnet over a low oval mouth with a thin chrome lip, faired
  headlamps, wings swelling over wheels set out at the sides, three vents behind the front wheel,
  a fastback to a short cut-off tail with two round lamps each side, chrome bumper blades, four
  exhausts, wire wheels.
- **Future GT**: the same stance drawn sharp: a blade nose with a light line across it, a glass
  canopy, wing blades floating over the wheels, covered wheels with rims of light, a cyan line down
  each side, a full-width bar of light across the tail, two glowing outlets for the flames.
- **Motorbike**: a hover bike. It floats on a fire jet and a pod, or two pods (see Hover reactors), the
  tank and fairing in the paint, a robot rider tucked over the tank (see Riders), one exhaust; it
  leans hard into turns (up to 0.6 rad).
- **Light Cycle** (2026-11-22: "make tron bikes"): an original neon racing bike. A long low shell
  in the paint floating on a fire jet and a pod, or two pods (see Hover reactors); a line of light along the
  spine and round the nose; a robot rider lying flat along it (see Riders). Every light takes the
  hull's own colour. Two of the rivals ride one.

**Hover reactors** (2026-12-19: "bikes must not have wheel but be hoverboard or reactor as wheels
style"): neither bike has wheels. Both float 0.22 m up and bob a little, like the UFO and the
Garbage Ride. A **Hover** row (Fire jet / Pods) in the Garage and the game menu, shown only for the
two bikes, picks what they float on. The rivals' bikes follow your pick.

- **Fire jet** (default; "the idea was it had the fire reactor below ... and then in front another
  like more normal thing"): under the tail, a short dark jet nacelle tilted so its nozzle points
  down and back. It has a cowl in the paint, two bands of light, a glowing core, and real flames in
  the ride's own fire that never go out: short when still, longer and brighter with speed and
  boost. At the front sits one flat pod.
- **Pods** ("we can keep those with the flat pods"): a flat round pod where each wheel stood. Each
  has a dome in the paint over a dark bell, a thin band of light round its waist, and a glowing
  disc underneath.

Under each pod, a soft pool of light shows on the road. All lights take the hull's colour.

**Riders** (2026-12-19: "the robots we had for the arena game can be on the motorbike", "I like how
the dudes had like neons on them", then "robot must be in style of the bike"): both bikes are
ridden by one of the Garage robots (docs/specs/drive-robots.md) instead of a person. The robot
sits on legs whatever it moves on alone and wears no cloth. Its plates are in the bike's own paint,
so a repaint dresses rider and bike together. Yours is Lumen, the lantern-headed one ("this one
above not bad"). The two rivals on light cycles ride Cinder and Moth. Each rider is traced with
five thin lines of light (both forearms, both shins, down the back) in the hull's colour: as bright
as the other lights on the light cycle, a little softer on the motorbike. The rider is posed once
(no walk cycle) and leans with the bike.

**Light trail** (2026-11-22: "cars leave colour trail behind them, bikes as well"): every car and
bike on a track leaves a wall of light 1.1 m tall in its own colour (yours the hull's), fading over
2.4 s. On by default; a Light trail row (On / Off) in the garage and the game menu turns it off.

All take the hull, the fire and the speed flames like the others.

## The spaceship creator (the ship's parts)

Asked: "a spaceship creator with different reactors I can place on the side or above, different
bubbles for the cockpit and different cores; the aim is that they match well with each other, and
that I can change and pick their colours, chrome and gold included". In the Garage when the ride is
the hover ship (`Design.frame`, `reactors`, `bubble`, `core`; components/drive/vehicles.ts
`buildShip`).

- **Frame** (2026-12-17: "work on spaceships from drive app … to improve designs"): the hull's
  whole shape, first in the list. Three new smooth bodies, each drawn as one lofted surface through
  cross-sections from nose to tail and edged with a fine line of light in the fire's colour
  (components/drive/ship-frames.ts):
  - **Manta** (the default): a flying wing, from a sharp nose to broad rounded wings, a raised spine
    down the middle, two small fins at the back leaning out.
  - **Dart**: a slender needle fuselage with thin swept delta wings, small canards at the nose, a
    light line down the spine and two fins leaning out at the tail.
  - **Catamaran** (2026-12-17, "different spaceships"): two slim hulls side by side, each with a
    light line down its back, joined by a flat dark wing to a short cockpit pod between them.
  - **Wedge** (the same day): one flat, square-edged slab, thin at the nose and tall at the back,
    light along both edges and a dark slot across its tail.
  - **Classic**: the first ship (the lens hull, ribbed turbines); its separate cone nose was taken
    off on 2026-12-17 ("that triangle cone in front is not good, not necessary").
  A **Halo** frame (a pearl hull inside an upright ring) was tried the same day and dropped: "takes
  space for viewer". A design saved with it opens on the Manta.
- **Tail** (2026-12-17, on the Dart's fins: "I want variations and double ailerons where aileron
  at the back is connected to floating"), shown for the Manta and the Dart only:
  - **Twin** (the default since 2026-12-17: "the main option to be the same, but without that
    horizontal bar"): double fins each side, a short one ahead and a taller one behind.
  - **Lean**: two fins leaning out (the first design).
  - **Spoiler** (`bridge`; "that horizontal bar as a spoiler, as an alternative"): the Twin fins,
    the back ones carrying a floating wing across their tops, clear of the hull, a light line on
    its trailing edge.
  - **Arch**: two tall fins leaning out, their tips joined by a floating arch with a light under it.
  - **Spine**: one tall fin on the centre line with a floating wing on top.
  On the new frames the reactors are smooth swelling nacelles with a ring of light at the intake
  and the nozzle, on smooth pylons; the cockpit and the core sit a little higher on their taller
  backs, the pilot a little lower so the head stays inside the glass; the Light ring core becomes a
  small upright ring of light behind the cockpit. A design saved before frames existed opens on the
  Manta; Classic is one tap away.
- **The pilot** (2026-12-17: "the lil dude in cockpit is the lowest point that needs to be
  improved"), on every frame including the Classic: seated in a moulded seat with a headrest, a
  warm dark suit with shoulder pads and a gold collar ring, arms to a small yoke, a cream helmet
  with a mirrored gold visor and a thin line of light over its crown in the fire's colour. Fitted
  to the glass: under a low canopy it is drawn smaller, so the helmet always stays inside.

- **Reactors**: Twin side (as it was), One on top (a single bigger reactor on a pylon over the
  tail), Four (two low at the sides, two smaller ones high behind the cockpit). Each on a strut
  to the hull, each with its fan, its fire and the speed flames.
- **Cockpit**: Dome (as it was), Racing canopy (long and low, drawn back), Twin bubbles (two
  pilots side by side), Visor (a low wide wraparound band at the front), and since 2026-12-17
  ("this ship works without bubble and dude. Just clean. Or with a bubble that is opaque"): Clean
  (no cockpit, no pilot) and Pearl dome (a long low opaque canopy in pearl-sheened champagne, no
  pilot showing).
- **Glass** (2026-12-17, "the cockpit glass goes too much forward ... it can be moved back. But I also
  want the option to just take it completely out, or to make it also chrome, or just to color like
  the rest of the car"): the racing canopy on Manta and Dart now sits further back and shorter,
  on the hull. A **Glass** row for the open cockpits: **Clear** (the default, as it was, pilot
  showing), **Chrome glass** (mirrored, no pilot) and **Body colour** (the hull's own paint, no pilot).
  Hidden for Clean and Pearl; Clean is the "take it out" choice.
- **Core**: None, Light ring (round the hull's waist), Orb (a glowing sphere in a glass shell on a
  cradle behind the cockpit), Crystal (a slowly turning crystal there).
- They match by construction: every part takes the hull's paint (chrome, gold, rust, red or your
  own colour) and the core glows in the fire's colour, changing with it.

## Neon (2026-12-17)

Asked: "then improve the cars with neons", and "show car ships before and after so we can also go
back if needed". A **Neon** row for the car (Garage and Drive's menu; `Design.neon`,
components/drive/neon.ts): **Gold** (the default), **Magenta**, **Cyan**, **Violet** and **Off**.
Off is the cars exactly as they were. On, every car body gets:

- an underglow: a soft rounded pool of the neon on the road beneath it, wider and longer than the
  car;
- a neon rim: a thin bright line (about 3 cm) traced round every painted panel's silhouette. Glass,
  wheels, lights and trim are left alone.

The ship has no neon (its light lines already carry the fire's colour). The rivals keep their own
look. Changing the neon, the frame or the tail in Drive's menu rebuilds the ride where it stands.

## Default colour (2026-12-17)

"The color by default should not be that red … something like a very dark metal color." A new
**Dark metal** hull (a deep warm gunmetal, satin, light clear coat) leads the Hull row and is the
default for a new design. Red and every other hull stay; a design already saved keeps its hull.

