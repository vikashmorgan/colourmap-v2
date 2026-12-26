import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildRebel, REBEL_KINDS, REBEL_NAMES } from './rebels';

const height = (g: THREE.Object3D) =>
  new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3()).y;

describe('the Rebels', () => {
  it('builds every kind, each with a name, standing a person tall', () => {
    for (const k of REBEL_KINDS) {
      const r = buildRebel(k);
      expect(REBEL_NAMES[k]).toBeTruthy();
      expect(r.kind).toBe(k);
      expect(height(r.group)).toBeGreaterThan(1.4);
      r.update(1, 1);
      r.update(2, 0);
      r.dispose();
    }
  });

  it('makes the glass-helmet robot: a robot head with a lit antenna inside a clear dome', () => {
    const r = buildRebel('robotGlass');
    const found: Record<string, number> = {};
    r.group.traverse((o) => {
      for (const key of ['glassDome', 'antenna'])
        if (o.userData[key]) found[key] = (found[key] ?? 0) + 1;
    });
    expect(found).toEqual({ glassDome: 1, antenna: 1 });
    r.dispose();
  });

  it('makes Shades as tall as your Lantern, with the two bottles, glasses and no helmet', () => {
    const lantern = buildRebel('lanternBall');
    const shades = buildRebel('shades');
    expect(Math.abs(height(shades.group) - height(lantern.group))).toBeLessThan(0.2);
    const parts: string[] = [];
    let tanks = 0;
    shades.group.traverse((o) => {
      if (o.userData.part) parts.push(o.userData.part);
      if (o.userData.tank) tanks++;
    });
    expect(tanks).toBe(2);
    expect(parts).toEqual(expect.arrayContaining(['face', 'hair', 'lens', 'shirt', 'collar']));
    expect(parts).not.toContain('visor');
    // Each has the gun in his own right hand, by his side, at the gun's own size.
    for (const r of [lantern, shades]) {
      const gun = new THREE.Object3D();
      r.hold(gun);
      r.group.updateMatrixWorld(true);
      const at = gun.getWorldPosition(new THREE.Vector3());
      expect(at.x).toBeLessThan(-0.3);
      expect(at.y).toBeGreaterThan(0.8);
      expect(at.y).toBeLessThan(1.3);
      expect(gun.getWorldScale(new THREE.Vector3()).x).toBeCloseTo(1, 5);
    }
  });

  it('gives the Nomad an upright lance taller than he is', () => {
    const nomad = buildRebel('nomad');
    const hunter = buildRebel('hunter');
    expect(height(nomad.group)).toBeGreaterThan(height(hunter.group));
  });

  it('makes your Lantern the biggest, with its own light and no glow around its head', () => {
    const ball = buildRebel('lanternBall');
    const visor = buildRebel('lanternVisor');
    expect(height(ball.group)).toBeGreaterThan(height(visor.group));
    let lights = 0;
    ball.group.traverse((o) => {
      expect(o).not.toBeInstanceOf(THREE.Sprite);
      if (o instanceof THREE.PointLight) lights++;
    });
    expect(lights).toBeGreaterThan(0);
  });

  it('puts the neon rim helmet on you, and keeps it round on the wide chest', () => {
    const you = buildRebel('lanternBall');
    you.group.updateMatrixWorld(true);
    let shell: THREE.Object3D | undefined;
    you.group.traverse((o) => {
      if (o.userData.part === 'shell') shell = o;
    });
    const size = new THREE.Box3()
      .setFromObject(shell as THREE.Object3D)
      .getSize(new THREE.Vector3());
    expect(size.x / size.y).toBeCloseTo(0.275 / 0.28, 1);
    expect(size.z / size.y).toBeCloseTo(0.285 / 0.28, 1);
  });

  it('gives the Lantern a rounded suit: air tanks on the back and no boxes anywhere', () => {
    const ball = buildRebel('lanternBall');
    let tanks = 0;
    let boxes = 0;
    ball.group.traverse((o) => {
      if (o.userData.tank) tanks++;
      if (o instanceof THREE.Mesh && o.geometry instanceof THREE.BoxGeometry) boxes++;
    });
    expect(tanks).toBe(2);
    expect(boxes).toBe(0);
  });

  it('bends your knees as you walk, with one foot always on the floor', () => {
    const you = buildRebel('lanternBall');
    const soles: THREE.Object3D[] = [];
    you.group.traverse((o) => {
      if (o.userData.part === 'greave') soles.push(o.parent?.parent as THREE.Object3D);
    });
    expect(soles).toHaveLength(2);
    let bent = 0;
    for (let t = 0; t < 1; t += 0.05) {
      you.update(t, 1);
      you.group.updateMatrixWorld(true);
      const low = new THREE.Box3().setFromObject(you.group, true).min.y;
      expect(Math.abs(low)).toBeLessThan(0.09);
      bent = Math.max(bent, ...soles.map((knee) => knee.rotation.x));
    }
    expect(bent).toBeGreaterThan(0.8);
    you.dispose();
  });

  it('puts amber ski goggles on the Nomad and the Hunter, facing forward, lens in his amber', () => {
    for (const kind of ['nomad', 'hunter'] as const) {
      const r = buildRebel(kind);
      r.group.updateMatrixWorld(true);
      const found: THREE.Object3D[] = [];
      r.group.traverse((o) => {
        if (o.userData.goggles) found.push(o);
      });
      expect(found).toHaveLength(1);
      const lens = found[0].children.find((c) => c.userData.lens) as THREE.Mesh;
      expect((lens.material as THREE.Material).userData.amber).toBe('glass');
      // The lens sits in front of the face (+z), not to its side.
      const box = new THREE.Box3().setFromObject(lens);
      const head = new THREE.Box3().setFromObject(found[0].parent as THREE.Object3D);
      expect(box.max.z).toBeGreaterThan((head.min.z + head.max.z) / 2);
      expect(Math.abs(box.max.x + box.min.x)).toBeLessThan(0.05);
      r.dispose();
    }
  });

  it('raises its arms to aim, with a gun in the right hand', () => {
    const v = buildRebel('lanternBall');
    const gun = new THREE.Object3D();
    v.hold(gun);
    const tip = new THREE.Object3D();
    tip.position.z = 1;
    gun.add(tip);
    v.update(0, 0);
    v.aim(1);
    v.group.updateMatrixWorld(true);
    const at = tip.getWorldPosition(new THREE.Vector3());
    // Straight out ahead, at shoulder height, on the right.
    expect(at.z).toBeGreaterThan(1.5);
    expect(at.y).toBeGreaterThan(1.7);
    expect(at.x).toBeLessThan(0);
    v.dispose();
  });

  it.each([
    'lanternBall',
    'shades',
  ] as const)('%s rides: one hand on the grip, the other swinging the gun, and stands up again after', (kind) => {
    const v = buildRebel(kind);
    const tip = new THREE.Object3D();
    tip.position.z = 1;
    v.hold(new THREE.Object3D().add(tip));
    v.update(0, 0);
    v.group.updateMatrixWorld(true);
    const low = () => {
      const box = new THREE.Box3();
      v.group.traverseVisible((o) => {
        if (o instanceof THREE.Mesh) box.union(new THREE.Box3().setFromObject(o, true));
      });
      return box.min.y;
    };
    const standing = low();
    const pose = {
      grip: new THREE.Vector3(0, 1.45, 0.75),
      tilt: 0,
      up: 1,
      kick: 0,
      lean: 0.1,
      bank: 0,
    };
    const gunAt = (yaw: number) => {
      v.ride({ ...pose, yaw });
      v.group.updateMatrixWorld(true);
      return tip.getWorldPosition(new THREE.Vector3());
    };
    const [left, ahead, right] = [1.2, 0, -1.2].map(gunAt);
    expect(ahead.z).toBeGreaterThan(1.2);
    expect(left.x).toBeGreaterThan(ahead.x + 0.5);
    expect(right.x).toBeLessThan(ahead.x - 0.5);
    if (kind === 'lanternBall') {
      // His own left fist is on the grip.
      const left = v.group.getObjectByName('left fist') as THREE.Object3D;
      expect(left.getWorldPosition(new THREE.Vector3()).distanceTo(pose.grip)).toBeLessThan(0.02);
    }
    // Bent legs: the feet are drawn up.
    expect(low()).toBeGreaterThan(standing + 0.2);
    v.ride(null);
    v.update(0, 0);
    v.group.updateMatrixWorld(true);
    expect(low()).toBeCloseTo(standing, 2);
    v.dispose();
  });
});
