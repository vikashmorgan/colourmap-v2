/**
 * Walking inside the motherships (docs/specs/drive-mothership.md). Pure rules: no three.js.
 *
 * Asked 2026-12-19: "the inside universe, you know, with different rooms. And you make those rooms
 * big. Like focusing on the Rebels base for now … With the main ship room. Like a command room …
 * gates between them … A secret, sacred room with stairs. And you activate them, and then you have
 * the temple down there. With a figure and holy light", "the main hall with the ships and the
 * triangular portal to get out, or the sort of energy gate. The ships are on the sides, like
 * aligned, left and right", and the pirates' ball room: "it's all kind of dark … you press a button
 * and it all lights up … that reddish glow".
 *
 * The world is flat ground made of walkable regions (rectangles and circles, each at a height, a
 * stair a ramp between two). You walk on the region under you at your height; anything else is a
 * wall. +z runs from the back of the ship to its prow, where the hangar's triangle gate opens to
 * space.
 */

export type Vec2 = [number, number];

export type RoomId = 'hangar' | 'command' | 'sacred' | 'temple' | 'ballroom' | 'tube';
export type Side = 'rebels' | 'pirates';

export interface Region {
  room: RoomId;
  shape: 'rect' | 'circle';
  /** rect: x0, z0, x1, z1. circle: cx, cz, r. */
  box: number[];
  /** Floor height; a stair runs from y (at z0) to y1 (at z1). */
  y: number;
  y1?: number;
  /** Only walkable once the sacred seal is opened (the stair). */
  needsSeal?: boolean;
}

export interface Gate {
  pos: Vec2;
  /** The gate's face runs along x (a door in a wall across z). */
  width: number;
  /** How open it is, 0..1. */
  open: number;
}

export type ThingId = 'ship' | 'seal' | 'figure' | 'commander' | 'switch';

export interface Thing {
  id: ThingId;
  pos: Vec2;
  y: number;
  /** What the action button says near it. */
  label: string;
}

export interface Walker {
  pos: Vec2;
  y: number;
  /** Facing (0 looks along +z) and walking speed now. */
  yaw: number;
  speed: number;
}

export interface Ship {
  side: Side;
  regions: Region[];
  gates: Gate[];
  things: Thing[];
  you: Walker;
  /** The sacred seal opened (stairs down), its stairs' glow 0..1. */
  sealOpen: boolean;
  stairs: number;
  /** The temple's holy light, 0..1 (brighter once you kneel at the figure). */
  holy: number;
  /** The ball room's lights, 0..1 (the pirates). */
  lights: number;
  lightsOn: boolean;
  /** Boarding your ship: seconds into the launch, or -1. */
  launch: number;
  /** Things that just happened, for the panel. */
  events: ShipEvent[];
  time: number;
}

export type ShipEvent =
  | { type: 'room'; room: RoomId }
  | { type: 'seal' }
  | { type: 'holy' }
  | { type: 'lights' }
  | { type: 'launch' }
  | { type: 'launched' }
  | { type: 'say'; text: string };

export interface Pad {
  /** Stick: x right, y forward, each -1..1. */
  x: number;
  y: number;
  run: boolean;
}

export const IDLE: Pad = { x: 0, y: 0, run: false };

/* ── Numbers ───────────────────────────────────────────────── */

export const WALK = 6;
export const RUN = 11;
export const TURN = 3.2;
/** How close you must be to a thing to act on it, and to a gate for it to open. */
export const REACH = 6;
export const GATE_NEAR = 10;
export const GATE_SPEED = 1.6;
/** How far a step can rise or fall onto another region. */
export const STEP = 1.2;
/** The launch: seconds to lift, to line up, then the boost out; the whole run. */
export const LIFT = 2.2;
export const ALIGN = 1.2;
export const LAUNCH_TIME = 4.6;
/** The hangar's size, where your ship stands, the triangle gate at its end. */
export const HANGAR = { x: 34, z0: 0, z1: 170, height: 34 };
/** Your ship's launch pod, in the left row of parked ships so the hall's middle stays a free
 * walkway to the gate (asked 2026-12-21: "make sure that the main corridor is free"). */
export const YOUR_SHIP: Vec2 = [-19, 92];
export const TRIANGLE_GATE: Vec2 = [0, 170];
/** The rooms behind it: centres and radii. */
export const COMMAND = { c: [0, -48] as Vec2, r: 30 };
export const SACRED = { c: [0, -122] as Vec2, r: 22 };
export const TEMPLE = { c: [0, -186] as Vec2, r: 36, y: -20 };
/** The stair from the sacred room down to the temple. */
export const STAIR = { x: 5, z0: -128, z1: -158 };
export const BALLROOM = { c: [0, 0] as Vec2, r: 46 };
/** The pirates' neon tube: the corridor you come in by, into the ball room from the back. */
export const TUBE = { half: 4.5, z0: -114, z1: -BALLROOM.r + 2, r: 6 };

/**
 * The moving walkway down the pirates' neon tube, like an airport's (asked 2026-12-21: "a speed
 * carpet … so u move faster through it … automatic on both directions"). Two belts side by side:
 * keep right: the one on your right as you walk in (x < 0) carries you toward the ball room, the
 * other back out. `inner`..`outer`
 * is each belt's span from the middle line; `speed` is metres a second, added to your walk.
 */
export const WALKWAY = { inner: 0.4, outer: 3.6, speed: 7 };

/** Which way the walkway carries you here (+1 into the ball room, -1 out, 0 off the belts). */
export function beltAt(ship: Ship, p: Vec2): -1 | 0 | 1 {
  if (groundAt(ship, p, ship.you.y)?.room !== 'tube') return 0;
  const ax = Math.abs(p[0]);
  if (ax < WALKWAY.inner || ax > WALKWAY.outer) return 0;
  return p[0] < 0 ? 1 : -1;
}

/** The ships parked down both sides of the hangar, in rows (x, z). */
export const PARKED: Vec2[] = [20, 46, 72, 116, 142].flatMap((z) => [
  [-22, z] as Vec2,
  [22, z] as Vec2,
]);

/* ── Building a ship ───────────────────────────────────────── */

export function rebelShip(): Ship {
  const regions: Region[] = [
    {
      room: 'hangar',
      shape: 'rect',
      box: [-HANGAR.x, HANGAR.z0, HANGAR.x, HANGAR.z1 - 4],
      y: 0,
    },
    // Corridor from the hangar to the command room.
    { room: 'command', shape: 'rect', box: [-4, -20, 4, 0.5], y: 0 },
    { room: 'command', shape: 'circle', box: [...COMMAND.c, COMMAND.r], y: 0 },
    { room: 'sacred', shape: 'rect', box: [-3.5, -102, 3.5, -76], y: 0 },
    { room: 'sacred', shape: 'circle', box: [...SACRED.c, SACRED.r], y: 0 },
    {
      room: 'temple',
      shape: 'rect',
      box: [-STAIR.x, STAIR.z1, STAIR.x, STAIR.z0],
      y: TEMPLE.y,
      y1: 0,
      needsSeal: true,
    },
    { room: 'temple', shape: 'circle', box: [...TEMPLE.c, TEMPLE.r], y: TEMPLE.y },
  ];
  return {
    side: 'rebels',
    regions,
    gates: [
      { pos: [0, -10], width: 8, open: 0 },
      { pos: [0, -89], width: 7, open: 0 },
    ],
    things: [
      { id: 'ship', pos: YOUR_SHIP, y: 0, label: 'Board your ship' },
      { id: 'commander', pos: [8, -48], y: 0, label: 'Talk to the Commander' },
      { id: 'seal', pos: [0, -114], y: 0, label: 'Open the seal' },
      { id: 'figure', pos: [0, TEMPLE.c[1] - 12], y: TEMPLE.y, label: 'Kneel before the figure' },
    ],
    you: { pos: [0, 60], y: 0, yaw: 0, speed: 0 },
    sealOpen: false,
    stairs: 0,
    holy: 0.4,
    lights: 0,
    lightsOn: false,
    launch: -1,
    events: [],
    time: 0,
  };
}

export function pirateShip(): Ship {
  return {
    side: 'pirates',
    regions: [
      { room: 'tube', shape: 'rect', box: [-TUBE.half, TUBE.z0, TUBE.half, TUBE.z1], y: 0 },
      { room: 'ballroom', shape: 'circle', box: [...BALLROOM.c, BALLROOM.r], y: 0 },
    ],
    gates: [],
    things: [{ id: 'switch', pos: [0, -30], y: 0, label: 'Light it up' }],
    you: { pos: [0, TUBE.z0 + 8], y: 0, yaw: 0, speed: 0 },
    sealOpen: false,
    stairs: 0,
    holy: 0,
    lights: 0,
    lightsOn: false,
    launch: -1,
    events: [],
    time: 0,
  };
}

/* ── Where you can stand ───────────────────────────────────── */

function inside(r: Region, p: Vec2): boolean {
  if (r.shape === 'rect') {
    const [x0, z0, x1, z1] = r.box;
    return p[0] >= x0 && p[0] <= x1 && p[1] >= z0 && p[1] <= z1;
  }
  const [cx, cz, rad] = r.box;
  return Math.hypot(p[0] - cx, p[1] - cz) <= rad;
}

/** A region's floor height at a point (stairs ramp along z). */
export function floorAt(r: Region, p: Vec2): number {
  if (r.y1 === undefined) return r.y;
  const [, z0, , z1] = r.box;
  const u = Math.max(0, Math.min(1, (p[1] - z0) / (z1 - z0)));
  return r.y + (r.y1 - r.y) * u;
}

/** Whether a closed gate stands between two points. */
function gateBlocks(ship: Ship, a: Vec2, b: Vec2): boolean {
  for (const g of ship.gates) {
    if (g.open > 0.8) continue;
    const crosses = (a[1] - g.pos[1]) * (b[1] - g.pos[1]) <= 0;
    if (crosses && Math.abs(b[0] - g.pos[0]) < g.width / 2 + 1) return true;
  }
  return false;
}

/** The floor under a point near a height, or null if it is a wall (or a closed gate). */
export function groundAt(ship: Ship, p: Vec2, y: number): { y: number; room: RoomId } | null {
  let best: { y: number; room: RoomId } | null = null;
  // Over an open stair the floor around it is gone: only the stair holds you.
  const onStair = ship.regions.some((r) => r.needsSeal && ship.sealOpen && inside(r, p));
  for (const r of ship.regions) {
    if (r.needsSeal && !ship.sealOpen) continue;
    if (onStair && !r.needsSeal) continue;
    if (!inside(r, p)) continue;
    const fy = floorAt(r, p);
    if (Math.abs(fy - y) > STEP) continue;
    if (!best || Math.abs(fy - y) < Math.abs(best.y - y)) best = { y: fy, room: r.room };
  }
  return best;
}

/** The room you are in now. */
export function roomOf(ship: Ship): RoomId {
  return groundAt(ship, ship.you.pos, ship.you.y)?.room ?? ship.regions[0].room;
}

/** The thing within reach that you can act on now, if any. */
export function nearThing(ship: Ship): Thing | null {
  if (ship.launch >= 0) return null;
  let best: Thing | null = null;
  let bestD = REACH;
  for (const t of ship.things) {
    if (Math.abs(t.y - ship.you.y) > 3) continue;
    if (t.id === 'seal' && ship.sealOpen) continue;
    if (t.id === 'switch' && ship.lightsOn) continue;
    const d = Math.hypot(t.pos[0] - ship.you.pos[0], t.pos[1] - ship.you.pos[1]);
    const reach = t.id === 'ship' ? REACH * 2 : REACH;
    if (d < reach && (!best || d < bestD)) {
      best = t;
      bestD = d;
    }
  }
  return best;
}

/* ── One step ──────────────────────────────────────────────── */

/** Moves you by the stick (turn and walk, tank style on keys; the camera follows). */
export function stepShip(ship: Ship, pad: Pad, dt: number) {
  ship.events = [];
  ship.time += dt;
  const you = ship.you;
  const before = roomOf(ship);
  // Gates slide open as you come near.
  for (const g of ship.gates) {
    const near = Math.hypot(g.pos[0] - you.pos[0], g.pos[1] - you.pos[1]) < GATE_NEAR;
    g.open = Math.max(0, Math.min(1, g.open + (near ? 1 : -1) * GATE_SPEED * dt));
  }
  if (ship.sealOpen) ship.stairs = Math.min(1, ship.stairs + dt * 0.5);
  ship.lights = Math.max(0, Math.min(1, ship.lights + (ship.lightsOn ? dt * 1.5 : -dt)));
  if (ship.launch >= 0) {
    ship.launch += dt;
    if (ship.launch >= LAUNCH_TIME) {
      ship.events.push({ type: 'launched' });
      ship.launch = -1;
    }
    return;
  }
  you.yaw -= pad.x * TURN * dt;
  const want = pad.y * (pad.run ? RUN : WALK);
  you.speed += (want - you.speed) * Math.min(1, dt * 8);
  const step = you.speed * dt;
  const fwd: Vec2 = [Math.sin(you.yaw), Math.cos(you.yaw)];
  const tryMove = (to: Vec2) => {
    if (gateBlocks(ship, you.pos, to)) return false;
    const g = groundAt(ship, to, you.y);
    if (!g) return false;
    you.pos = to;
    you.y = g.y;
    return true;
  };
  const to: Vec2 = [you.pos[0] + fwd[0] * step, you.pos[1] + fwd[1] * step];
  // Slide along walls: whole step, else each axis alone.
  if (!tryMove(to) && !tryMove([to[0], you.pos[1]])) tryMove([you.pos[0], to[1]]);
  // The walkway carries you along on its own, whether you walk or stand.
  const belt = beltAt(ship, you.pos);
  if (belt !== 0) tryMove([you.pos[0], you.pos[1] + belt * WALKWAY.speed * dt]);
  const now = roomOf(ship);
  if (now !== before) ship.events.push({ type: 'room', room: now });
}

/** The action button: board, open the seal, kneel, talk or light up. */
export function act(ship: Ship): boolean {
  const t = nearThing(ship);
  if (!t) return false;
  if (t.id === 'ship') {
    ship.launch = 0;
    ship.events.push({ type: 'launch' });
  } else if (t.id === 'seal') {
    ship.sealOpen = true;
    ship.events.push({ type: 'seal' });
    ship.events.push({ type: 'say', text: 'The seal turns. Stairs of light lead down.' });
  } else if (t.id === 'figure') {
    ship.holy = 1;
    ship.events.push({ type: 'holy' });
    ship.events.push({ type: 'say', text: 'The light pours down on you.' });
  } else if (t.id === 'commander') {
    ship.events.push({
      type: 'say',
      text: 'Commander Warden: the pirates hold the supernova. Take your ship and the fight to them.',
    });
  } else if (t.id === 'switch') {
    ship.lightsOn = true;
    ship.events.push({ type: 'lights' });
  }
  return true;
}

/**
 * Your ship's launch, as a pose: how high it has lifted, how far it has turned to line up with the
 * triangle gate, and how far along the boost it is (0..1, out through the gate at 1).
 */
export function launchPose(t: number): { lift: number; align: number; boost: number } {
  const lift = Math.min(1, t / LIFT);
  const align = Math.max(0, Math.min(1, (t - LIFT * 0.6) / ALIGN));
  const b = Math.max(0, (t - LIFT - ALIGN * 0.5) / (LAUNCH_TIME - LIFT - ALIGN * 0.5));
  return { lift: lift * lift * (3 - 2 * lift), align, boost: Math.min(1, b * b) };
}

export const ROOM_NAMES: Record<RoomId, string> = {
  hangar: 'Main hangar',
  command: 'Command room',
  sacred: 'Sacred room',
  temple: 'Temple',
  ballroom: 'Ball room',
  tube: 'Neon tube',
};
