import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  BALLROOM,
  COMMAND,
  DAIS_STEPS,
  HANGAR,
  STAIR,
  TEMPLE,
  TUBE,
  WALKWAY,
  YOUR_PAD,
} from '@/lib/art/mothership';
import {
  ballroom,
  commandRoom,
  hangar,
  kit,
  liftPad,
  pillDoor,
  pirateTube,
  porthole,
  sacredRoom,
  temple,
  walkwayBelts,
} from './rooms';

const box = (g: THREE.Object3D) => new THREE.Box3().setFromObject(g);

describe('the mothership rooms', () => {
  it('builds the long hangar to the rule size, with the triangle gate at its prow', () => {
    const h = hangar();
    const b = box(h.group);
    expect(b.max.z).toBeGreaterThanOrEqual(HANGAR.z1);
    expect(b.max.x).toBeGreaterThanOrEqual(HANGAR.x);
    h.update(1);
  });

  it('opens the gate onto a real tunnel, its light in the floor, and edge lights down the hall', () => {
    const h = hangar();
    const parts = new Set<string>();
    let shine = 0;
    let edges = 0;
    h.group.traverse((o) => {
      if (o.userData.gatePart) parts.add(o.userData.gatePart);
      if (o.userData.floorShine) shine++;
      if (o.userData.edgeLamp) edges++;
    });
    for (const p of ['walls', 'floor', 'frames', 'ledge', 'sky']) expect(parts).toContain(p);
    expect(shine).toBe(1);
    expect(edges).toBeGreaterThan(40);
  });

  it('places the command room, sacred room and temple where the rules put them', () => {
    const c = commandRoom();
    expect(c.group.position.z).toBe(COMMAND.c[1]);
    c.update(1);
    const t = temple();
    expect(t.group.position.y).toBe(TEMPLE.y);
    t.setHoly(1);
    t.update(1);
    const s = sacredRoom();
    s.setOpen(1, 1);
    s.update(1);
  });

  it('opens the temple wall and the sacred floor for the stair, and nowhere else', () => {
    const t = temple();
    const s = sacredRoom();
    s.setOpen(1, 1);
    for (const v of [t, s]) v.group.updateMatrixWorld(true);
    const hits = (from: number[], way: number[], g: THREE.Object3D, far: number) => {
      const ray = new THREE.Raycaster(
        new THREE.Vector3(...from),
        new THREE.Vector3(...way).normalize(),
        0,
        far,
      );
      // Only what is solid: not the light, the glow or the dust.
      const solid: THREE.Object3D[] = [];
      g.traverse((o) => {
        if (o instanceof THREE.Mesh && !(o.material as THREE.Material).transparent) solid.push(o);
      });
      return ray.intersectObjects(solid, false).length;
    };
    const wall = TEMPLE.c[1] + TEMPLE.r;
    // From the foot of the stair out through the opening; and the wall across from it is whole.
    expect(hits([0, TEMPLE.y + 8, wall - 6], [0, 0, 1], t.group, 10)).toBe(0);
    expect(hits([0, TEMPLE.y + 25, wall - 6], [0, 0, 1], t.group, 10)).toBeGreaterThan(0);
    const far = TEMPLE.c[1] - TEMPLE.r;
    expect(hits([0, TEMPLE.y + 25, far + 6], [0, 0, -1], t.group, 10)).toBeGreaterThan(0);
    // Over the stair there is no floor; beside it there is.
    expect(hits([0, 1, STAIR.z0 - 4], [0, -1, 0], s.group, 1.5)).toBe(0);
    expect(hits([12, 1, STAIR.z0 + 6], [0, -1, 0], s.group, 1.5)).toBeGreaterThan(0);
  });

  it('slides the pill door leaves apart', () => {
    const d = pillDoor(kit(), 8, 12);
    const xs = () => {
      const out: number[] = [];
      d.group.traverse((o) => out.push(o.position.x));
      return out;
    };
    d.setOpen(0);
    const shut = xs();
    d.setOpen(1);
    expect(xs()).not.toEqual(shut);
  });

  it('lights the pirate ball room up from dark', () => {
    const b = ballroom();
    b.setLights(0);
    b.setLights(1);
    b.update(1);
    expect(b.switchAt).toBeInstanceOf(THREE.Group);
    // The clockwork launch portal on the far wall, showing space, inside the room.
    const launch = b.group.children.find((c) => c.userData.launchPortal);
    expect(launch?.userData.gateTo).toBe('space');
    expect(launch?.position.z).toBeGreaterThan(BALLROOM.r / 2);
    expect(launch?.position.z).toBeLessThan(BALLROOM.r);
  });

  it('builds portholes, lit steps and a lift pad', () => {
    const k = kit();
    expect(box(porthole(k, 3, true)).getSize(new THREE.Vector3()).x).toBeGreaterThan(5);
    const pad = liftPad(YOUR_PAD);
    // Three round steps, each with its neon edge, as high as the rules lift your feet.
    expect(pad.children.filter((c) => c.userData.padStep !== undefined)).toHaveLength(DAIS_STEPS);
    const down = new THREE.Raycaster(new THREE.Vector3(3, 20, 0), new THREE.Vector3(0, -1, 0));
    pad.updateMatrixWorld(true);
    const top = down.intersectObject(pad)[0].point.y;
    expect(Math.abs(top - YOUR_PAD.rise * DAIS_STEPS)).toBeLessThan(0.15);
  });

  it('runs the pirates neon tube from its far end to the ball room, ringed with neon', () => {
    const t = pirateTube();
    const b = box(t.group);
    expect(b.min.z).toBeLessThanOrEqual(TUBE.z0);
    expect(b.max.z).toBeGreaterThanOrEqual(TUBE.z1);
    const rings = t.group.children.filter((c) => c.userData.tubeRing !== undefined);
    expect(rings.length).toBeGreaterThan(10);
    t.update(1);
  });

  it('lays two moving belts down the tube whose chevrons slide the way each belt runs', () => {
    const w = walkwayBelts(TUBE.z0, TUBE.z1);
    const belts = w.group.children.filter((c) => c.userData.belt !== undefined);
    expect(belts.map((b) => b.userData.belt).sort()).toEqual([-1, 1]);
    // The belt carrying you in (+1) is at x < 0, as in the walking rules.
    expect(belts.find((b) => b.userData.belt === 1)?.position.x).toBeLessThan(0);
    const inward = w.group.children.find((c) => c.userData.chevron === 1);
    const outward = w.group.children.find((c) => c.userData.chevron === -1);
    if (!inward || !outward) throw new Error('no chevrons');
    w.update(0);
    const [a, b] = [inward.position.z, outward.position.z];
    w.update(0.1);
    expect(inward.position.z - a).toBeCloseTo(WALKWAY.speed * 0.1, 1);
    expect(outward.position.z - b).toBeCloseTo(-WALKWAY.speed * 0.1, 1);
    const inTube: number[] = [];
    pirateTube().group.traverse((o) => {
      if (o.userData.belt !== undefined) inTube.push(o.userData.belt);
    });
    expect(inTube).toHaveLength(2);
  });

  it('every room has drifting air, and the hangar a line of ceiling lamps shooting light down', () => {
    const find = (g: THREE.Object3D, key: string) => {
      const out: THREE.Object3D[] = [];
      g.traverse((o) => {
        if (o.userData[key]) out.push(o);
      });
      return out;
    };
    const h = hangar();
    const lamps = find(h.group, 'ceilingLamp');
    expect(lamps.length).toBeGreaterThan(15);
    expect(find(h.group, 'shaft')).toHaveLength(lamps.length);
    // One after another, in a line down the middle toward the gate.
    const zs = lamps.map((l) => l.position.z);
    expect(zs).toEqual([...zs].sort((a, b) => a - b));
    expect(lamps.every((l) => l.position.x === 0)).toBe(true);
    for (const room of [h, commandRoom(), sacredRoom(), temple(), ballroom()]) {
      expect(find(room.group, 'motes').length).toBeGreaterThan(0);
      room.update(3);
    }
    expect(find(commandRoom().group, 'holoProjection')).toHaveLength(1);
    expect(find(commandRoom().group, 'holoSaturn')).toHaveLength(1);
  });

  it('arches red-orange half rings of light over the hangar and glows the Rebel emblem in neon', () => {
    const find = (g: THREE.Object3D, key: string) => {
      const out: THREE.Object3D[] = [];
      g.traverse((o) => {
        if (o.userData[key]) out.push(o);
      });
      return out;
    };
    const h = hangar();
    const arches = find(h.group, 'ringArch');
    expect(arches).toHaveLength(3);
    for (const a of arches) {
      expect(a.position.z).toBeGreaterThan(HANGAR.z0);
      expect(a.position.z).toBeLessThan(HANGAR.z1);
      const m = (a as THREE.Mesh).material as THREE.ShaderMaterial;
      expect(m.uniforms.uArc.value).toBe(0.5);
      expect(m.uniforms.uSlats.value).toBeGreaterThan(0);
    }
    const signs = find(h.group, 'neonEmblem');
    expect(signs).toHaveLength(1);
    // Over the door in the back wall, above head height, with no ring of light round it.
    expect(signs[0].position.z).toBeLessThan(HANGAR.z0 + 2);
    expect(signs[0].position.y).toBeGreaterThan(12);
    h.update(2);
    const m = (arches[0] as THREE.Mesh).material as THREE.ShaderMaterial;
    expect(m.uniforms.uTime.value).toBe(2);
    expect(find(commandRoom().group, 'neonEmblem')).toHaveLength(1);
  });

  it('the ball room red haze stays dark until the lights come on', () => {
    const b = ballroom();
    const haze = () =>
      b.group.children.filter((c) => c.userData.shaft || c.userData.motes) as THREE.Mesh[];
    const opacity = () =>
      haze().map((c) => (c.material as THREE.Material & { opacity: number }).opacity);
    b.setLights(0);
    expect(Math.max(...opacity())).toBe(0);
    b.setLights(1);
    expect(Math.min(...opacity())).toBeGreaterThan(0);
  });

  it('the opening seal lets light rise from the stairs', () => {
    const s = sacredRoom();
    const rising = () =>
      s.group.children
        .filter((c) => c.userData.shaft)
        .map((c) => ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity);
    s.setOpen(0, 0);
    const shut = rising().reduce((a, b) => a + b, 0);
    s.setOpen(1, 1);
    expect(rising().reduce((a, b) => a + b, 0)).toBeGreaterThan(shut);
  });

  it('opens big round windows onto space down both hangar walls', () => {
    const h = hangar();
    const wins: THREE.Object3D[] = [];
    h.group.traverse((o) => {
      if (o.userData.spaceWindow) wins.push(o);
    });
    expect(wins.length).toBeGreaterThanOrEqual(10);
    expect(new Set(wins.map((w) => Math.sign(w.position.x))).size).toBe(2);
    const big = new THREE.Box3().setFromObject(wins[0]).getSize(new THREE.Vector3());
    expect(Math.max(big.y, big.z)).toBeGreaterThan(14);
  });

  it('fills the orange windows with the amber field', () => {
    const w = porthole(kit(), 3, true);
    const fill = w.children.find(
      (c) =>
        (c as THREE.Mesh).material &&
        ((c as THREE.Mesh).material as THREE.Material).userData?.amber,
    ) as THREE.Mesh;
    expect(fill).toBeDefined();
  });
});
