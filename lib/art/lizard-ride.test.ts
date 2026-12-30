import { describe, expect, it } from 'vitest';
import { CHARGE, HUSH, PUNCHES } from './combat';
import {
  act,
  actionOf,
  ambush,
  BACK_UP,
  BITE,
  boost,
  breathe,
  broodOf,
  CLAW,
  crabsLeft,
  crossOn,
  DEEP,
  FIRST_WAIT,
  FLIP,
  FOES,
  FOLLOW,
  type Foe,
  findTarget,
  GLIDE,
  gameWave,
  gather,
  inPunch,
  JUMP,
  kickflip,
  type Land,
  LIFE,
  LOST,
  leap,
  MEND,
  maySlide,
  mouthOf,
  muzzleOf,
  NEXT_WAIT,
  newRide,
  punchOnFoot,
  RANGE,
  type Ride,
  type RideEvent,
  type RidePad,
  RUN,
  rollingOnFoot,
  rollOnFoot,
  SEAT,
  SPIT,
  SPRINT_ON_FOOT,
  STILL,
  sandAt,
  seatOf,
  standUp,
  stepRide,
  swapGun,
  takeEvents,
  UPRIGHT,
  WALK,
  youAt,
} from './lizard-ride';
import { SABER } from './ride-saber';
import { lookBy, newSight, type Sight } from './sight';
import { CRABS, type Crab, type CrabKind, GUNS, waveOf } from './space-crabs';

const FLAT: Land = { floor: () => 0, hold: (p) => p };
const go = (o: Partial<RidePad>): RidePad => ({ ...STILL, ...o });
const start = (land = FLAT) => newRide(land, [0, 0], 0, () => 0.5);

/** Steps the ride and gathers what happened. */
function run(r: Ride, secs: number, pad: RidePad = STILL, land = FLAT): RideEvent[] {
  const out: RideEvent[] = [];
  for (let t = 0; t < secs; t += 1 / 60) {
    stepRide(r, land, pad, 1 / 60);
    out.push(...takeEvents(r));
  }
  return out;
}
/** No waves and no scorpions, so a test meets only the crabs it puts there. */
function quiet(land = FLAT) {
  const r = start(land);
  r.wait = 1e9;
  r.den = 1e9;
  return r;
}
function put(r: Ride, pos: [number, number], kind: CrabKind = 'scuttler'): Crab {
  const c: Crab = {
    id: r.nextId++,
    kind,
    pos,
    y: 0,
    hp: CRABS[kind].hp,
    yaw: 0,
    state: 'run',
    since: 0,
    side: 1,
    turnAt: 9,
    push: [0, 0],
    hurt: 0,
  };
  r.crabs.push(c);
  return c;
}
const types = (e: RideEvent[]) => e.map((x) => x.type);

describe('riding', () => {
  it('runs up to full speed, brakes to a stand, and backs slowly', () => {
    const r = quiet();
    run(r, 3, go({ y: 1 }));
    expect(r.lizard.speed).toBeCloseTo(RUN);
    expect(r.lizard.pos[1]).toBeGreaterThan(30);
    expect(r.lizard.phase).toBeGreaterThan(3);
    run(r, 2);
    expect(r.lizard.speed).toBe(0);
    run(r, 2, go({ y: -1 }));
    expect(r.lizard.speed).toBeCloseTo(-BACK_UP);
  });

  it('turns right when you push right, tighter when slow', () => {
    const slow = quiet();
    run(slow, 1, go({ x: 1 }));
    expect(slow.lizard.yaw).toBeLessThan(-0.5);
    const fast = quiet();
    fast.lizard.speed = RUN;
    run(fast, 1, go({ x: 1, y: 1 }));
    expect(fast.lizard.yaw).toBeGreaterThan(slow.lizard.yaw);
  });

  it('is stopped by what is solid, and climbs with the sand', () => {
    const wall: Land = { floor: (_x, z) => z * 0.1, hold: ([x, z]) => [x, Math.min(z, 10)] };
    const r = quiet(wall);
    run(r, 4, go({ y: 1 }), wall);
    expect(r.lizard.pos[1]).toBe(10);
    expect(r.lizard.speed).toBeLessThan(RUN * 0.6);
    expect(r.lizard.y).toBeCloseTo(1, 1);
  });

  it('leaps once at a time, keeps its speed in the air, and lands', () => {
    const r = quiet();
    r.lizard.speed = 20;
    expect(leap(r)).toBe(true);
    expect(leap(r)).toBe(false);
    run(r, 0.4);
    expect(r.lizard.air).toBe(true);
    expect(r.lizard.y).toBeGreaterThan(2);
    expect(r.lizard.speed).toBe(20);
    expect(types(run(r, 1.2))).toContain('touch');
    expect(r.lizard.air).toBe(false);
  });

  it('jumps higher the longer Leap is held', () => {
    const top = (hold: number) => {
      const r = quiet();
      expect(gather(r)).toBe(true);
      run(r, hold);
      expect(r.lizard.air).toBe(false);
      expect(leap(r)).toBe(true);
      let high = 0;
      for (let i = 0; i < 90; i++) {
        run(r, 1 / 30);
        high = Math.max(high, r.lizard.y);
      }
      return high;
    };
    expect(top(0.4)).toBeGreaterThan(top(0.05) * 1.3);
    expect(top(1)).toBeGreaterThan(top(0.4) * 1.3);
    expect(top(3)).toBeCloseTo(top(1), 1);
  });

  it('climbs a steep rock on its surface, covering less ground than on the flat', () => {
    const rock: Land = { floor: (_x, z) => Math.max(0, z - 10) * 1.5, hold: (p) => p };
    const [up, flat] = [quiet(rock), quiet()];
    run(up, 4, go({ y: 1 }), rock);
    run(flat, 4, go({ y: 1 }));
    const [x, z] = up.lizard.pos;
    expect(up.lizard.air).toBe(false);
    expect(up.lizard.y).toBeGreaterThan(20);
    expect(up.lizard.y).toBeCloseTo(rock.floor(x, z), 0);
    expect(z).toBeLessThan(flat.lizard.pos[1] * 0.7);
  });

  it('flies off a cliff and lands below', () => {
    const cliff: Land = { floor: (_x, z) => (z < 10 ? 20 : 0), hold: (p) => p };
    const r = quiet(cliff);
    r.lizard.speed = RUN;
    run(r, 0.6, go({ y: 1 }), cliff);
    expect(r.lizard.air).toBe(true);
    expect(r.lizard.y).toBeGreaterThan(12);
    expect(types(run(r, 2, go({ y: 1 }), cliff))).toContain('touch');
    expect(r.lizard.y).toBeCloseTo(0);
  });
});

describe('getting off and on', () => {
  it('lets you off only when slow and on the sand, on its left side', () => {
    const r = quiet();
    r.lizard.speed = RUN;
    expect(actionOf(r)).toBeNull();
    expect(act(r, FLAT)).toBe(false);
    r.lizard.speed = 0;
    expect(actionOf(r)).toEqual({ do: 'off', to: 'lizard' });
    expect(act(r, FLAT)).toBe(true);
    expect(r.riding).toBe(false);
    // Facing +z, its left is +x.
    expect(r.you.pos[0]).toBeGreaterThan(2);
    expect(leap(r)).toBe(false);
    expect(types(takeEvents(r))).toEqual(['dismount']);
  });

  it('walks, is followed, and climbs on again beside it', () => {
    const r = quiet();
    act(r, FLAT);
    expect(actionOf(r)).toEqual({ do: 'on', to: 'lizard' });
    run(r, 2, go({ y: 1 }));
    expect(r.you.speed).toBeCloseTo(WALK);
    // Nobody about: after a while you sprint.
    run(r, 3, go({ y: 1 }));
    expect(r.you.speed).toBeCloseTo(SPRINT_ON_FOOT);
    // With your gun at work you go steady again.
    run(r, 0.5, go({ y: 1, fire: true }));
    expect(r.you.speed).toBeCloseTo(WALK);
    expect(actionOf(r)).toBeNull();
    expect(act(r, FLAT)).toBe(false);
    run(r, 6, go({ y: 1 }));
    run(r, 8);
    const gap = Math.hypot(r.you.pos[0] - r.lizard.pos[0], r.you.pos[1] - r.lizard.pos[1]);
    expect(gap).toBeLessThan(FOLLOW.far);
    r.you.pos = seatOf(r);
    expect(act(r, FLAT)).toBe(true);
    expect(youAt(r).pos).toEqual(seatOf(r));
  });
});

describe('one hand for the gun', () => {
  it('finds the near crab by itself, to the side too, but not behind you or far off', () => {
    const r = quiet();
    expect(findTarget(r)).toBeNull();
    put(r, [0, -40]);
    put(r, [0, RANGE + 20]);
    expect(findTarget(r)).toBeNull();
    const far = put(r, [0, 60]);
    expect(findTarget(r)).toBe(far);
    const side = put(r, [30, 0]);
    expect(findTarget(r)).toBe(side);
    side.state = 'pop';
    expect(findTarget(r)).toBe(far);
  });

  it('swings to a crab on the left while you ride straight, and shoots it dead', () => {
    const r = quiet();
    put(r, [40, 30], 'scuttler');
    const e = run(r, 3, go({ fire: true }));
    expect(r.lizard.yaw).toBe(0);
    expect(types(e)).toContain('shot');
    expect(types(e)).toContain('pop');
    expect(r.popped).toBe(1);
  });

  it('kills with the machine gun’s bolts as well, and goes round all three weapons', () => {
    const r = quiet();
    r.gun = 'machine';
    put(r, [0, 40]);
    const e = run(r, 4, go({ fire: true }));
    expect(types(e)).toContain('pop');
    expect([swapGun(r), swapGun(r), swapGun(r)]).toEqual(['ray', 'saber', 'machine']);
  });

  it('fires from over the lizard, lower on foot, and a shot ends in the dune it meets', () => {
    const r = quiet();
    const high = muzzleOf(r)[1];
    act(r, FLAT);
    expect(muzzleOf(r)[1]).toBeLessThan(high);
    const dune: Land = { ...FLAT, floor: (_x, z) => (z > 30 ? 50 : 0) };
    expect(sandAt(dune, [0, 2, 0], [0, 0, 1])).toBeCloseTo(30, 0);
    expect(sandAt(FLAT, [0, 2, 0], [0, 0, 1])).toBe(RANGE);
    run(r, 0.1, STILL);
    stepRide(r, dune, go({ fire: true }), 1 / 60);
    expect(types(takeEvents(r))).toContain('wall');
    // And the machine gun's bolts end there too.
    r.gun = 'machine';
    expect(types(run(r, 1.5, go({ fire: true }), dune))).toContain('wall');
  });
});

describe('your lightsaber', () => {
  const armed = () => {
    const r = quiet();
    r.gun = 'saber';
    return r;
  };

  it('swings from side to side while Fire is held, ends the cut you let go in, and shoots nothing', () => {
    const r = armed();
    const e = run(r, SABER.time * 2.5, go({ fire: true }));
    expect(e.map((x) => x.type === 'slash' && x.side)).toEqual([1, -1, 1]);
    run(r, 0.05);
    expect(r.cut).not.toBeNull();
    expect(run(r, SABER.time)).toEqual([]);
    expect(r.cut).toBeNull();
  });

  it('cuts a small crab down at once, which is gone and counted, and leaves the far one alone', () => {
    const r = armed();
    const near = put(r, [2, 5]);
    const far = put(r, [0, 30]);
    const e = run(r, SABER.time, go({ fire: true }));
    expect(e.find((x) => x.type === 'cut')).toMatchObject({ id: near.id, side: 1, down: true });
    expect(types(e)).not.toContain('pop');
    expect(r.crabs).toEqual([far]);
    expect(far.hp).toBe(CRABS.scuttler.hp);
    expect(r.popped).toBe(1);
  });

  it('takes more than one cut for a big one, and shoves it off', () => {
    const r = armed();
    const c = put(r, [0, 6], 'brute');
    const e = run(r, SABER.time, go({ fire: true }));
    expect(e.find((x) => x.type === 'cut')).toMatchObject({ down: false });
    expect(c.hp).toBe(CRABS.brute.hp - SABER.damage);
    expect(c.push[1]).toBeGreaterThan(0);
  });

  it('does not reach behind you, and reaches less far on foot', () => {
    const cuts = (pos: [number, number], foot: boolean) => {
      const r = armed();
      if (foot) act(r, FLAT);
      const [x, z] = foot ? r.you.pos : [0, 0];
      const c = put(r, [x + pos[0], z + pos[1]], 'brute');
      c.state = 'back';
      c.since = -99;
      return types(run(r, SABER.time, go({ fire: true }))).includes('cut');
    };
    expect(cuts([0, 7], false)).toBe(true);
    expect(cuts([0, -5], false)).toBe(false);
    expect(cuts([0, 7], true)).toBe(false);
    expect(cuts([0, 4], true)).toBe(true);
  });

  it('is dropped out of its cut when you change weapon', () => {
    const r = armed();
    run(r, 0.1, go({ fire: true }));
    swapGun(r);
    expect(r.cut).toBeNull();
    expect(takeEvents(r)).toEqual([{ type: 'draw', weapon: 'machine' }]);
  });
});

describe('the crabs in the sand', () => {
  it('come after a quiet start, digging themselves up ahead of you', () => {
    const r = start();
    expect(run(r, FIRST_WAIT - 0.5)).toEqual([]);
    const e: RideEvent[] = [];
    while (r.crabs.length === 0) {
      stepRide(r, FLAT, STILL, 1 / 60);
      e.push(...takeEvents(r));
    }
    expect(types(e)).toEqual(['wave', 'dig']);
    expect(crabsLeft(r)).toBe(waveOf(1).length);
    expect(r.crabs[0].pos[1]).toBeGreaterThan(20);
    expect(r.crabs[0].y).toBeLessThan(0);
    expect(r.crabs[0].y).toBeGreaterThanOrEqual(-DEEP);
    expect(types(run(r, 1))).toContain('land');
    expect(r.crabs[0].y).toBe(0);
  });

  it('are run over at speed when small, and leapt clear of', () => {
    const r = quiet();
    r.lizard.speed = RUN;
    put(r, [0, 12]);
    expect(types(run(r, 1, go({ y: 1 })))).toContain('pop');
  });

  it('bring a golden one that runs side-on in darts, then turns on you to snap', () => {
    const r = quiet();
    put(r, [0, 45], 'golden');
    const c = r.crabs[0];
    const speeds: number[] = [];
    const seen: string[] = [];
    let off = 0;
    for (let i = 0; i < 1200 && !seen.includes('nip'); i++) {
      const was = [...c.pos];
      stepRide(r, FLAT, STILL, 1 / 60);
      seen.push(...types(takeEvents(r)));
      speeds.push(Math.hypot(c.pos[0] - was[0], c.pos[1] - was[1]) * 60);
      const face = Math.atan2(r.lizard.pos[0] - c.pos[0], r.lizard.pos[1] - c.pos[1]);
      if (i === 60) off = Math.abs(Math.atan2(Math.sin(c.yaw - face), Math.cos(c.yaw - face)));
    }
    expect(off).toBeGreaterThan(0.8);
    expect(Math.max(...speeds)).toBeGreaterThan(8);
    expect(Math.min(...speeds)).toBeLessThan(0.1);
    expect(seen).toContain('nip');
  });

  it('slow you with a snap on the lizard, and shove you back on foot', () => {
    const r = quiet();
    r.lizard.speed = 5;
    put(r, [0, 5], 'brute');
    expect(types(run(r, 2))).toContain('nip');
    const f = quiet();
    act(f, FLAT);
    f.lizard.pos = [0, -60];
    put(f, [f.you.pos[0], f.you.pos[1] + 2], 'brute');
    const z = f.you.pos[1];
    f.lizard.speed = 0;
    expect(types(run(f, 1.5))).toContain('nip');
    expect(f.you.pos[1]).toBeLessThan(z);
  });

  it('dig in again and come up ahead when you leave them behind', () => {
    const r = start();
    r.wait = -1;
    put(r, [0, -LOST - 5]);
    stepRide(r, FLAT, STILL, 1 / 60);
    expect(r.crabs).toHaveLength(0);
    expect(r.queue).toEqual(['scuttler']);
    run(r, 0.6);
    expect(r.crabs[0].pos[1]).toBeGreaterThan(0);
  });

  it('leave a longer quiet once the wave is done, then come again', () => {
    const r = start();
    r.wave = 1;
    r.wait = -1;
    const c = put(r, [0, 30]);
    c.state = 'pop';
    expect(types(run(r, 1))).toContain('clear');
    expect(r.wait).toBeGreaterThan(NEXT_WAIT - 1.5);
    expect(types(run(r, NEXT_WAIT))).toContain('wave');
    expect(r.wave).toBe(2);
  });

  it('keep out of each other', () => {
    const r = quiet();
    const [a, b] = [put(r, [0, 50]), put(r, [0.5, 50])];
    run(r, 0.5);
    expect(Math.hypot(a.pos[0] - b.pos[0], a.pos[1] - b.pos[1])).toBeGreaterThan(1);
  });
});

describe('up on its back legs, with claws and fire', () => {
  const crab = (id: number, kind: CrabKind, pos: [number, number]): Crab => ({
    id,
    kind,
    pos,
    y: 0,
    hp: CRABS[kind].hp,
    yaw: Math.PI,
    state: 'back',
    since: -99,
    side: 1,
    turnAt: 99,
    push: [0, 0],
    hurt: 0,
  });

  it('stands up and down, walks slower up there, and drops down to leap or to let you off', () => {
    const r = start();
    expect(standUp(r)).toBe(true);
    const low = mouthOf(r)[1];
    run(r, 4, go({ y: 1 }));
    expect(r.lizard.stand).toBe(1);
    expect(r.lizard.speed).toBeCloseTo(UPRIGHT.run);
    expect(mouthOf(r)[1]).toBeGreaterThan(low + 2);
    leap(r);
    expect(standUp(r)).toBe(false);
    run(r, 2);
    expect(r.lizard.stand).toBe(0);
    standUp(r);
    run(r, 1);
    act(r, FLAT);
    expect(r.lizard.up).toBe(false);
    expect(standUp(r)).toBe(false);
  });

  it('claws left and right by turns at a crab that comes near, without being told', () => {
    const r = start();
    standUp(r);
    run(r, 1);
    r.wait = 60;
    r.crabs = [crab(1, 'brute', [0, CLAW.reach / 3])];
    const hits = run(r, 1).filter((e) => e.type === 'swipe');
    expect(hits.slice(0, 2)).toEqual([
      { type: 'swipe', side: 1, hit: true },
      { type: 'swipe', side: -1, hit: true },
    ]);
    expect(r.crabs[0]?.hp ?? 0).toBeLessThan(CRABS.brute.hp);
    // On four feet its paws are for running.
    r.crabs = [crab(2, 'brute', [0, 5])];
    standUp(r);
    run(r, 0.6);
    expect(run(r, 1).some((e) => e.type === 'swipe')).toBe(false);
  });

  it('spits one fireball when told to, never with the gun, and sooner again stood up', () => {
    const spits = (e: RideEvent[]) => e.filter((x) => x.type === 'spit').length;
    const r = quiet();
    expect(spits(run(r, 3, go({ fire: true })))).toBe(0);
    expect(breathe(r)).toBe(true);
    expect(spits(run(r, 0.1))).toBe(1);
    expect(breathe(r)).toBe(false);
    expect(spits(run(r, SPIT.every.four))).toBe(0);
    standUp(r);
    run(r, 1);
    expect(breathe(r)).toBe(true);
    run(r, SPIT.every.two + 0.05);
    expect(breathe(r)).toBe(true);
    // In a kickflip it waits until it is the right way up.
    run(r, SPIT.every.two + 0.05);
    kickflip(r);
    expect(breathe(r)).toBe(true);
    expect(spits(run(r, FLIP.time / 2))).toBe(0);
    expect(spits(run(r, FLIP.time))).toBe(1);
    run(r, 3);
    act(r, FLAT);
    expect(breathe(r)).toBe(false);
  });

  it('a fireball bursts on what it meets and burns every crab close by', () => {
    const r = start();
    r.wait = 60;
    r.crabs = [crab(1, 'brute', [0, 30]), crab(2, 'brute', [3, 31]), crab(3, 'brute', [40, 30])];
    breathe(r);
    const burns = run(r, 1.2).filter((e) => e.type === 'burn');
    expect(burns).toHaveLength(1);
    const left = CRABS.brute.hp - SPIT.damage;
    expect(r.crabs.map((c) => c.hp).filter((hp) => hp > 0)).toEqual(
      [left, left, CRABS.brute.hp].filter((hp) => hp > 0),
    );
    expect(r.balls).toEqual([]);
  });

  it('kickflips from the ground or in the air, once a leap, and is round before it lands', () => {
    const r = start();
    expect(kickflip(r)).toBe(true);
    expect(r.lizard.air).toBe(true);
    expect(kickflip(r)).toBe(false);
    run(r, FLIP.time + 0.03);
    expect(r.lizard.flip).toBeNull();
    expect(r.lizard.air).toBe(true);
    run(r, 2);
    leap(r);
    // Late, on its way down.
    run(r, 0.95);
    expect(kickflip(r)).toBe(true);
    run(r, FLIP.time / 2);
    expect(r.lizard.flip).toBeCloseTo(0.5, 1);
    run(r, FLIP.time / 2 + 0.03);
    expect(r.lizard.flip).toBeNull();
    expect(r.lizard.air).toBe(true);
    act(r, FLAT);
    run(r, 1);
    act(r, FLAT);
    expect(kickflip(r)).toBe(false);
  });

  it('superboosts: springs, glides ahead over the dunes, lands, runs on a bit, and can go again', () => {
    const r = start();
    standUp(r);
    run(r, 1);
    expect(boost(r)).toBe(true);
    expect(r.lizard.air).toBe(true);
    expect(r.lizard.up).toBe(false);
    expect(boost(r)).toBe(false);
    run(r, 3);
    expect(r.lizard.speed).toBeCloseTo(GLIDE.speed);
    expect(r.lizard.y).toBeGreaterThan(GLIDE.high - 2);
    expect(r.lizard.y).toBeLessThan(GLIDE.high + 3);
    run(r, GLIDE.time - 3);
    for (let t = 0; t < 3 && r.lizard.air; t += 0.05) run(r, 0.05);
    expect(r.lizard.air).toBe(false);
    expect(r.lizard.glide).toBeNull();
    // It runs on by itself first: asked for now, the next one comes after that.
    expect(boost(r)).toBe(true);
    expect(boost(r)).toBe(false);
    run(r, GLIDE.rest / 2);
    expect(r.lizard.air).toBe(false);
    expect(r.lizard.speed).toBeGreaterThan(RUN - 1);
    expect(types(run(r, GLIDE.rest))).toContain('wings');
  });

  it('opens its wings from a run, a stand, and going up or down in a leap', () => {
    for (const how of ['run', 'stand', 'up', 'down']) {
      const r = quiet();
      if (how === 'stand') standUp(r);
      run(r, 2, go({ y: 1 }));
      if (how === 'up' || how === 'down') leap(r);
      run(r, how === 'down' ? 1 : 0.2, go({ y: 1 }));
      expect(boost(r), how).toBe(true);
      const from = r.lizard.y;
      expect(types(run(r, 0.1, go({ y: 1 }))), how).toContain('wings');
      run(r, 1.5, go({ y: 1 }));
      expect(r.lizard.y, how).toBeGreaterThan(from + 2);
      expect(r.lizard.speed, how).toBeGreaterThan(RUN);
    }
  });

  it('opens them again in a leap straight after a glide, on Leap itself pressed twice', () => {
    const r = quiet();
    boost(r);
    for (let t = 0; t < 9 && r.lizard.glide !== null; t += 0.05) run(r, 0.05);
    expect(r.lizard.rest).toBeGreaterThan(0);
    expect(leap(r)).toBe(true);
    run(r, 0.3);
    expect(gather(r)).toBe(true);
    expect(r.lizard.glide).toBeCloseTo(GLIDE.time);
    expect(gather(r)).toBe(false);
  });

  it('forgets the next superboost when you pull back', () => {
    const r = quiet();
    boost(r);
    for (let t = 0; t < 9 && r.lizard.glide !== null; t += 0.05) run(r, 0.05);
    boost(r);
    run(r, 0.1, go({ y: -1 }));
    expect(types(run(r, 3))).not.toContain('wings');
  });

  it('steers in a glide, comes down early when pulled back, and opens its wings in a leap', () => {
    const r = start();
    leap(r);
    run(r, 0.4);
    expect(boost(r)).toBe(true);
    const { yaw } = r.lizard;
    run(r, 1, go({ x: 1 }));
    expect(Math.abs(r.lizard.yaw - yaw)).toBeGreaterThan(0.4);
    run(r, 2.5, go({ y: -1 }));
    expect(r.lizard.air).toBe(false);
    expect(r.lizard.rest).toBe(0);
    run(r, 6);
    act(r, FLAT);
    expect(boost(r)).toBe(false);
  });

  it('swerves round a tall rock by itself, without losing its speed', () => {
    const rock: Land = {
      floor: () => 0,
      hold: ([x, z], r) => {
        const d = Math.hypot(x - 2, z - 120);
        return d < 20 + r
          ? [2 + ((x - 2) / d) * (20 + r), 120 + ((z - 120) / d) * (20 + r)]
          : [x, z];
      },
    };
    const r = newRide(rock, [0, 0], 0, () => 0.5);
    r.wait = 99;
    boost(r);
    for (let t = 0; t < 4; t += 1 / 60) {
      stepRide(r, rock, STILL, 1 / 60);
      if (t > 2) expect(r.lizard.speed).toBeGreaterThan(GLIDE.speed - 6);
    }
    expect(r.lizard.pos[1]).toBeGreaterThan(130);
  });

  it('glides over a dune as high as itself without touching it', () => {
    const hill = {
      ...FLAT,
      floor: (_x: number, z: number) => 8 * Math.exp(-(((z - 110) / 25) ** 2)),
    };
    const r = newRide(hill, [0, 0], 0, () => 0.5);
    r.wait = 99;
    boost(r);
    let least = 99;
    for (let t = 0; t < 4; t += 1 / 60) {
      stepRide(r, hill, STILL, 1 / 60);
      if (t > 0.5) least = Math.min(least, r.lizard.y - hill.floor(...r.lizard.pos));
    }
    expect(r.lizard.pos[1]).toBeGreaterThan(150);
    expect(least).toBeGreaterThan(3);
  });
});

describe('jumping onto a wild snail', () => {
  /** Riding, with one snail `x` metres to the left. */
  const beside = (x = 7) => {
    const r = quiet();
    r.wild.length = 1;
    const [w] = r.wild;
    w.snail.pos = [x, -SEAT.back];
    return { r, w };
  };

  it('is offered only when one is near enough, at any speed', () => {
    const { r, w } = beside();
    r.lizard.speed = RUN;
    expect(actionOf(r)).toEqual({ do: 'jump', to: 'snail' });
    w.snail.pos = [JUMP.reach + 1, 0];
    expect(actionOf(r)).toBeNull();
    expect(act(r, FLAT)).toBe(false);
  });

  it('flies you over in an arc and sits you down, and the snail bolts with you', () => {
    const { r, w } = beside();
    expect(act(r, FLAT)).toBe(true);
    expect(r.riding).toBe(false);
    run(r, JUMP.time / 2);
    expect(r.you.y).toBeGreaterThan(4);
    expect(actionOf(r)).toBeNull();
    const e = types(run(r, JUMP.time));
    expect(e).toContain('caught');
    expect(r.on).toBe(w.id);
    expect(w.tame).toBe(true);
    expect(w.snail.boosting).toBe(true);
    // A second tap does not send you straight back.
    expect(act(r, FLAT)).toBe(false);
  });

  it('goes where you steer it, superboosts, and the lizard comes after you', () => {
    const { r, w } = beside();
    act(r, FLAT);
    run(r, 8);
    const { yaw } = w.snail;
    run(r, 1, go({ x: 1, y: 1 }));
    expect(w.snail.yaw).toBeLessThan(yaw - 0.3);
    expect(youAt(r).pos[0]).toBeCloseTo(w.snail.pos[0], 0);
    expect(boost(r)).toBe(true);
    expect(w.snail.boosting).toBe(true);
    run(r, 18, go({ y: 1 }));
    const [x, z] = r.lizard.pos;
    expect(Math.hypot(x - r.you.pos[0], z - r.you.pos[1])).toBeLessThan(80);
  });

  it('jumps back onto the lizard, or lets you down when it is slow', () => {
    const { r, w } = beside();
    act(r, FLAT);
    run(r, 8);
    r.lizard.pos = [w.snail.pos[0] + 6, w.snail.pos[1]];
    expect(actionOf(r)).toEqual({ do: 'jump', to: 'lizard' });
    act(r, FLAT);
    run(r, JUMP.time + 0.1);
    expect(r.riding).toBe(true);
    expect(r.on).toBeNull();

    const b = beside();
    act(b.r, FLAT);
    run(b.r, 10);
    b.r.lizard.pos = [500, 500];
    expect(actionOf(b.r)).toEqual({ do: 'off', to: 'snail' });
    act(b.r, FLAT);
    expect(b.r.on).toBeNull();
    expect(b.r.you.y).toBe(0);
  });

  it('is not out of the crabs’ reach there, but rolls the small ones flat', () => {
    const { r, w } = beside();
    act(r, FLAT);
    run(r, 8);
    w.snail.speed = 0;
    put(r, [w.snail.pos[0] + 1, w.snail.pos[1] + 3], 'scuttler');
    expect(types(run(r, 2))).toContain('nip');
    r.crabs.length = 0;
    boost(r);
    run(r, 1.2);
    const { pos, yaw } = w.snail;
    const c = put(r, [pos[0] + Math.sin(yaw) * 20, pos[1] + Math.cos(yaw) * 20], 'scuttler');
    run(r, 0.6);
    expect(c.state).toBe('pop');
  });
});

describe('the Lizard Rider game', () => {
  const game = () => {
    const r = newRide(FLAT, [0, 0], 0, () => 0.5, true);
    r.den = 1e9;
    return r;
  };
  /** Into the first wave, with only its mound, up out of the sand. */
  const atNest = () => {
    const r = game();
    run(r, FIRST_WAIT + 0.1);
    r.queue = [];
    run(r, 2);
    const nest = r.crabs[0];
    return { r, nest };
  };

  it('sends crabs and termites from the first wave, and more and more of them', () => {
    expect(gameWave(1)).toEqual(expect.arrayContaining(['nest', 'scuttler']));
    expect(gameWave(4).filter((k) => k === 'nest')).toHaveLength(2);
    expect(broodOf(1)).not.toContain('warden');
    expect(broodOf(4).length).toBeGreaterThan(broodOf(1).length);
    const r = game();
    run(r, FIRST_WAIT + 0.1);
    expect(crabsLeft(r)).toBe(gameWave(1).length + broodOf(1).length);
    // The quiet ride has none of them.
    const calm = start();
    run(calm, FIRST_WAIT + 0.1);
    expect(calm.queue.concat(calm.crabs.map((c) => c.kind))).not.toContain('nest');
  });

  it('a mound breaks out of the sand, and lets its termites out until it is broken', () => {
    const { r, nest } = atNest();
    expect(nest).toMatchObject({ kind: 'nest', state: 'run', y: 0 });
    run(r, 1.4);
    expect(r.crabs.some((c) => c.kind === 'mason')).toBe(true);
    const inside = nest.brood?.length ?? 0;
    expect(inside).toBeLessThan(broodOf(1).length);
    expect(inside).toBeGreaterThan(0);
    nest.hp = 1;
    r.crabs = [nest];
    r.cool = 0;
    run(r, 3, go({ fire: true }));
    // Those still inside go with it.
    expect(r.crabs).toEqual([]);
    expect(crabsLeft(r)).toBe(0);
  });

  it('a rock beside a mound does not shake you up and down', () => {
    const { r, nest } = atNest();
    nest.brood = [];
    const [x, z] = nest.pos;
    // A steep rock right beside it, whose top is ground too.
    const by: Land = {
      floor: (px, pz) => Math.max(0, 7 - Math.hypot(px - x - 9, pz - z)),
      hold: (p, wide) => {
        const [dx, dz] = [p[0] - x - 9, p[1] - z];
        const d = Math.hypot(dx, dz) || 1;
        return d < 5 + wide ? [x + 9 + (dx / d) * (5 + wide), z + (dz / d) * (5 + wide)] : p;
      },
    };
    // It comes down on the rock's side, over the mound's edge.
    r.lizard.pos = [x + 5, z - 0.5];
    r.lizard.y = by.floor(...r.lizard.pos);
    r.lizard.air = false;
    r.lizard.yaw = 0;
    const high: number[] = [];
    for (let i = 0; i < 180; i++) {
      stepRide(r, by, { x: 0, y: 1, fire: false }, 1 / 60);
      if (!r.lizard.air) high.push(r.lizard.y);
    }
    const ups = high.filter((y, i) => i > 0 && y > high[i - 1] + 0.05).length;
    expect(ups).toBe(0);
    expect(r.lizard.y).toBeLessThan(0.1);
  });

  it('you go round a mound, and one left behind comes up again ahead', () => {
    const { r, nest } = atNest();
    nest.brood = [];
    r.lizard.pos = [nest.pos[0], nest.pos[1] - 12];
    r.lizard.yaw = 0;
    run(r, 2, go({ y: 1 }));
    const off = Math.hypot(r.lizard.pos[0] - nest.pos[0], r.lizard.pos[1] - nest.pos[1]);
    expect(off).toBeGreaterThanOrEqual(FOES.nest.r + 2 - 0.01);
    nest.hp = 20;
    r.lizard.pos = [0, -500];
    run(r, 0.1);
    expect(Math.hypot(nest.pos[0], nest.pos[1] + 500)).toBeLessThan(LOST);
    expect(nest.hp).toBe(20);
  });

  it('a mason springs through the air and bites, which costs life', () => {
    const r = game();
    r.wait = 60;
    r.crabs = [
      {
        id: 1,
        kind: 'mason',
        pos: [0, 12],
        y: 0,
        hp: 4,
        yaw: Math.PI,
        state: 'run',
        since: 0,
        side: 1,
        turnAt: 0,
        push: [0, 0],
        hurt: 0,
      },
    ];
    run(r, 0.6);
    expect(r.crabs[0].state).toBe('leap');
    expect(r.crabs[0].y).toBeGreaterThan(1);
    const bites = run(r, 0.5).filter((e) => e.type === 'nip');
    expect(bites).toHaveLength(1);
    expect(r.life).toBe(LIFE - BITE.mason);
  });

  it('mends a little after a wave', () => {
    const r = game();
    r.life = 40;
    r.wait = -1;
    run(r, 0.1);
    expect(r.life).toBe(40 + MEND);
  });

  it('ends when the life is gone: the lizard lies still and nothing more comes', () => {
    const r = game();
    r.life = 1;
    const out = run(r, 40);
    expect(out.filter((e) => e.type === 'over')).toEqual([{ type: 'over', wave: 1, beaten: 0 }]);
    expect(r.over).toBe(true);
    expect(gather(r) || standUp(r) || leap(r) || act(r, FLAT)).toBe(false);
    const at = [...r.lizard.pos];
    const more = run(r, 5, go({ y: 1, fire: true }));
    expect(r.lizard.pos).toEqual(at);
    expect(more.some((e) => e.type === 'nip' || e.type === 'shot')).toBe(false);
  });
});

describe('the lizard men of the story', () => {
  /** On foot, alone, as the story starts you. */
  const alone = () => {
    const r = newRide(FLAT, [0, 0], 0, () => 0.5, true);
    r.riding = false;
    r.lizard.away = true;
    r.wild = [];
    r.wait = Number.POSITIVE_INFINITY;
    r.den = Number.POSITIVE_INFINITY;
    return r;
  };
  const near = (r: Ride): [number, number] => [r.you.pos[0], r.you.pos[1] + 9];

  it('cannot get hold of you in a roll, nor can you fire in one', () => {
    const r = alone();
    expect(rollOnFoot(r, go({ x: 1 }))).toBe(true);
    const seen = run(r, 0.3, go({ x: 1, fire: true }));
    expect(rollingOnFoot(r)).toBe(true);
    expect(types(seen)).not.toContain('shot');
    // To the right, still facing the same way.
    expect(r.you.pos[0]).toBeLessThan(-1.5);
    expect(r.you.pos[1]).toBeCloseTo(0);
    expect(r.you.yaw).toBe(0);
    ambush(r, FLAT, 'lizardman', near(r));
    r.crabs[0].state = 'run';
    const life = r.life;
    const at = r.you.pos;
    for (let i = 0; i < 600; i++) {
      r.you.pos = at;
      r.you.roll = { way: 'ahead', t: 0.1 };
      stepRide(r, FLAT, STILL, 1 / 60);
    }
    expect(types(takeEvents(r))).not.toContain('nip');
    expect(r.life).toBe(life);
    run(r, 6);
    expect(r.life).toBeLessThan(life);
  });

  it('leave you no roll in the saddle', () => {
    const r = quiet();
    expect(rollOnFoot(r, go({ x: 1 }))).toBe(false);
    expect(r.you.roll).toBeUndefined();
  });

  it('leave the lizard out of it: it neither follows nor carries you', () => {
    const r = alone();
    const at = [...r.lizard.pos];
    run(r, 3, go({ y: 1 }));
    expect(r.lizard.pos).toEqual(at);
    r.you.pos = [at[0], at[1]];
    expect(act(r, FLAT)).toBe(false);
  });

  it('come up where the story sends them, and fall for good when shot', () => {
    const r = alone();
    const foe = ambush(r, FLAT, 'lizardman', near(r));
    expect(foe.state).toBe('drop');
    for (let i = 0; i < 40 && r.crabs.length > 0; i++) run(r, 0.5, go({ fire: true }));
    expect(r.crabs).toHaveLength(0);
    expect(r.life).toBeGreaterThan(0);
  });

  it('cannot hurt their chief, who puts you down', () => {
    const r = alone();
    const chief = ambush(r, FLAT, 'chief', near(r));
    const { hp } = chief;
    const out: RideEvent[] = [];
    for (let i = 0; i < 80 && r.life > 0; i++) out.push(...run(r, 0.5, go({ fire: true })));
    expect(chief.hp).toBe(hp);
    expect(out.some((e) => e.type === 'boss' && e.what === 'block')).toBe(true);
    expect(r.life).toBe(0);
  });

  it('send a scorpion up as a scorpion', () => {
    const r = alone();
    expect(ambush(r, FLAT, 'scorpion', near(r)).scorpion).toBeDefined();
  });
});

describe('on foot, aiming by hand', () => {
  /** On his own feet, looking along z, with the picture taken from behind his shoulder. */
  function afoot() {
    const r = quiet();
    r.wild = [];
    r.riding = false;
    r.lizard.pos = [80, 80];
    r.you.pos = [0, 0];
    r.you.yaw = 0;
    r.sight = newSight(0);
    return r;
  }
  const him = (r: Ride, pos: [number, number]): Foe => put(r, pos);
  const shots = (e: RideEvent[]) => e.flatMap((x) => (x.type === 'shot' ? [x] : []));

  it('shoots where you look: up into the sky, and down into the sand', () => {
    for (const [pitch, low, high] of [
      [0.4, 8, 200],
      [-0.4, -1, 0.5],
    ]) {
      const r = afoot();
      lookBy(r.sight as Sight, 0.5, pitch);
      const [shot] = shots(run(r, 0.4, go({ fire: true })));
      expect(shot.to[1]).toBeGreaterThan(low);
      expect(shot.to[1]).toBeLessThan(high);
      expect(Math.atan2(shot.to[0], shot.to[2])).toBeCloseTo(0.5, 1);
    }
  });

  it('does not find anybody by itself who is not under the cross', () => {
    const r = afoot();
    const c = him(r, [12, 12]);
    c.hp = 999;
    c.stun = 9;
    run(r, 0.8, go({ fire: true }));
    expect(c.hp).toBe(999);
    run(r, 0.2);
    lookBy(r.sight as Sight, Math.PI / 4, -0.1);
    expect(crossOn(r, FLAT)?.foe?.id).toBe(c.id);
    run(r, 0.8, go({ fire: true }));
    expect(c.hp).toBeLessThan(999);
  });

  it('gathers a big ray while Fire is held, and it goes through all in its line', () => {
    const r = afoot();
    const row = [8, 12, 16].map((z) => him(r, [0, z]));
    for (const c of row) Object.assign(c, { hp: 999, stun: 9 });
    lookBy(r.sight as Sight, 0, -0.06);
    expect(shots(run(r, 1.4, go({ fire: true })))).toHaveLength(1);
    const were = row.map((c) => c.hp);
    const seen = run(r, 0.02);
    expect(shots(seen).map((e) => e.big)).toEqual([true]);
    row.forEach((c, i) => {
      expect(were[i] - c.hp).toBe(GUNS.ray.damage * CHARGE.harm);
    });
    // And the world feels it.
    expect(r.hush).toBeGreaterThan(HUSH.time);
  });

  it('gives only the quick shot when you let go too soon', () => {
    const r = afoot();
    expect(shots(run(r, 0.5, go({ fire: true })))).toHaveLength(1);
    expect(shots(run(r, 0.5))).toHaveLength(0);
  });

  it('slides on when you roll on the run, still shooting, and nothing bites you', () => {
    const r = afoot();
    expect(maySlide(r)).toBe(false);
    run(r, 0.6, go({ y: 1 }));
    expect(maySlide(r)).toBe(true);
    const from = r.you.pos[1];
    expect(rollOnFoot(r, go({ y: 1 }))).toBe(true);
    expect(r.you.roll?.slide).toBeCloseTo(0);
    const seen = run(r, 0.4, go({ y: 1, fire: true }));
    expect(shots(seen)).toHaveLength(1);
    expect(rollingOnFoot(r)).toBe(true);
    run(r, 0.5, go({ y: 1 }));
    expect(rollingOnFoot(r)).toBe(false);
    expect(r.you.pos[1] - from).toBeGreaterThan(7);
  });

  it('still rolls sideways, back and from a stand', () => {
    for (const pad of [go({ x: 1 }), go({ y: -1 }), go({})]) {
      const r = afoot();
      him(r, [0, 14]).stun = 9;
      run(r, 0.6, pad);
      expect(rollOnFoot(r, pad)).toBe(true);
      expect(r.you.roll?.slide).toBeUndefined();
    }
  });

  it('draws your look onto somebody almost under it while you hold Fire', () => {
    const r = afoot();
    const c = him(r, [2.6, 14]);
    c.hp = 999;
    c.stun = 9;
    run(r, 0.5);
    expect(r.sight?.yaw).toBeCloseTo(0);
    run(r, 0.5, go({ fire: true }));
    expect(r.sight?.yaw).toBeGreaterThan(0.08);
  });

  it('walks sideways and back while you keep looking at them', () => {
    const r = afoot();
    const c = him(r, [0, 14]);
    c.stun = 9;
    run(r, 1, go({ x: 0, y: -1 }));
    expect(r.you.pos[1]).toBeLessThan(-2);
    expect(Math.abs(r.you.yaw)).toBeLessThan(0.3);
  });

  it('stops a small one in his step with a hit, and he comes back to himself', () => {
    const r = afoot();
    const c = him(r, [0, 10]);
    c.hp = 999;
    lookBy(r.sight as Sight, 0, -0.1);
    run(r, 0.25, go({ fire: true }));
    expect(c.struck).toBeLessThan(0.3);
    expect(Math.abs(c.sent ?? 9)).toBeLessThan(0.2);
    run(r, 1);
    expect(c.stun ?? 0).toBe(0);
  });

  it('punches three in a row at whoever is near, stuns him and sends him off', () => {
    const r = afoot();
    const c = him(r, [0, 2.4]);
    c.hp = 999;
    expect(inPunch(r)?.id).toBe(c.id);
    const seen: RideEvent[] = [];
    for (const p of PUNCHES) {
      expect(punchOnFoot(r)).toBe(true);
      seen.push(...run(r, p.lasts + 0.03));
      expect(c.stun).toBeGreaterThan(0);
    }
    const fists = seen.flatMap((e) => (e.type === 'fist' ? [`${e.what}${e.hard ? '!' : ''}`] : []));
    expect(fists).toEqual(['swing', 'hit', 'swing', 'hit', 'swing', 'hit!']);
    expect(c.hp).toBeLessThan(999);
    run(r, 0.4);
    expect(Math.hypot(c.pos[0], c.pos[1])).toBeGreaterThan(2.4);
  });

  it('holds its breath a moment when the third punch lands', () => {
    const r = afoot();
    r.fists.next = 2;
    r.fists.keeps = 1;
    put(r, [0, 2.4]).hp = 999;
    punchOnFoot(r);
    let most = 0;
    for (let i = 0; i < 30; i++) {
      run(r, 1 / 60);
      most = Math.max(most, r.hush);
    }
    expect(most).toBeGreaterThan(HUSH.time * 0.8);
  });

  it('has no fists in the saddle or in a roll, nor for whoever is far', () => {
    const r = afoot();
    him(r, [0, 12]).stun = 9;
    expect(inPunch(r)).toBeNull();
    rollOnFoot(r, STILL);
    expect(punchOnFoot(r)).toBe(false);
    expect(punchOnFoot(quiet())).toBe(false);
  });
});
