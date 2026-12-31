/**
 * The place where you build your robot (docs/specs/drive-robot-builder.md): it stands on a small round
 * turntable, half sunk in the sand of Mars, with a planet rising behind the dunes; or on a deck
 * in orbit. A drag to the side turns the robot, not the world, so the picture behind stays as it was
 * composed; a drag up or down moves the eye, to see it from above or from below.
 */

import * as THREE from 'three';
import { domeSky } from '@/components/space/dome-sky';
import { dropPictures, letGo } from '@/components/space/let-go';
import { AIR, AIR_GLSL, inAir, marsSkyDome, setMood, stepAir } from '@/components/space/mars-air';
import { SAND, SAND_GLSL } from '@/components/space/mars-dunes';
import { mesas } from '@/components/space/mars-land';
import { MARS_SUNLIGHT } from '@/components/space/mars-props';
import { paintPlanet, planet, turnPlanet } from '@/components/space/planet';
import { spaceEnv } from '@/components/space/props';
import type { ShipParts } from '@/lib/art/drive-design';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import type { RobotBuild } from '@/lib/art/robot-build';
import { MARS_GROUND } from '@/lib/art/space';
import type { SpaceDesign } from '@/lib/art/space-design';
import {
  budgetFrame,
  type FrameBudget,
  isPhone,
  newBudget,
  RATIO_STEPS,
  startStep,
} from '@/lib/art/space-quality';
import { type BuiltRobot, buildRobot } from './body';
import { type Act, LONG, nextMove, TAKEN } from './moves';
import type { Moored } from './ship';

type Place = RobotBuild['place'];
/** What the camera looks at: all of it, or the part you are choosing. */
export type Focus = 'whole' | 'head' | 'chest' | 'back' | 'behind' | 'ship';

/** How high the middle of the picture is, and how much of the robot fits above and below it (m). */
type View = { y: number; high: number; wide: number };
const VIEW: Record<Focus, View> = {
  whole: { y: 1.0, high: 2.34, wide: 1.3 },
  head: { y: 1.66, high: 0.86, wide: 0.72 },
  chest: { y: 1.3, high: 1.3, wide: 1.0 },
  back: { y: 1.32, high: 1.4, wide: 1.1 },
  // All of it, from behind: for a cape.
  behind: { y: 1.0, high: 2.34, wide: 1.3 },
  ship: { y: 2.75, high: 2.1, wide: 3.7 },
};
/** All of the robot with your ship over it, and where the ship hangs: behind him, and how high (m). */
const PAIR: View = { y: 1.78, high: 3.9, wide: 4.3 };
const BERTH = { back: 1.6, up: 2.95 };
/** The way the camera looks: at the planet, with the sun over its left shoulder. */
const AWAY = new THREE.Vector3(0.2, 0, 1).normalize();
/** How you first see the robot: turned a little out of the light (radians). */
const FACING = 0.42;
const FOV = 26;
/** The planet over the dunes, seen from the robot: how far round from AWAY, and how high. */
const RISE = { round: -0.03, up: 0.165, size: 1.0 };

/** How far the eye goes over it (radians), and how near the ground under it (m). */
const LIFT = { drag: 0.006, top: 1.2, ground: 0.16 };
const TURN = { drag: 0.011, slow: 2.6, idle: 0.16, rest: 5 };
const TAU = Math.PI * 2;

/** The height of the sand round the turntable: level here, then dunes, the last of them high enough to
 * hide the foot of the planet. */
export function sandHeight(x: number, z: number): number {
  const d = Math.hypot(x, z);
  const out = THREE.MathUtils.smoothstep(d, 7, 70);
  const dune =
    Math.sin(x * 0.047 + 1.3 * Math.sin(z * 0.021)) * 0.6 +
    Math.sin(z * 0.061 + x * 0.018 + 1.1) * 0.4 +
    0.3 * Math.sin((x + z) * 0.013 + 0.6);
  return out * dune * Math.min(9, 0.9 + d * 0.022) - 0.02 * Math.min(1, d / 3);
}

function sand(): THREE.Mesh {
  const round = 160;
  const far: number[] = [];
  for (let d = 0.9; d < 6500; d *= 1.085) far.push(d);
  const at: number[] = [0, 0, 0];
  for (const d of far)
    for (let j = 0; j < round; j++) {
      const a = (j / round) * TAU;
      const [x, z] = [Math.cos(a) * d, Math.sin(a) * d];
      at.push(x, sandHeight(x, z), z);
    }
  const index: number[] = [];
  const on = (i: number, j: number) => 1 + i * round + (j % round);
  for (let j = 0; j < round; j++) index.push(0, on(0, j + 1), on(0, j));
  for (let i = 0; i < far.length - 1; i++)
    for (let j = 0; j < round; j++)
      index.push(
        on(i, j),
        on(i, j + 1),
        on(i + 1, j),
        on(i, j + 1),
        on(i + 1, j + 1),
        on(i + 1, j),
      );
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  const skin = inAir(new THREE.MeshLambertMaterial({ color: '#ffffff' }), {
    key: 'builder-sand',
    uniforms: { uDunes: SAND.uDunes },
    ownSand: true,
    flat: true,
    // The small picture of the dunes is drawn for a pilot, and shows dark veins from this low: here
    // the sand is only paler and darker in wide soft patches, with its grain.
    pars: `${SAND_GLSL}
      vec3 footSand(vec2 p){
        float big = airNoise(p * 0.11) * 0.6 + airNoise(p * 0.017 + 4.0) * 0.4;
        float grain = texture2D(uDunes, p / 2.3).a - 0.5;
        return mix(vec3(0.3, 0.128, 0.06), vec3(0.45, 0.238, 0.122), smoothstep(0.25, 0.75, big))
          * (1.0 + 0.3 * grain);
      }`,
    colour: 'diffuseColor.rgb = footSand(vAirP.xz);',
    emissive: `vec3 lie = marsDunes(vAirP.xz * 9.0, 1.0);
      normal = normalize(normal + (viewMatrix * vec4(lie.x, 0.0, lie.z, 0.0)).xyz * 0.8);`,
  });
  const m = new THREE.Mesh(g, skin);
  m.receiveShadow = true;
  return m;
}

/** The planet by itself: "Forget rings in the background" (2026-12-27). Its body draws the rings' shadow
 * too, so that goes with them. */
function withoutRings(g: THREE.Object3D) {
  const rings = g.getObjectByName('rings') as THREE.Mesh | undefined;
  rings?.removeFromParent();
  rings?.geometry.dispose();
  const body = g.getObjectByName('body') as THREE.Mesh | undefined;
  if (body) delete (body.material as THREE.ShaderMaterial).defines.RINGED;
}

/** A planet seen through the dust of Mars: gone at its foot, clear at its crown. */
function risingPlanet(renderer: THREE.WebGLRenderer): THREE.Group {
  const g = planet('saturn', RISE.size);
  withoutRings(g);
  const way = Math.atan2(AWAY.x, AWAY.z) + RISE.round;
  const d = g.position.length();
  g.position.set(
    Math.sin(way) * Math.cos(RISE.up) * d,
    Math.sin(RISE.up) * d,
    Math.cos(way) * Math.cos(RISE.up) * d,
  );
  // The air of its own is for black space.
  g.getObjectByName('air')?.removeFromParent();
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const m = o.material as THREE.ShaderMaterial;
    const { uSun: _, ...air } = AIR;
    Object.assign(m.uniforms, air, { uMarsSun: AIR.uSun });
    // The planet's own sun and the one over Mars are not the same.
    const glsl = AIR_GLSL.replaceAll('uSun', 'uMarsSun');
    m.fragmentShader = m.fragmentShader.replace('void main() {', `${glsl}\nvoid main() {`).replace(
      /\}\s*$/,
      `  vec3 seen = normalize(vAt - cameraPosition);
        float dust = clamp(0.16 + 0.95 * exp(-max(seen.y, 0.0) * 8.5), 0.0, 1.0);
        gl_FragColor.rgb = mix(gl_FragColor.rgb * 1.25, marsSky(seen), dust);
      }`,
    );
    m.depthWrite = false;
    m.depthTest = false;
    // Over the sky, under everything that stands on Mars.
    o.renderOrder = -9;
  });
  paintPlanet(g, renderer);
  return g;
}

/** The colours of the plain place, as they are seen: sky, the haze where they meet, and sand. */
const PLAIN = { sky: '#baa48b', haze: '#c4aa8b', sand: '#b8784c' };

/** A plain sandy backdrop, as in a photographer's studio: one soft sky into one floor, nothing else. */
function studio(): THREE.Group {
  const g = new THREE.Group();
  const seen = (hex: string) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace);
  const wall = new THREE.Mesh(
    new THREE.SphereGeometry(100, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uSky: { value: seen(PLAIN.sky) },
        uHaze: { value: seen(PLAIN.haze) },
        uSand: { value: seen(PLAIN.sand) },
      },
      vertexShader: `varying vec3 vWay;
        void main() {
          vWay = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      // Written as it is seen, past the camera's exposure. The grain keeps the soft steps from showing.
      fragmentShader: `varying vec3 vWay;
        uniform vec3 uSky, uHaze, uSand;
        void main() {
          float up = normalize(vWay).y;
          vec3 c = mix(uSand, uHaze, smoothstep(-0.13, 0.03, up));
          c = mix(c, uSky, smoothstep(0.03, 0.2, up));
          float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
          gl_FragColor = vec4(c + (grain - 0.5) / 255.0, 1.0);
        }`,
    }),
  );
  wall.name = 'wall';
  wall.renderOrder = -10;
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 24),
    new THREE.ShadowMaterial({ color: '#6b2c12', opacity: 0.5 }),
  );
  floor.rotation.x = -Math.PI / 2;
  // The robot stands as high as on the turntable, which is not here.
  floor.position.y = MARS_GROUND + PLATE;
  floor.receiveShadow = true;
  g.add(wall, floor);
  return g;
}

/** The round plate the robot turns on. */
function turntable(): THREE.Group {
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({
    color: '#4a3c32',
    metalness: 0.85,
    roughness: 0.46,
  });
  const rim = new THREE.MeshStandardMaterial({ color: '#a9743f', metalness: 1, roughness: 0.3 });
  // From the sand up and in: that way round, its faces look out.
  const line = [
    [0.76, -0.12],
    [0.715, 0.04],
    [0.7, 0.05],
    [0.577, 0.05],
    [0.572, 0.044],
    [0.565, 0.044],
    [0.56, 0.05],
    [0, 0.05],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const plate = new THREE.Mesh(new THREE.LatheGeometry(line, 96), steel);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.012, 10, 96), rim);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.046;
  g.add(plate, ring);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.012, 6), rim);
    bolt.position.set(Math.cos(a) * 0.635, 0.054, Math.sin(a) * 0.635);
    g.add(bolt);
  }
  g.traverse((o) => {
    o.receiveShadow = true;
  });
  return g;
}
/** How high the plate's top is (m). */
const PLATE = 0.05;

/** In orbit it stands on a round deck of dark plates. */
function deck(): THREE.Group {
  const g = new THREE.Group();
  const dark = new THREE.MeshStandardMaterial({ color: '#2f2822', metalness: 0.8, roughness: 0.5 });
  const seam = new THREE.MeshStandardMaterial({ color: '#0d0a08', metalness: 0.4, roughness: 0.8 });
  const rim = new THREE.MeshStandardMaterial({ color: '#8a5f36', metalness: 1, roughness: 0.34 });
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.1, 0.3, 96), dark);
  floor.position.y = -0.16;
  floor.receiveShadow = true;
  const edge = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.05, 12, 128), rim);
  edge.rotation.x = Math.PI / 2;
  g.add(floor, edge);
  for (const r of [1.25, 2.3]) {
    const o = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.018, 96), seam);
    o.rotation.x = -Math.PI / 2;
    o.position.y = -0.008;
    g.add(o);
  }
  for (let i = 0; i < 12; i++) {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(0.018, 2.1), seam);
    const a = (i / 12) * TAU;
    o.rotation.set(-Math.PI / 2, 0, a);
    o.position.set(-Math.sin(a) * 2.32, -0.008, -Math.cos(a) * 2.32);
    g.add(o);
  }
  return g;
}

interface World {
  group: THREE.Group;
  background: THREE.Color | null;
  update(t: number): void;
}

/** What each place does to the light: how strong the sun is, the sky's own light, and reflections. */
const LIGHT: Record<Place, { sun: number; hue: string; fill: number; env: number; show: number }> =
  {
    drawing: { sun: 0.95, hue: '#fff1dd', fill: 2.1, env: 0.85, show: 1.1 },
    mars: { sun: 1, hue: MARS_SUNLIGHT.sun, fill: 1.5, env: 0.8, show: 1.08 },
    plain: { sun: 0.95, hue: '#fff1dd', fill: 2.1, env: 0.85, show: 1.1 },
    evening: { sun: 0.62, hue: '#ff8f4a', fill: 0.85, env: 0.62, show: 1.12 },
    orbit: { sun: 0.9, hue: '#ffd9ad', fill: 0.6, env: 0.8, show: 1.05 },
  };

/** What stands on the plate. */
export type Shown = Pick<BuiltRobot, 'group' | 'rise' | 'update' | 'dispose'> &
  // Only who has hands takes the machine, and moves by himself.
  Partial<Pick<BuiltRobot, 'take'>>;

/** `B` is what you are building: your robot here, a hover bike in its garage (components/ride). */
export class BuilderScene<B extends { place: Place } = RobotBuild> {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 9000);
  /** Which way the robot faces (radians). */
  turn = FACING;
  focus: Focus = 'whole';
  /** Told when a new robot has begun to be built, and when it stands there. */
  onBusy: (busy: boolean) => void = () => {};
  robot: Shown | null = null;
  place: Place | null = null;
  private worlds: Partial<Record<Place, World>> = {};
  private pivot = new THREE.Group();
  private table = turntable();
  private env: THREE.Texture;
  private phone: boolean;
  private budget: FrameBudget;
  private sun: THREE.DirectionalLight;
  private sky: THREE.HemisphereLight;
  /** A soft light from where you stand, so the side you see is never black. */
  private yours = new THREE.DirectionalLight('#ffd9b0', 0.9);
  /** How far you have moved the eye up, or down below 0, from where it stands by itself (radians). */
  private lift = 0;
  /** It goes back there when you look at another part. */
  private level = false;
  private speed = 0;
  private held = false;
  /** Seconds since it was last touched: left alone, it turns slowly by itself. */
  private alone = 0;
  private zoom = 1;
  private view = { ...this.viewOf('whole') };
  private size = { w: 1, h: 1, right: 0, bottom: 0, top: 0 };
  private waiting: B | null = null;
  private wait = 0;
  private shown = '';
  private still: boolean;
  private t = 0;
  private last = 0;
  private raf = 0;

  constructor(canvas: HTMLCanvasElement, first: B, autoplay = true) {
    this.phone = isPhone(window.matchMedia?.('(pointer: coarse)').matches ?? false);
    this.still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const r = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer = r;
    this.budget = newBudget(startStep(window.devicePixelRatio || 1, false));
    r.setPixelRatio(RATIO_STEPS[this.budget.step]);
    r.toneMapping = THREE.ACESFilmicToneMapping;
    if (r.shadowMap) {
      r.shadowMap.enabled = true;
      r.shadowMap.type = THREE.PCFShadowMap;
    }
    this.env = spaceEnv(r);
    this.scene.environment = this.env;
    const L = MARS_SUNLIGHT;
    this.sky = new THREE.HemisphereLight(L.sky, L.sand, L.fill);
    this.sun = new THREE.DirectionalLight(L.sun, L.power);
    // Mars at the height of its real ground: its dust is thickest there.
    this.pivot.position.y = MARS_GROUND + PLATE;
    this.sun.target.position.set(0, MARS_GROUND + 1, 0);
    this.sun.castShadow = true;
    const cam = this.sun.shadow.camera;
    const wide = this.plate();
    [cam.left, cam.right, cam.top, cam.bottom] = [-2.4, 2.4, 2, -2].map((v) => v * Math.sqrt(wide));
    [cam.near, cam.far] = [2, 30];
    this.sun.shadow.mapSize.setScalar(this.phone ? 1024 : 2048);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.012;
    this.yours.target = this.sun.target;
    this.table.position.y = MARS_GROUND;
    this.table.scale.set(wide, 1, wide);
    this.scene.add(
      this.sky,
      this.sun,
      this.sun.target,
      this.yours,
      this.pivot,
      this.table,
      this.berth,
    );
    this.berth.position
      .copy(AWAY)
      .multiplyScalar(BERTH.back)
      .setY(MARS_GROUND + PLATE + BERTH.up);
    this.berth.rotation.y = Math.atan2(-AWAY.x, -AWAY.z);
    this.setRobot(first);
    this.build();
    this.resize(canvas.clientWidth || canvas.width, canvas.clientHeight || canvas.height);
    if (autoplay) this.start();
  }

  start() {
    const loop = (now: number) => {
      this.raf = requestAnimationFrame(loop);
      const dt = this.last ? (now - this.last) / 1000 : 0;
      this.last = now;
      this.frame(dt);
    };
    this.raf = requestAnimationFrame(loop);
  }

  /** Asks for another robot. It is built a moment later, once the page has shown what was tapped;
   * tapped again before that, only the last one is built. */
  setRobot(b: B) {
    if (b.place !== this.place) this.setPlace(b.place);
    const { place: _, ...parts } = b;
    const key = JSON.stringify(parts);
    if (key === this.shown) {
      this.waiting = null;
      return;
    }
    this.waiting = b;
    this.wait = 2;
    this.onBusy(true);
  }

  /* What another workshop changes: it is asked while this one is being made, so no fields of its own. */
  protected make(b: B, env: THREE.Texture, fine: boolean): Shown {
    return buildRobot(b as unknown as RobotBuild, env, fine);
  }
  protected viewOf(focus: Focus): View {
    return VIEW[focus];
  }
  /** How wide the plate is, against the robot's. */
  protected plate(): number {
    return 1;
  }

  /** Your ship, hanging over the robot, and the one that was asked for last. */
  private moored: Moored | null = null;
  private berth = new THREE.Group();
  private asked = '';

  /** Hangs your ship over the robot, or takes it away with null. It turns as the robot does. */
  async setShip(design: SpaceDesign | null, parts?: ShipParts) {
    const key = design ? JSON.stringify(design) : '';
    if (key === this.asked) return;
    this.asked = key;
    const next = design && (await import('./ship')).moorShip;
    // Another one was asked for while this one came, or the page is gone.
    if (key !== this.asked) return;
    if (this.moored) {
      this.berth.remove(this.moored.group);
      this.moored.dispose();
    }
    this.moored = next && design ? next(design, this.env, parts) : null;
    if (this.moored) this.berth.add(this.moored.group);
  }

  private build() {
    const b = this.waiting;
    if (!b) return;
    this.waiting = null;
    const next = this.make(b, this.env, !this.phone);
    if (this.robot) {
      this.pivot.remove(this.robot.group);
      this.robot.dispose();
    }
    this.robot = next;
    this.pivot.add(next.group);
    const { place: _, ...parts } = b;
    this.shown = JSON.stringify(parts);
    this.onBusy(false);
  }

  private setPlace(place: Place) {
    this.place = place;
    const world = this.world(place);
    for (const w of Object.values(this.worlds)) w.group.visible = w === world;
    this.scene.background = world.background;
    // Only its own two skies; this page is the only thing that draws them now.
    setMood(place === 'evening' ? 'rebel' : null);
    // The drawing is on the page itself, behind the canvas.
    const plain = place === 'plain' || place === 'drawing';
    this.table.visible = !plain;
    // There it stands over your left shoulder, so that the shadow falls away behind.
    const from =
      place === 'plain'
        ? new THREE.Vector3(0.62, 0.62, -0.5)
        : place === 'drawing'
          ? new THREE.Vector3(0.75, 0.75, -0.62)
          : new THREE.Vector3(...MARS_LIGHT);
    this.sun.position.copy(this.sun.target.position).addScaledVector(from.normalize(), 12);
    const L = LIGHT[place];
    this.sun.color.set(L.hue);
    this.sun.intensity = MARS_SUNLIGHT.power * L.sun;
    this.sky.intensity = MARS_SUNLIGHT.fill * L.fill;
    this.scene.environmentIntensity = L.env;
    this.renderer.toneMappingExposure = L.show;
  }

  /** Day and evening are one Mars; a place is made the first time you go there. */
  private world(place: Place): World {
    const ready = this.worlds[place];
    if (ready) return ready;
    const group = new THREE.Group();
    this.scene.add(group);
    let made: World;
    if (place === 'orbit') {
      const sky = domeSky(this.renderer);
      withoutRings(sky.group);
      const floor = deck();
      floor.position.y = MARS_GROUND;
      group.add(sky.group, floor);
      made = {
        group,
        background: new THREE.Color('#050304'),
        update: (t) => sky.update(t, this.camera),
      };
    } else if (place === 'drawing') {
      made = { group, background: null, update: () => {} };
    } else if (place === 'plain') {
      const room = studio();
      group.add(room);
      made = {
        group,
        background: new THREE.Color(PLAIN.sky),
        update: () => room.getObjectByName('wall')?.position.copy(this.camera.position),
      };
    } else {
      const dome = marsSkyDome();
      dome.renderOrder = -10;
      const land = sand();
      land.position.y = MARS_GROUND;
      const rider = new THREE.Group();
      const rising = risingPlanet(this.renderer);
      rider.add(rising);
      group.add(dome, rider, mesas(), land);
      made = {
        group,
        background: new THREE.Color('#a2623c'),
        update: (t) => {
          stepAir(t);
          // No storm while you build: the air stays as clear as on arrival.
          AIR.uStorm.value = 0;
          // The planet rides with the eye, as far things do.
          rider.position.copy(this.camera.position);
          turnPlanet(rising, t);
        },
      };
      this.worlds.mars = made;
      this.worlds.evening = made;
    }
    this.worlds[place] = made;
    return made;
  }

  /** `right`, `bottom` and `top`: what of the canvas lies under the panel and the header (px). */
  resize(w: number, h: number, under: { right?: number; bottom?: number; top?: number } = {}) {
    this.size = {
      w: Math.max(1, w),
      h: Math.max(1, h),
      right: under.right ?? 0,
      bottom: under.bottom ?? 0,
      top: under.top ?? 0,
    };
    this.renderer.setSize(this.size.w, this.size.h, false);
    this.frameCamera();
  }

  /** Stands the camera so that what it looks at fills the part of the picture that is free. */
  private frameCamera() {
    const { w, h, right, bottom, top } = this.size;
    const [freeW, freeH] = [Math.max(80, w - right), Math.max(80, h - bottom - top)];
    // A metre at the robot is this many pixels, at most.
    const scale = Math.min(freeH / this.view.high, freeW / this.view.wide) * this.zoom;
    const back = h / scale / (2 * Math.tan((FOV * Math.PI) / 360));
    const look = new THREE.Vector3(0, MARS_GROUND + this.view.y, 0);
    const cam = this.camera;
    // From a little low, so it stands tall against the sky.
    const low = -Math.atan2(Math.min(0.09 * back, this.view.y - 0.3), back);
    // Never into the sand.
    const lowest = -Math.asin(Math.min(1, (this.view.y - LIFT.ground) / back));
    this.lift = THREE.MathUtils.clamp(this.lift, Math.min(0, lowest - low), LIFT.top - low);
    const up = low + this.lift;
    cam.position.copy(look).addScaledVector(AWAY, -back * Math.cos(up));
    cam.position.y += back * Math.sin(up);
    cam.lookAt(look);
    cam.aspect = w / h;
    cam.setViewOffset(w, h, right / 2, (bottom - top) / 2, w, h);
    cam.updateProjectionMatrix();
    this.yours.position.copy(cam.position).add(new THREE.Vector3(-1.5, 2.5, 0));
  }

  /** Looks closer at a part; the back is shown from behind. */
  setFocus(focus: Focus) {
    if (focus === this.focus) return;
    const away = (f: Focus) => f === 'back' || f === 'behind';
    const wasBack = away(this.focus);
    this.focus = focus;
    this.zoom = 1;
    this.level = true;
    this.alone = 0;
    if (away(focus) && wasBack) return;
    if (away(focus)) this.toward = FACING + Math.PI * 0.86;
    else if (wasBack) this.toward = FACING;
    if (this.toward !== null) this.face(this.toward);
  }
  /** Turns it by itself, the short way round, to stand at `turn`: 0 looks straight at you (radians). */
  face(turn: number) {
    this.toward = turn + Math.round((this.turn - turn) / TAU) * TAU;
    this.alone = 0;
  }
  /** Where it is turning to by itself, until you take hold of it. */
  private toward: number | null = null;

  hold() {
    this.held = true;
    this.toward = null;
    this.level = false;
    this.speed = 0;
    this.alone = 0;
  }
  /** Pixels to the right and down: pull it down and you look at it from above. */
  drag(dx: number, dy = 0, dt = 1 / 60) {
    this.turn += dx * TURN.drag;
    this.lift += dy * LIFT.drag;
    this.alone = 0;
    // What it keeps when you let go.
    const now = (dx * TURN.drag) / Math.max(dt, 1 / 120);
    this.speed += (THREE.MathUtils.clamp(now, -9, 9) - this.speed) * 0.4;
  }
  release() {
    this.held = false;
  }
  /** Lets it walk on the spot, or stand. */
  setWalk(on: boolean) {
    this.walk = on;
    this.alone = 0;
  }
  private walk = false;

  /** What he is doing by himself: a kick, showing his muscles, picking the machine up. */
  private act: Act | null = null;
  /** How long he has only stood there (s), and how many moves he has shown. */
  private idle = 0;
  private shows = 0;
  private taken: ((at: { x: number; y: number }) => void) | null = null;

  /** He looks at his hand and picks the machine up; where on the canvas it is then (pixels). */
  pickUp(): Promise<{ x: number; y: number }> {
    if (this.still || !this.robot?.take)
      return Promise.resolve({ x: this.size.w / 2, y: this.size.h / 2 });
    this.act = { kind: 'take', at: 0 };
    return new Promise((done) => {
      this.taken = done;
    });
  }

  /** The next moment of what he does, and now and then something new when you look at all of him. */
  private perform(step: number) {
    const free =
      !!this.robot?.take && !this.still && !this.walk && this.focus === 'whole' && !this.waiting;
    if (this.act) {
      this.act.at += step;
      const { kind, at } = this.act;
      if (kind === 'take' && this.robot?.take) {
        const machine = this.robot.take(this.taken !== null && at > TAKEN.from);
        if (this.taken && at > TAKEN.shown) {
          const p = machine.getWorldPosition(new THREE.Vector3()).project(this.camera);
          this.taken({ x: ((p.x + 1) / 2) * this.size.w, y: ((1 - p.y) / 2) * this.size.h });
          this.taken = null;
        }
      } else if (!free) this.act = null;
      if (this.act && at > LONG[kind]) this.act = null;
      this.idle = 0;
      return;
    }
    this.idle = free && !this.held ? this.idle + step : 0;
    if (this.idle <= 5) return;
    this.act = { kind: nextMove(this.shows++), at: 0 };
    // He turns to you for it; with your ship over him you may be looking at its back.
    if (this.moored) return;
    this.toward = FACING + Math.round((this.turn - FACING) / TAU) * TAU;
  }
  /** Which way it faced a frame ago. */
  private turned = FACING;

  /** Turns it by keys, or moves the eye up: a step at a time. */
  nudge(by: number, up = 0) {
    this.toward = null;
    this.level = false;
    this.turn += by;
    this.lift += up;
    this.alone = 0;
  }
  /** Closer above 1, farther below it. */
  zoomBy(k: number) {
    this.zoom = THREE.MathUtils.clamp(this.zoom * k, 0.7, 2.6);
    this.alone = 0;
  }

  frame(dt: number) {
    const step = Math.min(dt, 0.1);
    this.t += step;
    this.alone += step;
    if (!this.held) {
      this.turn += this.speed * step;
      this.speed *= Math.exp(-TURN.slow * step);
      if (this.toward !== null) {
        this.turn += (this.toward - this.turn) * (1 - Math.exp(-5 * step));
        if (Math.abs(this.toward - this.turn) < 0.01) this.toward = null;
      } else if (this.alone > TURN.rest && !this.still && !this.act && this.focus === 'whole')
        this.turn += TURN.idle * step * Math.min(1, (this.alone - TURN.rest) / 2);
    } else if (this.alone > 0.08) this.speed = 0;
    const pair = this.moored && this.focus === 'whole';
    const to = { ...(pair ? PAIR : this.viewOf(this.focus)) };
    // Longer legs: the eye goes up with the head, or farther off to see all of it.
    const rise = this.robot?.rise ?? 0;
    const all = this.focus === 'whole' || this.focus === 'behind';
    to.y += all ? rise / 2 : rise;
    if (all) to.high += rise;
    const k = 1 - Math.exp(-5 * step);
    for (const key of ['y', 'high', 'wide'] as const)
      this.view[key] += (to[key] - this.view[key]) * k;
    if (this.level) this.lift *= 1 - k;
    this.frameCamera();
    // Zero is toward the camera.
    this.pivot.rotation.y = Math.atan2(-AWAY.x, -AWAY.z) + this.turn;
    if (this.waiting && --this.wait <= 0) this.build();
    const still = this.still && !this.walk;
    this.perform(step);
    this.robot?.update(still ? 0 : this.t, {
      walk: this.walk,
      spin: this.turn - this.turned,
      act: this.act,
    });
    this.turned = this.turn;
    this.moored?.update(this.still ? 0 : this.t, this.turn);
    if (this.place) this.worlds[this.place]?.update(this.still ? 0 : this.t);
    const ratio = budgetFrame(this.budget, dt);
    if (ratio) {
      this.renderer.setPixelRatio(ratio);
      this.renderer.setSize(this.size.w, this.size.h, false);
    }
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    dropPictures(this.renderer, this.scene);
    cancelAnimationFrame(this.raf);
    setMood(null);
    this.asked = 'gone';
    this.robot?.dispose();
    this.moored?.dispose();
    this.moored = null;
    this.sun.shadow.dispose();
    this.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh || o instanceof THREE.Points)) return;
      o.geometry.dispose();
      for (const m of [o.material].flat()) m.dispose();
    });
    this.env.dispose();
    letGo(this.renderer);
  }
}
