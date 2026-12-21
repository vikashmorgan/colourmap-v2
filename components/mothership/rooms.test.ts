import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BALLROOM, COMMAND, HANGAR, TEMPLE, TUBE } from '@/lib/art/mothership';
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
    expect(liftPad().children.length).toBeGreaterThan(1);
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

  it('every room has drifting air, and the hangar has light shafts under its lamps', () => {
    const find = (g: THREE.Object3D, key: string) => {
      const out: THREE.Object3D[] = [];
      g.traverse((o) => {
        if (o.userData[key]) out.push(o);
      });
      return out;
    };
    const h = hangar();
    expect(find(h.group, 'shaft')).toHaveLength(3);
    for (const room of [h, commandRoom(), sacredRoom(), temple(), ballroom()]) {
      expect(find(room.group, 'motes').length).toBeGreaterThan(0);
      room.update(3);
    }
    expect(find(commandRoom().group, 'holoProjection')).toHaveLength(1);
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
});
