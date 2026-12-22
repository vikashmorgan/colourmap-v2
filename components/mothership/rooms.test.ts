import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BALLROOM, COMMAND, HANGAR, TEMPLE, TUBE, WALKWAY } from '@/lib/art/mothership';
import {
  ballroom,
  commandRoom,
  hangar,
  kit,
  liftPad,
  PAD_STEPS,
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

  it('frames the gate with nested neon triangles, a floor shine and white edge lights', () => {
    const h = hangar();
    const rings: number[] = [];
    let shine = 0;
    let edges = 0;
    h.group.traverse((o) => {
      if (o.userData.gateRing) rings.push(o.userData.gateRing);
      if (o.userData.floorShine) shine++;
      if (o.userData.edgeLamp) edges++;
    });
    expect(rings.length).toBeGreaterThanOrEqual(3);
    expect([...rings].sort((a, b) => b - a)).toEqual(rings);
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
    const pad = liftPad();
    // Three round steps, each with its neon edge.
    expect(pad.children.filter((c) => c.userData.padStep !== undefined)).toHaveLength(PAD_STEPS);
    expect(PAD_STEPS).toBe(3);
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

  it('opens big round windows onto space down both hangar walls, and paints the gate in amber', () => {
    const h = hangar();
    const wins: THREE.Object3D[] = [];
    h.group.traverse((o) => {
      if (o.userData.spaceWindow) wins.push(o);
    });
    expect(wins.length).toBeGreaterThanOrEqual(10);
    expect(new Set(wins.map((w) => Math.sign(w.position.x))).size).toBe(2);
    const big = new THREE.Box3().setFromObject(wins[0]).getSize(new THREE.Vector3());
    expect(Math.max(big.y, big.z)).toBeGreaterThan(14);
    h.update(2);
    const rings = h.group.children.filter((c) => c.userData.gateRing !== undefined);
    const colour = (r: THREE.Object3D) =>
      ((r.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial).color;
    // Yellower at the outer rim than in the middle.
    const outer = colour(rings.find((r) => r.userData.gateRing === 1) as THREE.Object3D);
    const inner = colour(rings.find((r) => r.userData.gateRing === 0.42) as THREE.Object3D);
    expect(outer.g / outer.r).toBeGreaterThan(inner.g / inner.r);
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
