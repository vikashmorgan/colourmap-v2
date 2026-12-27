import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { yourBody } from '@/components/mothership/your-robot';
import {
  BIKE_IDS,
  BIKE_LAMPS,
  BIKE_NOSES,
  BIKE_TANKS,
  bikeOf,
  OWN_COAT,
  swaps,
} from '@/lib/art/bikes';
import { dressed, PARKED } from './bike-kit';
import { buildHoverBike } from './hover-bike';

const triangles = (g: THREE.Object3D) => {
  let n = 0;
  g.traverse((o) => {
    if (o instanceof THREE.Mesh)
      n += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3;
  });
  return n;
};
/** A number for its whole shape: another one means that something stands elsewhere. */
const spread = (g: THREE.Object3D) => {
  let sum = 0;
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) sum += Math.abs(p.getX(i)) + Math.abs(p.getY(i));
  });
  return Math.round(sum * 10);
};
/** The bike's solid parts, without flames, light and glass. */
const box = (g: THREE.Object3D) => {
  const all = new THREE.Box3();
  g.updateMatrixWorld(true);
  g.traverse((o) => {
    if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshStandardMaterial)
      if (!o.material.transparent) all.expandByObject(o, true);
  });
  return all;
};
const place = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());

afterEach(() => vi.restoreAllMocks());

describe.each(BIKE_IDS)('the %s', (id) => {
  it('is a bike you can sit on, on y 0, longer than wide, in few pieces', () => {
    const { group } = buildHoverBike(null, false, id);
    const b = box(group);
    const s = b.getSize(new THREE.Vector3());
    expect(b.min.y).toBeGreaterThan(-0.05);
    expect(b.min.y).toBeLessThan(0.3);
    expect(s.z).toBeGreaterThan(2.9);
    expect(s.z).toBeLessThan(5.6);
    expect(s.z).toBeGreaterThan(s.x * 1.4);
    // The same on both sides, but for what is tied on.
    expect(Math.abs(b.max.x + b.min.x)).toBeLessThan(0.15);
    let pieces = 0;
    group.traverse((o) => {
      if (o instanceof THREE.Mesh) pieces++;
    });
    expect(pieces).toBeLessThan(60);
  });

  it('is lighter on a phone', () => {
    const phone = triangles(buildHoverBike(null, false, id).group);
    expect(phone).toBeLessThan(triangles(buildHoverBike(null, true, id).group) * 0.6);
    expect(phone).toBeLessThan(85_000);
  });

  it('seats your robot: hips over the seat, a hand on each bar, a foot on each side', () => {
    const v = buildHoverBike(null, false, id);
    const body = yourBody(null, false);
    v.seat(body);
    v.update({ ...PARKED, t: 1 });
    v.group.updateMatrixWorld(true);
    expect(body.root.parent).toBe(v.group);
    const hips = place(body.hips);
    expect(hips.x).toBeCloseTo(0);
    const chest = place(body.chest);
    expect(place(body.head).y).toBeGreaterThan(hips.y + 0.4);
    // Bent forward, head out in front, and further down with speed, but never flat on the tank.
    const ahead = () => place(body.head).z - place(body.hips).z;
    const parked = ahead();
    expect(parked).toBeGreaterThan(0.2);
    v.update({ ...PARKED, t: 1, lean: 0.56, boost: 1 });
    v.group.updateMatrixWorld(true);
    expect(ahead()).toBeGreaterThan(parked + 0.05);
    expect(place(body.head).y).toBeGreaterThan(place(body.hips).y + 0.35);
    v.update({ ...PARKED, t: 1 });
    v.group.updateMatrixWorld(true);
    // Fists: the end of each forearm, before the body and apart.
    const hands = body.arms.map((a) => a.low.localToWorld(new THREE.Vector3(0, -0.3, 0)));
    expect(hands[0].x).toBeGreaterThan(0.1);
    expect(hands[1].x).toBeLessThan(-0.1);
    for (const h of hands) expect(h.z).toBeGreaterThan(chest.z);
    const knees = body.legs.map((l) => place(l.low));
    expect(knees[0].x).toBeGreaterThan(0.05);
    expect(knees[1].x).toBeLessThan(-0.05);
  });

  it('has its rider lean out into a curve, head up, the inner knee out, both hands on', () => {
    const v = buildHoverBike(null, false, id);
    const body = yourBody(null, false);
    v.seat(body);
    const at = (bank: number) => {
      v.update({ ...PARKED, t: 1, bank });
      v.group.updateMatrixWorld(true);
      return {
        head: place(body.head).x,
        knee: place(body.legs[0].low).x,
        hands: body.arms.map((a) => a.low.localToWorld(new THREE.Vector3(0, -0.3, 0))),
      };
    };
    const [left, up, right] = [at(0.42), at(0), at(-0.42)];
    expect(left.head).toBeGreaterThan(up.head + 0.15);
    expect(right.head).toBeLessThan(up.head - 0.15);
    expect(left.knee).toBeGreaterThan(up.knee);
    for (const i of [0, 1]) expect(left.hands[i].distanceTo(up.hands[i])).toBeLessThan(0.2);
  });

  it('wears the paint you give it', () => {
    const colours = (coat = OWN_COAT) => {
      const all = new Set<string>();
      buildHoverBike(null, false, id, coat).group.traverse((o) => {
        if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshStandardMaterial)
          all.add(`#${o.material.color.getHexString()}`);
      });
      return all;
    };
    expect(colours()).not.toContain('#2f5a63');
    const petrol = colours({ ...OWN_COAT, main: '#2f5a63' });
    expect(petrol).toContain('#2f5a63');
    if (id !== 'racer') expect(petrol).not.toContain(bikeOf(id).own);
  });

  it('turns its fans and stretches its flames with the gas, and lets go of all it holds', () => {
    const v = buildHoverBike(null, false, id);
    const flames: THREE.ShaderMaterial[] = [];
    v.group.traverse((o) => {
      if (o instanceof THREE.Mesh && o.material instanceof THREE.ShaderMaterial)
        if (o.material.uniforms.uPower) flames.push(o.material);
    });
    expect(flames.length).toBeGreaterThan(0);
    v.update({ ...PARKED, t: 1, burn: 0 });
    const idle = flames[0].uniforms.uPower.value;
    v.update({ ...PARKED, t: 1.05, burn: 1, boost: 1 });
    expect(flames[0].uniforms.uPower.value).toBeGreaterThan(idle * 3);
    const gone = vi.spyOn(flames[0], 'dispose');
    v.dispose();
    expect(gone).toHaveBeenCalled();
  });
});

describe('a coat', () => {
  const own = { paint: '#111111', second: '#222222', mark: '#3', pad: '#4', light: '#5' };
  it('changes only what you chose', () => {
    expect(dressed(own, OWN_COAT)).toMatchObject({ ...own, light: '#ff7426', lamp: 'ring' });
    expect(dressed(own, { ...OWN_COAT, second: '#ffffff' })).toMatchObject({
      paint: '#111111',
      second: '#ffffff',
    });
  });
  it('has its finish', () => {
    const as = (finish: 'worn' | 'clean' | 'chrome') => dressed(own, { ...OWN_COAT, finish });
    expect(as('worn')).toMatchObject({ clean: false, chrome: false });
    expect(as('clean')).toMatchObject({ clean: true, chrome: false });
    expect(as('chrome')).toMatchObject({ clean: true, chrome: true });
  });
});

describe('the parts you can swap', () => {
  const bike = (id: (typeof BIKE_IDS)[number], coat: Partial<typeof OWN_COAT>) =>
    buildHoverBike(null, false, id, { ...OWN_COAT, ...coat });
  const road = BIKE_IDS.filter((id) => swaps(id).nose);

  it.each(road)('gives the %s another shape with each front rocket, in few triangles', (id) => {
    const seen = BIKE_NOSES.map((n) => {
      const { group } = bike(id, { nose: n.id });
      expect(triangles(group)).toBeLessThan(85_000);
      expect(box(group).min.y).toBeGreaterThan(-0.35);
      return triangles(group);
    });
    expect(new Set(seen).size).toBe(BIKE_NOSES.length);
  });

  it('gives the Chopper another tank, and leaves a bike without swaps alone', () => {
    const count = (id: 'chopper' | 'racer', tank: (typeof BIKE_TANKS)[number]['id']) =>
      box(bike(id, { tank, nose: 'missile' }).group);
    expect(count('chopper', 'drum').equals(count('chopper', 'own'))).toBe(true);
    expect(new Set(BIKE_TANKS.map((t) => spread(bike('chopper', { tank: t.id }).group))).size).toBe(
      BIKE_TANKS.length,
    );
    expect(count('racer', 'full').equals(box(bike('racer', {}).group))).toBe(true);
  });

  it('has a lamp of each shape', () => {
    const seen = BIKE_LAMPS.map((l) => spread(bike('chopper', { lamp: l.id }).group));
    expect(new Set(seen).size).toBe(BIKE_LAMPS.length);
  });
});

it('stands you up on the Vintage, looking left and right', () => {
  const hips = (id: 'vintage' | 'bobber') => {
    const view = buildHoverBike(null, false, id);
    const body = yourBody(null, false);
    view.seat(body);
    const looks: number[] = [];
    for (let t = 0; t < 10; t += 0.5) {
      view.update({ ...PARKED, t });
      looks.push(body.head.rotation.y);
    }
    view.group.updateMatrixWorld(true);
    return { y: place(body.hips).y, left: Math.max(...looks), right: Math.min(...looks) };
  };
  const [up, sat] = [hips('vintage'), hips('bobber')];
  expect(up.y).toBeGreaterThan(sat.y + 0.25);
  expect(up.left).toBeGreaterThan(0.3);
  expect(up.right).toBeLessThan(-0.3);
});
