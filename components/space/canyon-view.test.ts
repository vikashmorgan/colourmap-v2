import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CANYON_TRACK } from '@/lib/art/race-track';
import { IDLE_PAD, MARS_GROUND } from '@/lib/art/space';
import { BLACK } from '@/lib/art/space-canyon-dark';
import { besideCanyon, canyonProfile, HALL, onCanyon } from '@/lib/art/space-canyon-land';
import { CANYON_PLAY } from '@/lib/art/space-canyon-sights';
import { newRally, stepRally, yourRacer } from '@/lib/art/space-rally';
import { CanyonView, downIn } from './canyon-view';
import { AIR } from './mars-air';

const at = (s: number, up: number) => {
  const [x, z] = besideCanyon(s, 0);
  return new THREE.Vector3(x, MARS_GROUND + canyonProfile(s, 0) + up, z);
};

describe('the canyon in the scene', () => {
  const v = new CanyonView(null, true);
  const camera = new THREE.PerspectiveCamera();
  const look = (p: THREE.Vector3) => {
    camera.position.copy(p);
    v.update(null, 0, 0.03, 800, camera);
  };
  const mirrors = () => {
    const out: boolean[] = [];
    v.group.traverse((o) => {
      if (o.userData.mirror) out.push(o.visible);
    });
    return out;
  };

  it('has a real number for every corner of every shape', () => {
    const bad: string[] = [];
    v.group.traverse((o) => {
      if (!(o instanceof THREE.Mesh || o instanceof THREE.Points || o instanceof THREE.Line))
        return;
      const all = [o.geometry.getAttribute('position').array];
      if (o instanceof THREE.InstancedMesh) all.push(o.instanceMatrix.array);
      if (all.some((list) => (list as Float32Array).some((n) => !Number.isFinite(n))))
        bad.push(`${o.parent?.name}/${o.name} ${JSON.stringify(o.userData)}`);
    });
    expect(bad).toEqual([]);
  });

  it('has little robots at play on the way, who are gone when you come', () => {
    const [spot] = CANYON_PLAY;
    look(at(spot.s - 180, 5));
    const kids = () =>
      (v.band?.group.children ?? [])
        .slice(0, 2)
        .map((o) => Math.abs(onCanyon(o.position.x, o.position.z).off));
    expect(v.band?.group.visible).toBe(true);
    for (const off of kids()) expect(off).toBeLessThan(32);
    // At 260 km/h.
    for (let s = spot.s - 180; s < spot.s - 10; s += 2.2) look(at(s, 5));
    for (const off of kids()) expect(off).toBeGreaterThan(38);
  });

  it('puts the canyon air on the metal of the little robots once, though they share it', () => {
    const metals = new Set<THREE.MeshStandardMaterial>();
    v.band?.group.traverse((o) => {
      if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshStandardMaterial)
        metals.add(o.material);
    });
    expect(metals.size).toBeGreaterThan(3);
    for (const m of metals) {
      const shader = { uniforms: {}, vertexShader: '#include <common>', fragmentShader: '' };
      m.onBeforeCompile(shader as never, null as never);
      expect(shader.vertexShader.match(/varying vec3 vAirP/g)).toHaveLength(1);
    }
  });

  it('comes without its racers and robots when asked, and brings them later', () => {
    const count = (g: THREE.Object3D) => {
      let n = 0;
      g.traverse(() => n++);
      return n;
    };
    const bare = new CanyonView(null, true, false);
    const before = count(bare.group);
    expect(before).toBeLessThan(count(v.group));
    const [folk] = bare.makeFolk();
    expect(folk.parent).toBe(bare.group);
    expect(count(bare.group)).toBe(count(v.group));
  }, 120_000);

  it('knows whether you are down in it', () => {
    expect(downIn(at(600, 5)).canyon).toBe(1);
    expect(downIn(at(600, 900)).canyon).toBe(0);
    expect(downIn(new THREE.Vector3(0, 0, 0)).canyon).toBe(0);
  });

  it('keeps the dust steady as you cross the last straight, open to the desert on one side', () => {
    const across = (s: number, off: number) => {
      const [x, z] = besideCanyon(s, off);
      return downIn(new THREE.Vector3(x, MARS_GROUND + canyonProfile(s, off) + 6, z)).canyon;
    };
    for (let s = 6300; s < 6660; s += 10) {
      let last = across(s, -30);
      for (let off = -28; off <= 30; off += 2) {
        const now = across(s, off);
        expect(Math.abs(now - last)).toBeLessThan(0.2);
        last = now;
      }
      expect(across(s, 0)).toBe(1);
    }
  });

  it('brings its dusty air and the dark of the mine only where they are', () => {
    look(new THREE.Vector3(0, 0, 0));
    expect([AIR.uCanyon.value, v.dark]).toEqual([0, 0]);
    look(at(600, 5));
    expect([AIR.uCanyon.value, v.dark, AIR.uMine.value]).toEqual([1, 0, 0]);
    look(at(HALL.from, 5));
    expect(AIR.uCanyon.value).toBeCloseTo(0.5);
    expect(v.dark).toBe(1);
  });

  it('has black air in the mine and golden air in the yellow hall', () => {
    look(at(4000, 5));
    expect(AIR.uMine.value).toBe(1);
    look(at((HALL.from + HALL.to) / 2, 5));
    expect(AIR.uMine.value).toBe(0);
  });

  it('goes black in the passage, where your own lamp comes on', () => {
    look(at(600, 5));
    expect([AIR.uBlack.value, AIR.uLamp.value.w]).toEqual([0, 0]);
    look(at(BLACK.from - 200, 5));
    expect([AIR.uBlack.value, AIR.uLamp.value.w]).toEqual([1, 0]);
    look(at((BLACK.from + BLACK.to) / 2, 5));
    expect([AIR.uBlack.value, AIR.uLamp.value.w]).toEqual([1, 1]);
    look(new THREE.Vector3(0, 0, 0));
    expect(AIR.uBlack.value).toBe(0);
  });

  it('has a storm on the last lap of a race, weaker under a roof, and none else', () => {
    const r = newRally(CANYON_TRACK);
    r.phase = 'race';
    const you = yourRacer(r);
    const ride = (lap: number, s: number) => {
      camera.position.copy(at(s, 5));
      you.pos = at(s, 3).toArray();
      you.way = CANYON_TRACK.length * lap + s;
      v.update(r, 0, 0.03, 800, camera);
      return AIR.uGale.value;
    };
    expect(ride(0, 2000)).toBe(0);
    expect(ride(1, 2000)).toBe(0);
    expect(ride(2, 2000)).toBeGreaterThan(0.9);
    const blown = AIR.uBlown.value;
    ride(2, 2000);
    expect(AIR.uBlown.value).toBeGreaterThan(blown + 0.1);
    expect(ride(1, 4000)).toBeLessThan(0.15);
    look(at(2000, 5));
    expect(AIR.uGale.value).toBe(0);
  });

  it('knows how far along you are, for what you hear', () => {
    look(at(3800, 5));
    expect(v.along).toBeCloseTo(3800, 0);
    look(new THREE.Vector3(0, 0, 0));
    expect(v.along).toBeNull();
  });

  it('draws the mirrored cave only where its water can be seen', () => {
    look(at(HALL.from, 5));
    expect(mirrors()).toEqual([true, true]);
    look(at(600, 5));
    expect(mirrors()).toEqual([false, false]);
  });

  it('has five riders on the grid who set off with you', () => {
    const riders: THREE.Object3D[] = [];
    v.group.traverse((o) => {
      if (o.userData.rider) riders.push(o);
    });
    expect(riders.map((r) => r.userData.rider)).toEqual([
      'seven',
      'marrow',
      'latch',
      'skink',
      'ram',
    ]);
    const r = newRally(CANYON_TRACK);
    const was = riders.map((o) => o.position.clone());
    for (let t = 0; t < 5; t += 0.03) {
      stepRally(r, IDLE_PAD, 0.03);
      v.update(r, t, 0.03, 800, camera);
    }
    riders.forEach((o, i) => {
      expect(o.position.distanceTo(was[i])).toBeGreaterThan(60);
    });
  });
});
