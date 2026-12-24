/**
 * Space mode rays (docs/specs/drive-space.md, "Round 23"): the pictures of the attacks that took the
 * missiles' place, from the looks he shaped with us on 2026-12-22. Echo, a liquid ray that flows as
 * one ("more liquidy … flow as one"), with a dense round bloom of light where it lands ("without the
 * echo waves … just like poof … brighter, denser"); Lance, one gold line with soft rings only at the
 * gun; Nova, a ball of light that bursts over a pack; and the Shockwave round your own ship. They
 * only draw: lib/art/space.ts decides what is hit.
 */

import * as THREE from 'three';
import { type Bolt, type BoltLook, type Craft, forwardOf, type Vec3 } from '@/lib/art/space';
import { RAY_REACH, WAVE_REACH } from '@/lib/art/space-arms';

/** How long a lance, a bloom of light and the Shockwave stay (s). */
export const LANCE_LIFE = 0.5;
export const BLOOM_LIFE = 0.45;
export const WAVE_LIFE = 1.1;
/** The Echo flows on this long after its last beat, so it never flickers between beats. */
export const ECHO_HOLD = 0.22;

/* Light is laid down with its own cover (premultiplied), so the colours stay rich where they are
 * dense and only glow at their edges. */
const LIGHT = {
  transparent: true,
  depthWrite: false,
  side: THREE.DoubleSide,
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor,
  toneMapped: false,
} as const;

/** The liquid's colours from its heart (0) to its edge (1): violet, pale blue, cream, orange. */
const LIQUID = /* glsl */ `
vec3 liquid(float r) {
  vec3 c = mix(vec3(0.70, 0.50, 0.96), vec3(0.72, 0.84, 1.0), smoothstep(0.05, 0.42, r));
  c = mix(c, vec3(1.0, 0.95, 0.80), smoothstep(0.42, 0.72, r));
  return mix(c, vec3(1.0, 0.58, 0.22), smoothstep(0.74, 1.0, r));
}
vec3 gold(float r) {
  vec3 c = mix(vec3(1.0, 0.98, 0.90), vec3(1.0, 0.82, 0.45), smoothstep(0.1, 0.6, r));
  return mix(c, vec3(1.0, 0.45, 0.14), smoothstep(0.6, 1.0, r));
}`;

const RIBBON_VERT = /* glsl */ `
uniform vec3 uFrom; uniform vec3 uTo; uniform float uWidth; uniform float uLeast;
varying float vS; varying float vV; varying float vU;
void main() {
  vec3 p = mix(uFrom, uTo, position.x);
  vec3 eye = cameraPosition - p;
  vec3 side = normalize(cross(uTo - uFrom, eye) + vec3(1e-5, 0.0, 0.0));
  // Never thinner than a few pixels, however far it runs.
  p += side * position.y * max(uWidth, length(eye) * uLeast);
  vS = position.x * distance(uFrom, uTo);
  vU = position.x;
  vV = position.y;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;

const ECHO_FRAG = /* glsl */ `
uniform float uAmount; uniform float uTime;
varying float vS; varying float vV; varying float vU;
${LIQUID}
void main() {
  // Waves that keep about one size on screen as the ray runs away from you.
  float ph = 6.0 * log(1.0 + vS / 22.0) - uTime * 6.0;
  float open = smoothstep(0.0, 7.0, vS);
  float mid = open * (0.10 * sin(ph) + 0.04 * sin(ph * 1.9 + 1.0));
  float w = mix(0.14, 0.40 + 0.05 * sin(ph * 1.7 + 2.0), open);
  float x = (vV - mid) / w;
  float r = clamp(abs(x) + 0.10 * sin(x * 7.0 + ph * 1.3) * (1.0 - abs(x)), 0.0, 1.4);
  float body = 1.0 - smoothstep(0.80, 1.05, r);
  // A second, thinner skin of the same liquid slipping round the first.
  float x2 = (vV + open * (0.22 * sin(ph * 0.8 + 2.0))) / (w * 0.8);
  float skin = (1.0 - smoothstep(0.7, 1.1, abs(x2))) * 0.35 * (1.0 - body);
  float glow = exp(-vV * vV * 5.0) * 0.30 * (1.0 - body) * (1.0 - vV * vV);
  float a = uAmount * smoothstep(0.0, 2.5, vS);
  vec3 c = liquid(min(r, 1.0)) * body + liquid(min(abs(x2), 1.0)) * skin + vec3(0.62, 0.55, 1.0) * glow;
  gl_FragColor = vec4(c * a, (body * 0.92 + skin * 0.5) * a);
}`;

const GOLD_FRAG = /* glsl */ `
uniform float uAmount; uniform float uTail;
varying float vS; varying float vV; varying float vU;
${LIQUID}
void main() {
  float r = abs(vV);
  float core = exp(-r * r * 90.0);
  float body = exp(-r * r * 14.0);
  float glow = exp(-r * r * 4.0) * (1.0 - r);
  // A tail fades back to nothing; a lance is whole from end to end.
  float a = uAmount * mix(1.0, vU * vU, uTail);
  vec3 c = vec3(1.0, 0.98, 0.9) * core + vec3(1.0, 0.72, 0.34) * body * 0.8 + vec3(1.0, 0.42, 0.12) * glow * 0.35;
  gl_FragColor = vec4(c * a, min(1.0, core + body * 0.5) * a);
}`;

/** A strip of light from one point to another, always turned to face you. */
class Ribbon {
  readonly mesh: THREE.Mesh;
  readonly u: Record<string, THREE.IUniform>;

  constructor(frag: string, width: number, least: number, tail = 0) {
    const steps = 48;
    const pos: number[] = [];
    const index: number[] = [];
    for (let i = 0; i <= steps; i++) {
      // Closer together near you, where the strip is seen large.
      const t = (i / steps) ** 2.5;
      pos.push(t, -1, 0, t, 1, 0);
      const a = i * 2;
      if (i < steps) index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(index);
    this.u = {
      uFrom: { value: new THREE.Vector3() },
      uTo: { value: new THREE.Vector3() },
      uWidth: { value: width },
      uLeast: { value: least },
      uAmount: { value: 0 },
      uTime: { value: 0 },
      uTail: { value: tail },
    };
    this.mesh = new THREE.Mesh(
      geo,
      new THREE.ShaderMaterial({
        ...LIGHT,
        uniforms: this.u,
        vertexShader: RIBBON_VERT,
        fragmentShader: frag,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.mesh.renderOrder = 3;
  }

  set(from: THREE.Vector3, to: THREE.Vector3, amount: number, t = 0) {
    this.u.uFrom.value.copy(from);
    this.u.uTo.value.copy(to);
    this.u.uAmount.value = amount;
    this.u.uTime.value = t;
    this.mesh.visible = amount > 0.01;
  }
}

const BLOOM_FRAG = /* glsl */ `
uniform float uAmount; uniform float uTime; uniform float uGold;
varying vec2 vP;
${LIQUID}
void main() {
  float ang = atan(vP.y, vP.x);
  // Soft and round, its edge only just alive.
  float r = length(vP) * (1.45 + 0.05 * sin(ang * 3.0 + uTime * 2.0) + 0.03 * sin(ang * 5.0 - uTime * 3.0));
  float body = 1.0 - smoothstep(0.72, 1.02, r);
  float glow = exp(-r * r * 1.6) * (1.0 - smoothstep(1.1, 1.45, r)) * 0.5;
  float q = clamp(r, 0.0, 1.0);
  vec3 c = mix(liquid(q), gold(q), uGold);
  c = mix(c, vec3(1.0), exp(-r * r * 9.0));
  vec3 halo = mix(vec3(0.60, 0.52, 1.0), vec3(1.0, 0.55, 0.22), uGold);
  gl_FragColor = vec4((c * body + halo * glow * (1.0 - body)) * uAmount, body * 0.95 * uAmount);
}`;

const RING_FRAG = /* glsl */ `
uniform float uAmount; uniform float uThin;
varying vec2 vP;
void main() {
  float d = (length(vP) - 0.86) / uThin;
  float line = exp(-d * d * 6.0);
  float soft = exp(-d * d * 0.7) * 0.4;
  float a = uAmount * (1.0 - smoothstep(0.96, 1.0, length(vP)));
  gl_FragColor = vec4((vec3(1.0, 0.93, 0.78) * line + vec3(1.0, 0.55, 0.22) * soft) * a, line * 0.6 * a);
}`;

const FLAT_VERT = /* glsl */ `
varying vec2 vP;
void main() {
  vP = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const WALL_FRAG = /* glsl */ `
uniform float uAmount; uniform float uTime;
varying vec2 vP; varying float vAng;
${LIQUID}
void main() {
  // A wall of the same liquid light, thin and level, racing out on every side.
  float ph = vAng * 6.0 + uTime * 5.0;
  float x = (vP.y - 0.10 * sin(ph) - 0.05 * sin(ph * 2.0 + 1.0)) / 0.55;
  float r = abs(x);
  float body = 1.0 - smoothstep(0.7, 1.05, r);
  float glow = exp(-vP.y * vP.y * 4.0) * 0.35 * (1.0 - abs(vP.y));
  gl_FragColor = vec4((liquid(min(r, 1.0)) * body + vec3(0.62, 0.55, 1.0) * glow) * uAmount, body * 0.7 * uAmount);
}`;

const WALL_VERT = /* glsl */ `
varying vec2 vP; varying float vAng;
void main() {
  vP = position.xy;
  vAng = atan(position.z, position.x);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

function light(frag: string, extra: Record<string, number>, vert = FLAT_VERT) {
  const uniforms: Record<string, THREE.IUniform> = { uAmount: { value: 0 }, uTime: { value: 0 } };
  for (const [k, v] of Object.entries(extra)) uniforms[k] = { value: v };
  return new THREE.ShaderMaterial({ ...LIGHT, uniforms, vertexShader: vert, fragmentShader: frag });
}

const FLAT = () => new THREE.PlaneGeometry(2, 2);

interface Bloom {
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  age: number;
  life: number;
  size: number;
}

/** How large a bloom is drawn: its own size, but never too small to see from far off. */
export const bloomSize = (size: number, away: number) => Math.max(size, away * 0.045);

const BLOOMS = 10;
const SHELLS = 3;
const GUN_RINGS = 4;

type RayLook = 'echo' | 'lance' | 'nova';
const isRay = (l: BoltLook | undefined): l is RayLook =>
  l === 'echo' || l === 'lance' || l === 'nova';

export class Rays {
  readonly group = new THREE.Group();
  readonly echo = new Ribbon(ECHO_FRAG, 1.5, 0.011);
  readonly lance = new Ribbon(GOLD_FRAG, 2, 0.013);
  private tails = Array.from({ length: SHELLS }, () => new Ribbon(GOLD_FRAG, 2.2, 0.01, 1));
  private balls: Bloom['mesh'][] = [];
  /** Where the Echo lands: one bloom that stays with it. */
  private landing: Bloom['mesh'];
  private blooms: Bloom[] = [];
  private gunRings: Bloom['mesh'][] = [];
  private wall: Bloom['mesh'];
  private waveRing: Bloom['mesh'];
  private waveHeart: Bloom['mesh'];
  waveAge = WAVE_LIFE;
  private waveAt = new THREE.Vector3();

  /** Your rays in flight, as last seen, to know the moment one lands. */
  private flying = new Map<Bolt, THREE.Vector3>();
  private sinceEcho = ECHO_HOLD;
  private echoOn = 0;
  private struck: { pos: THREE.Vector3; craft: Craft | null; ago: number } | null = null;
  private landOn = 0;
  private lanceAge = LANCE_LIFE;
  private lanceBolt: Bolt | null = null;
  private lanceEnd = new THREE.Vector3();

  constructor() {
    const flat = FLAT();
    const make = (mat: THREE.ShaderMaterial, order = 4, geo: THREE.BufferGeometry = flat) => {
      const m = new THREE.Mesh(geo, mat);
      m.visible = false;
      m.frustumCulled = false;
      m.renderOrder = order;
      this.group.add(m);
      return m;
    };
    this.landing = make(light(BLOOM_FRAG, { uGold: 0 }));
    for (let i = 0; i < BLOOMS; i++)
      this.blooms.push({
        mesh: make(light(BLOOM_FRAG, { uGold: 1 })),
        age: BLOOM_LIFE,
        life: BLOOM_LIFE,
        size: 1,
      });
    for (let i = 0; i < SHELLS; i++) this.balls.push(make(light(BLOOM_FRAG, { uGold: 1 })));
    for (let i = 0; i < GUN_RINGS; i++) this.gunRings.push(make(light(RING_FRAG, { uThin: 0.16 })));
    this.waveRing = make(light(RING_FRAG, { uThin: 0.05 }), 3);
    this.waveRing.rotation.x = Math.PI / 2;
    this.waveHeart = make(light(BLOOM_FRAG, { uGold: 0 }));
    this.wall = make(
      light(WALL_FRAG, {}, WALL_VERT),
      3,
      new THREE.CylinderGeometry(1, 1, 2, 64, 1, true),
    );
    this.group.add(this.echo.mesh, this.lance.mesh, ...this.tails.map((t) => t.mesh));
  }

  /** A bloom of light: gold, or the liquid's own colours. */
  bloom(at: Vec3 | THREE.Vector3, size: number, life = BLOOM_LIFE, golden = true) {
    const b = this.blooms.reduce((a, x) => (x.age / x.life > a.age / a.life ? x : a));
    b.age = 0;
    b.life = life;
    b.size = size;
    b.mesh.material.uniforms.uGold.value = golden ? 1 : 0;
    if (at instanceof THREE.Vector3) b.mesh.position.copy(at);
    else b.mesh.position.set(...at);
  }

  /** Your Shockwave goes off here, and stays round you as you fly on. */
  wave(at: Vec3) {
    this.waveAge = 0;
    this.waveAt.set(...at);
  }

  clear() {
    this.flying.clear();
    this.sinceEcho = ECHO_HOLD;
    this.echoOn = 0;
    this.landOn = 0;
    this.struck = null;
    this.lanceBolt = null;
    this.lanceAge = LANCE_LIFE;
    this.waveAge = WAVE_LIFE;
    for (const b of this.blooms) b.age = b.life;
    for (const o of this.group.children) o.visible = false;
  }

  /** One frame: finds what your rays did since the last, and draws them from your nose. */
  update(dt: number, t: number, cam: THREE.Camera, you: Craft, bolts: Bolt[], crafts: Craft[]) {
    const f = new THREE.Vector3(...forwardOf(you.yaw, you.pitch));
    const nose = new THREE.Vector3(...you.pos).addScaledVector(f, 4);
    this.sinceEcho += dt;
    if (this.struck) this.struck.ago += dt;
    this.follow(bolts, crafts);
    this.drawEcho(dt, t, cam, you, nose, f);
    this.drawLance(dt, nose);
    this.drawShells(t, cam, bolts);
    this.drawBlooms(dt, t, cam);
    if (you.alive) this.waveAt.set(...you.pos);
    this.drawWave(dt, t, cam);
  }

  private follow(bolts: Bolt[], crafts: Craft[]) {
    const live = new Set<Bolt>();
    for (const b of bolts) {
      if (!b.mine || !isRay(b.look)) continue;
      live.add(b);
      if (!this.flying.has(b)) {
        if (b.look === 'echo') this.sinceEcho = 0;
        if (b.look === 'lance') {
          this.lanceBolt = b;
          this.lanceAge = 0;
        }
        this.flying.set(b, new THREE.Vector3());
      }
      this.flying.get(b)?.set(...b.pos);
    }
    for (const b of this.flying.keys()) {
      if (live.has(b)) continue;
      this.flying.delete(b);
      const at = new THREE.Vector3(...b.pos);
      if (b === this.lanceBolt) {
        this.lanceEnd.copy(at);
        this.lanceBolt = null;
      }
      // Out of life, it faded into the dark; with life left, it landed on something.
      if (b.life <= 0) continue;
      if (b.look === 'echo') {
        const near = (c: Craft) => at.distanceTo(new THREE.Vector3(...c.pos));
        const c = crafts
          .filter((o) => o.side === 'raider' && near(o) < 40)
          .sort((x, y) => near(x) - near(y))[0];
        this.struck = { pos: at, craft: c ?? null, ago: 0 };
      } else if (b.look === 'nova') {
        this.bloom(at, 36, 0.8);
      } else this.bloom(at, 14);
    }
  }

  private drawEcho(
    dt: number,
    t: number,
    cam: THREE.Camera,
    you: Craft,
    nose: THREE.Vector3,
    f: THREE.Vector3,
  ) {
    const on = you.alive && this.sinceEcho < ECHO_HOLD;
    this.echoOn += ((on ? 1 : 0) - this.echoOn) * Math.min(1, dt * (on ? 20 : 12));
    const landed = on && this.struck !== null && this.struck.ago < ECHO_HOLD;
    this.landOn += ((landed ? 1 : 0) - this.landOn) * Math.min(1, dt * 14);
    const end = new THREE.Vector3();
    if (landed && this.struck) {
      const { craft, pos } = this.struck;
      if (craft?.alive) end.set(...craft.pos);
      else end.copy(pos);
    } else {
      // Nothing struck yet: it runs out as far as its light has got.
      let far = 0;
      for (const [b, at] of this.flying) {
        if (b.look !== 'echo') continue;
        const d = at.distanceTo(nose);
        if (d > far) {
          far = d;
          end.copy(at);
        }
      }
      if (far === 0) end.copy(nose).addScaledVector(f, on ? 40 : RAY_REACH);
    }
    if (on || this.echoOn < 0.02) this.echoTo.copy(end);
    this.echo.set(nose, this.echoTo, this.echoOn, t);
    const m = this.landing;
    m.visible = this.landOn > 0.02;
    if (!m.visible) return;
    this.face(m, this.echoTo, cam, 13 * (0.9 + 0.06 * Math.sin(t * 9)) * (0.5 + 0.5 * this.landOn));
    m.material.uniforms.uAmount.value = this.landOn;
    m.material.uniforms.uTime.value = t;
  }
  private echoTo = new THREE.Vector3();

  private drawLance(dt: number, nose: THREE.Vector3) {
    this.lanceAge = Math.min(LANCE_LIFE, this.lanceAge + dt);
    const u = this.lanceAge / LANCE_LIFE;
    const end = this.lanceBolt ? this.flying.get(this.lanceBolt) : undefined;
    if (end) this.lanceEnd.copy(end);
    const amount = u < 1 ? (1 - u) ** 1.4 : 0;
    this.lance.u.uWidth.value = 0.6 + 2.2 * (1 - u) ** 2;
    this.lance.set(nose, this.lanceEnd, amount);
    // Soft rings only at the gun, each smaller than the last, closing onto the line.
    const dir = this.lanceEnd.clone().sub(nose).normalize();
    this.gunRings.forEach((m, k) => {
      m.visible = amount > 0.01;
      if (!m.visible) return;
      m.position.copy(nose).addScaledVector(dir, 2 + k * 5 + u * 8);
      m.lookAt(m.position.clone().add(dir));
      m.scale.setScalar(Math.max(0.1, (2.3 - k * 0.5) * (1 - 0.6 * u)));
      m.material.uniforms.uAmount.value = amount * (0.6 - k * 0.1);
    });
  }

  private drawShells(t: number, cam: THREE.Camera, bolts: Bolt[]) {
    const shells = bolts.filter((b) => b.mine && b.look === 'nova').slice(-SHELLS);
    this.balls.forEach((m, i) => {
      const b = shells[i];
      m.visible = !!b;
      if (!b) {
        this.tails[i].set(this.waveAt, this.waveAt, 0);
        return;
      }
      const at = new THREE.Vector3(...b.pos);
      this.face(m, at, cam, 5 + 0.5 * Math.sin(t * 14));
      m.material.uniforms.uAmount.value = 1;
      m.material.uniforms.uTime.value = t;
      const back = new THREE.Vector3(...b.vel).normalize().multiplyScalar(-46);
      this.tails[i].set(back.add(at), at, 0.9);
    });
  }

  private drawBlooms(dt: number, t: number, cam: THREE.Camera) {
    for (const b of this.blooms) {
      b.age += dt;
      const u = b.age / b.life;
      b.mesh.visible = u < 1;
      if (u >= 1) continue;
      // Full almost at once, then it settles and thins away.
      const open = 1 - (1 - Math.min(1, u * 1.6)) ** 4;
      this.face(b.mesh, b.mesh.position, cam, b.size * (0.35 + 0.65 * open), false);
      b.mesh.material.uniforms.uAmount.value = (1 - u) ** 1.3;
      b.mesh.material.uniforms.uTime.value = t;
    }
  }

  private drawWave(dt: number, t: number, cam: THREE.Camera) {
    this.waveAge = Math.min(WAVE_LIFE, this.waveAge + dt);
    const u = this.waveAge / WAVE_LIFE;
    const r = WAVE_REACH * (1 - (1 - u) ** 2.2);
    for (const m of [this.wall, this.waveRing]) {
      m.visible = u < 1;
      m.position.copy(this.waveAt);
      m.material.uniforms.uAmount.value = (1 - u) ** 1.2;
      m.material.uniforms.uTime.value = t;
    }
    // The burst of light at its heart: your own ship, lit.
    const heart = this.waveHeart;
    heart.visible = u < 0.6;
    this.face(heart, this.waveAt, cam, 6 + 12 * u, false);
    heart.material.uniforms.uAmount.value = 0.8 * Math.max(0, 1 - u / 0.6);
    heart.material.uniforms.uTime.value = t;
    this.wall.scale.set(Math.max(1, r), 5 + 16 * u, Math.max(1, r));
    this.waveRing.scale.setScalar(Math.max(1, r));
  }

  /** Lays a flat light at a point, turned to you, drawn a little nearer so no hull cuts it. */
  private face(m: THREE.Mesh, at: THREE.Vector3, cam: THREE.Camera, size: number, lift = true) {
    m.position.copy(at);
    m.quaternion.copy(cam.quaternion);
    const away = at.distanceTo(cam.position);
    const s = bloomSize(size, away);
    m.scale.setScalar(s);
    if (lift)
      m.position.addScaledVector(
        cam.position.clone().sub(at).normalize(),
        Math.min(s * 0.5, away * 0.5),
      );
  }
}
