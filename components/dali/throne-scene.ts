/**
 * The throne room, drawn (docs/specs/drive-dali.md). You come in through the painted door and glide
 * up to the emperor on his hovering throne; drag to look at him from another side. His eyes follow
 * you.
 */

import * as THREE from 'three';
import { dropPictures, letGo as letGoOf } from '@/components/space/let-go';
import { spaceEnv } from '@/components/space/props';
import {
  budgetFrame,
  type FrameBudget,
  isPhone,
  newBudget,
  RATIO_STEPS,
  startStep,
} from '@/lib/art/space-quality';
import { daliCloth } from './cloth';
import { buildEmperor, type EmperorView } from './emperor';
import { GLOW } from './neon';
import { buildRoom, type RoomView } from './room';
import { letGo, smooth, V } from './solids';
import { daliSword } from './sword';
import { buildThrone, type ThroneView } from './throne';

/** How high its seat hovers over the water (m). */
export const HOVER = 3.1;
/** Seconds to glide from the door to him. */
export const GLIDE = 7;
/** Where you may look from: how far round him each way, and how low and high (radians). */
const REACH = { aside: 1.1, low: -0.24, high: 0.42 };
/** The share of the fur that shows in the water. */
const MIRRORED = 0.12;

export class ThroneScene {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(34, 1, 0.1, 300);
  readonly phone: boolean;
  /** The throne, and all that hovers with it. */
  readonly seat = new THREE.Group();
  private room: RoomView;
  private throne: ThroneView;
  private emperor: EmperorView;
  private env: THREE.Texture;
  private budget: FrameBudget;
  private t = 0;
  private last = 0;
  private raf = 0;
  /** Where you want to look from, and where you do: round him, and up. */
  private want: [number, number] = [0.14, 0];
  private at: [number, number] = [0.14, 0];

  constructor(canvas: HTMLCanvasElement, { autoplay = true } = {}) {
    this.phone = isPhone(window.matchMedia?.('(pointer: coarse)').matches ?? false);
    const fine = !this.phone;
    const r = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer = r;
    this.budget = newBudget(startStep(window.devicePixelRatio || 1, this.phone));
    r.setPixelRatio(RATIO_STEPS[this.budget.step]);
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.05;
    if (r.shadowMap) r.shadowMap.enabled = true;
    this.env = spaceEnv(r);
    this.scene.environment = this.env;
    this.scene.environmentIntensity = 0.45;

    this.room = buildRoom(this.env, fine);
    this.throne = buildThrone(this.env, fine);
    this.emperor = buildEmperor(this.env, fine);
    this.emperor.group.scale.setScalar(1.32);
    this.emperor.group.position.set(0, -1.2, -0.06);
    const sword = daliSword(daliCloth(this.env));
    sword.scale.setScalar(1.25);
    sword.position.set(-1.45, 0.9, 0.5);
    sword.rotation.z = -0.12;
    this.seat.add(this.throne.group, this.emperor.group, sword);
    this.scene.add(this.room.group, this.seat);
    // Only he and his throne throw shadows: the room's own fall where nobody looks.
    this.seat.traverse((o) => {
      if (o instanceof THREE.Mesh) o.castShadow = !(o.material as THREE.Material).transparent;
    });
    this.dim();
    this.light();
    this.thinWater();
    this.frame(0);
    this.resize(canvas.clientWidth || canvas.width, canvas.clientHeight || canvas.height);
    if (autoplay) this.start();
  }

  /** The room is lit by its lamps: cloth and stone take little from the sky, gold takes most. */
  private dim() {
    const seen = new Set<THREE.Material>();
    this.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const m = o.material as THREE.Material;
      if (!m.transparent && !(m instanceof THREE.ShaderMaterial)) {
        o.receiveShadow = true;
      }
      if (!(m instanceof THREE.MeshStandardMaterial) || seen.has(m)) return;
      seen.add(m);
      m.envMapIntensity *= m.metalness > 0.8 ? 0.85 : 0.4;
    });
  }

  private light() {
    const put = (l: THREE.Light, x: number, y: number, z: number, to: THREE.Object3D) => {
      l.position.set(x, y, z);
      to.add(l);
    };
    const key = new THREE.SpotLight('#ffd9a8', 430, 40, 0.42, 0.6, 2);
    key.target = this.seat;
    key.castShadow = true;
    key.shadow.mapSize.setScalar(this.phone ? 512 : 2048);
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.012;
    key.shadow.radius = 4;
    key.shadow.camera.near = 4;
    key.shadow.camera.far = 24;
    put(key, 5, 11, 9, this.scene);
    const face = new THREE.SpotLight('#ffe6c8', 38, 14, 0.2, 0.8, 2);
    face.target = new THREE.Object3D();
    face.target.position.set(0, 1.4, 0);
    this.seat.add(face.target);
    put(face, -2.2, 5.6, 7, this.scene);
    this.scene.add(new THREE.HemisphereLight('#7a5a78', '#2a1420', 0.45));
    // The neon's own light on him and his gold.
    const glow = (strong: number, far: number) => {
      const l = new THREE.PointLight('#ffffff', strong, far, 2);
      l.color = GLOW.value;
      return l;
    };
    put(glow(3, 6), -1.7, 1.6, 1.7, this.seat);
    put(glow(2.6, 6), 1.5, -0.3, 1.2, this.seat);
    put(glow(9, 9), 0, 3.2, -1.6, this.seat);
    put(glow(6, 9), 0, -1.3, 0, this.seat);
  }

  /** The water draws the room a second time: there his fur needs only a few of its hairs. */
  private thinWater() {
    const { floor } = this.room;
    const draw = floor.onBeforeRender;
    floor.onBeforeRender = (...args) => {
      this.emperor.thin(MIRRORED);
      draw.apply(floor, args);
      this.emperor.thin(1);
    };
  }

  /** Drag to look from another side; how far, as a share of the screen. */
  look(dx: number, dy: number) {
    const { aside, low, high } = REACH;
    this.want = [
      Math.max(-aside, Math.min(aside, this.want[0] - dx * 2)),
      Math.max(low, Math.min(high, this.want[1] + dy * 1.2)),
    ];
  }

  resize(w: number, h: number) {
    this.renderer.setSize(Math.max(1, w), Math.max(1, h), false);
    this.camera.aspect = Math.max(1, w) / Math.max(1, h);
    this.camera.updateProjectionMatrix();
  }

  start() {
    const loop = (now: number) => {
      const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 1 / 60;
      this.last = now;
      const ratio = budgetFrame(this.budget, dt);
      if (ratio) this.renderer.setPixelRatio(ratio);
      this.frame(dt);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  frame(dt: number) {
    this.step(dt);
    this.renderer.render(this.scene, this.camera);
  }

  /** Everything of a frame but the drawing of it. */
  step(dt: number) {
    this.t += dt;
    const t = this.t;
    this.seat.position.y = HOVER + 0.06 * Math.sin(t * 0.9);
    this.seat.rotation.z = 0.012 * Math.sin(t * 0.7);
    for (const i of [0, 1] as const)
      this.at[i] += (this.want[i] - this.at[i]) * (1 - Math.exp(-5 * dt));

    // From the door, low over the water, up to him; a tall screen needs more room.
    const k = smooth(0, GLIDE, t);
    const near = this.camera.aspect < 0.8 ? 12.4 : 9.6;
    const d = 17 + (near - 17) * k;
    const [a, up] = this.at;
    const to = V(0, 3.5 + 0.75 * k, 0);
    this.camera.position.set(
      Math.sin(a) * Math.cos(up) * d,
      Math.max(0.5, 1 + 3.2 * k + Math.sin(up) * d),
      Math.cos(a) * Math.cos(up) * d,
    );
    this.camera.lookAt(to);
    this.camera.updateMatrixWorld();

    this.room.update(t);
    // He turns his head to you, slowly, and never quite all the way.
    const aside = Math.max(-0.7, Math.min(0.7, a * 0.8));
    this.emperor.update(
      t,
      [aside, 0.02 * Math.sin(t * 0.5), 0.03 * Math.sin(t * 0.4)],
      t % 4.3 < 0.14 ? 1 : 0,
    );
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.room.dispose();
    this.throne.dispose();
    this.emperor.dispose();
    dropPictures(this.renderer, this.scene);
    letGo(this.scene);
    this.env.dispose();
    letGoOf(this.renderer);
  }
}
