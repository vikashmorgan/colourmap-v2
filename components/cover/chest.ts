/**
 * The iron chest on the way up, with the ray gun in it (docs/specs/drive-tower-cover.md, "The iron
 * chest"): it hums and a thread of light stands over it, its lid goes up, and the gun rises out of it,
 * turning, and comes into your hand. The rules are in lib/art/cover-fight.ts.
 *
 * Asked 2026-12-30: "with a cool animation where the machine gun comes out of the chest, and it's a ray
 * gun. You can see that it's a laser ray gun".
 */

import * as THREE from 'three';
import { glowSprite } from '@/components/drive/vehicles';
import type { DetectiveGun } from '@/components/mothership/detective-gun';
import { pocketRay } from '@/components/mothership/pocket-rays';
import { join } from '@/components/pirates/paint';
import { bar, bead, hang, shop, slab } from '@/components/robots/kit';
import { type Chest, chestAt } from '@/lib/art/cover-fight';
import { ahead, alongAt, floorAt, wayAt } from '@/lib/art/cover-ground';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const ease = (a: number, b: number, x: number) => THREE.MathUtils.smoothstep(x, a, b);

/** The ray gun as he holds it: half as big again as the pistol, five rings on its glass. */
export const BIG = 1.5;
export function laserGun(env: THREE.Texture | null, fine = true): DetectiveGun {
  const ray = pocketRay(env, fine, true);
  const group = new THREE.Group();
  group.name = 'laser-gun';
  ray.group.scale.setScalar(BIG);
  group.add(ray.group);
  return { group, tip: ray.tip, update: (kick) => ray.update(0.25 + kick * 0.75, 0) };
}

/** When the lid is up, when the gun stands in the air, and when it is in your hand (s). */
export const OPENS = { lid: 1, risen: 2.2, goes: 2.7, held: 3.25 } as const;
const [WIDE, DEEP, HIGH] = [1.16, 0.62, 0.46];

export class ChestView {
  readonly group = new THREE.Group();
  /** The gun while it is on its way to him. */
  readonly gun: DetectiveGun;
  private lid = new THREE.Group();
  private seam = new THREE.MeshBasicMaterial({ color: '#ff9a3c', toneMapped: false });
  private beam: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private glow = glowSprite('#ff9a4a', 1.5, 0);
  private lit = 0;
  private fire = embers();
  private line: THREE.Mesh;

  constructor(env: THREE.Texture | null, fine = true) {
    const s = { p: shop(env, fine) };
    const iron = s.p.worn('#5a4334', true, 0.5);
    const strap = s.p.worn('#8a5a34', false, 0.4);
    const box = (
      g: THREE.Object3D,
      w: number,
      h: number,
      d: number,
      at: THREE.Vector3,
      m: THREE.Material,
    ) => {
      const shape = new THREE.Shape([
        new THREE.Vector2(-w / 2, -h / 2),
        new THREE.Vector2(w / 2, -h / 2),
        new THREE.Vector2(w / 2, h / 2),
        new THREE.Vector2(-w / 2, h / 2),
      ]);
      const o = slab(s, g, shape, d - 0.02, m, 0.01);
      o.position.set(at.x, at.y, at.z - d / 2 + 0.01);
    };
    const body = new THREE.Group();
    const t = 0.05;
    box(body, WIDE, HIGH, t, V(0, HIGH / 2, DEEP / 2 - t / 2), iron);
    box(body, WIDE, HIGH, t, V(0, HIGH / 2, -DEEP / 2 + t / 2), iron);
    for (const x of [-1, 1]) box(body, t, HIGH, DEEP, V(x * (WIDE / 2 - t / 2), HIGH / 2, 0), iron);
    box(body, WIDE, 0.05, DEEP, V(0, 0.05, 0), iron);
    // Straps round it, with a row of rivets each, and feet of old rail.
    for (const x of [-0.4, 0.4]) {
      for (const z of [-1, 1])
        box(body, 0.09, HIGH + 0.02, 0.03, V(x, HIGH / 2, z * (DEEP / 2 + 0.005)), strap);
      for (const y of [0.09, 0.22, 0.35])
        for (const z of [-1, 1]) bead(s, body, 0.016, V(x, y, z * (DEEP / 2 + 0.017)), strap);
      box(body, 0.13, 0.07, DEEP + 0.12, V(x, 0.02, 0), strap);
    }
    box(body, 0.2, 0.2, 0.06, V(0, HIGH - 0.06, DEEP / 2 + 0.02), strap);
    // A handle at each end.
    for (const x of [-1, 1]) {
      const h = hang(body, V(x * (WIDE / 2 + 0.05), 0.3, 0));
      bar(s, h, 0.018, -0.12, 0.12, strap, 12);
      for (const z of [-0.12, 0.12])
        box(body, 0.07, 0.04, 0.03, V(x * (WIDE / 2 + 0.03), 0.3, z), strap);
    }
    // The lid is half a drum, hinged at the back.
    const half = new THREE.Group();
    const arc = new THREE.Shape();
    arc.absarc(0, 0, DEEP / 2, 0, Math.PI, false);
    const inner = new THREE.Path();
    inner.absarc(0, 0, DEEP / 2 - 0.045, 0, Math.PI, false);
    arc.holes.push(inner);
    const drum = (w: number, k: number, x: number, m: THREE.Material) => {
      const o = slab(s, half, arc, w - 0.012, m, 0.006);
      o.scale.set(k, 0.62 * k, 1);
      o.rotation.y = Math.PI / 2;
      o.position.x = x - w / 2 + 0.006;
    };
    drum(WIDE, 1, 0, iron);
    for (const x of [-0.4, 0.4]) drum(0.09, 1.04, x, strap);
    const cap = new THREE.Shape();
    cap.absarc(0, 0, DEEP / 2 - 0.02, 0, Math.PI, false);
    for (const x of [-1, 1]) {
      const o = slab(s, half, cap, 0.02, iron, 0.004);
      o.scale.y = 0.62;
      o.rotation.y = Math.PI / 2;
      o.position.x = x * (WIDE / 2 - 0.03);
    }
    half.position.z = DEEP / 2;
    this.lid.position.set(0, HIGH + 0.012, -DEEP / 2);
    this.lid.add(join(half));
    // Light through the gap, and out of its inside.
    const line = new THREE.Mesh(new THREE.BoxGeometry(WIDE - 0.06, 0.014, DEEP - 0.02), this.seam);
    line.position.y = HIGH + 0.002;
    line.name = 'seam';
    this.line = line;
    // What burns in it lies deep down.
    const bed = new THREE.Mesh(new THREE.PlaneGeometry(WIDE - 0.1, DEEP - 0.1), this.fire);
    bed.rotation.x = -Math.PI / 2;
    bed.position.y = 0.1;
    this.group.add(bed);
    this.beam = beam();
    this.beam.position.y = 0.12;
    this.glow.position.y = HIGH + 0.1;
    this.gun = laserGun(env, fine);
    this.gun.group.visible = false;
    this.group.add(join(body), this.lid, line, this.beam, this.glow);
    this.group.traverse((o) => {
      if (o instanceof THREE.Mesh && o !== this.beam && o !== line) o.castShadow = true;
    });
    const at = chestAt();
    const s0 = alongAt(at);
    this.group.position.set(at[0], floorAt(at) - 0.03, at[1]);
    // Its front to the path, and a little down it, to whoever comes up.
    const f = ahead(wayAt(s0));
    this.group.rotation.y = Math.atan2(-f[0], -f[1]) + 0.75;
    this.group.name = 'iron-chest';
  }

  /** Where the gun hangs in the air over it, in the fight's metres. */
  over(up: number): THREE.Vector3 {
    return this.group.position.clone().add(V(0, HIGH + up, 0));
  }

  /** `hand`: where he holds his gun, and how it points; it goes there at the end. */
  update(t: number, dt: number, c: Chest, hand: { at: THREE.Vector3; turn: THREE.Quaternion }) {
    const opens = c.state === 'opens' ? c.t : c.state === 'empty' ? 99 : 0;
    const want = c.state === 'hums' ? 0.6 + 0.16 * Math.sin(t * 3.2) : c.state === 'opens' ? 1 : 0;
    this.lit +=
      (want * (1 - ease(OPENS.goes, OPENS.held, opens)) - this.lit) * (1 - Math.exp(-5 * dt));
    this.lid.rotation.x = -1.95 * ease(0.25, OPENS.lid, opens);
    // Locked, it rattles now and then with what is in it.
    if (c.state === 'hums' && c.t % 2.4 < 0.3)
      this.lid.rotation.x = -0.05 * Math.abs(Math.sin(c.t * 42));
    this.seam.color.set('#ff9a3c').multiplyScalar(0.06 + 1.5 * this.lit);
    this.line.visible = opens < 0.4;
    this.fire.uniforms.uK.value = this.lit * (1 - 0.35 * ease(1, 2, opens));
    this.fire.uniforms.uT.value = t;
    this.beam.material.uniforms.uK.value = this.lit;
    this.beam.material.uniforms.uT.value = t;
    this.glow.material.opacity = 0.28 * this.lit;
    const { group } = this.gun;
    group.visible = c.state === 'opens' && c.t > 0.5 && c.t < OPENS.held;
    if (!group.visible) return;
    const up = ease(0.6, OPENS.risen, opens);
    const go = ease(OPENS.goes, OPENS.held, opens);
    group.position.copy(this.over(-0.3 + 1.05 * up)).lerp(hand.at, go);
    group.position.y += 0.25 * Math.sin(Math.PI * go);
    const spin = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(
        -0.35 * up,
        this.group.rotation.y + Math.PI / 2 + 5.2 * up + 0.5 * opens,
        0,
        'YXZ',
      ),
    );
    group.quaternion.copy(spin.slerp(hand.turn, go));
    this.gun.update(0.4 + 0.6 * up, 0, 0);
  }
}

/** Coals of light on its bed: brightest in the middle, never still. */
function embers() {
  return new THREE.ShaderMaterial({
    uniforms: { uK: { value: 0 }, uT: { value: 0 } },
    vertexShader:
      'varying vec2 vU; void main(){ vU = uv - 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uK; uniform float uT; varying vec2 vU;
      void main(){
        float r = length(vU * vec2(1.7, 2.0));
        float w = sin(vU.x * 21.0 + uT * 1.7) * sin(vU.y * 17.0 - uT * 1.3);
        float k = clamp(1.05 - r + 0.12 * w, 0.0, 1.0);
        vec3 c = mix(vec3(0.05, 0.012, 0.004), vec3(1.0, 0.4, 0.09), k);
        c = mix(c, vec3(1.0, 0.86, 0.6), smoothstep(0.72, 1.0, k));
        gl_FragColor = vec4(mix(vec3(0.02, 0.01, 0.006), c, uK), 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

/** A thread of warm light standing over it: seen from far down the bend, and soft at its edges. */
function beam() {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uK: { value: 0 }, uT: { value: 0 } },
    vertexShader: `varying vec2 vU; void main(){ vU = uv;
      // It always turns its flat side to the eye.
      vec4 mid = modelViewMatrix * vec4(0.0, position.y, 0.0, 1.0);
      mid.x += position.x; gl_Position = projectionMatrix * mid; }`,
    fragmentShader: `uniform float uK; uniform float uT; varying vec2 vU;
      void main(){
        float x = abs(vU.x - 0.5) * 2.0;
        float wide = mix(0.75, 0.2, vU.y);
        float a = pow(max(0.0, 1.0 - x / wide), 1.8) * pow(1.0 - vU.y, 1.5);
        a *= 0.85 + 0.15 * sin(vU.y * 26.0 - uT * 5.0);
        gl_FragColor = vec4(vec3(1.0, 0.66, 0.28) * a * uK * 0.55, 1.0);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 7, 1, 8).translate(0, 3.5, 0), mat);
  m.frustumCulled = false;
  m.renderOrder = 5;
  return m;
}
