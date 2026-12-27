/**
 * The Arena's 3D room (docs/specs/drive-arena.md): a sand ring walled in stone and lit by four
 * braziers, the fighters (robots from components/drive/robots.ts, goblins and lizardmen from
 * components/drive/creatures.ts), health bars, sparks, and the camera. The rules live in
 * lib/art/melee.ts; this file only draws them and turns keys into moves.
 *
 * Hits are made to feel heavy: the fight freezes for a few frames on impact (hit-stop), the camera
 * shakes, sparks fly, and the one hit flinches back.
 */

import * as THREE from 'three';
import { dressForLevel, gladiatorHelm } from '@/components/arena/armour';
import {
  ARC,
  Bubble,
  ComicPops,
  comicFor,
  shotMesh,
  showRing,
  Tunnels,
  warningRing,
} from '@/components/arena/delta-fx';
import { Fire } from '@/components/arena/fire';
import { CodeRain, Crowd, plaque, Storm } from '@/components/arena/life';
import { buildCactus, type CactusView } from '@/components/drive/cactus';
import { buildCrab } from '@/components/drive/crab';
import { buildCreature, type CreatureView } from '@/components/drive/creatures';
import { buildDelta } from '@/components/drive/delta';
import type { DeltaView } from '@/components/drive/delta-rig';
import { buildRobot, type RobotView } from '@/components/drive/robots';
import { dropPictures, letGo } from '@/components/space/let-go';
import {
  type ArenaEntry,
  DEFAULT_OPPONENTS,
  ENEMY_SIDE,
  enemyAt,
  HELPER,
  lineupRoster,
  type Opponents,
  PLAYER_ID,
  playerEntry,
  TEAM_COLOURS,
  WAVE_HEAL,
  watchRoster,
  waveRoster,
  weakHelper,
} from '@/lib/art/arena';
import { cactusById } from '@/lib/art/cacti';
import { creatureById, SPIN_CUT, strikePose } from '@/lib/art/creatures';
import { type DeltaId, deltaById, type LineWhen, lineFor } from '@/lib/art/delta';
import type { Level } from '@/lib/art/levels';
import { levelOf } from '@/lib/art/levels';
import {
  ARENA_RADIUS,
  alive,
  BOLT,
  BOLTS,
  type Bolt,
  DODGE,
  type DodgeKind,
  enraged,
  type FightEvent,
  type Fighter,
  HOP,
  type Input,
  isFinisher,
  MOVES,
  type Move,
  makeBolt,
  makeFighter,
  NO_INPUT,
  sidesStanding,
  step,
  stepBolts,
  strikeAmount,
  type Team,
  timing,
} from '@/lib/art/melee';
import { robotById } from '@/lib/art/robots';
import { standing } from '@/lib/art/stand-still';
import { applyUpgrade, offerUpgrades, type UpgradeId } from '@/lib/art/upgrades';

export interface ArenaStatus {
  you: { hp: number; maxHp: number; kills: number } | null;
  /** Fighters left standing per team. */
  left: Partial<Record<Team, number>>;
  /** The highest level still standing per team. */
  strongest: Partial<Record<Team, Level>>;
  /** Your counter window is open (after a perfect block or dodge). */
  counter: boolean;
  /** Watch: the last team standing. */
  winner: Team | null;
  /** Fight: the wave you are on (from 1), and whether the next one is on its way. */
  wave: number | null;
  waveComing: boolean;
  /** Someone is still walking in through a gate. */
  arriving: boolean;
  /** The boss in the ring (a Delta Hero), for the big bar at the top. */
  boss: { title: string; hp: number; maxHp: number; rage: boolean } | null;
  /** Your lineup is beaten: the title of the last one down. */
  bossBeaten: string | null;
  /** Rusty's red crest: just earned ('new', until the next fight comes in), or worn. */
  crest?: 'new' | 'on' | null;
  /** Your lineup of Delta Heroes, fought one by one: which one you are on (from 1). */
  lineup: { at: number; ids: DeltaId[] } | null;
  /** Upgrade cards waiting for your pick, and the upgrades you have. */
  offer: UpgradeId[] | null;
  upgrades: UpgradeId[];
  /** A sandstorm is blowing; the Matrix is on; you are soaked (ink or beer). */
  storm: boolean;
  matrix: boolean;
  soaked: boolean;
}

/**
 * Turns a model to polished gold (Ahmed's royal guards), leaving glowing parts (eyes) alone. Each
 * mesh gets its own material so other robots keep theirs.
 */
export function gild(group: THREE.Object3D) {
  group.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const mat = m.material as THREE.MeshStandardMaterial;
    if (!mat?.isMeshStandardMaterial) return;
    // Glowing parts (eyes, lamps) keep their own colour.
    if (mat.emissiveIntensity > 0.05 && mat.emissive.getHex() !== 0) return;
    const gold = mat.clone();
    gold.color.set('#e2b04a');
    gold.map = null;
    gold.metalness = 1;
    gold.roughness = 0.28;
    m.material = gold;
  });
}

/** Stéphane's electric blue. */
const ELECTRIC = '#8fd8ff';

/** Seconds between clearing a wave and the next one coming in. */
export const WAVE_GAP = 2.5;
/** Fights won in a row (waves or lineup opponents) that earn Rusty his red crest. */
export const CREST_WINS = 2;

/**
 * The six gates round the wall, by angle: yours nearest the camera, the enemies' five all round:
 * the far side, the far flanks and the near flanks (behind your sides).
 */
export const YOUR_GATE = Math.PI / 2;
export const ENEMY_GATES = [
  -Math.PI / 2,
  -Math.PI / 6,
  (-5 * Math.PI) / 6,
  Math.PI / 6,
  (5 * Math.PI) / 6,
];
/** Your corridor's length, metres, and where you start in it. */
const CORRIDOR = 10;
/** Half the width of a gate's opening, metres. */
const GATE_HALF = 1.4;
/** Walking pace through a gate, metres a second, and the wait between enemies in the file. */
const MARCH = 3.6;
const FILE_GAP = 0.5;
/** Where you stand once you are in. */
export const YOUR_SPOT = { x: 0, z: 5 };

/**
 * Which enemy gates wave n comes through: one for the first three waves (the far gate for wave 1),
 * then two, from wave 8 three, in a changing order. A boss walks in through the far gate, his
 * helpers through the far flanks.
 */
export function gatesForWave(n: number, boss = false): number[] {
  if (boss) return [ENEMY_GATES[0], ENEMY_GATES[1], ENEMY_GATES[2]];
  if (n <= 1) return [ENEMY_GATES[0]];
  const count = n >= 8 ? 3 : n >= 4 ? 2 : 1;
  const start = (n * 2 + Math.floor(n / 3)) % ENEMY_GATES.length;
  return Array.from({ length: count }, (_, i) => ENEMY_GATES[(start + i * 2) % ENEMY_GATES.length]);
}

/** A sandstorm blows on every third wave that is not a boss wave. */
export const stormWave = (n: number, boss: boolean) => !boss && n % 3 === 0;

/** A walk in through a gate: from outside the wall to a spot inside, after a wait. */
interface Entrance {
  gate: number;
  fx: number;
  fz: number;
  tx: number;
  tz: number;
  delay: number;
}

interface Gate {
  angle: number;
  bars: THREE.Group;
  /** 0 shut, 1 fully raised. */
  open: number;
}

interface Body {
  f: Fighter;
  entry: ArenaEntry;
  view: RobotView | CreatureView | CactusView | DeltaView;
  root: THREE.Group;
  bar: THREE.Group;
  fill: THREE.Mesh;
  /** Seconds since falling, for the fall. */
  down: number;
  flinch: number;
  /** The spine's resting lean, so a flinch adds to it. */
  lean: number;
  /** Walking in through a gate; not fighting yet. */
  enter: Entrance | null;
  /** Last frame's state, to catch a roll or a fall as it starts; a fall's dust kicked once. */
  prevState: string;
  dusted: boolean;
  /** Cactus boxers: whether the next punch is the left (lead) hand. */
  lead: boolean;
  /** The weapon's cutting part, for the swing trail; none for fists. */
  edge: { base: THREE.Object3D; tip: THREE.Object3D; trail: Trail } | null;
  /** Your shield, its resting turn on the forearm, and how far it is raised (0..1). */
  shield: { mesh: THREE.Object3D; rest: THREE.Quaternion } | null;
  guardUp: number;
  /** Where the last sand mark was pressed; which foot is next (±1); rolls on a wheel. */
  stepFrom: { x: number; z: number } | null;
  foot: number;
  wheel: boolean;
  /** The mage's burning staff orb, if any; the glow that shows an enemy's wind-up. */
  orb: THREE.Object3D | null;
  tell: THREE.Sprite | null;
  /** Delta Heroes: the warning ring for all-round moves, the speech bubble, lines said so far. */
  ring: THREE.Mesh | null;
  bubble: Bubble | null;
  lines: number;
  /** When he last spoke (scene time), so blows and hurts don't drown the screen in bubbles. */
  saidAt: number;
  prevRearing: boolean;
  /** Rusty's arm, eased from cut to cut so chained attacks flow. */
  arm: { sh: number; el: number; wr: number; tw: number } | null;
}

/** Which keys do what. */
const KEYS = {
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  slash: ['KeyJ'],
  heavy: ['KeyK'],
  block: ['KeyL', 'ShiftLeft', 'ShiftRight'],
  dodge: ['Space'],
  rollLeft: ['KeyQ'],
  rollRight: ['KeyE'],
  hopBack: ['KeyC'],
  cards: ['Digit1', 'Digit2', 'Digit3'],
};

/** Touch and on-screen buttons feed the same controls. */
export interface PadState {
  mx: number;
  mz: number;
  block: boolean;
}

export function warmEnv(renderer: THREE.WebGLRenderer) {
  const s = new THREE.Scene();
  const geo = new THREE.SphereGeometry(10, 32, 16);
  const cols: number[] = [];
  const p = geo.attributes.position;
  const top = new THREE.Color('#a87a48');
  const mid = new THREE.Color('#4a2a14');
  const bot = new THREE.Color('#120804');
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / 10;
    const c = y > 0 ? mid.clone().lerp(top, y) : mid.clone().lerp(bot, -y);
    cols.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  s.add(
    new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })),
  );
  for (const [c, x, y, z, k] of [
    ['#fff0d0', 4, 6, 5, 4],
    ['#ff9a4a', -6, 2, -3, 1.6],
    ['#ffc070', -3, 5, 6, 2],
  ] as const) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(5, 3),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(c).multiplyScalar(k),
        side: THREE.DoubleSide,
      }),
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    s.add(m);
  }
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(s, 0.02).texture;
  pm.dispose();
  return tex;
}

/** A plain straight sword for the robots, blade along +z from the grip. */
function sword(len: number, env: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({
    color: '#d8dce0',
    metalness: 1,
    roughness: 0.2,
    envMap: env,
  });
  const brass = new THREE.MeshStandardMaterial({
    color: '#b07a34',
    metalness: 1,
    roughness: 0.35,
    envMap: env,
  });
  const grip = new THREE.MeshStandardMaterial({ color: '#3a2214', roughness: 0.8 });
  const shape = new THREE.Shape();
  const w = len * 0.045;
  shape.moveTo(-w, 0);
  shape.lineTo(-w, len * 0.85);
  shape.lineTo(0, len);
  shape.lineTo(w, len * 0.85);
  shape.lineTo(w, 0);
  const blade = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, {
      depth: w * 0.25,
      bevelEnabled: true,
      bevelSize: w * 0.3,
      bevelThickness: w * 0.2,
      bevelSegments: 1,
    }),
    steel,
  );
  blade.rotation.x = Math.PI / 2;
  blade.position.set(0, 0.002, len * 0.12);
  // Lay the flat of the blade vertical so it reads from the side.
  const bladeHolder = new THREE.Group();
  bladeHolder.add(blade);
  bladeHolder.rotation.z = Math.PI / 2;
  g.add(bladeHolder);
  const guard = new THREE.Mesh(new THREE.BoxGeometry(len * 0.32, len * 0.04, len * 0.05), brass);
  guard.position.z = len * 0.12;
  guard.rotation.z = Math.PI / 2;
  g.add(guard);
  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(len * 0.025, len * 0.025, len * 0.2, 8),
    grip,
  );
  handle.rotation.x = Math.PI / 2;
  g.add(handle);
  const pommel = new THREE.Mesh(new THREE.SphereGeometry(len * 0.04, 10, 8), brass);
  pommel.position.z = -len * 0.1;
  g.add(pommel);
  g.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = true;
  });
  // Where the swing trail runs: from a third of the way up the blade to its point.
  const tip = new THREE.Object3D();
  tip.name = 'tip';
  tip.position.z = len * 1.1;
  const base = new THREE.Object3D();
  base.name = 'tipBase';
  base.position.z = len * 0.45;
  g.add(tip, base);
  return g;
}

/**
 * Your round shield: a domed steel face with a brass rim, a painted ring and a boss. Faces +z;
 * strapped to the forearm it hangs facing out at your side and turns to the front on a block.
 */
function roundShield(env: THREE.Texture, paint: string): THREE.Group {
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({
    color: '#c9ccd0',
    metalness: 0.9,
    roughness: 0.32,
    envMap: env,
  });
  const brass = new THREE.MeshStandardMaterial({
    color: '#b8843c',
    metalness: 1,
    roughness: 0.3,
    envMap: env,
  });
  const paintMat = new THREE.MeshStandardMaterial({
    color: paint,
    roughness: 0.55,
    metalness: 0.2,
  });
  const back = new THREE.MeshStandardMaterial({ color: '#4a2c18', roughness: 0.85 });
  const R = 0.44;
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 14; i++) {
    const k = i / 14;
    pts.push(new THREE.Vector2(k * R, Math.cos(k * Math.PI * 0.5) * 0.06));
  }
  const face = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), steel);
  face.rotation.x = Math.PI / 2;
  g.add(face);
  const rear = new THREE.Mesh(new THREE.CircleGeometry(R, 40), back);
  rear.rotation.y = Math.PI;
  g.add(rear);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.03, 8, 48), brass);
  g.add(rim);
  const ring = new THREE.Mesh(new THREE.RingGeometry(R * 0.5, R * 0.68, 40), paintMat);
  ring.position.z = Math.cos(0.59 * Math.PI * 0.5) * 0.06 + 0.004;
  g.add(ring);
  const boss = new THREE.Mesh(new THREE.SphereGeometry(0.09, 20, 12), brass);
  boss.scale.z = 0.7;
  boss.position.z = 0.06;
  g.add(boss);
  g.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = true;
  });
  return g;
}

/** The hand of a robot's arm: the elbow's lowest child. */
function robotHand(elbow: THREE.Group): THREE.Object3D {
  return elbow.children.reduce(
    (low, c) => (c.position.y < low.position.y ? c : low),
    elbow.children[0],
  );
}

function healthBar(colour: string, level: Level = 1) {
  const bar = new THREE.Group();
  // One gold diamond per level above 1, sitting on the bar's left end.
  for (let i = 0; i < level - 1; i++) {
    const pip = new THREE.Mesh(
      new THREE.PlaneGeometry(0.075, 0.075),
      new THREE.MeshBasicMaterial({ color: '#ffd27a', depthTest: false, toneMapped: false }),
    );
    pip.name = 'levelPip';
    pip.rotation.z = Math.PI / 4;
    pip.position.set(-0.4 + i * 0.1, 0.09, 0.002);
    pip.renderOrder = 12;
    bar.add(pip);
  }
  const back = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 0.09),
    new THREE.MeshBasicMaterial({
      color: '#1a0e08',
      transparent: true,
      opacity: 0.75,
      depthTest: false,
    }),
  );
  const fill = new THREE.Mesh(
    new THREE.PlaneGeometry(0.86, 0.06),
    new THREE.MeshBasicMaterial({
      color: colour,
      transparent: true,
      depthTest: false,
      toneMapped: false,
    }),
  );
  fill.position.z = 0.001;
  back.renderOrder = 10;
  fill.renderOrder = 11;
  bar.add(back, fill);
  return { bar, fill };
}

const canDraw = () =>
  typeof document !== 'undefined' &&
  !(typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent));

/**
 * Arena sand, drawn once on a canvas and tiled: warm grains in two tones, soft wind ripples and a
 * scatter of darker and paler specks. The same picture is the bump map, so the ripples catch the
 * low light. Null where there is no canvas (tests).
 */
export function sandTexture(size = 512): THREE.CanvasTexture | null {
  if (!canDraw()) return null;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  if (!g) return null;
  const img = g.createImageData(size, size);
  // Cheap tileable value noise.
  const cell = (x: number, y: number, n: number) => {
    const h = Math.sin((((x % n) + n) % n) * 127.1 + (((y % n) + n) % n) * 311.7) * 43758.5453;
    return h - Math.floor(h);
  };
  const smooth = (x: number, y: number, n: number) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const fx = x - xi;
    const fy = y - yi;
    const u = fx * fx * (3 - 2 * fx);
    const v = fy * fy * (3 - 2 * fy);
    const a = cell(xi, yi, n);
    const b = cell(xi + 1, yi, n);
    const cc = cell(xi, yi + 1, n);
    const d = cell(xi + 1, yi + 1, n);
    return a + (b - a) * u + (cc - a) * v + (a - b - cc + d) * u * v;
  };
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      let n = 0;
      let amp = 0.5;
      for (let o = 0; o < 4; o++) {
        const f = 4 << o;
        n += smooth((x / size) * f, (y / size) * f, f) * amp;
        amp *= 0.5;
      }
      // Wind ripples: wavy bands, broken up by the noise.
      const ripple = 0.5 + 0.5 * Math.sin((y / size) * Math.PI * 2 * 22 + n * 9);
      const grain = Math.random();
      let k = 0.78 + n * 0.28 + ripple * 0.08 + (grain - 0.5) * 0.12;
      if (grain > 0.985) k *= 0.7;
      if (grain < 0.012) k *= 1.18;
      const i = (y * size + x) * 4;
      img.data[i] = Math.min(255, 214 * k);
      img.data[i + 1] = Math.min(255, 168 * k);
      img.data[i + 2] = Math.min(255, 112 * k);
      img.data[i + 3] = 255;
    }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(7, 7);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/**
 * Marks in the sand (asked 2026-12-17: "sand keeps a trail of footsteps"): feet leave prints,
 * left and right in turn; a wheel leaves a track; a roll leaves a wide scuff. Each mark slowly
 * fades and the sand smooths over. One instanced mesh, a ring buffer of the newest marks.
 */
export class Prints {
  static readonly LIFE = 9;
  readonly mesh: THREE.InstancedMesh;
  private age: Float32Array;
  private fade: THREE.InstancedBufferAttribute;
  private kind: THREE.InstancedBufferAttribute;
  private next = 0;
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private flat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
  constructor(private n = 480) {
    const geo = new THREE.PlaneGeometry(1, 1);
    this.age = new Float32Array(n).fill(Prints.LIFE);
    this.fade = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
    this.kind = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
    geo.setAttribute('aFade', this.fade);
    geo.setAttribute('aKind', this.kind);
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      vertexShader: `
        attribute float aFade;
        attribute float aKind;
        varying vec2 vUv;
        varying float vFade;
        varying float vKind;
        void main() {
          vUv = uv - 0.5;
          vFade = aFade;
          vKind = aKind;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        varying vec2 vUv;
        varying float vFade;
        varying float vKind;
        void main() {
          float a;
          if (vKind < 0.5) {
            // A foot: a broad ball and toes in front, a smaller heel behind.
            float ball = length((vUv - vec2(0.0, 0.16)) / vec2(0.36, 0.3));
            float heel = length((vUv - vec2(0.0, -0.26)) / vec2(0.26, 0.2));
            a = max(1.0 - smoothstep(0.7, 1.0, ball), 1.0 - smoothstep(0.7, 1.0, heel));
          } else {
            // A wheel track or a scuff: a soft-edged strip, deeper down the middle.
            float x = abs(vUv.x) * 2.0;
            float y = abs(vUv.y) * 2.0;
            a = (1.0 - smoothstep(0.55, 1.0, x)) * (1.0 - smoothstep(0.7, 1.0, y));
            a *= 0.75 + 0.25 * (1.0 - x);
          }
          gl_FragColor = vec4(0.32, 0.19, 0.08, a * 0.42 * vFade);
        }`,
    });
    this.mesh = new THREE.InstancedMesh(geo, mat, n);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
    const hide = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < n; i++) this.mesh.setMatrixAt(i, hide);
  }
  /** Presses one mark: kind 0 a foot, 1 a wheel track or scuff; w × l metres, turned to yaw. */
  press(x: number, z: number, yaw: number, w: number, l: number, kind: 0 | 1) {
    const i = this.next;
    this.next = (this.next + 1) % this.n;
    this.q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw).multiply(this.flat);
    this.m.compose(new THREE.Vector3(x, 0.012, z), this.q, new THREE.Vector3(w, l, 1));
    this.mesh.setMatrixAt(i, this.m);
    this.age[i] = 0;
    this.kind.setX(i, kind);
    this.fade.setX(i, 1);
    this.mesh.instanceMatrix.needsUpdate = true;
    this.kind.needsUpdate = true;
  }
  update(dt: number) {
    for (let i = 0; i < this.n; i++) {
      if (this.age[i] >= Prints.LIFE) continue;
      this.age[i] += dt;
      const k = this.age[i] / Prints.LIFE;
      this.fade.setX(i, k >= 1 ? 0 : 1 - k * k);
    }
    this.fade.needsUpdate = true;
  }
  /** Marks still showing, for tests. */
  get showing() {
    let c = 0;
    for (let i = 0; i < this.n; i++) if (this.age[i] < Prints.LIFE) c++;
    return c;
  }
}

/**
 * Sand dust: soft puffs kicked up by rolls, hops, hits, falls and footsteps. Each puff swells,
 * drifts up and fades out.
 */
class Dust {
  readonly points: THREE.Points;
  private pos: Float32Array;
  private vel: Float32Array;
  private life: Float32Array;
  private max: Float32Array;
  private next = 0;
  constructor(
    private n = 320,
    colour = '#d8b07a',
  ) {
    this.pos = new Float32Array(n * 3);
    this.vel = new Float32Array(n * 3);
    this.life = new Float32Array(n);
    this.max = new Float32Array(n).fill(1);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    geo.setAttribute('life', new THREE.BufferAttribute(this.life, 1));
    this.points = new THREE.Points(
      geo,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { colour: { value: new THREE.Color(colour) } },
        vertexShader: `
          attribute float life;
          varying float vLife;
          void main() {
            vLife = life;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = (90.0 + (1.0 - life) * 160.0) / -mv.z;
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: `
          uniform vec3 colour;
          varying float vLife;
          void main() {
            float d = length(gl_PointCoord - 0.5) * 2.0;
            float a = smoothstep(1.0, 0.2, d) * vLife * 0.45;
            if (a <= 0.003) discard;
            gl_FragColor = vec4(colour, a);
          }`,
      }),
    );
    this.points.frustumCulled = false;
    for (let i = 0; i < n; i++) this.pos[i * 3 + 1] = -99;
  }
  /** count puffs round (x, z) at the ground, pushed out at up to `speed`. */
  kick(x: number, z: number, count: number, speed: number) {
    for (let k = 0; k < count; k++) {
      const i = this.next;
      this.next = (this.next + 1) % this.n;
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * 0.3;
      this.pos.set([x + Math.cos(a) * r, 0.1 + Math.random() * 0.15, z + Math.sin(a) * r], i * 3);
      const sp = speed * (0.3 + Math.random() * 0.7);
      this.vel.set([Math.cos(a) * sp, 0.25 + Math.random() * 0.5, Math.sin(a) * sp], i * 3);
      this.max[i] = 0.7 + Math.random() * 0.6;
      this.life[i] = 1;
    }
  }
  update(dt: number) {
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] = Math.max(0, this.life[i] - dt / this.max[i]);
      const drag = Math.exp(-dt * 3);
      for (let k = 0; k < 3; k++) {
        this.vel[i * 3 + k] *= k === 1 ? 0.98 : drag;
        this.pos[i * 3 + k] += this.vel[i * 3 + k] * dt;
      }
      if (this.life[i] <= 0) this.pos[i * 3 + 1] = -99;
    }
    const geo = this.points.geometry;
    geo.attributes.position.needsUpdate = true;
    geo.attributes.life.needsUpdate = true;
  }
}

/** A burst of sparks that fly, fall and fade. */
class Sparks {
  readonly points: THREE.Points;
  private pos: Float32Array;
  private vel: Float32Array;
  private life: Float32Array;
  private next = 0;
  constructor(private n = 240) {
    this.pos = new Float32Array(n * 3);
    this.vel = new Float32Array(n * 3);
    this.life = new Float32Array(n);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.points = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        color: '#ffc070',
        size: 0.09,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.points.frustumCulled = false;
    for (let i = 0; i < n; i++) this.pos[i * 3 + 1] = -99;
  }
  burst(x: number, y: number, z: number, count: number, speed: number) {
    for (let k = 0; k < count; k++) {
      const i = this.next;
      this.next = (this.next + 1) % this.n;
      this.pos.set([x, y, z], i * 3);
      const a = Math.random() * Math.PI * 2;
      const up = Math.random() * 0.9 + 0.2;
      const s = speed * (0.4 + Math.random() * 0.8);
      this.vel.set([Math.cos(a) * s, up * s, Math.sin(a) * s], i * 3);
      this.life[i] = 0.35 + Math.random() * 0.3;
    }
  }
  update(dt: number) {
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt;
      this.vel[i * 3 + 1] -= 9 * dt;
      for (let k = 0; k < 3; k++) this.pos[i * 3 + k] += this.vel[i * 3 + k] * dt;
      if (this.life[i] <= 0) this.pos[i * 3 + 1] = -99;
    }
    this.points.geometry.attributes.position.needsUpdate = true;
  }
}

/**
 * The blade's path through a swing: a ribbon from a third of the way up the weapon to its point,
 * laid down each frame of the swing and fading fast, bright at the edge and clear at the hilt.
 */
class Trail {
  static readonly N = 16;
  static readonly LIFE = 0.16;
  readonly mesh: THREE.Mesh;
  private samples: { a: THREE.Vector3; b: THREE.Vector3; age: number }[] = [];
  private pos = new Float32Array(Trail.N * 2 * 3);
  private col = new Float32Array(Trail.N * 2 * 3);
  private colour: THREE.Color;
  constructor(colour: string) {
    this.colour = new THREE.Color(colour);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    const idx: number[] = [];
    for (let i = 0; i < Trail.N - 1; i++) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    geo.setIndex(idx);
    geo.setDrawRange(0, 0);
    this.mesh = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    );
    this.mesh.frustumCulled = false;
  }
  /** Ages the ribbon; while `on`, adds the blade's current edge from base to tip. */
  update(dt: number, on: boolean, base: THREE.Vector3, tip: THREE.Vector3) {
    for (const s of this.samples) s.age += dt;
    this.samples = this.samples.filter((s) => s.age < Trail.LIFE);
    if (on) this.samples.unshift({ a: base.clone(), b: tip.clone(), age: 0 });
    if (this.samples.length > Trail.N) this.samples.length = Trail.N;
    const n = this.samples.length;
    this.samples.forEach((s, i) => {
      const k = (1 - s.age / Trail.LIFE) * (1 - i / Trail.N);
      this.pos.set([s.a.x, s.a.y, s.a.z, s.b.x, s.b.y, s.b.z], i * 6);
      const c = this.colour;
      this.col.set([c.r * k * 0.1, c.g * k * 0.1, c.b * k * 0.1, c.r * k, c.g * k, c.b * k], i * 6);
    });
    const geo = this.mesh.geometry;
    geo.setDrawRange(0, n > 1 ? (n - 1) * 6 : 0);
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
  }
  /** How many edges are showing, for tests. */
  get length() {
    return this.samples.length;
  }
}

/** A flash of light where a blow lands: a bright disc that blooms and fades in a blink. */
class Flashes {
  readonly group = new THREE.Group();
  private items: { mesh: THREE.Mesh; age: number; size: number }[] = [];
  constructor(n = 8) {
    const tex = flashTexture();
    for (let i = 0; i < n; i++) {
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({
          map: tex,
          color: '#fff0c8',
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          depthTest: false,
          toneMapped: false,
        }),
      );
      mesh.visible = false;
      mesh.renderOrder = 5;
      this.group.add(mesh);
      this.items.push({ mesh, age: 9, size: 1 });
    }
  }
  pop(x: number, y: number, z: number, size: number, colour = '#fff0c8') {
    const it = this.items.reduce((old, i) => (i.age > old.age ? i : old));
    it.age = 0;
    it.size = size;
    (it.mesh.material as THREE.MeshBasicMaterial).color.set(colour);
    it.mesh.position.set(x, y, z);
    it.mesh.visible = true;
  }
  update(dt: number, camera: THREE.Camera) {
    for (const it of this.items) {
      if (!it.mesh.visible) continue;
      it.age += dt;
      const k = it.age / 0.14;
      if (k >= 1) {
        it.mesh.visible = false;
        continue;
      }
      it.mesh.scale.setScalar(it.size * (0.5 + 0.9 * k));
      (it.mesh.material as THREE.MeshBasicMaterial).opacity = 1 - k;
      it.mesh.quaternion.copy(camera.quaternion);
    }
  }
}

/** A soft round glow with a hard white core and a few rays, drawn once. */
function flashTexture(): THREE.Texture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  if (!g) return null;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.2, 'rgba(255,236,190,0.9)');
  grad.addColorStop(0.5, 'rgba(255,170,80,0.3)');
  grad.addColorStop(1, 'rgba(255,140,40,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  g.strokeStyle = 'rgba(255,240,200,0.8)';
  g.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    g.beginPath();
    g.moveTo(32 + Math.cos(a) * 6, 32 + Math.sin(a) * 6);
    g.lineTo(32 + Math.cos(a) * 30, 32 + Math.sin(a) * 30);
    g.stroke();
  }
  return new THREE.CanvasTexture(c);
}

/** The boss in the ring, for the bar at the top: the first Delta Hero fighting as a boss. */
function bossOf(bodies: Body[]): ArenaStatus['boss'] {
  const b = bodies.find((x) => x.f.boss && !x.enter);
  if (!b) return null;
  return { title: b.entry.name, hp: b.f.hp, maxHp: b.f.maxHp, rage: enraged(b.f) };
}

export class ArenaScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80);
  private env: THREE.Texture;
  private bodies: Body[] = [];
  private sparks = new Sparks();
  private flashes = new Flashes();
  private prints = new Prints();
  private fire = new Fire();
  /** Brazier fire: where each burns, and its light to flicker. */
  private braziers: { at: THREE.Vector3; light: THREE.PointLight }[] = [];
  /** Fire bolts in flight, each with its glowing core. */
  private bolts: Bolt[] = [];
  private boltCores = new Map<Bolt, THREE.Object3D>();
  private boltLight = new THREE.PointLight('#ff7a2a', 0, 6, 1.6);
  /** Seconds of slow motion left (a perfect block or dodge of yours). */
  private slowmo = 0;
  private counterShown = '';
  private dust = new Dust();
  /** Clouds: ink splashes, beer foam, stun potions. */
  private ink = new Dust(120, '#1c1024');
  private foam = new Dust(160, '#f2e6c8');
  private potion = new Dust(140, '#5ae0c0');
  private tunnels = new Tunnels();
  private crowd: Crowd | null = null;
  private storm = new Storm();
  private rain = new CodeRain();
  /** Fire jets either side of a gate: where, and seconds left. */
  private jets: { x: number; z: number; left: number }[] = [];
  private jetLight = new THREE.PointLight('#ff8a30', 0, 22, 1.4);
  /** Torches down your corridor. */
  private torches: THREE.Vector3[] = [];
  /** You have stepped out of your corridor (the fire jets have gone off). */
  private stepped = false;
  /** Who you fight; a boss fought on his own (Fight a boss now). */
  private opp: Opponents = DEFAULT_OPPONENTS;
  /** This fight's lineup of Delta Heroes, one per wave from wave 1; empty for the waves. */
  private lineup: DeltaId[] = [];
  private bossBeaten: string | null = null;
  /** Fights (waves, lineup opponents) won in a row this run; at CREST_WINS Rusty gets his crest. */
  private wins = 0;
  private crested = false;
  private crestNew = false;
  /** Guards called in on the current wave (a boss calls at most HELPER.most). */
  private guardsCalled = 0;
  /** Upgrades: the cards waiting, and the ones you have. */
  private offer: UpgradeId[] | null = null;
  private perks: UpgradeId[] = [];
  private keys = new Set<string>();
  private queued: { attack: Input['attack']; dodge: DodgeKind | null; move: Move | null } = {
    attack: null,
    dodge: null,
    move: null,
  };
  /** How long the queued attack has waited: kept a moment so a press mid-swing chains on. */
  private queuedAge = 0;
  /** Your health as last shown, so slow regeneration still updates the bar. */
  private shownHp = 0;
  private raf = 0;
  private last = 0;
  private time = 0;
  private hitStop = 0;
  /** The camera's punch in on your blows, 0..1, easing out. */
  private punch = 0;
  private pows = 0;
  private comics = new ComicPops();
  private shake = 0;
  private camAt = new THREE.Vector3();
  private watch = false;
  private gates: Gate[] = [];
  private wave = 0;
  /** Seconds since the last wave was cleared; 0 while one is being fought. */
  private waveTimer = 0;
  private disposed = false;
  pad: PadState = { mx: 0, mz: 0, block: false };
  onStatus: (s: ArenaStatus) => void = () => {};
  onEvent: (e: FightEvent) => void = () => {};

  constructor(
    private canvas: HTMLCanvasElement,
    opts: { watch?: boolean; autoplay?: boolean } = {},
  ) {
    const r = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
    r.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.05;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer = r;
    this.env = warmEnv(r);
    this.buildRoom();
    this.scene.add(
      this.sparks.points,
      this.comics.group,
      this.dust.points,
      this.ink.points,
      this.foam.points,
      this.potion.points,
      this.tunnels.group,
      this.storm.points,
      this.rain.points,
      this.flashes.group,
      this.prints.mesh,
      this.fire.group,
      this.boltLight,
      this.jetLight,
    );
    this.reset(opts.watch ?? false);
    this.resize();
    if (opts.autoplay !== false) this.start();
  }

  private buildRoom() {
    const s = this.scene;
    s.background = new THREE.Color('#1c0e07');
    s.fog = new THREE.Fog('#1c0e07', 18, 42);
    s.add(new THREE.HemisphereLight('#e0b880', '#2a140a', 0.7));
    const key = new THREE.DirectionalLight('#ffe6c4', 2.2);
    key.position.set(6, 14, 8);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    const c = key.shadow.camera;
    c.left = -15;
    c.right = 15;
    c.top = 15;
    c.bottom = -15;
    key.shadow.bias = -0.0006;
    s.add(key);
    const grains = sandTexture();
    const sand = new THREE.MeshStandardMaterial({
      color: grains ? '#ffffff' : '#c49a62',
      map: grains,
      bumpMap: grains,
      bumpScale: 0.6,
      roughness: 1,
      metalness: 0,
    });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(ARENA_RADIUS + 0.4, 72), sand);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    s.add(floor);
    // A worn circle marked in the sand.
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(4.6, 4.75, 72),
      new THREE.MeshStandardMaterial({ color: '#9a7448', roughness: 1 }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.005;
    s.add(ring);
    const outer = new THREE.Mesh(
      new THREE.CircleGeometry(60, 48),
      new THREE.MeshStandardMaterial({ color: '#2a170c', roughness: 1 }),
    );
    outer.rotation.x = -Math.PI / 2;
    outer.position.y = -0.02;
    s.add(outer);
    // The wall: rough stone blocks round the ring.
    const stone = new THREE.MeshStandardMaterial({
      color: '#5a4636',
      roughness: 0.9,
      envMap: this.env,
      envMapIntensity: 0.3,
    });
    const blocks = 48;
    const blockGeo = new THREE.BoxGeometry(1.75, 1.1, 0.7);
    const wall = new THREE.InstancedMesh(blockGeo, stone, blocks * 2);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    for (let row = 0; row < 2; row++)
      for (let i = 0; i < blocks; i++) {
        const a = ((i + row * 0.5) / blocks) * Math.PI * 2;
        const r = ARENA_RADIUS + 0.8;
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a + Math.PI / 2);
        const h = 0.55 + row * 1.1;
        const sc = 1 - row * 0.04 + ((i * 7) % 5) * 0.01;
        m.compose(
          new THREE.Vector3(Math.cos(a) * r, h, Math.sin(a) * r),
          q,
          new THREE.Vector3(sc, sc, sc),
        );
        // Leave a gap in the wall for each gate.
        const gap = [YOUR_GATE, ...ENEMY_GATES].some(
          (g) => Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))) < (GATE_HALF + 0.6) / r,
        );
        if (gap) m.makeScale(0, 0, 0);
        wall.setMatrixAt(row * blocks + i, m);
      }
    wall.castShadow = true;
    wall.receiveShadow = true;
    s.add(wall);
    for (const angle of [YOUR_GATE, ...ENEMY_GATES]) this.gates.push(this.buildGate(angle, stone));
    // The crowd in tiered stands behind the wall.
    this.crowd = new Crowd(ARENA_RADIUS + 1.4, [YOUR_GATE, ...ENEMY_GATES], GATE_HALF, stone);
    s.add(this.crowd.group);
    // Four braziers with live fire light.
    const iron = new THREE.MeshStandardMaterial({
      color: '#2a2420',
      metalness: 0.8,
      roughness: 0.5,
    });
    const fire = new THREE.MeshBasicMaterial({ color: '#ff8a30' });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const r = ARENA_RADIUS - 0.4;
      const g = new THREE.Group();
      g.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.6, 8), iron);
      post.position.y = 0.8;
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.18, 0.3, 12), iron);
      bowl.position.y = 1.7;
      // Glowing coals in the bowl; the flames themselves are particles (see Fire).
      const coals = new THREE.Mesh(new THREE.CircleGeometry(0.34, 16), fire);
      coals.rotation.x = -Math.PI / 2;
      coals.position.y = 1.851;
      const light = new THREE.PointLight('#ff9a40', 14, 12, 1.6);
      light.position.y = 2.3;
      g.add(post, bowl, coals, light);
      s.add(g);
      this.braziers.push({ at: new THREE.Vector3(g.position.x, 1.86, g.position.z), light });
    }
  }

  /**
   * A gate in the wall: two stone pillars and a lintel, a dark passage running out behind, and an
   * iron portcullis that rises to let fighters through.
   */
  private buildGate(angle: number, stone: THREE.Material): Gate {
    const g = new THREE.Group();
    const r = ARENA_RADIUS + 0.8;
    g.position.set(Math.cos(angle) * r, 0, Math.sin(angle) * r);
    // Local +z points out of the ring.
    g.rotation.y = Math.PI / 2 - angle;
    const yours = angle === YOUR_GATE;
    const pillarGeo = new THREE.BoxGeometry(0.9, yours ? 4.6 : 3.2, 1.1);
    // Your gate opens onto a long corridor; the others onto a short dark passage.
    const len = yours ? CORRIDOR : 4;
    for (const side of [-1, 1]) {
      const p = new THREE.Mesh(pillarGeo, stone);
      p.position.set(side * (GATE_HALF + 0.45), yours ? 2.3 : 1.6, 0);
      p.castShadow = true;
      g.add(p);
      // The passage walls behind the gate.
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.8, len), stone);
      w.position.set(side * (GATE_HALF + 0.25), 1.4, 0.4 + len / 2);
      g.add(w);
    }
    if (yours) {
      // DELTA CLASH above your gate, readable from the ring and from the corridor.
      const sign = plaque(GATE_HALF * 2 + 2.2, 1.1, stone);
      sign.position.set(0, 5.1, 0);
      sign.name = 'deltaClashSign';
      g.add(sign);
      // Torches down both walls of the corridor, every 3 m.
      const iron = new THREE.MeshStandardMaterial({
        color: '#2a2420',
        metalness: 0.8,
        roughness: 0.5,
      });
      for (let k = 1.6; k < CORRIDOR; k += 3)
        for (const side of [-1, 1]) {
          const bracket = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.5, 6), iron);
          bracket.position.set(side * (GATE_HALF - 0.05), 1.8, k);
          bracket.rotation.z = side * 0.5;
          g.add(bracket);
          const at = new THREE.Vector3(side * (GATE_HALF - 0.2), 2.1, k);
          g.updateMatrixWorld(true);
          this.torches.push(g.localToWorld(at.clone()));
        }
      const glow = new THREE.PointLight('#ff9a40', 10, 9, 1.6);
      glow.position.set(0, 2.4, CORRIDOR * 0.55);
      g.add(glow);
    }
    // Your own gate is open to the sky so the camera behind you can see you walk in.
    if (angle !== YOUR_GATE) {
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(GATE_HALF * 2 + 1.8, 0.7, 1.2), stone);
      lintel.position.y = 3.2 + 0.35;
      lintel.castShadow = true;
      g.add(lintel);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(GATE_HALF * 2 + 1, 0.3, 4), stone);
      roof.position.set(0, 2.95, 2.4);
      g.add(roof);
    }
    const dark = new THREE.Mesh(
      new THREE.PlaneGeometry(GATE_HALF * 2, 2.8),
      new THREE.MeshBasicMaterial({ color: '#0c0603' }),
    );
    dark.position.set(0, 1.4, len + 0.3);
    dark.rotation.y = Math.PI;
    g.add(dark);
    // The portcullis: a grid of iron bars with spiked feet.
    const iron = new THREE.MeshStandardMaterial({
      color: '#2e2620',
      metalness: 0.85,
      roughness: 0.45,
    });
    const bars = new THREE.Group();
    const barGeo = new THREE.BoxGeometry(0.09, 3, 0.09);
    const n = 9;
    for (let i = 0; i < n; i++) {
      const b = new THREE.Mesh(barGeo, iron);
      b.position.set(-GATE_HALF + (i + 0.5) * ((GATE_HALF * 2) / n), 1.5, 0);
      b.castShadow = true;
      bars.add(b);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 4), iron);
      tip.rotation.x = Math.PI;
      tip.position.set(b.position.x, -0.08, 0);
      bars.add(tip);
    }
    for (let j = 0; j < 4; j++) {
      const cross = new THREE.Mesh(new THREE.BoxGeometry(GATE_HALF * 2, 0.08, 0.08), iron);
      cross.position.y = 0.5 + j * 0.7;
      bars.add(cross);
    }
    g.add(bars);
    this.scene.add(g);
    g.updateMatrixWorld(true);
    return { angle, bars, open: 0 };
  }

  /** A walk in through a gate, to a spot fanned out just inside it; the i-th in file waits. */
  private entranceAt(gate: number, i: number, n: number, to?: { x: number; z: number }): Entrance {
    // You walk the length of your corridor; enemies come from just behind their gates.
    const out = ARENA_RADIUS + (gate === YOUR_GATE ? CORRIDOR : 3.5);
    const inner = ARENA_RADIUS - 3.5;
    const spread = (i - (n - 1) / 2) * 0.17;
    return {
      gate,
      fx: Math.cos(gate) * out,
      fz: Math.sin(gate) * out,
      tx: to ? to.x : Math.cos(gate + spread) * inner,
      tz: to ? to.z : Math.sin(gate + spread) * inner,
      delay: i * FILE_GAP,
    };
  }

  private startEntrance(b: Body, e: Entrance) {
    b.enter = e;
    b.f.x = e.fx;
    b.f.z = e.fz;
    b.f.yaw = Math.atan2(e.tx - e.fx, e.tz - e.fz);
  }

  /**
   * Walks everyone who is coming in: in through their gate and on to their spot, where they join
   * the fight. A gate rises while someone is coming through it and drops after.
   */
  private runEntrances(dt: number) {
    for (const b of this.bodies) {
      const e = b.enter;
      if (!e) continue;
      if (e.delay > 0) {
        e.delay -= dt;
        b.f.walk = 0;
        continue;
      }
      const dx = e.tx - b.f.x;
      const dz = e.tz - b.f.z;
      const d = Math.hypot(dx, dz);
      const stepLen = MARCH * dt;
      // Fire jets roar up as you step out of your corridor, and for a boss walking in.
      const inside = Math.hypot(b.f.x, b.f.z) < ARENA_RADIUS + 0.4;
      if (inside && b.f.id === PLAYER_ID && !this.stepped) {
        this.stepped = true;
        this.fireJets(YOUR_GATE);
      }
      if (inside && b.f.boss && b.prevState !== 'in') {
        b.prevState = 'in';
        this.fireJets(e.gate);
      }
      if (d <= stepLen) {
        b.f.x = e.tx;
        b.f.z = e.tz;
        b.f.walk = 0;
        b.enter = null;
        this.say(b, 'enter');
        this.emitStatus();
        continue;
      }
      b.f.x += (dx / d) * stepLen;
      b.f.z += (dz / d) * stepLen;
      b.f.yaw = Math.atan2(dx, dz);
      b.f.walk = 1;
      b.f.t += dt;
    }
    for (const g of this.gates) {
      const busy = this.bodies.some(
        (b) => b.enter && b.enter.gate === g.angle && Math.hypot(b.f.x, b.f.z) > ARENA_RADIUS - 2,
      );
      // Up quickly, down slowly.
      g.open = Math.max(0, Math.min(1, g.open + (busy ? dt * 1.6 : -dt * 0.8)));
      // Yours drops into the ground, out of the camera's way; the others rise.
      g.bars.position.y = g.angle === YOUR_GATE ? -g.open * 3.2 : g.open * 2.9;
    }
  }

  /** Who you fight (asked 2026-12-18: "choose opponents before the game"); used from the next reset. */
  setOpponents(opp: Opponents) {
    this.opp = opp;
  }

  /**
   * Clears the ring and starts over. Fight: you walk in down your corridor and the first wave
   * comes: opponent 1 of your lineup, or the waves if your lineup is empty. Watch: the teams.
   */
  reset(watch = this.watch) {
    this.watch = watch;
    this.lineup = watch ? [] : [...this.opp.lineup];
    this.bossBeaten = null;
    this.wins = 0;
    this.crested = false;
    this.removeBodies(() => true);
    this.wave = 0;
    this.waveTimer = 0;
    this.offer = null;
    this.perks = [];
    this.stepped = false;
    this.bolts.length = 0;
    this.jets = [];
    this.storm.target = 0;
    if (watch) this.bodies = watchRoster().map((entry) => this.makeBody(entry));
    else {
      // You walk in down your corridor while the first wave marches in across the ring.
      const you = this.makeBody(playerEntry());
      this.startEntrance(you, this.entranceAt(YOUR_GATE, 0, 1, YOUR_SPOT));
      this.bodies = [you];
      this.nextWave();
    }
    for (const g of this.gates) {
      g.open = 0;
      g.bars.position.y = 0;
    }
    const you = this.you();
    this.camAt.set(you ? you.f.x : 0, 0, you ? you.f.z : 0);
    this.emitStatus();
  }

  private removeBodies(which: (b: Body) => boolean) {
    for (const b of this.bodies.filter(which)) {
      this.scene.remove(b.root, b.bar);
      b.view.dispose();
      if (b.tell) {
        this.scene.remove(b.tell);
        b.tell.material.dispose();
      }
      if (b.ring) {
        this.scene.remove(b.ring);
        b.ring.geometry.dispose();
        (b.ring.material as THREE.Material).dispose();
      }
      if (b.bubble) {
        this.scene.remove(b.bubble.sprite);
        b.bubble.dispose();
      }
      if (b.edge) {
        this.scene.remove(b.edge.trail.mesh);
        b.edge.trail.mesh.geometry.dispose();
        (b.edge.trail.mesh.material as THREE.Material).dispose();
      }
    }
    this.bodies = this.bodies.filter((b) => !which(b));
  }

  /** Clears the fallen and sends in the next wave; you get some health back after the first. */
  private nextWave() {
    const you = this.you();
    if (!you) return;
    this.removeBodies((b) => b !== you && !alive(b.f));
    if (this.wave > 0)
      you.f.hp = Math.min(you.f.maxHp, you.f.hp + Math.round(you.f.maxHp * WAVE_HEAL));
    this.wave++;
    // With a lineup each wave is its next Delta Hero and his helpers; otherwise the waves.
    // After the lineup the waves come on, counted from wave 1 again (the free-for-all).
    const boss = this.lineup[this.wave - 1] ?? null;
    const n = this.wave - this.lineup.length;
    if (!boss) this.bossBeaten = null;
    this.guardsCalled = 0;
    this.crestNew = false;
    const list = boss
      ? lineupRoster(boss, this.wave - 1, this.opp)
      : waveRoster(n, you.f, this.opp);
    const gates = gatesForWave(boss ? this.wave : n, !!boss);
    // Split the wave between its gates, each marching in single file; a boss comes alone.
    const files = gates.map(() => [] as ArenaEntry[]);
    list.forEach((e, i) => {
      files[boss ? Math.min(i, files.length - 1) : i % files.length].push(e);
    });
    files.forEach((file, g) =>
      file.forEach((e, i) => {
        const b = this.makeBody(e);
        this.startEntrance(b, this.entranceAt(gates[g], i, file.length));
        this.bodies.push(b);
      }),
    );
    if (boss) this.crowd?.roar(1);
    this.storm.target = stormWave(n, !!boss) ? 1 : 0;
    this.waveTimer = 0;
  }

  /** Two fights won in a row: Rusty puts on the gladiator's helmet with its red crest. */
  private crown(you: Body) {
    if (this.crested) return;
    this.crested = true;
    this.crestNew = true;
    const head = (you.view as RobotView).joints.head;
    head.add(gladiatorHelm(head, this.env));
    this.flashes.pop(you.f.x, this.heightOf(you) + 0.3, you.f.z, 2, '#e0302a');
    this.sparks.burst(you.f.x, this.heightOf(you), you.f.z, 30, 3);
    this.crowd?.roar(1);
  }

  /**
   * Fight: when a wave is cleared, three upgrade cards come up; once you pick one, the next wave
   * comes in after a short wait. When the last of your lineup is down you are champion, and the
   * waves come on. Two fights won in a row earn Rusty his red crest.
   */
  private runWaves(dt: number) {
    const you = this.you();
    if (this.watch || !you || !alive(you.f)) return;
    if (this.bodies.some((b) => b.f.side !== you.f.side && alive(b.f))) return;
    if (this.waveTimer === 0) {
      this.waveTimer = 1e-6;
      this.crowd?.roar(1);
      if (this.lineup.length && this.wave === this.lineup.length)
        this.bossBeaten = deltaById(this.lineup[this.lineup.length - 1]).title;
      this.wins++;
      if (this.wins === CREST_WINS) this.crown(you);
      this.offer = offerUpgrades(this.perks);
      if (!this.offer.length) this.offer = null;
      this.emitStatus();
    }
    if (this.offer) return;
    this.waveTimer += dt;
    if (this.waveTimer >= WAVE_GAP) {
      this.nextWave();
      this.emitStatus();
    }
  }

  private makeBody(entry: ArenaEntry): Body {
    const f = makeFighter(entry);
    const delta = entry.model.kind === 'delta';
    let view: RobotView | CreatureView | CactusView | DeltaView;
    if (entry.model.kind === 'delta') {
      view = buildDelta(entry.model.id as DeltaId, this.env);
    } else if (entry.model.kind === 'crab') {
      // Krabir's crabs: the same crab-man build, drawn smaller (see entry.size). Every second one
      // out has the bigger eyes.
      const out = this.bodies.filter((b) => b.entry.model.kind === 'crab').length;
      view = buildCrab(this.env, entry.model.id === 'big' ? '#8e2a18' : '#c8502a', out % 2 === 1);
    } else if (entry.model.kind === 'cactus') {
      view = buildCactus(cactusById(entry.model.id), this.env);
    } else if (entry.model.kind === 'robot') {
      const rv = buildRobot(robotById(entry.model.id), this.env);
      const hand = robotHand(rv.joints.elbowR);
      const s = sword(entry.model.id === 'brute' ? 1.3 : 1.05, this.env);
      // Grip in the fist, blade out forward and a little down when the forearm hangs.
      s.rotation.x = 0.25;
      hand.add(s);
      view = rv;
    } else {
      view = buildCreature(creatureById(entry.model.id), this.env);
    }
    if (entry.armour)
      dressForLevel(
        view.joints,
        entry.level,
        entry.model.kind === 'robot'
          ? { helm: 'crest', plate: '#8a949c', trim: '#c8963e', env: this.env }
          : { helm: 'horns', plate: '#7c7266', trim: '#c8963e', env: this.env },
        view.group.getObjectByName('tip')?.parent,
      );
    if (entry.gilded) gild(view.group);
    const tip = view.group.getObjectByName('tip');
    const tipBase = view.group.getObjectByName('tipBase');
    const edge =
      tip && tipBase
        ? {
            tip,
            base: tipBase,
            trail: new Trail(entry.id === PLAYER_ID ? '#fff1c8' : TEAM_COLOURS[entry.team]),
          }
        : null;
    if (edge) this.scene.add(edge.trail.mesh);
    let shield: Body['shield'] = null;
    if (f.shield && entry.model.kind === 'robot') {
      // Strapped to the outside of the forearm, facing out to your left at rest.
      const elbow = view.joints.elbowL;
      const hand = robotHand(elbow);
      const mesh = roundShield(this.env, TEAM_COLOURS[entry.team]);
      mesh.position.set(0.12, hand.position.y * 0.55, 0.04);
      // Out at your side and turned a little back, so it shows from the camera behind you.
      mesh.rotation.y = Math.PI / 2 + 0.45;
      elbow.add(mesh);
      shield = { mesh, rest: mesh.quaternion.clone() };
    }
    view.group.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) o.castShadow = true;
    });
    const root = new THREE.Group();
    root.add(view.group);
    root.scale.setScalar(entry.size);
    this.scene.add(root);
    const { bar, fill } = healthBar(TEAM_COLOURS[entry.team], entry.level);
    this.scene.add(bar);
    const body: Body = {
      f,
      entry,
      view,
      root,
      bar,
      fill,
      down: 0,
      flinch: 0,
      lean: view.joints.spine.rotation.x,
      enter: null,
      prevState: 'idle',
      dusted: false,
      lead: false,
      edge,
      shield,
      guardUp: 0,
      stepFrom: null,
      foot: 1,
      wheel: entry.model.kind === 'robot' && robotById(entry.model.id).locomotion === 'wheel',
      orb: view.group.getObjectByName('orb') ?? null,
      tell: entry.id === PLAYER_ID ? null : this.tellSprite(),
      ring: delta ? warningRing() : null,
      bubble: delta ? new Bubble() : null,
      lines: 0,
      saidAt: -99,
      prevRearing: false,
      arm: null,
    };
    if (body.ring) this.scene.add(body.ring);
    if (body.bubble) this.scene.add(body.bubble.sprite);
    return body;
  }

  /** Fire jets either side of a gate, roaring up for a moment. */
  private fireJets(gate: number) {
    const r = ARENA_RADIUS - 0.6;
    const off = (GATE_HALF + 1.3) / r;
    this.jets = [-1, 1].map((side) => ({
      x: Math.cos(gate + side * off) * r,
      z: Math.sin(gate + side * off) * r,
      left: 1.4,
    }));
    for (const j of this.jets) this.flashes.pop(j.x, 2, j.z, 4, '#ffb050');
    this.shake = Math.max(this.shake, 0.5);
    this.crowd?.roar(0.9);
  }

  /** Pick one of the upgrade cards. */
  pick(id: UpgradeId) {
    const you = this.you();
    if (!this.offer || !this.offer.includes(id) || !you) return;
    applyUpgrade(you.f, id);
    this.perks.push(id);
    this.offer = null;
    this.flashes.pop(you.f.x, 1.2, you.f.z, 2, '#ffd27a');
    this.emitStatus();
  }

  /** Ahmed snaps his fingers: two robot guards march in on his side through the nearest gate. */
  private summonGuards(by: Body) {
    const f = by.f;
    const gate = [...ENEMY_GATES, YOUR_GATE].reduce((best, g) =>
      Math.hypot(Math.cos(g) * 13 - f.x, Math.sin(g) * 13 - f.z) <
      Math.hypot(Math.cos(best) * 13 - f.x, Math.sin(best) * 13 - f.z)
        ? g
        : best,
    );
    // A boss never has more than two helpers standing, and calls at most two guards in a whole
    // fight (asked 2026-12-18: "don't make too many enemies", "robots that keep reappearing").
    const standing = this.bodies.filter(
      (b) => b.f.side === f.side && !b.f.boss && b.f.id !== PLAYER_ID && alive(b.f),
    ).length;
    if (standing >= HELPER.most || this.guardsCalled >= HELPER.most) return;
    this.guardsCalled++;
    for (let i = 0; i < 1; i++) {
      const base =
        by.entry.model.kind === 'delta'
          ? weakHelper('robot:rusk', by.entry.model.id as DeltaId)
          : enemyAt('robot:rusk', levelOf('robot:rusk', Math.max(1, this.wave), i));
      const entry: ArenaEntry = {
        ...base,
        name: 'Royal guard',
        id: `guard-${Math.round(this.time * 100)}-${i}`,
        side: f.side,
        team: f.side === ENEMY_SIDE ? base.team : 'player',
        x: 0,
        z: 0,
      };
      const b = this.makeBody(entry);
      this.startEntrance(b, this.entranceAt(gate, i, 1));
      this.bodies.push(b);
    }
  }

  private tellTexture: THREE.Texture | null | undefined;
  private tellSprite() {
    if (this.tellTexture === undefined) this.tellTexture = flashTexture();
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.tellTexture,
        color: '#ffb04a',
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    sprite.visible = false;
    sprite.renderOrder = 6;
    this.scene.add(sprite);
    return sprite;
  }

  private you() {
    return this.bodies.find((b) => b.f.id === PLAYER_ID);
  }

  start() {
    if (this.raf) return;
    this.last = performance.now();
    const loop = (now: number) => {
      this.raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      if (!standing()) this.frame(dt);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  keyDown(code: string) {
    if (KEYS.slash.includes(code)) this.press('slash');
    if (KEYS.heavy.includes(code)) this.press('heavy');
    if (KEYS.dodge.includes(code)) this.queued.dodge = 'move';
    if (KEYS.rollLeft.includes(code)) this.queued.dodge = 'left';
    if (KEYS.rollRight.includes(code)) this.queued.dodge = 'right';
    if (KEYS.hopBack.includes(code)) this.queued.dodge = 'back';
    // With upgrade cards up, 1 2 3 pick a card.
    const n = KEYS.cards.indexOf(code);
    const card = this.offer?.[n];
    if (card) this.pick(card);
    this.keys.add(code);
  }

  keyUp(code: string) {
    this.keys.delete(code);
  }

  /** On-screen buttons. */
  press(what: 'slash' | 'heavy' | DodgeKind) {
    if (what === 'slash' || what === 'heavy') {
      this.queued.attack = what;
      this.queuedAge = 0;
    } else this.queued.dodge = what;
  }

  private playerInput(): Input {
    const has = (k: string[]) => k.some((c) => this.keys.has(c));
    // The camera looks along −z, so up on screen is −z.
    let mx = (has(KEYS.right) ? 1 : 0) - (has(KEYS.left) ? 1 : 0) + this.pad.mx;
    let mz = (has(KEYS.down) ? 1 : 0) - (has(KEYS.up) ? 1 : 0) + this.pad.mz;
    const len = Math.hypot(mx, mz);
    if (len > 1) {
      mx /= len;
      mz /= len;
    }
    const input: Input = {
      mx,
      mz,
      attack: this.queued.attack,
      block: has(KEYS.block) || this.pad.block,
      dodge: this.queued.dodge,
      move: this.queued.move,
    };
    this.queued.dodge = null;
    this.queued.move = null;
    return input;
  }

  /** Runs the fight and draws one frame. Exposed so tests and screenshots can step it. */
  frame(realDt: number) {
    if (this.disposed) return;
    // A perfect block or dodge of yours slows the fight for a breath.
    this.slowmo = Math.max(0, this.slowmo - realDt);
    const dt = this.slowmo > 0 ? realDt * 0.3 : realDt;
    this.time += dt;
    // Only those already in the ring fight; the rest are still walking in.
    const fighters = this.bodies.filter((b) => !b.enter).map((b) => b.f);
    this.runEntrances(dt);
    if (this.hitStop > 0) {
      this.hitStop -= dt;
    } else {
      const you = this.you();
      const inputs: Record<string, Input> = {};
      if (you && !you.enter) inputs[you.f.id] = alive(you.f) ? this.playerInput() : NO_INPUT;
      else this.playerInput();
      const events = step(fighters, dt, inputs);
      events.push(...stepBolts(this.bolts, fighters, dt));
      // A press is used once your attack starts; one made mid-swing waits a moment to chain on.
      this.queuedAge += dt;
      if (you && ((you.f.state === 'windup' && you.f.t <= dt * 1.5) || this.queuedAge > 0.45))
        this.queued.attack = null;
      for (const e of events) this.react(e);
      const hp = you ? Math.round(you.f.hp) : 0;
      // Anything else the panel shows that changes without an event: the counter window, being
      // soaked, the Matrix, your specials' cooldown (in tenths), the boss's health.
      const boss = this.bodies.find((b) => b.f.boss);
      const flags = you
        ? `${you.f.counter > 0}${you.f.slowed > 0}${this.bodies.some((b) => b.f.matrix > 0)}${boss ? Math.round(boss.f.hp) : ''}`
        : '';
      if (events.length || hp !== this.shownHp || flags !== this.counterShown) {
        this.shownHp = hp;
        this.counterShown = flags;
        this.emitStatus();
      }
      this.runWaves(dt);
    }
    this.sparks.update(dt);
    this.ink.update(dt);
    this.foam.update(dt);
    this.potion.update(dt);
    this.tunnels.update(dt);
    this.crowd?.update(this.time, dt);
    this.runWeather(dt);
    this.shake = Math.max(0, this.shake - dt * 2.5);
    this.punch = Math.max(0, this.punch - realDt * 5);
    this.comics.update(realDt);
    for (const b of this.bodies) this.pose(b, dt);
    this.runTrails(dt);
    this.runPrints(dt);
    this.runTells();
    // After posing: both read last frame's state to catch what just started.
    this.kickDust(dt);
    this.dust.update(dt);
    this.placeCamera(dt);
    this.flashes.update(dt, this.camera);
    this.runBubbles(dt);
    this.runFire(dt);
    this.renderer.render(this.scene, this.camera);
  }

  private react(e: FightEvent) {
    const on = this.bodies.find((b) => b.f.id === e.on);
    const by = this.bodies.find((b) => b.f.id === e.by);
    const y = on ? on.view.group.position.y + this.heightOf(on) * 0.6 : 1;
    if (e.kind === 'cast') {
      if (by) this.bolts.push(makeBolt(by.f, e));
      this.onEvent(e);
      return;
    }
    if (e.kind === 'summon') {
      if (by) {
        this.summonGuards(by);
        this.flashes.pop(by.f.x, 2.2, by.f.z, 1.2, '#ffd27a');
      }
      this.onEvent(e);
      return;
    }
    if (e.kind === 'move') {
      this.moveFx(e, by);
      this.onEvent(e);
      return;
    }
    if (e.move === 'tunnel' && by && on) {
      const from = new THREE.Vector3(by.f.x, this.heightOf(by) * 0.7, by.f.z);
      this.tunnels.shoot(from, new THREE.Vector3(on.f.x, this.heightOf(on) * 0.6, on.f.z));
    }
    if (e.ink && on) this.ink.kick(on.f.x, on.f.z, 10, 1.2);
    if (e.bolt === 'beer' && on) this.foam.kick(on.f.x, on.f.z, 18, 2.2);
    if (e.damage === 0 && e.kind === 'hit') {
      // A freeze (dance, stun, tunnel) is not a blow: a little flash only.
      if (on)
        this.flashes.pop(
          on.f.x,
          y,
          on.f.z,
          0.8,
          e.move === 'rave' ? '#ff8ad0' : e.move === 'solo' ? ELECTRIC : '#9affd8',
        );
      this.onEvent(e);
      return;
    }
    if (e.kind === 'down') this.crowd?.roar(0.6);
    else if (e.kind === 'hit') this.crowd?.roar(e.heavy ? 0.4 : 0.2);
    if ((e.kind === 'hit' || e.kind === 'down') && e.damage > 0) {
      if (by) this.say(by, 'hit');
      if (on && alive(on.f)) this.say(on, 'hurt');
    }
    if (e.perfect && on) {
      // Perfect: a gold ring round the one who timed it; yours slows the fight a moment.
      this.flashes.pop(on.f.x, y, on.f.z, 2.2, '#ffd27a');
      this.sparks.burst(on.f.x, y, on.f.z, 30, 3);
      if (e.on === PLAYER_ID) {
        this.slowmo = 0.45;
        this.shake = Math.max(this.shake, 0.3);
      }
    }
    if (e.kind === 'evade') {
      if (on) this.dust.kick(on.f.x, on.f.z, 6, 1.4);
      this.onEvent(e);
      return;
    }
    if (e.kind === 'block') {
      this.sparks.burst(e.x, y, e.z, 26, 5);
      this.flashes.pop(e.x, y, e.z, 0.7);
      this.hitStop = 0.05;
    } else {
      this.sparks.burst(e.x, y, e.z, e.heavy || e.kind === 'down' ? 34 : 16, e.heavy ? 6 : 4);
      // Your own blows bite a touch harder.
      const yours = e.by === PLAYER_ID ? 0.045 : 0;
      this.hitStop = (e.kind === 'down' ? 0.14 : e.heavy ? 0.1 : 0.06) + yours;
      this.flashes.pop(e.x, y, e.z, e.heavy || e.kind === 'down' ? 1.5 : 1);
      if (on) {
        on.flinch = 1;
        this.dust.kick(on.f.x, on.f.z, e.heavy ? 10 : 5, e.heavy ? 2.4 : 1.4);
      }
    }
    // A big blow on you from a Delta Hero or his crabs: POW or BANG.
    if (
      e.on === PLAYER_ID &&
      e.kind !== 'block' &&
      (e.heavy || e.kind === 'down') &&
      by &&
      (by.entry.model.kind === 'delta' || by.entry.model.kind === 'crab') &&
      on
    )
      this.comics.pop(
        on.f.x,
        this.heightOf(on) + 0.8,
        on.f.z,
        this.pows++ % 2 ? 'BANG !' : 'POW !',
      );
    // Your own blows land harder: the camera punches in, and a finisher or a heavy throws a
    // ring of dust and slows the fight for a breath.
    if (e.by === PLAYER_ID && e.kind !== 'block' && on) {
      this.punch = e.heavy || e.kind === 'down' ? 1 : 0.6;
      if (e.heavy || e.kind === 'down') {
        this.slowmo = Math.max(this.slowmo, 0.12);
        this.dust.kick(on.f.x, on.f.z, 18, 3.2);
      }
    }
    // Shake the camera when you hit or are hit, a little for everyone else's.
    const mine = e.by === PLAYER_ID || e.on === PLAYER_ID;
    this.shake = Math.max(this.shake, (mine ? 0.5 : 0.18) * (e.heavy ? 1.6 : 1));
    if (by && e.kind === 'block') by.flinch = 0.6;
    this.onEvent(e);
  }

  /** A Delta Hero's move goes off: its line in a bubble, and what it looks like. */
  private moveFx(e: FightEvent, by: Body | undefined) {
    if (e.bolt === 'potion') {
      // A stun potion bursts where it lands.
      this.potion.kick(e.x, e.z, 26, 2.4);
      this.flashes.pop(e.x, 0.8, e.z, 2.2, '#9affd8');
      this.comics.pop(e.x, 1.8, e.z, 'BLOP !');
      return;
    }
    if (e.bolt === 'spark') {
      // Stéphane's lightning ball cracks where it hits.
      this.sparks.burst(e.x, 1, e.z, 30, 5);
      this.flashes.pop(e.x, 1, e.z, 1.6, ELECTRIC);
      this.comics.pop(e.x, 1.9, e.z, 'ZAP !');
      return;
    }
    if (!by) return;
    this.say(by);
    // A comic-book word pops up over him as the move goes off.
    const word = comicFor(e.move);
    if (word)
      this.comics.pop(
        by.f.x + Math.sin(by.f.yaw) * 0.8,
        this.heightOf(by) + 0.9,
        by.f.z + Math.cos(by.f.yaw) * 0.8,
        word,
      );
    const { x, z } = by.f;
    switch (e.move) {
      case 'slam':
        this.dust.kick(x, z, 36, 4.5);
        this.flashes.pop(x + Math.sin(by.f.yaw), 0.4, z + Math.cos(by.f.yaw), 2.5);
        this.shake = Math.max(this.shake, 0.8);
        break;
      case 'sweep':
        this.dust.kick(x, z, 20, 3.5);
        break;
      case 'gust':
        for (let i = 0; i < 6; i++)
          this.dust.kick(x + Math.sin(by.f.yaw) * i * 0.8, z + Math.cos(by.f.yaw) * i * 0.8, 4, 3);
        break;
      case 'rave':
        this.sparks.burst(x, 2, z, 50, 5);
        this.crowd?.roar(1);
        break;
      case 'matrix':
        this.flashes.pop(x, 1.6, z, 3, '#4dff7a');
        break;
      case 'tonic':
        this.flashes.pop(x, 1.6, z, 2.2, '#ff7a6a');
        this.sparks.burst(x, 1.8, z, 20, 2);
        break;
      case 'bullet':
        this.flashes.pop(x, 1.2, z, 1.6, '#4dff7a');
        break;
      case 'chord':
        // A power chord: a ring of lightning bursts off the guitar.
        this.flashes.pop(x, 1, z, 3, ELECTRIC);
        this.sparks.burst(x, 1.1, z, 40, 6);
        this.shake = Math.max(this.shake, 0.5);
        break;
      case 'solo':
        this.flashes.pop(x, 1.6, z, 4, ELECTRIC);
        this.sparks.burst(x, 1.4, z, 60, 7);
        this.crowd?.roar(1);
        break;
      default:
        break;
    }
  }

  /**
   * Says the hero's next line for the moment over his head. Walking in and specials always; a
   * blow landed or taken only now and then, and never right after another line.
   */
  private say(b: Body, when: LineWhen = 'special') {
    if (!b.bubble || b.entry.model.kind !== 'delta') return;
    const often = when === 'hit' ? 0.45 : when === 'hurt' ? 0.3 : 1;
    if (often < 1 && (this.time - b.saidAt < 3 || Math.random() > often)) return;
    b.saidAt = this.time;
    b.bubble.say(lineFor(b.entry.model.id as DeltaId, b.lines++, when));
  }

  private runBubbles(dt: number) {
    const v = new THREE.Vector3();
    for (const b of this.bodies) {
      if (!b.bubble) continue;
      v.set(b.f.x, this.heightOf(b) + 0.4, b.f.z);
      b.bubble.update(dt, v);
    }
  }

  /** Sandstorm haze, the Matrix's green, and the fog between them. */
  private runWeather(dt: number) {
    this.storm.update(dt, this.camAt);
    const matrix = this.bodies.some((b) => alive(b.f) && b.f.matrix > 0);
    this.rain.update(dt, matrix, this.camAt);
    const fog = this.scene.fog as THREE.Fog;
    const k = this.storm.level;
    fog.near = 18 - 13 * k;
    fog.far = 42 - 18 * k;
    const base = new THREE.Color('#1c0e07');
    fog.color.copy(base).lerp(new THREE.Color('#6a4a2c'), k * 0.8);
    if (this.rain.level > 0.01) fog.color.lerp(new THREE.Color('#0c2a12'), this.rain.level * 0.6);
    (this.scene.background as THREE.Color).copy(fog.color);
  }

  /**
   * Fire each frame: the braziers (and their lights flickering with them), the mage's staff
   * (brighter while he winds up a bolt), embers off fire-forged blades, and the bolts in flight.
   */
  private runFire(dt: number) {
    const f = this.fire;
    const v = new THREE.Vector3();
    this.braziers.forEach((b, i) => {
      f.stream(`brazier${i}`, b.at.x, b.at.y, b.at.z, 70, dt, {
        size: 0.5,
        spread: 0.2,
        rise: 0.9,
        life: 0.75,
        smoke: 0.3,
      });
      const t = this.time;
      b.light.intensity = 12 + 2.5 * Math.sin(t * 11 + i) + 1.5 * Math.sin(t * 23.7 + i * 2);
    });
    for (const b of this.bodies) {
      if (!alive(b.f) || !b.root.visible) continue;
      const orb = b.orb;
      if (orb) {
        orb.getWorldPosition(v);
        const charging = b.f.state === 'windup';
        f.stream(`orb${b.f.id}`, v.x, v.y, v.z, charging ? 110 : 28, dt, {
          size: charging ? 0.3 : 0.16,
          spread: 0.03,
          rise: 0.5,
          life: 0.45,
          smoke: 0.1,
        });
      }
      // Burning (the fire edge): flames off the body; your blade burns when you have it.
      if (b.f.burning > 0)
        f.stream(`burn${b.f.id}`, b.f.x, this.heightOf(b) * 0.5, b.f.z, 60, dt, {
          size: 0.32,
          spread: 0.25,
          rise: 1,
          life: 0.5,
          smoke: 0.2,
        });
      if (b.edge && b.f.burn > 0) {
        b.edge.tip.getWorldPosition(v);
        f.stream(`blade${b.f.id}`, v.x, v.y, v.z, 40, dt, {
          size: 0.16,
          spread: 0.08,
          rise: 0.6,
          life: 0.35,
        });
      }
      if (b.edge && b.entry.armour && b.entry.level === 3) {
        b.edge.tip.getWorldPosition(v);
        f.stream(`ember${b.f.id}`, v.x, v.y, v.z, 10, dt, {
          size: 0.08,
          spread: 0.05,
          rise: 0.4,
          life: 0.4,
        });
      }
    }
    // Fire jets by a gate: two great columns roaring up, then dying down.
    let jetGlow = 0;
    for (const j of this.jets) {
      j.left -= dt;
      const k = Math.max(0, Math.min(1, j.left / 0.5));
      if (j.left > 0) {
        f.stream(`jet${j.x.toFixed(1)}`, j.x, 0.3, j.z, 260 * k, dt, {
          size: 1.3,
          spread: 0.35,
          rise: 8,
          life: 0.9,
          smoke: 0.3,
        });
        jetGlow = Math.max(jetGlow, k);
      }
    }
    this.jets = this.jets.filter((j) => j.left > 0);
    this.jetLight.intensity = 40 * jetGlow;
    if (this.jets[0]) this.jetLight.position.set(this.jets[0].x * 0.9, 3, this.jets[0].z * 0.9);
    // Torches down your corridor.
    this.torches.forEach((at, i) => {
      f.stream(`torch${i}`, at.x, at.y, at.z, 22, dt, {
        size: 0.26,
        spread: 0.06,
        rise: 0.6,
        life: 0.5,
        smoke: 0.2,
      });
    });
    // Bolts: fire is a white-hot core streaming flames; the rest fly as what they are (ink, coins,
    // beer, a potion, a dart), beer and potions in an arc. One light follows the first fire bolt.
    for (const bolt of this.bolts) {
      let core = this.boltCores.get(bolt);
      if (!core) {
        core =
          bolt.kind === 'fire'
            ? new THREE.Mesh(
                new THREE.SphereGeometry(0.13, 12, 8),
                new THREE.MeshBasicMaterial({
                  color: '#fff2c8',
                  transparent: true,
                  blending: THREE.AdditiveBlending,
                  toneMapped: false,
                }),
              )
            : (shotMesh(bolt.kind) as THREE.Mesh);
        this.scene.add(core);
        this.boltCores.set(bolt, core);
      }
      const life = BOLTS[bolt.kind].life;
      const p = Math.min(1, bolt.t / life);
      const lift = (ARC[bolt.kind] ?? 0) * 4 * p * (1 - p);
      core.position.set(bolt.x, 1.1 + lift, bolt.z);
      core.rotation.y = bolt.yaw;
      if (bolt.kind === 'gold' || bolt.kind === 'potion' || bolt.kind === 'spark')
        core.rotation.x += dt * 18;
      if (bolt.kind !== 'fire') continue;
      f.stream(`bolt${bolt.by}`, bolt.x, 1.1, bolt.z, 110, dt, {
        size: 0.24,
        spread: 0.08,
        rise: 0.3,
        life: 0.32,
        vx: -Math.sin(bolt.yaw) * BOLT.speed * 0.25,
        vz: -Math.cos(bolt.yaw) * BOLT.speed * 0.25,
        smoke: 0.12,
      });
    }
    for (const [bolt, core] of this.boltCores)
      if (!this.bolts.includes(bolt)) {
        this.scene.remove(core);
        core.traverse((o) => {
          const m = o as THREE.Mesh;
          if (!m.isMesh) return;
          m.geometry.dispose();
          (m.material as THREE.Material).dispose();
        });
        this.boltCores.delete(bolt);
        const { x, y, z } = core.position;
        if (bolt.kind === 'ink') this.ink.kick(x, z, 12, 1.5);
        else if (bolt.kind === 'beer') this.foam.kick(x, z, 22, 2.4);
        else if (bolt.kind === 'gold') this.sparks.burst(x, y, z, 8, 2);
        if (bolt.kind !== 'fire') continue;
        f.emit(core.position.x, core.position.y, core.position.z, 40, {
          size: 0.4,
          spread: 0.3,
          rise: 1.2,
          life: 0.5,
          smoke: 0.4,
        });
      }
    const lead = this.bolts.find((b) => b.kind === 'fire');
    this.boltLight.intensity = lead ? 6 : 0;
    if (lead) this.boltLight.position.set(lead.x, 1.2, lead.z);
    f.update(dt);
  }

  /**
   * The tell: a glow that swells on an enemy's weapon (or fists, or staff) through its wind-up,
   * orange for a slash, red for a heavy, and on a lizardman rearing back to charge.
   */
  private runTells() {
    const v = new THREE.Vector3();
    for (const b of this.bodies) {
      const { f } = b;
      // An all-round move's reach shows as a red ring on the sand, filling through the wind-up.
      if (b.ring) {
        const mv = f.move ? MOVES[f.move] : null;
        if (alive(f) && f.state === 'windup' && mv && mv.arc >= Math.PI && mv.reach > 0)
          showRing(b.ring, f.x, f.z, mv.reach + f.radius, Math.min(1, f.t / mv.windup));
        else b.ring.visible = false;
      }
      const sprite = b.tell;
      if (!sprite) continue;
      const winding = f.state === 'windup' && alive(f);
      const rearing = f.rearing > 0 && alive(f);
      if (!winding && !rearing) {
        sprite.visible = false;
        continue;
      }
      const tm = timing(f);
      const k = rearing ? 1 : Math.min(1, f.t / tm.windup);
      const heavy = rearing || f.attack === 'heavy';
      const at = b.edge?.tip ?? b.orb;
      if (at && !rearing) at.getWorldPosition(v);
      else v.set(f.x, this.heightOf(b) * 0.75, f.z);
      sprite.visible = true;
      sprite.position.copy(v);
      const pulse = 1 + 0.15 * Math.sin(this.time * 30);
      sprite.scale.setScalar((0.3 + 0.6 * k) * pulse * (rearing ? 1.6 : 1));
      const m = sprite.material as THREE.SpriteMaterial;
      m.color.set(heavy ? '#ff3a1a' : '#ffb04a');
      m.opacity = 0.35 + 0.65 * k;
    }
  }

  /** Prints in the sand: a mark each stride, left and right feet in turn, or a wheel's track. */
  private runPrints(dt: number) {
    for (const b of this.bodies) {
      const { f } = b;
      if (!alive(f) || b.enter) {
        b.stepFrom = null;
        continue;
      }
      const s = b.entry.size;
      const from = b.stepFrom;
      if (!from) {
        b.stepFrom = { x: f.x, z: f.z };
        continue;
      }
      const d = Math.hypot(f.x - from.x, f.z - from.z);
      const rolling = f.state === 'dodge';
      const wheel = b.wheel;
      const stride = (rolling ? 0.3 : wheel ? 0.22 : 0.42) * s;
      if (d < stride) continue;
      const yaw = Math.atan2(f.x - from.x, f.z - from.z);
      b.stepFrom = { x: f.x, z: f.z };
      if (rolling) this.prints.press(f.x, f.z, yaw, 0.5 * s, stride * 1.2, 1);
      else if (wheel) this.prints.press(f.x, f.z, yaw, 0.12 * s, stride * 1.15, 1);
      else {
        b.foot = -b.foot;
        const side = 0.12 * s * b.foot;
        this.prints.press(
          f.x + Math.cos(yaw) * side,
          f.z - Math.sin(yaw) * side,
          yaw,
          0.16 * s,
          0.3 * s,
          0,
        );
      }
    }
    this.prints.update(dt);
  }

  /** Swing trails: each blade leaves its path while it is cutting, then the ribbon fades. */
  private runTrails(dt: number) {
    const a = new THREE.Vector3();
    const c = new THREE.Vector3();
    for (const b of this.bodies) {
      if (!b.edge) continue;
      const { f } = b;
      const on = alive(f) && (f.state === 'swing' || (f.state === 'recover' && f.t < 0.05));
      if (on) {
        b.root.updateMatrixWorld(true);
        b.edge.base.getWorldPosition(a);
        b.edge.tip.getWorldPosition(c);
      }
      b.edge.trail.update(dt, on, a, c);
    }
  }

  /**
   * The spinning cut of a combo turns the whole body one full circle, through the swing and the
   * start of the recovery; every other attack turns it not at all.
   */
  private spinOf(f: Fighter, cut: number) {
    // Vatoctopus's tentacle sweep turns him a full circle too.
    const sweep = f.move === 'sweep';
    if (!sweep && (cut !== SPIN_CUT || f.attack !== 'slash' || f.move)) return 0;
    const tm = timing(f);
    let p = 0;
    if (f.state === 'swing') p = 0.6 * Math.min(1, f.t / tm.swing);
    else if (f.state === 'recover') p = 0.6 + 0.4 * Math.min(1, f.t / (tm.recover * 0.5));
    if (p >= 1) return 0;
    const e = 1 - (1 - p) ** 2;
    return -Math.PI * 2 * e;
  }

  /** Swings your shield from your side to square in front as you block. */
  private turnShield(b: Body) {
    const sh = b.shield;
    if (!sh) return;
    const parent = sh.mesh.parent;
    if (!parent) return;
    b.root.updateMatrixWorld(true);
    // Facing the way you face, tipped back a touch: in the forearm's own frame.
    const want = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.15, b.f.yaw, 0, 'YXZ'));
    const parentWorld = parent.getWorldQuaternion(new THREE.Quaternion());
    const front = parentWorld.invert().multiply(want);
    sh.mesh.quaternion.slerpQuaternions(sh.rest, front, b.guardUp);
  }

  /** Dust from feet: a cloud when a roll or hop starts and trails it, puffs from steps, a fall. */
  private kickDust(dt: number) {
    for (const b of this.bodies) {
      const { f } = b;
      if (f.state === 'dodge') {
        if (b.prevState !== 'dodge') this.dust.kick(f.x, f.z, 8, 1.6);
        else if (Math.random() < dt * 30) this.dust.kick(f.x, f.z, 1, 0.8);
      }
      if (f.state === 'swing' && b.prevState !== 'swing' && f.attack === 'heavy')
        this.dust.kick(f.x, f.z, 4, 1.2);
      if (!alive(f) && b.down > 0.45 && !b.dusted) {
        b.dusted = true;
        this.dust.kick(f.x, f.z, 14, 2);
      }
      if (f.walk > 0.5 && Math.random() < dt * 4) this.dust.kick(f.x, f.z, 1, 0.5);
      if (f.rush > 0 && Math.random() < dt * 25) this.dust.kick(f.x, f.z, 2, 1.2);
      b.prevState = f.state;
    }
  }

  private pose(b: Body, dt: number) {
    const { f, view, root } = b;
    const strike = strikeAmount(f);
    const cut = f.attack === 'slash' ? f.combo : 0;
    const st = strikePose(strike, cut);
    const isCactus = b.entry.model.kind === 'cactus';
    // Step into the blow: the body lunges a little forward through the swing and comes back.
    const lunge = isCactus ? 0 : (f.id === PLAYER_ID ? 0.36 : 0.22) * st.lean;
    root.position.set(f.x + Math.sin(f.yaw) * lunge, 0, f.z + Math.cos(f.yaw) * lunge);
    root.rotation.y = f.yaw + this.spinOf(f, cut);
    root.rotation.z = 0;
    // A dancer (Krabir's crab rave) bobs side to side; Krabir scuttles in sideways.
    if (f.dancing > 0 && alive(f)) root.rotation.z = 0.25 * Math.sin(this.time * 14);
    if (f.move === 'scuttle' && (f.rush > 0 || f.rearing > 0)) root.rotation.y += Math.PI / 2;
    // A charge starting (scuttle, swoop) is a special too: the hero says his line.
    if (f.rearing > 0 && !b.prevRearing) this.say(b);
    b.prevRearing = f.rearing > 0;
    if (b.entry.model.kind === 'delta' || b.entry.model.kind === 'crab') {
      (view as DeltaView).update(this.time, f.walk, strike, {
        move: f.move,
        rearing: f.rearing > 0,
        rush: f.rush > 0,
        rage: enraged(f),
      });
    } else if (isCactus) {
      // A boxer: a fresh punch each time, left jab and right cross in turn; a heavy is a hook.
      if (f.state === 'windup' && b.prevState !== 'windup') b.lead = !b.lead;
      (view as CactusView).update(this.time, f.walk, strike, {
        hand: b.lead ? 'left' : 'right',
        hook: f.attack === 'heavy' || isFinisher(f),
      });
    } else if (b.entry.model.kind === 'creature')
      (view as CreatureView).update(this.time, f.walk, strike, cut);
    else {
      (view as RobotView).update(this.time, f.walk);
      // Robots: sword arm up and ready, then the swing on top of the walk.
      const j = view.joints;
      let sh = j.shoulderR.rotation.x - 0.35 + st.shoulder;
      let el = -0.9 + st.elbow;
      let wr = st.wrist;
      let tw = st.twist;
      if (f.id === PLAYER_ID) {
        // Your arm eases from one cut into the next instead of snapping, so combos flow.
        const a = b.arm ?? { sh, el, wr, tw };
        const k = Math.min(1, dt * 26);
        sh = a.sh + (sh - a.sh) * k;
        el = a.el + (el - a.el) * k;
        wr = a.wr + (wr - a.wr) * k;
        tw = a.tw + (tw - a.tw) * k;
        b.arm = { sh, el, wr, tw };
      }
      j.shoulderR.rotation.x = sh;
      j.elbowR.rotation.x = el;
      robotHand(j.elbowR).rotation.x = wr;
      j.spine.rotation.y = tw;
    }
    const j = view.joints;
    b.guardUp += ((f.state === 'block' ? 1 : 0) - b.guardUp) * Math.min(1, dt * 18);
    if (f.state === 'block') {
      // Guard up: both forearms across the body. With a shield, the shield arm comes up in front
      // and the sword arm stays drawn back, ready.
      j.shoulderL.rotation.x = -1.2;
      j.elbowL.rotation.x = -1.3;
      j.shoulderR.rotation.x = b.shield ? -0.6 : -1.1;
      j.elbowR.rotation.x = b.shield ? -1.2 : -1.2;
    }
    if (b.shield) this.turnShield(b);
    b.flinch = Math.max(0, b.flinch - dt * 4);
    // A lizardman rears back before a charge and leans into the rush.
    const charge = f.rearing > 0 ? -0.35 : f.rush > 0 ? 0.4 : 0;
    j.spine.rotation.x = b.lean + (isCactus ? 0 : st.lean) + charge - 0.5 * b.flinch;
    // Falling: tip over backwards and settle.
    if (!alive(f)) {
      b.down += dt;
      const k = Math.min(1, b.down / 0.55);
      view.group.rotation.x = (-Math.PI / 2) * (1 - (1 - k) * (1 - k));
      view.group.position.y = 0.15 * k;
    } else {
      b.down = 0;
      this.dodgePose(b);
    }
    // Health bar over the head, facing the camera.
    const head = this.heightOf(b);
    b.bar.position.set(f.x, head + 0.35, f.z);
    b.bar.quaternion.copy(this.camera.quaternion);
    b.bar.visible = alive(f);
    const k = f.hp / f.maxHp;
    b.fill.scale.x = Math.max(0.001, k);
    b.fill.position.x = -0.43 * (1 - k);
    (b.fill.material as THREE.MeshBasicMaterial).color.set(
      f.hurt < 0.12 ? '#fff4e2' : TEAM_COLOURS[b.entry.team],
    );
  }

  /**
   * A dodge as drawn: a roll to the side turns the whole body over sideways round its middle, a
   * roll along tumbles forward, a hop back is a quick low skip leaning away.
   */
  private dodgePose(b: Body) {
    const { f, view } = b;
    const g = view.group;
    g.rotation.set(0, 0, 0);
    g.position.set(0, 0, 0);
    if (f.state !== 'dodge') return;
    const mid = this.heightOf(b) * 0.45;
    if (f.dodgeMove.kind === 'hop') {
      const k = Math.min(1, f.t / HOP.time);
      g.position.y = 0.35 * Math.sin(Math.PI * k);
      view.joints.spine.rotation.x = b.lean - 0.3 * Math.sin(Math.PI * k);
      return;
    }
    const k = Math.min(1, f.t / DODGE.time);
    const a = Math.PI * 2 * (1 - (1 - k) * (1 - k));
    if (f.dodgeMove.side !== 0) {
      // Over the shoulder the way you go, round the body's middle.
      const th = -f.dodgeMove.side * a;
      g.rotation.z = th;
      g.position.set(mid * Math.sin(th), mid - mid * Math.cos(th), 0);
    } else {
      g.rotation.x = a;
      g.position.set(0, mid - mid * Math.cos(a), -mid * Math.sin(a));
    }
  }

  private heightOf(b: Body) {
    const { kind, id } = b.entry.model;
    const s = b.entry.size;
    if (kind === 'creature') return creatureById(id).height * s;
    if (kind === 'cactus') return cactusById(id).height * s;
    if (kind === 'delta') return deltaById(id).height * s;
    if (kind === 'crab') return 2.4 * s;
    return 1.7 * s;
  }

  private placeCamera(dt: number) {
    const you = this.you();
    const target = new THREE.Vector3();
    if (you && alive(you.f) && !this.watch) target.set(you.f.x, 0, you.f.z);
    else {
      const up = this.bodies.filter((b) => alive(b.f));
      for (const b of up) target.add(new THREE.Vector3(b.f.x, 0, b.f.z));
      if (up.length) target.multiplyScalar(1 / up.length);
    }
    this.camAt.lerp(target, Math.min(1, dt * 4));
    // Pull back further in Watch, and on a tall phone screen so the sides of the fight still show.
    const far = (this.watch ? 1.6 : 1) * (this.camera.aspect < 1 ? 1.35 : 1);
    const s = this.shake * this.shake;
    // Up and back from the target, looking past it. Near your gate that would put the camera in
    // the stands or behind the DELTA CLASH sign, so it slides in along its line of sight to stay
    // inside the wall, and down your corridor it follows low and close behind you instead.
    const at = this.camAt;
    let back = 8 * far;
    let height = 6.2 * far;
    const limit = ARENA_RADIUS - 0.6;
    const r = Math.hypot(at.x, at.z + back);
    if (!this.watch && r > limit && Math.hypot(at.x, at.z) < limit) {
      // Where the line from the target out to the camera crosses the limit.
      let lo = 0;
      let hi = 1;
      for (let i = 0; i < 12; i++) {
        const mid = (lo + hi) / 2;
        if (Math.hypot(at.x, at.z + back * mid) > limit) hi = mid;
        else lo = mid;
      }
      height = 0.9 + (height - 0.9) * lo;
      back *= lo;
    }
    // Too close to you that way (you are by the gate or in the corridor): follow low behind.
    const corridor = Math.max(
      Math.min(1, Math.max(0, (4.4 - back) / 1.5)),
      Math.min(1, Math.max(0, (Math.hypot(at.x, at.z) - limit) / 1.5)),
    );
    if (corridor > 0) {
      back = back * (1 - corridor) + 4.4 * corridor;
      height = height * (1 - corridor) + 1.95 * corridor;
    }
    // Your blows punch the camera in a touch toward the fight.
    const pin = 1 - 0.07 * this.punch * this.punch;
    this.camera.position.set(
      at.x + (Math.random() - 0.5) * s * 0.4,
      height * pin + (Math.random() - 0.5) * s * 0.4,
      at.z + back * pin,
    );
    // Look a little past the fighter so you see more of what is in front.
    this.camera.lookAt(this.camAt.x, 0.9, this.camAt.z - 1.2 * far);
  }

  private emitStatus() {
    const fighters = this.bodies.map((b) => b.f);
    const left: Partial<Record<Team, number>> = {};
    const strongest: Partial<Record<Team, Level>> = {};
    for (const b of this.bodies) {
      const { f } = b;
      if (!alive(f)) continue;
      left[f.team] = (left[f.team] ?? 0) + 1;
      strongest[f.team] = Math.max(strongest[f.team] ?? 1, b.entry.level) as Level;
    }
    const sides = sidesStanding(fighters);
    const you = this.you();
    const last = fighters.find(alive);
    // Past the lineup: the free-for-all waves, counted from 1.
    const past = this.lineup.length > 0 && this.wave > this.lineup.length;
    this.onStatus({
      you: you ? { hp: you.f.hp, maxHp: you.f.maxHp, kills: you.f.kills } : null,
      left,
      strongest,
      counter: !!you && you.f.counter > 0,
      winner: this.watch && sides.length === 1 && last ? last.team : null,
      wave: this.watch ? null : past ? this.wave - this.lineup.length : this.wave,
      waveComing: this.waveTimer > 0 && !this.offer,
      arriving: this.bodies.some((b) => b.enter),
      boss: bossOf(this.bodies),
      bossBeaten: this.bossBeaten,
      lineup:
        this.lineup.length && !this.watch && !past
          ? { at: Math.max(1, this.wave), ids: [...this.lineup] }
          : null,
      crest: this.crestNew ? 'new' : this.crested ? 'on' : null,
      offer: this.offer ? [...this.offer] : null,
      upgrades: [...this.perks],
      storm: this.storm.target > 0,
      matrix: this.bodies.some((b) => alive(b.f) && b.f.matrix > 0),
      soaked: !!you && you.f.slowed > 0,
    });
  }

  resize() {
    const w = this.canvas.clientWidth || this.canvas.width;
    const h = this.canvas.clientHeight || this.canvas.height;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.fire.setView(h * Math.min(window.devicePixelRatio || 1, 2), this.camera.fov);
  }

  dispose() {
    this.disposed = true;
    this.stop();
    dropPictures(this.renderer, this.scene);
    for (const b of this.bodies) b.view.dispose();
    this.scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh || (o as THREE.Points).isPoints) {
        mesh.geometry.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) {
          (m as THREE.MeshStandardMaterial).map?.dispose();
          m.dispose();
        }
      }
    });
    this.env.dispose();
    letGo(this.renderer);
  }
}
