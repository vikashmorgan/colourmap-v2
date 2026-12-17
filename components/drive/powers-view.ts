/**
 * Drive: the ship's powers drawn (docs/specs/drive-powers.md, "How they look"). Bolts and arcs are
 * jagged ribbons that face the camera, redrawn every few hundredths of a second so they flicker: a
 * thin white core in a wide glow. Beams are the same ribbons, straight. Fireballs, the drone and the
 * glow round a blazing hull are soft sprites; the flamethrower, the blaze and burning road throw
 * the engine's fire particles. One warm light follows whatever burns or crackles brightest. The
 * engine hands it, each frame, where everything is in the game plane (x, y, z up) and draws at
 * (x - ox, z, -(y - oy)), as everything.
 */

import * as THREE from 'three';
import { jagged, SCHOOL } from '@/lib/art/ship-powers';
import type { Emitter } from './blast';
import type { PowersFrame } from './powers-run';

type P = { x: number; y: number; z: number };

const RIBBONS = 48;
const RIBBON_PTS = 40;
/** How often a bolt's shape is redrawn (s). */
const FLICKER = 0.045;
/** How far round from straight ahead the storm ring is drawn, each way (rad). */
const RING_ARC = Math.PI * 0.68;

function ribbonMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uCore: { value: new THREE.Color(1, 1, 1) },
      uGlow: { value: new THREE.Color(0.5, 0.4, 1) },
      uA: { value: 1 },
    },
    vertexShader: `
      attribute float aV;
      varying float vV;
      void main() {
        vV = aV;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 uCore; uniform vec3 uGlow; uniform float uA;
      varying float vV;
      void main() {
        float d = abs(vV * 2.0 - 1.0);
        float core = smoothstep(0.22, 0.0, d);
        float glow = exp(-d * d * 5.0) * 0.8;
        vec3 c = uGlow * glow * 1.1 + mix(uCore, vec3(1.0), 0.6) * core * 1.8;
        gl_FragColor = vec4(c * uA, 1.0);
      }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
}

/** A camera-facing strip through a list of points. */
class Ribbon {
  mesh: THREE.Mesh;
  mat = ribbonMaterial();
  private pos = new Float32Array(RIBBON_PTS * 2 * 3);
  private v = new Float32Array(RIBBON_PTS * 2);
  private count = 0;

  constructor() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('aV', new THREE.BufferAttribute(this.v, 1));
    const idx: number[] = [];
    for (let i = 0; i < RIBBON_PTS - 1; i++) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    g.setIndex(idx);
    for (let i = 0; i < RIBBON_PTS; i++) {
      this.v[i * 2] = 0;
      this.v[i * 2 + 1] = 1;
    }
    this.mesh = new THREE.Mesh(g, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 9;
    this.mesh.visible = false;
  }

  /** Draws through `pts` (render space), `width` m wide, facing `eye`. */
  set(
    pts: THREE.Vector3[],
    width: number,
    eye: THREE.Vector3,
    core: string,
    glow: string,
    a: number,
  ) {
    const n = Math.min(pts.length, RIBBON_PTS);
    const t = new THREE.Vector3();
    const toEye = new THREE.Vector3();
    const side = new THREE.Vector3();
    for (let i = 0; i < RIBBON_PTS; i++) {
      const j = Math.min(i, n - 1);
      const p = pts[j];
      t.subVectors(pts[Math.min(j + 1, n - 1)], pts[Math.max(j - 1, 0)]).normalize();
      toEye.subVectors(eye, p).normalize();
      side
        .crossVectors(t, toEye)
        .normalize()
        .multiplyScalar(width / 2);
      const o = i * 6;
      this.pos[o] = p.x - side.x;
      this.pos[o + 1] = p.y - side.y;
      this.pos[o + 2] = p.z - side.z;
      this.pos[o + 3] = p.x + side.x;
      this.pos[o + 4] = p.y + side.y;
      this.pos[o + 5] = p.z + side.z;
    }
    this.count = n;
    (this.mesh.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (this.mat.uniforms.uCore.value as THREE.Color).set(core);
    (this.mat.uniforms.uGlow.value as THREE.Color).set(glow);
    this.mat.uniforms.uA.value = a;
    this.mesh.visible = this.count > 1;
  }

  hide() {
    this.mesh.visible = false;
  }
}

/** A soft round glow, white in the middle, as a texture for sprites. */
function glowTexture(): THREE.DataTexture {
  const N = 64;
  const data = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const d = Math.hypot(x - N / 2 + 0.5, y - N / 2 + 0.5) / (N / 2);
      const a = Math.max(0, 1 - d) ** 2.2;
      const o = (y * N + x) * 4;
      data[o] = data[o + 1] = data[o + 2] = 255;
      data[o + 3] = Math.round(a * 255);
    }
  const tex = new THREE.DataTexture(data, N, N);
  tex.needsUpdate = true;
  return tex;
}

function glowSprite(tex: THREE.Texture, colour: THREE.Color): THREE.Sprite {
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex,
      color: colour,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  s.visible = false;
  s.renderOrder = 9;
  return s;
}

/** A small seeded random source, so a bolt keeps its shape between flickers. */
function seeded(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0;
    return s / 4294967296;
  };
}

export interface PowersEmitters {
  fire: Emitter;
  sparks: Emitter;
}

export class PowersView {
  readonly group = new THREE.Group();
  private ribbons: Ribbon[] = [];
  private tex = glowTexture();
  private balls: THREE.Sprite[] = [];
  private cores: THREE.Sprite[] = [];
  private aura: THREE.Sprite;
  private droneGlow: THREE.Sprite;
  private droneCore: THREE.Sprite;
  private nozzle: THREE.Sprite;
  private light = new THREE.PointLight(0xffa040, 0, 40, 1.6);
  private lastT = 0;

  constructor(private fx: PowersEmitters) {
    for (let i = 0; i < RIBBONS; i++) {
      const r = new Ribbon();
      this.ribbons.push(r);
      this.group.add(r.mesh);
    }
    for (let i = 0; i < 6; i++) {
      const b = glowSprite(this.tex, new THREE.Color(2.4, 0.9, 0.25));
      const c = glowSprite(this.tex, new THREE.Color(3, 2.4, 1.4));
      this.balls.push(b);
      this.cores.push(c);
      this.group.add(b, c);
    }
    this.aura = glowSprite(this.tex, new THREE.Color(0.9, 0.32, 0.07));
    this.droneGlow = glowSprite(this.tex, new THREE.Color(1.4, 0.9, 0.22));
    this.droneCore = glowSprite(this.tex, new THREE.Color(2, 1.8, 1.3));
    this.nozzle = glowSprite(this.tex, new THREE.Color(2.6, 1.2, 0.3));
    this.group.add(this.aura, this.droneGlow, this.droneCore, this.nozzle, this.light);
  }

  update(f: PowersFrame, t: number, ox: number, oy: number, camera: THREE.Camera) {
    const dt = Math.min(0.1, Math.max(0, t - this.lastT));
    this.lastT = t;
    const v = (p: P) => new THREE.Vector3(p.x - ox, p.z, -(p.y - oy));
    const eye = camera.position;
    const tick = Math.floor(t / FLICKER);
    let r = 0;
    const draw = (pts: P[], width: number, core: string, glow: string, a: number) => {
      if (r >= this.ribbons.length) return;
      this.ribbons[r++].set(pts.map(v), width, eye, core, glow, a);
    };
    const rnd = (n: number) => seeded(tick * 7919 + n * 104729);
    let bright: { p: P; colour: string; power: number } | null = null;
    const lightAt = (p: P, colour: string, power: number) => {
      if (!bright || power > bright.power) bright = { p, colour, power };
    };

    // Bolts, arcs and beams.
    f.zaps.forEach((z, n) => {
      const fade = Math.max(0, 1 - z.k);
      const len = Math.hypot(z.b.x - z.a.x, z.b.y - z.a.y, z.b.z - z.a.z);
      if (z.jag) {
        const pieces = Math.max(6, Math.min(RIBBON_PTS - 1, Math.round(len / 2.5)));
        const jag = Math.min(4, 0.6 + len * 0.06);
        const main = jagged(z.a, z.b, pieces, jag, rnd(n));
        draw(main, 0.9 * z.width, z.colour, z.glow, fade);
        // A thinner fork off the middle.
        const mid = main[Math.floor(main.length / 2)];
        const g = rnd(n + 50);
        const tip = {
          x: mid.x + (g() - 0.5) * 6,
          y: mid.y + (g() - 0.5) * 6,
          z: mid.z + g() * 2 - 1,
        };
        draw(jagged(mid, tip, 6, 0.8, g), 0.45 * z.width, z.colour, z.glow, fade * 0.8);
        lightAt(z.b, z.glow, 2 * fade);
      } else {
        draw([z.a, z.b], 0.8 * z.width, z.colour, z.glow, fade);
        lightAt(z.a, z.glow, 1.2 * fade);
      }
    });

    // The storm ring: a jagged ring round the hull, arcs reaching out to it. The part behind the
    // ship, between it and the chase camera, is left out so it never fills the screen.
    if (f.ring) {
      const ring = f.ring;
      const g = rnd(900);
      const N = 30;
      const sc = SCHOOL.electric;
      const a = Math.min(1, ring.k * 2);
      const head = Math.atan2(ring.hy, ring.hx);
      const loop: P[] = [];
      for (let i = 0; i <= N; i++) {
        const ang = head - RING_ARC + (i / N) * 2 * RING_ARC;
        const rr = ring.r * (1 + (g() - 0.5) * 0.12);
        loop.push({
          x: ring.x + Math.cos(ang) * rr,
          y: ring.y + Math.sin(ang) * rr,
          z: ring.z + (g() - 0.5) * 0.6,
        });
      }
      draw(loop, 0.35, sc.colour, sc.glow, a);
      for (let j = 0; j < 4; j++) {
        const at = loop[Math.floor(g() * N)];
        const from = { x: ring.x, y: ring.y, z: ring.z + 0.3 };
        draw(jagged(from, at, 8, 1, g), 0.25, sc.colour, sc.glow, a * 0.8);
      }
      lightAt(ring, sc.glow, 2 * a);
    }

    // Stunned rivals: small arcs crawling over their hulls.
    f.stunned.forEach((p, n) => {
      const g = rnd(1300 + n);
      for (let j = 0; j < 2; j++) {
        const a = { x: p.x + (g() - 0.5) * 3, y: p.y + (g() - 0.5) * 3, z: p.z + g() };
        const b = { x: p.x + (g() - 0.5) * 3, y: p.y + (g() - 0.5) * 3, z: p.z + g() };
        draw(jagged(a, b, 6, 0.6, g), 0.35, SCHOOL.electric.colour, SCHOOL.electric.glow, 0.9);
      }
    });
    for (; r < this.ribbons.length; r++) this.ribbons[r].hide();

    // Fireballs: a white-hot core in an orange glow, throwing fire behind.
    this.balls.forEach((b, i) => {
      const p = f.fireballs[i];
      const c = this.cores[i];
      b.visible = c.visible = !!p;
      if (!p) return;
      const flick = 1 + 0.15 * Math.sin(t * 40 + i * 2);
      b.position.copy(v(p));
      c.position.copy(b.position);
      b.scale.setScalar(4.2 * flick);
      c.scale.setScalar(1.6 * flick);
      for (let k = 0; k < 4; k++)
        this.fx.fire.emit(
          p.x + (Math.random() - 0.5) * 0.8,
          p.y + (Math.random() - 0.5) * 0.8,
          p.z + (Math.random() - 0.5) * 0.6,
          -p.hx * 6 + (Math.random() - 0.5) * 3,
          -p.hy * 6 + (Math.random() - 0.5) * 3,
          2 + Math.random() * 2,
          0.25 + Math.random() * 0.25,
          0.9 + Math.random() * 0.9,
        );
      lightAt(p, SCHOOL.fire.glow, 2.5);
    });

    // The flamethrower: a stream from the nose, widening as it goes.
    this.nozzle.visible = !!f.flame;
    if (f.flame) {
      const fl = f.flame;
      const speed = fl.reach / 0.55;
      const n = Math.round(260 * dt);
      for (let k = 0; k < n; k++) {
        const spread = (Math.random() - 0.5) * 2 * fl.spread * speed;
        this.fx.fire.emit(
          fl.x + fl.hx * 2.6,
          fl.y + fl.hy * 2.6,
          fl.z + 0.1,
          fl.vx + fl.hx * speed - fl.hy * spread,
          fl.vy + fl.hy * speed + fl.hx * spread,
          3 + Math.random() * 3,
          0.45 + Math.random() * 0.2,
          0.35 + Math.random() * 0.6,
        );
      }
      if (Math.random() < 0.5)
        this.fx.sparks.emit(
          fl.x + fl.hx * 3,
          fl.y + fl.hy * 3,
          fl.z,
          fl.vx + fl.hx * speed * 0.9 + (Math.random() - 0.5) * 8,
          fl.vy + fl.hy * speed * 0.9 + (Math.random() - 0.5) * 8,
          4,
          0.6,
          0.3,
        );
      this.nozzle.position.copy(v({ x: fl.x + fl.hx * 3, y: fl.y + fl.hy * 3, z: fl.z }));
      this.nozzle.scale.setScalar(1.6 + Math.sin(t * 50) * 0.3);
      lightAt({ x: fl.x + fl.hx * 8, y: fl.y + fl.hy * 8, z: fl.z + 1 }, SCHOOL.fire.glow, 4);
    }

    // The blaze: fire pouring off the hull, a warm glow round it.
    this.aura.visible = !!f.blaze;
    if (f.blaze) {
      const bz = f.blaze;
      const n = Math.round(200 * dt);
      for (let k = 0; k < n; k++)
        this.fx.fire.emit(
          bz.x + (Math.random() - 0.5) * 3,
          bz.y + (Math.random() - 0.5) * 3,
          bz.z + Math.random() * 0.8,
          bz.vx * 0.75 + (Math.random() - 0.5) * 2,
          bz.vy * 0.75 + (Math.random() - 0.5) * 2,
          5 + Math.random() * 4,
          0.3 + Math.random() * 0.2,
          0.5 + Math.random() * 0.7,
        );
      this.aura.position.copy(v({ ...bz, z: bz.z + 0.8 }));
      this.aura.scale.setScalar((5 + Math.sin(t * 23) * 0.4) * Math.min(1, bz.k * 2));
      lightAt(bz, SCHOOL.fire.glow, 4);
    }

    // The drone: a small gold light circling the ship.
    this.droneGlow.visible = this.droneCore.visible = !!f.drone;
    if (f.drone) {
      this.droneGlow.position.copy(v(f.drone));
      this.droneCore.position.copy(this.droneGlow.position);
      this.droneGlow.scale.setScalar(1.1 + Math.sin(t * 12) * 0.15);
      this.droneCore.scale.setScalar(0.35);
      lightAt(f.drone, SCHOOL.laser.glow, 1);
    }

    // Burning road and burning rivals.
    for (const p of f.patches) {
      const n = Math.round(90 * dt * (1 - p.k));
      for (let k = 0; k < n; k++) {
        const a = Math.random() * Math.PI * 2;
        const d = Math.sqrt(Math.random()) * p.r;
        this.fx.fire.emit(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, p.z, 0, 0, 6, 0.4, 1.2);
      }
    }
    for (const p of f.burning) {
      const n = Math.round(60 * dt);
      for (let k = 0; k < n; k++)
        this.fx.fire.emit(
          p.x + (Math.random() - 0.5) * 2,
          p.y + (Math.random() - 0.5) * 2,
          p.z,
          0,
          0,
          5,
          0.3,
          0.9,
        );
    }

    // One warm light on whatever is brightest.
    const b = bright as { p: P; colour: string; power: number } | null;
    if (b) {
      this.light.position.copy(v(b.p));
      this.light.color.set(b.colour);
      this.light.intensity = 10 * b.power;
    } else this.light.intensity = 0;
  }

  dispose() {
    for (const r of this.ribbons) {
      r.mesh.geometry.dispose();
      r.mat.dispose();
    }
    this.tex.dispose();
    for (const s of [
      ...this.balls,
      ...this.cores,
      this.aura,
      this.droneGlow,
      this.droneCore,
      this.nozzle,
    ])
      s.material.dispose();
  }
}
