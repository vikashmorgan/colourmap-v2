/**
 * The light of a blade fight (docs/specs/drive-blade.md): the blades, the trail a cut leaves, the
 * cuts that stay hanging in the air, sparks, scorched floor and rings of force. Asked 2026-12-24:
 * "leave like a trail of light as he slices them", "think about how it can be aesthetically
 * beautiful". Earlier taste (2026-12-22): light that flows as one, never cut into pieces.
 *
 * There is no bloom pass (too dear on a phone): each thing carries its own soft glow.
 */

import * as THREE from 'three';

/** Yours is a warm white gold; theirs is red. Never blue. */
export const LIGHT = {
  mine: new THREE.Color(1, 0.62, 0.2),
  theirs: new THREE.Color(1, 0.09, 0.05),
  guard: new THREE.Color(1, 0.24, 0.06),
} as const;

const ADD = {
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  side: THREE.DoubleSide,
} as const;

/* ── Streaks: glowing lines that always face you ───────────── */

const STREAK_VERT = `
attribute vec3 aA; attribute vec3 aB; attribute vec4 aC; attribute vec2 aW;
varying vec2 vP; varying float vL; varying vec4 vC; varying float vW; varying float vH;
void main(){
  vec3 a = (modelViewMatrix * vec4(aA, 1.0)).xyz;
  vec3 b = (modelViewMatrix * vec4(aB, 1.0)).xyz;
  vec3 d = b - a;
  // Flat to the eye: along the line as seen, and across it.
  vec3 eye = normalize(-(a + b) * 0.5);
  float len = length(d);
  vec3 along = len > 1e-4 ? d / len : vec3(0.0, 1.0, 0.0);
  vec3 across = cross(along, eye);
  float s = length(across);
  across = s > 1e-3 ? across / s : vec3(1.0, 0.0, 0.0);
  float w = aW.x;
  float y = mix(-w, len + w, position.y);
  vec3 p = a + along * y + across * position.x * w;
  vP = vec2(position.x * w, y); vL = len; vC = aC; vW = w; vH = aW.y;
  gl_Position = projectionMatrix * vec4(p, 1.0);
}`;

const STREAK_FRAG = `
varying vec2 vP; varying float vL; varying vec4 vC; varying float vW; varying float vH;
void main(){
  float out_ = max(max(-vP.y, vP.y - vL), 0.0);
  float d = length(vec2(vP.x, out_)) / vW;
  if (d > 1.0) discard;
  float halo = pow(1.0 - d, 3.2) * 0.75 + pow(1.0 - d, 9.0) * 0.6;
  float core = vH > 0.0 ? smoothstep(vH, vH * 0.55, d) : 0.0;
  vec3 col = vC.rgb * halo + mix(vC.rgb, vec3(1.0), 0.86) * core * 1.5;
  gl_FragColor = vec4(col * vC.a, 1.0);
  #include <colorspace_fragment>
}`;

/**
 * A blade itself: a solid white-hot rod with a tight skin of its colour and a soft halo, thinner
 * toward a round tip, square where it leaves the hilt. It covers what is behind it, so it keeps its
 * colour in daylight. Light runs out along it in one slow swell.
 */
const BLADE_FRAG = `
uniform float uT;
varying vec2 vP; varying float vL; varying vec4 vC; varying float vW; varying float vH;
void main(){
  float up = clamp(vP.y / max(vL, 0.01), 0.0, 1.0);
  float r = vH * mix(1.0, 0.74, up * up);
  float past = max(vP.y - (vL - r * vW), 0.0);
  float d = length(vec2(vP.x, past)) / vW;
  float foot = smoothstep(-0.012, 0.012, vP.y);
  float glow = length(vec2(vP.x, max(past, -vP.y))) / vW;
  if (min(d, glow) > 1.0) discard;
  float swell = 0.95 + 0.05 * sin(vP.y * 3.4 - uT * 17.0);
  float core = smoothstep(r, r * 0.72, d) * foot;
  float skin = exp(-pow(max(d - r * 0.86, 0.0) / (r * 0.62), 1.5)) * foot;
  float halo = pow(max(1.0 - glow, 0.0), 3.0) * 0.42 * swell;
  vec3 deep = vC.rgb * vec3(1.0, 0.72, 0.6);
  vec3 col = deep * skin * 1.25 * swell + vC.rgb * halo;
  col = mix(col, mix(vC.rgb, vec3(1.0, 0.99, 0.95), 0.93) * 1.25, core);
  float cover = clamp(core + skin * 0.72, 0.0, 1.0);
  gl_FragColor = vec4(col * vC.a, cover * min(vC.a, 1.0));
  #include <colorspace_fragment>
}`;

/** Many glowing lines in one draw. */
export class Streaks {
  readonly mesh: THREE.Mesh;
  private n = 0;
  private a: THREE.InstancedBufferAttribute;
  private b: THREE.InstancedBufferAttribute;
  private c: THREE.InstancedBufferAttribute;
  private w: THREE.InstancedBufferAttribute;
  private geo = new THREE.InstancedBufferGeometry();

  readonly time = { value: 0 };

  /** `solid`: blades, drawn as rods that cover what is behind them; else plain light. */
  constructor(
    readonly most: number,
    solid = false,
  ) {
    this.geo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3),
    );
    this.geo.setIndex([0, 1, 2, 0, 2, 3]);
    const at = (size: number) => {
      const x = new THREE.InstancedBufferAttribute(new Float32Array(most * size), size);
      x.setUsage(THREE.DynamicDrawUsage);
      return x;
    };
    this.a = at(3);
    this.b = at(3);
    this.c = at(4);
    this.w = at(2);
    this.geo.setAttribute('aA', this.a);
    this.geo.setAttribute('aB', this.b);
    this.geo.setAttribute('aC', this.c);
    this.geo.setAttribute('aW', this.w);
    this.geo.instanceCount = 0;
    this.mesh = new THREE.Mesh(
      this.geo,
      new THREE.ShaderMaterial({
        ...ADD,
        ...(solid && {
          blending: THREE.CustomBlending,
          blendSrc: THREE.OneFactor,
          blendDst: THREE.OneMinusSrcAlphaFactor,
        }),
        uniforms: { uT: this.time },
        vertexShader: STREAK_VERT,
        fragmentShader: solid ? BLADE_FRAG : STREAK_FRAG,
      }),
    );
    this.mesh.frustumCulled = false;
  }

  clear() {
    this.n = 0;
  }

  /** A line from a to b: `w` its glow's half width, `core` the white part's share of it. */
  add(a: THREE.Vector3, b: THREE.Vector3, w: number, c: THREE.Color, k = 1, core = 0) {
    if (this.n >= this.most || k <= 0.002) return;
    const i = this.n++;
    this.a.setXYZ(i, a.x, a.y, a.z);
    this.b.setXYZ(i, b.x, b.y, b.z);
    this.c.setXYZW(i, c.r, c.g, c.b, k);
    this.w.setXY(i, w, core);
  }

  flush() {
    this.geo.instanceCount = this.n;
    for (const x of [this.a, this.b, this.c, this.w]) x.needsUpdate = true;
  }

  get count() {
    return this.n;
  }
}

/* ── Trails: the sheet of light a cut leaves ───────────────── */

const SHEET_VERT = `
attribute vec2 aS; attribute float aK;
varying vec2 vS; varying float vK;
void main(){ vS = aS; vK = aK; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

/** Bright where the tip ran, thinning toward the hand; white hot where it is newest. */
const SHEET_FRAG = `
uniform vec3 uC; uniform float uK; uniform float uHeld; uniform float uT;
varying vec2 vS; varying float vK;
void main(){
  float edge = pow(smoothstep(0.0, 1.0, vS.x), 1.5);
  float body = pow(edge, 3.4) * mix(0.26, 0.2, uHeld);
  float rim = smoothstep(0.86, 0.97, vS.x) * (1.0 - smoothstep(0.97, 1.0, vS.x) * 0.6);
  // One slow swell of light running along the cut: it flows whole, never in lines.
  float flow = 0.86 + 0.14 * sin(vS.y * 2.2 + vS.x * 1.4 - uT * 3.4);
  // Where the blade was a moment ago it is still nearly the blade: one fan of light, hand to tip.
  float fresh = pow(vK, 5.0) * (1.0 - uHeld);
  vec3 col = uC * body * flow * (0.35 + 0.65 * vK);
  col += mix(uC, vec3(1.0), 0.22) * rim * (0.35 * vK + 0.65 * uHeld);
  col += mix(uC, vec3(1.0), 0.4) * fresh * (0.3 + 0.7 * edge) * 0.5;
  gl_FragColor = vec4(col * uK * smoothstep(0.0, 0.25, vK), 1.0);
  #include <colorspace_fragment>
}`;

function sheetMaterial(c: THREE.Color) {
  return new THREE.ShaderMaterial({
    ...ADD,
    uniforms: {
      uC: { value: c.clone() },
      uK: { value: 1 },
      uHeld: { value: 0 },
      uT: { value: 0 },
    },
    vertexShader: SHEET_VERT,
    fragmentShader: SHEET_FRAG,
  });
}

interface Sample {
  base: THREE.Vector3;
  tip: THREE.Vector3;
  /** Seconds since, and how fast the tip ran (0..1). */
  age: number;
  heat: number;
}

/** How long a trail lasts, and how many slices a frame's sweep is cut into so the arc stays round. */
export const TRAIL_LIFE = 0.3;
const SAMPLES = 96;
const SLICES = 5;

const spline = (p: THREE.Vector3[], u: number) => {
  const [a, b, c, d] = p;
  const f = (k: 'x' | 'y' | 'z') =>
    0.5 *
    (2 * b[k] +
      (c[k] - a[k]) * u +
      (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u +
      (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u * u);
  return new THREE.Vector3(f('x'), f('y'), f('z'));
};

export class Trail {
  readonly mesh: THREE.Mesh;
  private keys: Sample[] = [];
  private samples: Sample[] = [];
  private pos: THREE.BufferAttribute;
  private s: THREE.BufferAttribute;
  private k: THREE.BufferAttribute;

  constructor(readonly colour: THREE.Color) {
    const g = new THREE.BufferGeometry();
    const at = (size: number) => {
      const a = new THREE.BufferAttribute(new Float32Array(SAMPLES * 2 * size), size);
      a.setUsage(THREE.DynamicDrawUsage);
      return a;
    };
    this.pos = at(3);
    this.s = at(2);
    this.k = at(1);
    g.setAttribute('position', this.pos);
    g.setAttribute('aS', this.s);
    g.setAttribute('aK', this.k);
    const index: number[] = [];
    for (let i = 0; i < SAMPLES - 1; i++)
      index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
    g.setIndex(index);
    g.setDrawRange(0, 0);
    this.mesh = new THREE.Mesh(g, sheetMaterial(colour));
    this.mesh.frustumCulled = false;
  }

  /** The blade is here now, `dt` world seconds after the last. `on` while it should leave light. */
  push(base: THREE.Vector3, tip: THREE.Vector3, dt: number, on: boolean) {
    for (const s of this.samples) s.age += dt;
    for (const s of this.keys) s.age += dt;
    this.samples = this.samples.filter((s) => s.age < TRAIL_LIFE);
    const last = this.keys[this.keys.length - 1];
    if (dt > 0 && (!last || last.tip.distanceToSquared(tip) > 1e-6)) {
      const speed = last ? last.tip.distanceTo(tip) / Math.max(dt, 1e-3) : 0;
      const heat = on ? Math.min(1, Math.max(0, (speed - 7) / 16)) : 0;
      this.keys.push({ base: base.clone(), tip: tip.clone(), age: 0, heat });
      if (this.keys.length > 4) this.keys.shift();
      const n = this.keys.length;
      // The stretch before is drawn again now that it is known where the blade went next: no corners.
      if (n >= 3) {
        this.samples.splice(-SLICES);
        this.stretch(n - 3);
      }
      if (n >= 2) this.stretch(n - 2);
    }
    while (this.samples.length > SAMPLES) this.samples.shift();
    this.draw();
  }

  /** Adds the sweep from one key to the next, rounded through the ones either side. */
  private stretch(i: number) {
    const [b, c] = [this.keys[i], this.keys[i + 1]];
    const a = this.keys[i - 1] ?? b;
    const after = this.keys[i + 2];
    const ends = (k: 'base' | 'tip') => [
      a[k],
      b[k],
      c[k],
      after?.[k] ?? c[k].clone().multiplyScalar(2).sub(b[k]),
    ];
    const [bases, tips] = [ends('base'), ends('tip')];
    for (let j = 1; j <= SLICES; j++) {
      const u = j / SLICES;
      this.samples.push({
        base: spline(bases, u),
        tip: spline(tips, u),
        age: b.age + (c.age - b.age) * u,
        heat: b.heat + (c.heat - b.heat) * u,
      });
    }
  }

  private draw() {
    const n = this.samples.length;
    this.samples.forEach((p, i) => {
      const k = p.heat * (1 - p.age / TRAIL_LIFE) ** 1.6;
      this.pos.setXYZ(i * 2, p.base.x, p.base.y, p.base.z);
      this.pos.setXYZ(i * 2 + 1, p.tip.x, p.tip.y, p.tip.z);
      this.s.setXY(i * 2, 0, i / 8);
      this.s.setXY(i * 2 + 1, 1, i / 8);
      this.k.setX(i * 2, k);
      this.k.setX(i * 2 + 1, k);
    });
    for (const a of [this.pos, this.s, this.k]) a.needsUpdate = true;
    this.mesh.geometry.setDrawRange(0, Math.max(0, n - 1) * 6);
    this.mesh.visible = n > 1;
  }

  reset() {
    this.keys = [];
    this.samples = [];
    this.draw();
  }
}

/** Collects the sweep of one cut, so it can be left hanging. */
export class Sweep {
  private points: { base: THREE.Vector3; tip: THREE.Vector3 }[] = [];
  start() {
    this.points = [];
  }
  add(base: THREE.Vector3, tip: THREE.Vector3) {
    const last = this.points[this.points.length - 1];
    if (last && last.tip.distanceToSquared(tip) < 0.01) return;
    this.points.push({ base: base.clone(), tip: tip.clone() });
    if (this.points.length > 40) this.points.shift();
  }

  /** The cut as a sheet round `at`, smoothed, drawn out thin toward both ends. Null when too small. */
  sheet(at: THREE.Vector3, colour: THREE.Color): THREE.Mesh | null {
    const pts = this.points;
    let far = 0;
    // Only the last great sweep of it, not the loading before.
    let from = pts.length - 1;
    while (from > 0 && far < 4.4) {
      far += pts[from].tip.distanceTo(pts[from - 1].tip);
      from--;
    }
    const cut = pts.slice(from);
    if (cut.length < 3 || far < 1) return null;
    const curve = (k: 'base' | 'tip') =>
      new THREE.CatmullRomCurve3(cut.map((p) => p[k].clone().sub(at)));
    const [bases, tips] = [curve('base'), curve('tip')];
    const N = 48;
    const pos: number[] = [];
    const s: number[] = [];
    const k: number[] = [];
    const index: number[] = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const b = bases.getPoint(u);
      const t = tips.getPoint(u);
      // A crescent: only the outer part of the sweep stays, fullest in its middle.
      const full = Math.sin(Math.PI * u) ** 0.7;
      b.lerp(t, 1 - 0.62 * full);
      pos.push(b.x, b.y, b.z, t.x, t.y, t.z);
      s.push(0, u * 6, 1, u * 6);
      k.push(full, full);
      if (i < N) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aS', new THREE.Float32BufferAttribute(s, 2));
    g.setAttribute('aK', new THREE.Float32BufferAttribute(k, 1));
    g.setIndex(index);
    const mesh = new THREE.Mesh(g, sheetMaterial(colour));
    (mesh.material as THREE.ShaderMaterial).uniforms.uHeld.value = 1;
    mesh.position.copy(at);
    mesh.frustumCulled = false;
    return mesh;
  }
}

/* ── Sparks, and lines burned in the floor ─────────────────── */

interface Spark {
  p: THREE.Vector3;
  v: THREE.Vector3;
  left: number;
  life: number;
  c: THREE.Color;
  w: number;
}

const HOT = new THREE.Color(1, 0.66, 0.26);
const EMBER = new THREE.Color(1, 0.2, 0.04);

export class Sparks {
  /** How thick they are drawn: less where the eye comes close. */
  thick = 1;
  private all: Spark[] = [];
  private scars: { a: THREE.Vector3; b: THREE.Vector3; left: number }[] = [];
  private tint = new THREE.Color();
  constructor(
    readonly most: number,
    private rand: () => number = Math.random,
  ) {}

  /** A shower from a point: `way` the way it is thrown (may be null), `speed` in m/s. */
  burst(at: THREE.Vector3, n: number, speed: number, way: THREE.Vector3 | null, c = HOT) {
    for (let i = 0; i < n; i++) {
      if (this.all.length >= this.most) this.all.shift();
      const d = new THREE.Vector3(this.rand() - 0.5, this.rand() - 0.35, this.rand() - 0.5);
      d.normalize();
      if (way) d.addScaledVector(way, 1.1).normalize();
      const life = 0.22 + this.rand() ** 2 * 0.75;
      this.all.push({
        p: at.clone(),
        v: d.multiplyScalar(speed * (0.25 + this.rand() ** 1.5)),
        left: life,
        life,
        c,
        w: 0.018 + this.rand() * 0.022,
      });
    }
  }

  scar(a: THREE.Vector3, b: THREE.Vector3) {
    this.scars.push({ a, b, left: 2.6 });
    if (this.scars.length > 14) this.scars.shift();
  }

  draw(dt: number, into: Streaks) {
    const drag = Math.exp(-1.6 * dt);
    this.all = this.all.filter((s) => {
      s.left -= dt;
      if (s.left <= 0) return false;
      s.v.y -= 13 * dt;
      s.v.multiplyScalar(drag);
      s.p.addScaledVector(s.v, dt);
      if (s.p.y < 0.03) {
        s.p.y = 0.03;
        s.v.y = Math.abs(s.v.y) * 0.35;
        s.v.x *= 0.6;
        s.v.z *= 0.6;
      }
      const u = s.left / s.life;
      const tail = s.p.clone().addScaledVector(s.v, -0.045);
      this.tint.copy(EMBER).lerp(s.c, u);
      into.add(tail, s.p, s.w * this.thick * (0.6 + u), this.tint, 0.4 + 1.1 * u, 0.3 * u);
      return true;
    });
    this.scars = this.scars.filter((s) => {
      s.left -= dt;
      if (s.left <= 0) return false;
      const u = s.left / 2.6;
      this.tint.copy(EMBER).lerp(HOT, u ** 4);
      into.add(s.a, s.b, 0.05 + 0.14 * u * u, this.tint, u * 1.1, 0.24 * u);
      return true;
    });
  }

  get count() {
    return this.all.length;
  }
}

/* ── Rings of force ────────────────────────────────────────── */

const RING_FRAG = `
uniform vec3 uC; uniform float uK; uniform float uIn; varying vec2 vP;
void main(){
  float r = length(vP);
  float x = (r - uIn) / (1.0 - uIn);
  if (x < 0.0 || r > 1.0) discard;
  float edge = pow(x, 3.0) * smoothstep(1.0, 0.96, r);
  gl_FragColor = vec4(uC * (edge * 1.3 + x * 0.12) * uK, 1.0);
  #include <colorspace_fragment>
}`;

interface Ring {
  mesh: THREE.Mesh;
  t: number;
  life: number;
  from: number;
  to: number;
  k: number;
  move: THREE.Vector3;
}

/** Rings that open and fade: flat on the floor for a landing, standing up for a push. */
const AHEAD = new THREE.Vector3(0, 0, 1);

export class Rings {
  readonly group = new THREE.Group();
  /** How bright they all are: less in daylight. */
  strength = 1;
  private all: Ring[] = [];
  constructor(readonly most = 10) {
    for (let i = 0; i < most; i++) {
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(2, 2),
        new THREE.ShaderMaterial({
          ...ADD,
          uniforms: {
            uC: { value: new THREE.Color() },
            uK: { value: 0 },
            uIn: { value: 0.6 },
          },
          vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
          fragmentShader: RING_FRAG,
        }),
      );
      mesh.visible = false;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      const none = new THREE.Vector3();
      this.all.push({ mesh, t: 1, life: 0, from: 0, to: 1, k: 1, move: none });
    }
  }

  /** Opens a ring from `from` to `to` metres; `way` null lies on the floor, else it stands and goes. */
  open(
    at: THREE.Vector3,
    c: THREE.Color,
    from: number,
    to: number,
    life: number,
    way: THREE.Vector3 | null = null,
    k = 1,
    delay = 0,
  ) {
    const r = this.all.reduce((a, b) => (b.t / (b.life || 1e-3) > a.t / (a.life || 1e-3) ? b : a));
    r.mesh.position.copy(at);
    if (way) r.mesh.quaternion.setFromUnitVectors(AHEAD, way.clone().normalize());
    else r.mesh.rotation.set(-Math.PI / 2, 0, 0);
    r.move = way ? way.clone() : new THREE.Vector3();
    r.t = -delay;
    r.life = life;
    r.from = from;
    r.to = to;
    r.k = k;
    const u = (r.mesh.material as THREE.ShaderMaterial).uniforms;
    (u.uC.value as THREE.Color).copy(c);
  }

  update(dt: number) {
    for (const r of this.all) {
      if (r.t >= r.life) {
        r.mesh.visible = false;
        continue;
      }
      r.t += dt;
      r.mesh.visible = r.t > 0;
      if (r.t <= 0) continue;
      const u = Math.min(1, r.t / r.life);
      const e = 1 - (1 - u) ** 3;
      r.mesh.scale.setScalar(r.from + (r.to - r.from) * e);
      r.mesh.position.addScaledVector(r.move, dt);
      const m = (r.mesh.material as THREE.ShaderMaterial).uniforms;
      m.uK.value = this.strength * r.k * (1 - u) ** 1.6;
      m.uIn.value = 0.45 + 0.4 * u;
    }
  }
}
