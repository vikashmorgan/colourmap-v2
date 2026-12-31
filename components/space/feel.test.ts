import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { newBattle, playerOf } from '@/lib/art/space';
import {
  ARC_LIFE,
  Arcs,
  BOLT_POOLS,
  boltPool,
  boltSize,
  DUST,
  DUST_BOX,
  Dust,
  jagged,
  RAY_LOOK,
  SHIELD_COLOURS,
  SHIELD_FLASH,
  SHIELD_LIFT,
  ShieldSkin,
  SONIC_LIFE,
  SONIC_RINGS,
  SonicBoom,
  StunMarks,
  wrapInto,
} from './feel';

describe('bolt colours', () => {
  it('draws Rebel fire warm, pirate gunships green, Sputniks red, electric violet', () => {
    expect(boltPool({ look: 'lasers', side: 'ember' })).toBe('warm');
    expect(boltPool({ look: 'spread', side: 'ember' })).toBe('warm');
    expect(boltPool({ look: 'twin', side: 'ember' })).toBe('twin');
    expect(boltPool({ look: 'stasis', side: 'ember' })).toBe('stasis');
    expect(boltPool({ look: 'green', side: 'raider' })).toBe('green');
    expect(boltPool({ look: 'red', side: 'raider' })).toBe('red');
    expect(boltPool({ look: 'shock', side: 'raider' })).toBe('shock');
    // Mothership bolts carry no look: by side.
    expect(boltPool({ side: 'ember' })).toBe('warm');
    expect(boltPool({ side: 'raider' })).toBe('red');
    expect(new Set(BOLT_POOLS).size).toBe(BOLT_POOLS.length);
  });

  it('sizes bolts: mothership big, stasis fat, spread small', () => {
    expect(boltSize({ heavy: true })).toBe(4);
    expect(boltSize({ heavy: false, look: 'stasis' })).toBeGreaterThan(1);
    expect(boltSize({ heavy: false, look: 'spread' })).toBeLessThan(1);
    expect(boltSize({ heavy: false, look: 'lasers' })).toBe(1);
  });
});

describe('space dust', () => {
  it('wraps into the box round a centre', () => {
    expect(wrapInto(0, 0)).toBe(0);
    expect(wrapInto(DUST_BOX * 0.6, 0)).toBeCloseTo(-DUST_BOX * 0.4);
    expect(wrapInto(-DUST_BOX * 0.6, 0)).toBeCloseTo(DUST_BOX * 0.4);
    expect(Math.abs(wrapInto(12345, 1000) - 1000)).toBeLessThanOrEqual(DUST_BOX / 2);
  });

  it('keeps every speck round the camera and stretches them with speed', () => {
    const d = new Dust();
    const b = newBattle();
    const you = playerOf(b);
    const cam = new THREE.Vector3(500, 20, -300);
    const tailOf = (speedN: number) => {
      d.update(cam, you, [0, 0, 1], speedN);
      const a = d.lines.geometry.getAttribute('position').array as Float32Array;
      for (let i = 0; i < DUST; i++)
        expect(Math.abs(a[i * 6] - cam.x)).toBeLessThanOrEqual(DUST_BOX / 2 + 1e-6);
      return Math.abs(a[2] - a[5]);
    };
    expect(tailOf(1)).toBeGreaterThan(tailOf(0) * 2);
  });
});

describe('the sound barrier', () => {
  it('bursts a ring out round your ship and fades', () => {
    const s = new SonicBoom();
    expect(s.group.visible).toBe(false);
    s.trigger();
    const at = new THREE.Vector3(1, 2, 3);
    s.update(0.1, at, new THREE.Quaternion());
    expect(s.group.visible).toBe(true);
    expect(s.group.position.equals(at)).toBe(true);
    const ring = s.group.children[0];
    expect(ring.scale.x).toBeGreaterThan(1);
    // Three rings, one after another, each thrown back behind the ship; no filled cone.
    expect(s.group.children).toHaveLength(SONIC_RINGS);
    expect(s.group.children[1].scale.x).toBeLessThan(ring.scale.x);
    const z0 = ring.position.z;
    s.update(0.2, at, new THREE.Quaternion());
    expect(ring.position.z).toBeLessThan(z0);
    for (const c of s.group.children)
      expect(((c as THREE.Mesh).geometry as THREE.BufferGeometry).type).toBe('TorusGeometry');
    s.update(SONIC_LIFE, at, new THREE.Quaternion());
    s.update(0.01, at, new THREE.Quaternion());
    expect(s.group.visible).toBe(false);
  });
});

describe('stasis marks and chain arcs', () => {
  it('draws a crystal shell round frozen craft and lightning round shocked ones', () => {
    const m = new StunMarks();
    const b = newBattle();
    const [a, c] = b.crafts.filter((x) => x.side === 'raider');
    a.stun = 2;
    a.stunKind = 'freeze';
    c.stun = 1;
    c.stunKind = 'shock';
    m.update(b.crafts, 1);
    const shown = m.group.children.filter((o) => o.visible);
    expect(shown.filter((o) => o instanceof THREE.Mesh)).toHaveLength(1);
    expect(shown.filter((o) => o instanceof THREE.LineSegments)).toHaveLength(1);
    a.stun = 0;
    c.stun = 0;
    m.update(b.crafts, 2);
    expect(m.group.children.filter((o) => o.visible)).toHaveLength(0);
    m.jam([0, 0, 0], true);
    expect(m.group.children.filter((o) => o.visible)).toHaveLength(1);
  });

  it('draws a jagged line between two points that ends on them', () => {
    let s = 3;
    const r = () => {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };
    const p = jagged([0, 0, 0], [10, 0, 0], 5, 2, r);
    expect(p).toHaveLength(5 * 6);
    expect(p.slice(0, 3)).toEqual([0, 0, 0]);
    expect(p.slice(-3)).toEqual([10, 0, 0]);
  });

  it('keeps a tapered bolt tight where it starts', () => {
    const r = () => 1;
    const p = jagged([0, 0, 0], [10, 0, 0], 5, 4, r, true);
    expect(Math.abs(p[4])).toBeLessThan(Math.abs(p[4 + 18]));
  });

  it('shows a chain arc for a moment', () => {
    const arcs = new Arcs();
    arcs.add([0, 0, 0], [50, 0, 0]);
    arcs.update(0.01);
    expect(arcs.group.children.filter((o) => o.visible)).toHaveLength(1);
    arcs.update(ARC_LIFE);
    expect(arcs.group.children.filter((o) => o.visible)).toHaveLength(0);
  });

  it('draws the Shock ray as three tangled strands that flash and go', () => {
    const rays = new Arcs(RAY_LOOK);
    rays.add([0, 0, 0], [0, 0, 300]);
    rays.update(0.01);
    const line = rays.group.children.find((o) => o.visible) as THREE.LineSegments;
    const n = (line.geometry.getAttribute('position') as THREE.BufferAttribute).count;
    expect(n).toBe(RAY_LOOK.steps * 2 * RAY_LOOK.strands);
    rays.update(RAY_LOOK.life);
    expect(rays.group.children.filter((o) => o.visible)).toHaveLength(0);
  });
});

describe('your shield skin', () => {
  const ship = () => {
    const g = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(4, 1, 6), new THREE.MeshStandardMaterial());
    hull.position.set(0, 0.5, 0);
    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(1),
      new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending }),
    );
    g.add(hull, glow, new THREE.Sprite());
    g.position.set(10, 0, 0);
    return g;
  };

  it("takes the ship's own shape (its hull, not its glows), a little larger", () => {
    const s = new ShieldSkin();
    const g = ship();
    s.update(0.01, g, 1);
    const skins = s.group.children.filter((o) => o.userData.shieldSkin);
    expect(skins).toHaveLength(1);
    expect((skins[0] as THREE.Mesh).geometry).toBe((g.children[0] as THREE.Mesh).geometry);
    const at = new THREE.Vector3().setFromMatrixPosition(s.group.matrix);
    expect(at.x).toBe(10);
    expect(new THREE.Vector3().setFromMatrixScale(s.group.matrix).x).toBeCloseTo(SHIELD_LIFT);
  });

  it('leaves out the robot in an open ship', () => {
    const s = new ShieldSkin();
    const g = ship();
    const driver = new THREE.Group();
    driver.name = 'driver';
    driver.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial()));
    g.add(driver);
    s.update(0.01, g, 1);
    expect(s.group.children.filter((o) => o.userData.shieldSkin)).toHaveLength(1);
  });

  it('is unseen until hit, lights up and fades, flares red when it gives out', () => {
    const s = new ShieldSkin('blue');
    const g = ship();
    s.update(0.01, g, 1);
    expect(s.group.visible).toBe(false);
    s.hit(false);
    s.update(0.01, g, 1);
    expect(s.group.visible).toBe(true);
    const full = s.amount;
    expect(full).toBeGreaterThan(0.5);
    expect(s.mat.uniforms.uColour.value.getHexString()).toBe(SHIELD_COLOURS.blue.slice(1));
    s.hit(false);
    s.update(0.01, g, 0.2);
    expect(s.amount).toBeLessThan(full);
    s.update(SHIELD_FLASH, g, 0.2);
    expect(s.group.visible).toBe(false);
    s.hit(true);
    s.update(0.01, g, 0);
    const c = s.mat.uniforms.uColour.value as THREE.Color;
    expect(c.r).toBeGreaterThan(c.g * 2);
    s.setColour('warm');
    expect(s.mat.uniforms.uColour.value.getHexString()).toBe(SHIELD_COLOURS.warm.slice(1));
  });
});
