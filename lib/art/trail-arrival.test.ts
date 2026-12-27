import { describe, expect, it } from 'vitest';
import { newArrival, PULL, type Rider, stepArrival } from './trail-arrival';

const DT = 1 / 30;
/** Rides at 26 m/s from x on, for some seconds; `way` 1 is toward the town. */
function ride(a = newArrival(), from = -420, secs = 4, o: Partial<Rider> = {}, way = 1) {
  const events: string[] = [];
  let x = from;
  for (let t = 0; t < secs; t += DT) {
    x += 26 * way * DT;
    events.push(...stepArrival(a, { x, off: 0, along: 26 * way, far: -x, busy: false, ...o }, DT));
  }
  return { a, x, events };
}

describe('riding into a town', () => {
  it('draws the camera back once, with the guitar', () => {
    const { a, events } = ride();
    expect(events).toEqual(['sting']);
    expect(a.pull).toBe(1);
    expect(a.since).toBeGreaterThan(PULL);
  });

  it('opens the town once the sand has hidden everything, and only once', () => {
    const { a, events } = ride(newArrival(), -420, 12);
    expect(events).toEqual(['sting', 'enter']);
    expect(a.sand).toBe(1);
    expect(stepArrival(a, { x: 0, off: 0, along: 26, far: 0, busy: false }, 1)).toEqual([]);
  });

  it('opens it from the side of the road too, without the wide picture', () => {
    const { events } = ride(newArrival(), -420, 12, { off: 90 });
    expect(events).toEqual(['enter']);
  });

  it('gives the camera back when you turn round, and begins again only from far back', () => {
    const { a, x } = ride(newArrival(), -420, 3);
    const back = ride(a, x, 1.5, {}, -1);
    expect(back.a.since).toBe(-1);
    ride(a, back.x, 3, { x: -430 }, -1);
    expect(a.pull).toBe(0);
    expect(ride(a, -405, 1).events).toEqual([]);
    ride(a, -440, 1.5, {}, -1);
    expect(ride(a, -420, 2).events).toEqual(['sting']);
  });

  it('never takes the camera while something is after you', () => {
    expect(ride(newArrival(), -420, 3, { busy: true }).events).toEqual([]);
    const { a, x } = ride(newArrival(), -420, 2);
    ride(a, x, 0.1, { busy: true });
    expect(a.since).toBe(-1);
  });

  it('comes back to you when you stand still out there for long', () => {
    const { a } = ride(newArrival(), -420, 3);
    for (let t = 0; t < 14; t += DT)
      stepArrival(a, { x: -340, off: 0, along: 0, far: 340, busy: false }, DT);
    expect(a.since).toBe(-1);
  });
});
