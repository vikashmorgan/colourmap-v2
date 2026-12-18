/**
 * Arena life for Delta Clash (docs/specs/drive-arena.md, Arena life): the crowd in tiered stands
 * behind the wall, sandstorms, the long torch-lit corridor to your gate with DELTA CLASH cut above
 * it, and Matrix code rain. All light enough for a phone: the crowd is two instanced meshes, the
 * storm and the rain one point cloud each.
 */

import * as THREE from 'three';

const canDraw = () =>
  typeof document !== 'undefined' &&
  !(typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent));

/** A small stable 0..1 from an index. */
const hash = (i: number) => {
  const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
};

/**
 * Tiered stone stands round the outside of the wall, gaps left at the gates, packed with
 * spectators who sway and jump and wave when something happens (`cheer`, 0..1, decays).
 */
export class Crowd {
  readonly group = new THREE.Group();
  private bodies: THREE.InstancedMesh;
  private heads: THREE.InstancedMesh;
  private seats: { x: number; y: number; z: number; yaw: number; phase: number }[] = [];
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private s = new THREE.Vector3(1, 1, 1);
  private v = new THREE.Vector3();
  /** How excited they are, 0..1; set by `roar`, eases off. */
  cheer = 0;

  constructor(inner: number, gates: number[], gateHalf: number, stone: THREE.Material) {
    const tiers = 4;
    const depth = 1.3;
    const rise = 0.75;
    const base = 2.4;
    const gap = (a: number, r: number) =>
      gates.some(
        (g) => Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))) < (gateHalf + 1.2) / r,
      );
    for (let t = 0; t < tiers; t++) {
      const r = inner + t * depth;
      const y = base + t * rise;
      const step = new THREE.Mesh(
        new THREE.CylinderGeometry(r + depth, r + depth, 0.4, 72, 1, true),
        stone,
      );
      step.position.y = y;
      this.group.add(step);
      const top = new THREE.Mesh(new THREE.RingGeometry(r, r + depth, 72), stone);
      top.rotation.x = -Math.PI / 2;
      top.position.y = y + 0.2;
      this.group.add(top);
      const count = Math.floor((2 * Math.PI * (r + depth / 2)) / 0.62);
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + t * 0.13;
        const rr = r + depth * 0.5;
        if (gap(a, rr)) continue;
        // Not every seat is taken.
        if (hash(i * 7 + t * 131) < 0.12) continue;
        this.seats.push({
          x: Math.cos(a) * rr,
          y: y + 0.2,
          z: Math.sin(a) * rr,
          yaw: Math.atan2(-Math.cos(a), -Math.sin(a)),
          phase: hash(i + t * 977) * Math.PI * 2,
        });
      }
    }
    // A solid back wall behind the top tier.
    const back = new THREE.Mesh(
      new THREE.CylinderGeometry(
        inner + tiers * depth + 0.3,
        inner + tiers * depth + 0.3,
        1.6,
        72,
        1,
        true,
      ),
      stone,
    );
    back.position.y = base + tiers * rise + 0.5;
    this.group.add(back);

    const n = this.seats.length;
    const bodyGeo = new THREE.CylinderGeometry(0.17, 0.22, 0.62, 7);
    bodyGeo.translate(0, 0.31, 0);
    const headGeo = new THREE.SphereGeometry(0.13, 8, 6);
    this.bodies = new THREE.InstancedMesh(
      bodyGeo,
      new THREE.MeshStandardMaterial({ roughness: 0.95 }),
      n,
    );
    this.heads = new THREE.InstancedMesh(
      headGeo,
      new THREE.MeshStandardMaterial({ roughness: 0.8 }),
      n,
    );
    // Muted cloth: ochres, rust, dark brown, dusty indigo, cream. Faces in warm tones.
    const cloth = ['#8a5a2a', '#6e2e1c', '#3e2a1c', '#3a3a52', '#b89a6a', '#5a4a2a', '#7a6a50'];
    const skin = ['#d8a880', '#a8714c', '#7a4a30', '#e0b896', '#5a3424'];
    const c = new THREE.Color();
    this.seats.forEach((_, i) => {
      this.bodies.setColorAt(i, c.set(cloth[Math.floor(hash(i * 3.1) * cloth.length)]));
      this.heads.setColorAt(i, c.set(skin[Math.floor(hash(i * 5.7) * skin.length)]));
    });
    this.group.add(this.bodies, this.heads);
    this.update(0, 0);
  }

  /** Something happened: the crowd gets up (0..1, the bigger the louder). */
  roar(k: number) {
    this.cheer = Math.min(1, Math.max(this.cheer, k));
  }

  get size() {
    return this.seats.length;
  }

  update(t: number, dt: number) {
    this.cheer = Math.max(0, this.cheer - dt * 0.35);
    const ch = this.cheer;
    this.seats.forEach((p, i) => {
      // A sway always; with a cheer, jumps and arms (a stretch) up.
      const jump = ch * Math.max(0, Math.sin(t * 9 + p.phase)) * 0.35;
      const sway = 0.06 * Math.sin(t * 1.3 + p.phase);
      this.v.set(p.x, p.y + jump, p.z);
      this.q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), sway);
      this.s.set(1, 1 + ch * 0.25 * Math.max(0, Math.sin(t * 7 + p.phase * 2)), 1);
      this.m.compose(this.v, this.q, this.s);
      this.bodies.setMatrixAt(i, this.m);
      this.v.y += 0.62 * this.s.y + 0.1;
      this.s.set(1, 1, 1);
      this.m.compose(this.v, this.q, this.s);
      this.heads.setMatrixAt(i, this.m);
    });
    this.bodies.instanceMatrix.needsUpdate = true;
    this.heads.instanceMatrix.needsUpdate = true;
  }
}

/** Streaks of wind-blown sand across the ring, around the camera's target. */
export class Storm {
  readonly points: THREE.Points;
  private pos: Float32Array;
  private n: number;
  /** 0 calm .. 1 full storm; eases toward `target`. */
  level = 0;
  target = 0;
  constructor(n = 900) {
    this.n = n;
    this.pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      this.pos[i * 3] = (hash(i) - 0.5) * 40;
      this.pos[i * 3 + 1] = hash(i + 0.5) * 6;
      this.pos[i * 3 + 2] = (hash(i + 0.25) - 0.5) * 40;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.points = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        color: '#d8b080',
        size: 0.09,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    );
    this.points.frustumCulled = false;
  }
  update(dt: number, at: THREE.Vector3) {
    this.level += (this.target - this.level) * Math.min(1, dt * 0.6);
    const mat = this.points.material as THREE.PointsMaterial;
    mat.opacity = 0.7 * this.level;
    this.points.visible = this.level > 0.01;
    if (!this.points.visible) return;
    // Wind from the left: fast across, a little gusting up and down; wrap round the target.
    for (let i = 0; i < this.n; i++) {
      const k = i * 3;
      this.pos[k] += (14 + 6 * hash(i)) * dt;
      this.pos[k + 1] += Math.sin(i + this.pos[k] * 0.3) * dt * 0.8;
      this.pos[k + 2] += 2 * dt;
      if (this.pos[k] > at.x + 20) this.pos[k] -= 40;
      if (this.pos[k] < at.x - 20) this.pos[k] += 40;
      if (this.pos[k + 2] > at.z + 20) this.pos[k + 2] -= 40;
      if (this.pos[k + 2] < at.z - 20) this.pos[k + 2] += 40;
      if (this.pos[k + 1] < 0 || this.pos[k + 1] > 6) this.pos[k + 1] = hash(i + this.pos[k]) * 6;
    }
    this.points.geometry.attributes.position.needsUpdate = true;
  }
}

/** Green code falling over the ring while the Matrix is on. */
export class CodeRain {
  readonly points: THREE.Points;
  private pos: Float32Array;
  private n: number;
  level = 0;
  constructor(n = 600) {
    this.n = n;
    this.pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      this.pos[i * 3] = (hash(i * 1.7) - 0.5) * 30;
      this.pos[i * 3 + 1] = hash(i * 2.3) * 8;
      this.pos[i * 3 + 2] = (hash(i * 3.1) - 0.5) * 30;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.points = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        color: '#4dff7a',
        size: 0.12,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    this.points.frustumCulled = false;
  }
  update(dt: number, on: boolean, at: THREE.Vector3) {
    this.level += ((on ? 1 : 0) - this.level) * Math.min(1, dt * 3);
    const mat = this.points.material as THREE.PointsMaterial;
    mat.opacity = 0.9 * this.level;
    this.points.visible = this.level > 0.01;
    if (!this.points.visible) return;
    for (let i = 0; i < this.n; i++) {
      const k = i * 3;
      this.pos[k + 1] -= (5 + 6 * hash(i)) * dt;
      if (this.pos[k + 1] < 0) {
        this.pos[k + 1] = 8;
        this.pos[k] = at.x + (hash(i + this.pos[k]) - 0.5) * 30;
        this.pos[k + 2] = at.z + (hash(i * 3 + this.pos[k + 2]) - 0.5) * 30;
      }
    }
    this.points.geometry.attributes.position.needsUpdate = true;
  }
}

/** DELTA CLASH in gold on a dark stone plaque (both faces), drawn once. */
export function plaque(width: number, height: number, stone: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const slab = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.4), stone);
  g.add(slab);
  let map: THREE.Texture | null = null;
  if (canDraw()) {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 256;
    const x = c.getContext('2d');
    if (x) {
      x.fillStyle = '#241812';
      x.fillRect(0, 0, 1024, 256);
      x.strokeStyle = '#c4a060';
      x.lineWidth = 8;
      x.strokeRect(16, 16, 992, 224);
      x.font = 'bold 150px Georgia, "Times New Roman", serif';
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      const grad = x.createLinearGradient(0, 40, 0, 220);
      grad.addColorStop(0, '#ffe7a0');
      grad.addColorStop(0.5, '#d8a440');
      grad.addColorStop(1, '#8a5a1a');
      x.fillStyle = grad;
      x.shadowColor = 'rgba(0,0,0,0.6)';
      x.shadowBlur = 8;
      x.fillText('DELTA CLASH', 512, 136);
      map = new THREE.CanvasTexture(c);
      map.colorSpace = THREE.SRGBColorSpace;
    }
  }
  const face = new THREE.MeshStandardMaterial({
    color: map ? '#ffffff' : '#c4a060',
    map,
    roughness: 0.4,
    metalness: 0.4,
    emissive: '#ffb050',
    emissiveMap: map,
    emissiveIntensity: 0.35,
  });
  for (const side of [1, -1]) {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.96, height * 0.9), face);
    plane.position.z = side * 0.21;
    if (side < 0) plane.rotation.y = Math.PI;
    plane.name = 'deltaClash';
    g.add(plane);
  }
  return g;
}
