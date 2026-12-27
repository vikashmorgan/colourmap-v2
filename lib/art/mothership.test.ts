import { describe, expect, it } from 'vitest';
import {
  ALIGN,
  act,
  archAt,
  beltAt,
  COMMAND,
  DAIS_STEPS,
  DALI_ARCH,
  ELBOW_ROOM,
  groundAt,
  HANGAR,
  IDLE,
  LAUNCH_TIME,
  LAUNCH_TUNNEL,
  LIFT,
  launchPose,
  nearThing,
  PADS,
  padAt,
  pirateShip,
  REACH,
  rebelShip,
  roomOf,
  type Ship,
  STAIR,
  stairAt,
  stepShip,
  TEMPLE,
  TUBE,
  WALKWAY,
  YOUR_PAD,
  YOUR_SHIP,
} from './mothership';
import { PIRATES } from './pirates';
import { ROLL, startRoll } from './roll';

const walk = (s: Ship, secs: number, pad = { x: 0, y: 1, run: true }) => {
  for (let t = 0; t < secs; t += 1 / 30) stepShip(s, pad, 1 / 30);
};

/** Faces you toward -z (to the rooms behind the hangar). */
const faceBack = (s: Ship) => {
  s.you.yaw = Math.PI;
};

describe('the Rebel mothership', () => {
  it('starts you in the hangar, near your ship on its pod', () => {
    const s = rebelShip();
    expect(roomOf(s)).toBe('hangar');
    expect(s.you.pos[1]).toBeLessThan(YOUR_SHIP[1]);
  });

  it('stops you at the hangar walls and slides you along them', () => {
    const s = rebelShip();
    s.you.yaw = Math.PI / 2 - 0.2;
    walk(s, 8);
    expect(Math.abs(s.you.pos[0])).toBeLessThan(35);
    expect(roomOf(s)).toBe('hangar');
  });

  it('opens the gate as you come near and walks you into the command room', () => {
    const s = rebelShip();
    s.you.pos = [0, 6];
    faceBack(s);
    let widest = 0;
    for (let t = 0; t < 6 && s.you.pos[1] > -25; t += 1 / 30) {
      stepShip(s, { x: 0, y: 1, run: false }, 1 / 30);
      widest = Math.max(widest, s.gates[0].open);
    }
    expect(widest).toBeGreaterThan(0.8);
    expect(roomOf(s)).toBe('command');
  });

  it('keeps a closed gate shut', () => {
    const s = rebelShip();
    const g = s.gates[0];
    expect(groundAt(s, [0, g.pos[1] - 1], 0)).not.toBeNull();
    s.you.pos = [0, g.pos[1] + 0.5];
    faceBack(s);
    s.gates[0].open = 0;
    // Far from the gate it stays shut, so a step across it is refused.
    stepShip(s, { x: 0, y: 0, run: false }, 0.001);
    s.gates[0].open = 0;
    s.you.speed = -10;
    const before = s.you.pos[1];
    stepShip(s, IDLE, 0.0001);
    expect(s.you.pos[1]).toBeCloseTo(before, 1);
  });

  it('lets the Commander speak when you are near him', () => {
    const s = rebelShip();
    s.you.pos = [5, COMMAND.c[1]];
    expect(nearThing(s)?.id).toBe('commander');
    expect(act(s)).toBe(true);
    expect(s.events.some((e) => e.type === 'say' && /Commander/.test(e.text))).toBe(true);
  });

  it('opens the sacred seal onto stairs down to the temple, and lights the figure', () => {
    const s = rebelShip();
    // No floor down there while the seal is shut.
    expect(groundAt(s, [0, STAIR.z0 - 6], -5)).toBeNull();
    s.you.pos = [0, -112];
    expect(nearThing(s)?.id).toBe('seal');
    act(s);
    expect(s.sealOpen).toBe(true);
    s.you.pos = [0, STAIR.z0 + 1];
    faceBack(s);
    walk(s, 6);
    expect(roomOf(s)).toBe('temple');
    expect(s.you.y).toBeCloseTo(TEMPLE.y);
    s.you.pos = [0, TEMPLE.c[1] - 9];
    expect(nearThing(s)?.id).toBe('figure');
    act(s);
    expect(s.holy).toBe(1);
    walk(s, 1, IDLE);
    expect(s.stairs).toBeGreaterThan(0);
  });

  it("lets you through Dalí's golden door in the temple, and only there", () => {
    const s = rebelShip();
    const { pos } = archAt(DALI_ARCH);
    // You can stand in front of it, and it hangs clear of the stair and the figure.
    const front = archAt(DALI_ARCH, 6).pos;
    s.sealOpen = true;
    expect(groundAt(s, front, TEMPLE.y)?.room).toBe('temple');
    expect(Math.hypot(pos[0], pos[1] - STAIR.z1)).toBeGreaterThan(20);
    s.you.pos = front;
    expect(nearThing(s)).toBeNull();
    s.you.y = TEMPLE.y;
    s.you.speed = 5;
    expect(nearThing(s)?.id).toBe('door');
    expect(act(s)).toBe(true);
    expect(s.events).toContainEqual({ type: 'door' });
    expect(s.you.speed).toBe(0);
  });

  it('knows how high the stair is, level before its top and past its foot', () => {
    expect(stairAt(STAIR.z0 + 10)).toBeCloseTo(0);
    expect(stairAt((STAIR.z0 + STAIR.z1) / 2)).toBeCloseTo(TEMPLE.y / 2);
    expect(stairAt(STAIR.z1 - 10)).toBe(TEMPLE.y);
  });

  it('boards your ship from the pod and launches it out through the triangle gate', () => {
    const s = rebelShip();
    s.you.pos = [YOUR_SHIP[0] - REACH * 1.2, YOUR_SHIP[1]];
    expect(nearThing(s)?.id).toBe('ship');
    act(s);
    expect(s.launch).toBe(0);
    expect(nearThing(s)).toBeNull();
    const seen: string[] = [];
    for (let t = 0; t < LAUNCH_TIME + 0.2; t += 1 / 30) {
      stepShip(s, IDLE, 1 / 30);
      seen.push(...s.events.map((e) => e.type));
    }
    // The light fills your eyes before you are gone, each once, and you are never back on the pod.
    expect(seen).toEqual(['away', 'launched']);
    walk(s, 1, IDLE);
    expect(s.launch).toBe(LAUNCH_TIME);
    expect(s.events).toEqual([]);
  });

  it('lets you walk in through the triangle gate, and board from there', () => {
    const s = rebelShip();
    s.you.pos = [0, HANGAR.z1 - 10];
    s.you.yaw = 0;
    walk(s, 2.6);
    expect(s.you.pos[1]).toBeGreaterThan(HANGAR.z1);
    expect(roomOf(s)).toBe('hangar');
    expect(nearThing(s)?.id).toBe('gate');
    walk(s, 12);
    expect(s.you.pos[1]).toBeLessThanOrEqual(HANGAR.z1 + LAUNCH_TUNNEL.walk);
    s.you.pos = [0, HANGAR.z1 + 6];
    expect(act(s)).toBe(true);
    expect(s.launch).toBe(0);
  });

  it('walks you up the steps to your ship, a little at a time, and down again', () => {
    const s = rebelShip();
    s.you.pos = [YOUR_SHIP[0] + 22, YOUR_SHIP[1]];
    s.you.yaw = -Math.PI / 2;
    let y = s.you.y;
    let top = 0;
    for (let t = 0; t < 8; t += 1 / 60) {
      stepShip(s, { x: 0, y: 1, run: false }, 1 / 60);
      expect(Math.abs(s.you.y - y)).toBeLessThan(0.15);
      y = s.you.y;
      top = Math.max(top, y);
    }
    expect(top).toBeCloseTo(YOUR_PAD.rise * DAIS_STEPS);
    expect(padAt([0, 92])).toBe(0);
  });

  it('gives every ship its own steps, clear of the next ones and of the walkway', () => {
    const wide = (p: (typeof PADS)[number]) => p.top + p.tread * (DAIS_STEPS - 1);
    const hall = PADS.filter((p) => p.at[1] > HANGAR.z0);
    for (const a of hall) {
      expect(Math.abs(a.at[0]) - wide(a)).toBeGreaterThan(5);
      for (const b of hall)
        if (a !== b)
          expect(Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1])).toBeGreaterThan(
            wide(a) + wide(b),
          );
    }
  });

  it('poses the launch: lift first, then line up, then the boost', () => {
    expect(launchPose(0)).toEqual({ lift: 0, align: 0, boost: 0 });
    const mid = launchPose(LIFT);
    expect(mid.lift).toBe(1);
    expect(mid.align).toBeGreaterThan(0.2);
    expect(mid.boost).toBe(0);
    // The boost is under way before the turn is done: it never stops on the way.
    expect(launchPose(LIFT * 0.5 + ALIGN).boost).toBeGreaterThan(0);
    expect(launchPose(LAUNCH_TIME).boost).toBe(1);
    expect(launchPose(LAUNCH_TIME).align).toBe(1);
  });

  it('does nothing with the action button when nothing is in reach', () => {
    const s = rebelShip();
    s.you.pos = [-30, 10];
    expect(act(s)).toBe(false);
  });
});

describe('the pirates in it', () => {
  it('say one line each when you talk to them', () => {
    for (const p of PIRATES) {
      const s = pirateShip();
      s.lightsOn = true;
      s.you.pos = [p.at[0], p.at[1] - ELBOW_ROOM - 0.1];
      expect(nearThing(s)?.label).toBe(`Talk to ${p.name}`);
      expect(act(s)).toBe(true);
      expect(s.events).toContainEqual({ type: 'say', text: `${p.name}: ${p.says}` });
    }
  });

  it('are not walked through, and let you step away again', () => {
    const s = pirateShip();
    const [x, z] = PIRATES[0].at;
    s.you.pos = [x, z - 6];
    walk(s, 3, { x: 0, y: 1, run: true });
    const near = Math.hypot(s.you.pos[0] - x, s.you.pos[1] - z);
    expect(near).toBeGreaterThan(ELBOW_ROOM - 0.01);
    walk(s, 1, { x: 0, y: -1, run: false });
    expect(Math.hypot(s.you.pos[0] - x, s.you.pos[1] - z)).toBeGreaterThan(near + 1);
  });
});

describe('the pirate ball room', () => {
  it('is dark until you throw the switch, then the lights come up', () => {
    const s = pirateShip();
    // You come in down the neon tube and walk on into the ball room.
    expect(roomOf(s)).toBe('tube');
    walk(s, 12, { x: 0, y: 1, run: true });
    expect(roomOf(s)).toBe('ballroom');
    s.you.pos = [0, -32];
    expect(nearThing(s)?.id).toBe('switch');
    act(s);
    expect(s.lightsOn).toBe(true);
    expect(nearThing(s)).toBeNull();
    walk(s, 1, IDLE);
    expect(s.lights).toBe(1);
  });
});

describe('the walkway in the neon tube', () => {
  it('carries you into the ball room on the inward belt without walking', () => {
    const s = pirateShip();
    s.you.pos = [-2, TUBE.z0 + 8];
    expect(beltAt(s, s.you.pos)).toBe(1);
    walk(s, 2, IDLE);
    expect(s.you.pos[1]).toBeCloseTo(TUBE.z0 + 8 + WALKWAY.speed * 2, 0);
  });

  it('carries you back out on the other belt', () => {
    const s = pirateShip();
    s.you.pos = [2, TUBE.z1 - 10];
    expect(beltAt(s, s.you.pos)).toBe(-1);
    walk(s, 1, IDLE);
    expect(s.you.pos[1]).toBeLessThan(TUBE.z1 - 10 - WALKWAY.speed * 0.9);
  });

  it('adds to your walk, so you go faster than walking alone', () => {
    const on = pirateShip();
    const off = pirateShip();
    on.you.pos = [-2, TUBE.z0 + 8];
    walk(on, 2, { x: 0, y: 1, run: false });
    walk(off, 2, { x: 0, y: 1, run: false });
    expect(on.you.pos[1] - (TUBE.z0 + 8)).toBeGreaterThan(off.you.pos[1] - (TUBE.z0 + 8) + 10);
  });

  it('leaves the middle line and the rest of the ship still', () => {
    const s = pirateShip();
    expect(beltAt(s, [0, TUBE.z0 + 8])).toBe(0);
    expect(beltAt(s, [-2, 0])).toBe(0);
    expect(beltAt(rebelShip(), [-2, 40])).toBe(0);
  });
});

describe('a roll in the hangar', () => {
  it('goes the way you point, stops at a wall, and leaves you facing the same way', () => {
    const s = rebelShip();
    s.you.yaw = 0;
    const [x, z] = s.you.pos;
    expect(startRoll(s.you, { x: 0, y: -1 })).toBe(true);
    walk(s, 0.8, IDLE);
    expect(s.you.pos[0]).toBeCloseTo(x);
    expect(z - s.you.pos[1]).toBeCloseTo(ROLL.far, 1);
    expect(s.you.yaw).toBe(0);
    for (let i = 0; i < 20; i++) {
      walk(s, 0.3, IDLE);
      startRoll(s.you, { x: 1, y: 0 });
      walk(s, 0.8, IDLE);
    }
    expect(roomOf(s)).toBe('hangar');
  });
});
