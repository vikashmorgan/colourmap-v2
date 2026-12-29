# The way up to the radio tower, shooting from cover

Asked by Vikash on 2026-12-26: "there's rocks, and … you can take cover against rocks, either with your
back against the wall … and then you shoot from that cover, and also … you crouch … and you shoot above.
And the aim is that he doesn't have a lightsaber yet, so he just shoots, hides, shoots, and has to
eliminate those different targets in the distance. But they also hide. And then we can do a VATS, like in
Fallout 3, where you freeze time and you can choose the parts of the enemy you want to shoot, and you
have a proportion chance of hitting them with a cool, like, UI." Then: "constructions there, like shacks,
where the enemies are hidden and attack you", and "Call them Robot Mafia."

The mountain, the tower and the view are those of `drive-radio-tower.md`. This is how you get up there in
the first mission, before there is a light blade.

## You

- The detective with his sidearm, or in the story the robot you built (the yellow one until you build another)
  with a three-ring ray gun, in the same poses: seven shots, then he fills it himself, sooner behind cover.
- Left thumb walks. Right thumb aims. Hold **Fire** to come out and shoot, let go to hide.
- Walk up to a rock or a scrap wall and he hides behind it: back against a high one, crouched behind a low one. At its
  end he leans round the edge; in the middle of a low one he rises over the top.
- Push ahead and he runs to the next rock, also from the open while they shoot at him. A line of light lies along its foot.
- You look over his shoulder. A shack or a rock behind him brings you closer, you are never inside it. A little
  light falls on your robot from behind, so that his paint shows in the dusk.
- Out of trouble for a few seconds, he mends. When he falls he begins the same stretch again.

## The Robot Mafia

The gangsters of the desert took the tower. Each is known by its outline and has its own way:

| Who | Looks | Does |
| --- | --- | --- |
| The Mask | hood, round lamps, thick hose | strings of quick, wild shots from a drum gun |
| The Hat | thin, long coat, antenna hat | one hard shot, a long red line before it |
| The Floater | round glass face, no legs | flies from cover to cover, then at you |
| The Boxer | his head is his chest | slow, hard to stop, one great blow |
| The Boss | big black iron robot, black suit and overcoat, plain hat pulled down, round gold sunglasses | long strings from a Tommy gun; calls two Masks with half his life gone |
| The Gunman | leaner, black waistcoat, white sleeves rolled up, square black sunglasses | stands beside the Boss; shorter strings from a Tommy gun, steadier than a Mask |

The Boss and his gunman are described in `docs/specs/drive-mafia-made-men.md`.

The Glass One is built too, and belongs to the lairs. A red light means they live. Gold is
for those who earned it. They hide behind natural boulders, behind walls they built of scrap with their
sign on them, and in their shacks: at the window, in the door, on the roof. A thin red line shows who is
about to shoot.

## When a shot lands

Asked 2026-12-26: "it needs a better impact on their bodies … when they crash to the ground … those
dramatic crashes … the arms or the body or the heads can get shot out, so then they can't move as well or
can't shoot as well".

- Light, sparks and bent plates burst from the wound, and the body is thrown about by it: the head snaps
  back, a shot in the arm turns it round, a shot in the leg folds it.
- An arm, a head or a leg comes off whole, flies, bounces and stays lying in the sand. Its wires spark.
- Without the arm it cannot shoot, and comes at you with the hand it has left. Without the head it shoots
  and jumps wild. On one leg it is low and slow, and crawls out beside its stone instead of rising over it.
- One shot takes a gunner's head, two an arm or a leg; the Boss needs four. The Boxer's head is in his
  chest and stays there.
- They fall as they were hit: thrown on the back, spun round, onto the face. The Boxer and the Boss go to
  their knees first. From a roof or a window they fall headlong. They hit the ground with dust, and you
  feel it.
- In the long second everything holds its breath as the shot lands, and you stay until it lies there.

## The stretches

1. **The first shack**: two Masks, an easy warm-up.
2. **The long bend**: two Masks, a Hat on the roof, a Floater.
3. **The Boxer's ledge**: the Boxer, two Masks, a Hat, a Floater, right under the tower.
4. **The Boss**: through the gate, in the yard under the tower. The cover here is reels of the tower's own
   cable. He waits on his feet, not hiding, his gunman beside him, and a Hat further back.

The next stretch wakes when you walk on. Between them nothing hunts you.

## The tower is yours

- The last of them falls: the red light goes out, you look up, and the dish turns to the moon.
- No weapons any more, only the way: round the tower to its stair, then out along the gangway. Pushing
  ahead finds it.
- At its end the camera steps back: him at the edge, and all of Mars. It turns slowly by itself; the right
  thumb looks round. The great music opens here. After eight seconds one button: **Go on** in a story,
  **Fight for it again** outside one.
- A story may give `heard`: what is said while the dish plays what it caught (`drive-story.md`). Then the first
  **Go on** lets the great music fade and the minute of saxophone begin, over the same view; the next one goes on.

## The long second

- On a computer: Space or F fires, Q or V freezes, and the **Keys** button changes them
  (`docs/specs/drive-keys.md`).
- **Freeze** stops time when somebody shows themselves. The picture fades to old paper.
- Lines lead from the robot's parts to watch dials: the chance to hit, and what a hit there does.
- Tap a dial for each shot, up to three. **Next robot** looks at another one who can be hit, **Take one
  back** undoes a shot, **Let time go** leaves. **Shoot** plays them one by one, from close by.
- The chance falls with distance, with a small part, with a runner, and with what cover hides.
- A shot comes back every 6.5 seconds, and one for each robot that falls.

## Sound

Every shot, hit, jump and fall has a sound, from its own side and quieter from far. In the long second a
clock ticks and all is lower. The climb's music plays, and the robots' part comes in when they wake.
It follows the same Sound switch as the rest.

## Mounting it

`<CoverFight onDone={…} />`; `onDone` is called when you go on from the view. A story also gives `who`,
the `stage` to begin with (one past the last: the tower is already yours), `onStage` for every stretch won,
and `onLeave`. `?stage=1` (to 3)
opens a later stretch, for looking at it. `/radio-tower` shows it; the blade version of the mission stays in
`BladeDuel tower` for when he has a light blade.
