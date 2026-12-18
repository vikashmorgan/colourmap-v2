/**
 * Effects for the Delta Heroes (docs/specs/drive-arena.md, Delta Heroes): the speech bubbles with
 * their French lines, the red ring on the sand that fills in through an all-round move's wind-up,
 * Tunnel Man's tunnels of green rings, and how each kind of thrown shot looks (ink, gold coins,
 * beer, a stun potion, a dart).
 */

import * as THREE from 'three';

import type { BoltKind } from '@/lib/art/melee';

const canDraw = () =>
  typeof document !== 'undefined' &&
  !(typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent));

/** A speech bubble: a sprite with the line on cream paper, sepia ink. */
export class Bubble {
  readonly sprite: THREE.Sprite;
  text = '';
  age = 9;
  private tex: THREE.CanvasTexture | null = null;
  constructor() {
    this.sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ transparent: true, depthTest: false, toneMapped: false }),
    );
    this.sprite.renderOrder = 20;
    this.sprite.visible = false;
  }
  say(text: string) {
    this.text = text;
    this.age = 0;
    this.sprite.visible = true;
    if (!canDraw()) return;
    const c = document.createElement('canvas');
    const x = c.getContext('2d');
    if (!x) return;
    const font = 'italic 600 44px Georgia, "Times New Roman", serif';
    x.font = font;
    const w = Math.ceil(x.measureText(text).width) + 56;
    c.width = w;
    c.height = 120;
    x.font = font;
    x.fillStyle = '#f5ecdc';
    x.strokeStyle = '#5c3018';
    x.lineWidth = 4;
    x.beginPath();
    x.roundRect(4, 4, w - 8, 84, 28);
    x.moveTo(w / 2 - 16, 86);
    x.lineTo(w / 2, 114);
    x.lineTo(w / 2 + 16, 86);
    x.fill();
    x.stroke();
    x.fillStyle = '#f5ecdc';
    x.fillRect(w / 2 - 14, 82, 28, 6);
    x.fillStyle = '#5c3018';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(text, w / 2, 47);
    this.tex?.dispose();
    this.tex = new THREE.CanvasTexture(c);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    const m = this.sprite.material as THREE.SpriteMaterial;
    m.map = this.tex;
    m.needsUpdate = true;
    this.sprite.scale.set((w / 120) * 0.62, 0.62, 1);
  }
  /** Follows the head; shows for 1.8 s with a pop in and a fade out. */
  update(dt: number, at: THREE.Vector3) {
    if (!this.sprite.visible) return;
    this.age += dt;
    if (this.age > 1.8) {
      this.sprite.visible = false;
      return;
    }
    this.sprite.position.set(at.x, at.y + 0.55, at.z);
    const pop = Math.min(1, this.age / 0.12);
    (this.sprite.material as THREE.SpriteMaterial).opacity = Math.min(pop, (1.8 - this.age) / 0.3);
  }
  dispose() {
    this.tex?.dispose();
    (this.sprite.material as THREE.SpriteMaterial).dispose();
  }
}

/** The red ring on the sand that fills in through an all-round move's wind-up. */
export function warningRing(): THREE.Mesh {
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.92, 1, 64),
    new THREE.MeshBasicMaterial({
      color: '#ff3a1a',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      toneMapped: false,
      side: THREE.DoubleSide,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  ring.renderOrder = 4;
  ring.visible = false;
  const fill = new THREE.Mesh(
    new THREE.CircleGeometry(1, 64),
    new THREE.MeshBasicMaterial({
      color: '#ff3a1a',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  fill.name = 'fill';
  fill.position.z = -0.001;
  ring.add(fill);
  return ring;
}

/** Shows a warning ring of `radius` around (x, z), filled `k` (0..1). */
export function showRing(ring: THREE.Mesh, x: number, z: number, radius: number, k: number) {
  ring.visible = true;
  ring.position.x = x;
  ring.position.z = z;
  ring.scale.setScalar(radius);
  (ring.material as THREE.MeshBasicMaterial).opacity = 0.5 + 0.4 * k;
  const fill = ring.getObjectByName('fill') as THREE.Mesh;
  fill.scale.setScalar(Math.max(0.01, k));
  (fill.material as THREE.MeshBasicMaterial).opacity = 0.18 + 0.15 * k;
}

/** Tunnel Man's tunnel: a run of glowing green rings from him to the one caught, fading. */
export class Tunnels {
  readonly group = new THREE.Group();
  private items: { rings: THREE.Mesh[]; age: number }[] = [];
  private mat = new THREE.MeshBasicMaterial({
    color: '#4dff7a',
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    side: THREE.DoubleSide,
  });
  private geo = new THREE.TorusGeometry(0.55, 0.03, 6, 28);
  shoot(from: THREE.Vector3, to: THREE.Vector3) {
    const rings: THREE.Mesh[] = [];
    const d = from.distanceTo(to);
    const n = Math.max(4, Math.round(d / 0.7));
    for (let i = 0; i <= n; i++) {
      const r = new THREE.Mesh(this.geo, this.mat.clone());
      r.position.lerpVectors(from, to, i / n);
      r.lookAt(to);
      r.scale.setScalar(1.4 - (i / n) * 0.7);
      this.group.add(r);
      rings.push(r);
    }
    this.items.push({ rings, age: 0 });
  }
  get count() {
    return this.items.length;
  }
  update(dt: number) {
    for (const it of this.items) {
      it.age += dt;
      it.rings.forEach((r, i) => {
        // The rings light up one after another out to the target, then fade.
        const on = Math.min(1, Math.max(0, it.age * 8 - i * 0.6));
        (r.material as THREE.MeshBasicMaterial).opacity = on * Math.max(0, 1 - it.age / 1.4);
        r.rotation.z += dt * 4;
      });
    }
    for (const it of this.items.filter((i) => i.age > 1.4)) {
      for (const r of it.rings) {
        this.group.remove(r);
        (r.material as THREE.Material).dispose();
      }
    }
    this.items = this.items.filter((i) => i.age <= 1.4);
  }
}

/** The look of a thrown shot in flight (the mage's fire bolt is drawn with fire instead). */
export function shotMesh(kind: BoltKind): THREE.Object3D {
  const basic = (color: string, extra: THREE.MeshBasicMaterialParameters = {}) =>
    new THREE.MeshBasicMaterial({ color, toneMapped: false, ...extra });
  const std = (color: string, metal = 0, rough = 0.4) =>
    new THREE.MeshStandardMaterial({ color, metalness: metal, roughness: rough });
  const g = new THREE.Group();
  if (kind === 'ink') {
    const blob = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), std('#16101c', 0, 0.15));
    blob.scale.set(1, 0.85, 1.3);
    g.add(blob);
  } else if (kind === 'gold') {
    const coin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.03, 18),
      std('#e8b848', 1, 0.2),
    );
    coin.name = 'spin';
    g.add(coin);
  } else if (kind === 'beer') {
    // A slosh of beer with a foam head, flying in an arc.
    const beer = new THREE.Mesh(
      new THREE.SphereGeometry(0.3, 12, 8),
      basic('#f0a020', { transparent: true, opacity: 0.85 }),
    );
    beer.scale.set(1.2, 0.8, 1.5);
    const foam = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 6), std('#f6efe0', 0, 0.95));
    foam.position.set(0, 0.14, -0.1);
    g.add(beer, foam);
  } else if (kind === 'potion') {
    const flask = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 12, 8),
      basic('#5ae0c0', { transparent: true, opacity: 0.85 }),
    );
    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.05, 0.12, 8),
      std('#d8e8e0', 0.2, 0.1),
    );
    neck.position.y = 0.15;
    g.add(flask, neck);
    g.name = 'spin';
  } else if (kind === 'dart') {
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.3, 8),
      std('#e8eef4', 0.6, 0.2),
    );
    body.rotation.x = Math.PI / 2;
    const needle = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.14, 6), std('#c8ccd4', 1, 0.1));
    needle.rotation.x = Math.PI / 2;
    needle.position.z = 0.21;
    g.add(body, needle);
  }
  return g;
}

/** Whether a shot flies in an arc (beer, the potion) and how high at the top. */
export const ARC: Partial<Record<BoltKind, number>> = { beer: 1.6, potion: 1.2 };
