/**
 * The place where you build your robot (docs/specs/drive-robot-builder.md): it stands on a small round
 * turntable, half sunk in the sand of Mars, with a ringed planet rising behind the dunes; or on a deck
 * in orbit. A drag turns the robot, not the world, so the picture behind stays as it was composed.
 */

import * as THREE from 'three';
import { domeSky } from '@/components/space/dome-sky';
import { letGo } from '@/components/space/let-go';
import { AIR, AIR_GLSL, inAir, marsSkyDome, setMood, stepAir } from '@/components/space/mars-air';
import { SAND, SAND_GLSL } from '@/components/space/mars-dunes';
import { mesas } from '@/components/space/mars-land';
import { MARS_SUNLIGHT } from '@/components/space/mars-props';
import { paintPlanet, planet, turnPlanet } from '@/components/space/planet';
import { spaceEnv } from '@/components/space/props';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import type { RobotBuild } from '@/lib/art/robot-build';
import { MARS_GROUND } from '@/lib/art/space';
import {
  budgetFrame,
  type FrameBudget,
  isPhone,
  newBudget,
  RATIO_STEPS,
  startStep,
} from '@/lib/art/space-quality';
import { type BuiltRobot, buildRobot } from './body';

type Place = RobotBuild['place'];
/** What the camera looks at: all of it, or the part you are choosing. */
export type Focus = 'whole' | 'head' | 'chest' | 'back';

/** How high the middle of the picture is, and how much of the robot fits above and below it (m). */
const VIEW: Record<Focus, { y: number; high: number; wide: number }> = {
  whole: { y: 1.0, high: 2.34, wide: 1.3 },
  head: { y: 1.66, high: 0.86, wide: 0.72 },
  chest: { y: 1.3, high: 1.3, wide: 1.0 },
  back: { y: 1.32, high: 1.4, wide: 1.1 },
};
/** The way the camera looks: at the planet, with the sun over its left shoulder. */
const AWAY = new THREE.Vector3(0.2, 0, 1).normalize();
/** How you first see the robot: turned a little out of the light (radians). */
const FACING = 0.42;
const FOV = 26;
/** The planet over the dunes, seen from the robot: how far round from AWAY, and how high. */
const RISE = { round: -0.03, up: 0.165, size: 1.0 };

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

/** A ringed planet seen through the dust of Mars: gone at its foot, clear at its crown. */
function risingPlanet(renderer: THREE.WebGLRenderer): THREE.Group {
  const g = planet('saturn', RISE.size);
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
    // Drawn with the solid things, so that the robot goes over the see-through rings.
    if (m.transparent) {
      m.transparent = false;
      m.blending = THREE.CustomBlending;
      m.blendSrc = THREE.SrcAlphaFactor;
      m.blendDst = THREE.OneMinusSrcAlphaFactor;
    }
    // Over the sky, under everything that stands on Mars.
    o.renderOrder = o.name === 'rings' ? -8 : -9;
  });
  paintPlanet(g, renderer);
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
  background: THREE.Color;
  update(t: number): void;
}

/** What each place does to the light: how strong the sun is, the sky's own light, and reflections. */
const LIGHT: Record<Place, { sun: number; hue: string; fill: number; env: number; show: number }> =
  {
    day: { sun: 1, hue: MARS_SUNLIGHT.sun, fill: 1.5, env: 0.8, show: 1.08 },
    evening: { sun: 0.62, hue: '#ff8f4a', fill: 0.85, env: 0.62, show: 1.12 },
    orbit: { sun: 0.9, hue: '#ffd9ad', fill: 0.6, env: 0.8, show: 1.05 },
  };

export class BuilderScene {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 9000);
  /** Which way the robot faces (radians). */
  turn = FACING;
  focus: Focus = 'whole';
  /** Told when a new robot has begun to be built, and when it stands there. */
  onBusy: (busy: boolean) => void = () => {};
  robot: BuiltRobot | null = null;
  place: Place | null = null;
  private worlds: Partial<Record<Place, World>> = {};
  private pivot = new THREE.Group();
  private env: THREE.Texture;
  private phone: boolean;
  private budget: FrameBudget;
  private sun: THREE.DirectionalLight;
  private sky: THREE.HemisphereLight;
  /** A soft light from where you stand, so the side you see is never black. */
  private yours = new THREE.DirectionalLight('#ffd9b0', 0.9);
  private speed = 0;
  private held = false;
  /** Seconds since it was last touched: left alone, it turns slowly by itself. */
  private alone = 0;
  private zoom = 1;
  private view = { ...VIEW.whole };
  private size = { w: 1, h: 1, right: 0, bottom: 0, top: 0 };
  private waiting: RobotBuild | null = null;
  private wait = 0;
  private shown = '';
  private still: boolean;
  private t = 0;
  private last = 0;
  private raf = 0;

  constructor(canvas: HTMLCanvasElement, first: RobotBuild, autoplay = true) {
    this.phone = isPhone(window.matchMedia?.('(pointer: coarse)').matches ?? false);
    this.still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const r = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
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
    this.sun.position
      .copy(this.sun.target.position)
      .addScaledVector(new THREE.Vector3(...MARS_LIGHT), 12);
    this.sun.castShadow = true;
    const cam = this.sun.shadow.camera;
    [cam.left, cam.right, cam.top, cam.bottom] = [-2.4, 2.4, 2, -2];
    [cam.near, cam.far] = [2, 30];
    this.sun.shadow.mapSize.setScalar(this.phone ? 1024 : 2048);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.012;
    this.yours.target = this.sun.target;
    const table = turntable();
    table.position.y = MARS_GROUND;
    this.scene.add(this.sky, this.sun, this.sun.target, this.yours, this.pivot, table);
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
  setRobot(b: RobotBuild) {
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

  private build() {
    const b = this.waiting;
    if (!b) return;
    this.waiting = null;
    const next = buildRobot(b, this.env, !this.phone);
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
      const floor = deck();
      floor.position.y = MARS_GROUND;
      group.add(sky.group, floor);
      made = {
        group,
        background: new THREE.Color('#050304'),
        update: (t) => sky.update(t, this.camera),
      };
    } else {
      const dome = marsSkyDome();
      dome.renderOrder = -10;
      const land = sand();
      land.position.y = MARS_GROUND;
      const rider = new THREE.Group();
      const ringed = risingPlanet(this.renderer);
      rider.add(ringed);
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
          turnPlanet(ringed, t);
        },
      };
      this.worlds.day = made;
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
    cam.position.copy(look).addScaledVector(AWAY, -back);
    // From a little low, so it stands tall against the sky.
    cam.position.y -= Math.min(0.09 * back, this.view.y - 0.3);
    cam.lookAt(look);
    cam.aspect = w / h;
    cam.setViewOffset(w, h, right / 2, (bottom - top) / 2, w, h);
    cam.updateProjectionMatrix();
    this.yours.position.copy(cam.position).add(new THREE.Vector3(-1.5, 2.5, 0));
  }

  /** Looks closer at a part; the back is shown from behind. */
  setFocus(focus: Focus) {
    if (focus === this.focus) return;
    const wasBack = this.focus === 'back';
    this.focus = focus;
    this.zoom = 1;
    this.alone = 0;
    if (focus === 'back') this.toward = FACING + Math.PI * 0.86;
    else if (wasBack) this.toward = FACING;
    if (this.toward !== null)
      // The short way round.
      this.toward += Math.round((this.turn - this.toward) / TAU) * TAU;
  }
  /** Where it is turning to by itself, until you take hold of it. */
  private toward: number | null = null;

  hold() {
    this.held = true;
    this.toward = null;
    this.speed = 0;
    this.alone = 0;
  }
  drag(dx: number, dt = 1 / 60) {
    this.turn += dx * TURN.drag;
    this.alone = 0;
    // What it keeps when you let go.
    const now = (dx * TURN.drag) / Math.max(dt, 1 / 120);
    this.speed += (THREE.MathUtils.clamp(now, -9, 9) - this.speed) * 0.4;
  }
  release() {
    this.held = false;
  }
  /** Turns it by keys: a step at a time. */
  nudge(by: number) {
    this.toward = null;
    this.turn += by;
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
      } else if (this.alone > TURN.rest && !this.still && this.focus === 'whole')
        this.turn += TURN.idle * step * Math.min(1, (this.alone - TURN.rest) / 2);
    } else if (this.alone > 0.08) this.speed = 0;
    const to = VIEW[this.focus];
    const k = 1 - Math.exp(-5 * step);
    for (const key of ['y', 'high', 'wide'] as const)
      this.view[key] += (to[key] - this.view[key]) * k;
    this.frameCamera();
    // Zero is toward the camera.
    this.pivot.rotation.y = Math.atan2(-AWAY.x, -AWAY.z) + this.turn;
    if (this.waiting && --this.wait <= 0) this.build();
    this.robot?.update(this.still ? 0 : this.t);
    if (this.place) this.worlds[this.place]?.update(this.still ? 0 : this.t);
    const ratio = budgetFrame(this.budget, dt);
    if (ratio) {
      this.renderer.setPixelRatio(ratio);
      this.renderer.setSize(this.size.w, this.size.h, false);
    }
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    setMood(null);
    this.robot?.dispose();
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
