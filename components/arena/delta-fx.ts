/**
 * Effects for the Delta Heroes (docs/specs/drive-arena.md, Delta Heroes): the speech bubbles with
 * their French lines, the red ring on the sand that fills in through an all-round move's wind-up,
 * Tunnel Man's tunnels of green rings, and how each kind of thrown shot looks (ink, gold coins,
 * beer, a stun potion, a dart).
 */

import * as THREE from 'three';

import type { BoltKind, Move } from '@/lib/art/melee';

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
/** What each gold shot is, in turn: a coin, a diamond, a coin, a ruby, a coin, an emerald. */
const GEMS: (string | null)[] = [null, '#dff4ff', null, '#e0204a', null, '#20c070'];
let gems = 0;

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
    // Ahmed makes it rain: gold coins, diamonds and precious stones, a mix in every fan.
    const pick = gems++ % GEMS.length;
    const gem = GEMS[pick];
    const piece = gem
      ? new THREE.Mesh(
          new THREE.OctahedronGeometry(0.13, 0),
          new THREE.MeshStandardMaterial({
            color: gem,
            metalness: 0.1,
            roughness: 0.05,
            emissive: gem,
            emissiveIntensity: 0.35,
            transparent: true,
            opacity: 0.9,
          }),
        )
      : new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.03, 18), std('#e8b848', 1, 0.2));
    if (gem) piece.scale.set(1, 1.4, 1);
    piece.name = 'spin';
    g.add(piece);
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
  } else if (kind === 'spark') {
    // A crackling ball of lightning: a bright core in a jagged blue shell.
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), basic('#f0fbff'));
    const shell = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.26, 0),
      basic('#6fc8ff', { transparent: true, opacity: 0.6, wireframe: true }),
    );
    shell.name = 'spin';
    g.add(core, shell);
  }
  return g;
}

/** Whether a shot flies in an arc (beer, the potion) and how high at the top. */
export const ARC: Partial<Record<BoltKind, number>> = { beer: 1.6, potion: 1.2 };

/**
 * Comic pops (asked 2026-12-18: "a few comic bubbles on some special attacks by enemies, like POW
 * or BANG"): the word each special move throws up where it goes off.
 */
export const COMIC: Partial<Record<Move, string>> = {
  slam: 'BOUM !',
  scuttle: 'CLAC !',
  rave: 'CLIC-CLAC !',
  sweep: 'WHAM !',
  pull: 'SHLURP !',
  spit: 'SPLOTCH !',
  coins: 'KLING !',
  uppercut: 'POW !',
  guards: 'SNAP !',
  beer: 'SPLASH !',
  gust: 'WHOOSH !',
  swoop: 'BANG !',
  matrix: 'WHOA !',
  tunnel: 'ZOOM !',
  bullet: 'SWISH !',
  potion: 'BLOP !',
  darts: 'PSHIT !',
  chord: 'BZZZT !',
  riff: 'ZAP !',
  solo: 'KRAKOOM !',
};

/** The word for a move's comic pop, if it has one. */
export const comicFor = (move: Move | null | undefined) => (move ? (COMIC[move] ?? null) : null);

/** A jagged comic-book burst with a word in it, popping up and fading. */
export class ComicPops {
  readonly group = new THREE.Group();
  private live: { sprite: THREE.Sprite; age: number; base: number }[] = [];

  pop(x: number, y: number, z: number, word: string) {
    const material = new THREE.SpriteMaterial({
      transparent: true,
      depthTest: false,
      toneMapped: false,
    });
    const sprite = new THREE.Sprite(material);
    sprite.renderOrder = 21;
    sprite.position.set(x, y, z);
    if (canDraw()) {
      const c = document.createElement('canvas');
      c.width = 320;
      c.height = 200;
      const g = c.getContext('2d');
      if (g) {
        // The burst: a star of uneven points, yellow with a red edge.
        g.beginPath();
        const n = 16;
        for (let i = 0; i <= n * 2; i++) {
          const a = (i / (n * 2)) * Math.PI * 2;
          const r = i % 2 ? 0.62 + 0.08 * Math.sin(i * 2.3) : 1;
          const px = 160 + Math.cos(a) * 150 * r;
          const py = 100 + Math.sin(a) * 92 * r;
          if (i === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
        g.fillStyle = '#ffd23a';
        g.fill();
        g.lineWidth = 8;
        g.strokeStyle = '#c8241a';
        g.stroke();
        const size = word.length > 8 ? 40 : 54;
        g.font = `italic 900 ${size}px Georgia, "Times New Roman", serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.lineWidth = 8;
        g.strokeStyle = '#5c3018';
        g.strokeText(word, 160, 102);
        g.fillStyle = '#e0302a';
        g.fillText(word, 160, 102);
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        material.map = tex;
      }
    }
    sprite.material.rotation = (Math.random() - 0.5) * 0.4;
    this.group.add(sprite);
    this.live.push({ sprite, age: 0, base: 1.5 });
  }

  /** Pops in with an overshoot, holds, then floats up and fades over a second. */
  update(dt: number) {
    for (const p of this.live) {
      p.age += dt;
      const k =
        p.age < 0.14 ? (p.age / 0.14) * 1.25 : p.age < 0.24 ? 1.25 - (p.age - 0.14) * 2.5 : 1;
      p.sprite.scale.set(p.base * 1.6 * k, p.base * k, 1);
      p.sprite.position.y += dt * 0.4;
      p.sprite.material.opacity = Math.min(1, (1.1 - p.age) / 0.3);
    }
    for (const p of this.live.filter((q) => q.age > 1.1)) {
      this.group.remove(p.sprite);
      p.sprite.material.map?.dispose();
      p.sprite.material.dispose();
    }
    this.live = this.live.filter((q) => q.age <= 1.1);
  }

  get count() {
    return this.live.length;
  }
}
