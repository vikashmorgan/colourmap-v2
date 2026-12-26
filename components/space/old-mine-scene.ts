/**
 * The old mine as a place of its own (docs/specs/drive-space.md, "The old mine"): you walk in from the
 * yard with a lamp on your brow. It loads apart from Mars, so a phone never holds both the mine and
 * more of the desert than before: the pit round the yard is one picture, taken in the game itself.
 */

import * as THREE from 'three';
import { MINE } from '@/lib/art/deep-mine';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { beside, cartAt, floorAt, MOUTH_AT, wayAt, wayTo, YARD } from '@/lib/art/old-mine';
import {
  eyesAt,
  eyesFor,
  LOOK,
  lookRound,
  newWalker,
  stepWalker,
  type Walker,
} from '@/lib/art/old-mine-walk';
import { MARS_GROUND } from '@/lib/art/space';
import {
  budgetFrame,
  type FrameBudget,
  isPhone,
  newBudget,
  RATIO_STEPS,
  startStep,
} from '@/lib/art/space-quality';
import { letGo } from './let-go';
import { stepAir } from './mars-air';
import { MARS_FOG, MARS_SKY, MARS_SUNLIGHT } from './mars-props';
import { type MineHand, mineHand } from './mine-hand';
import { type MineView, mineInside, mineYard, yardAt } from './old-mine';
import { inside, MINE_AIR } from './old-mine-skin';
import { spaceEnv } from './props';

/** Where the picture of the pit was taken, in the mine's frame, how open the eye was, and how far
 * down it reaches (a share of straight up to straight down). */
const SEEN = { from: new THREE.Vector3(0, 2.2, 9), open: 0.7, deep: 1270 / 2048 };
/** How strong the lamps on brows are: the worker's, and your own. */
const POWER = { hand: 150, brow: 34 };
/** Their colour. */
const BROW = new THREE.Color(1, 0.8, 0.55);
/** Beyond this far in (m) nothing of the outside can be seen. */
const HIDDEN = 34;

/** The pit all round: a far dome before the mouth, and flat where the wall stands behind you. */
function pitPicture(
  picture: THREE.Texture,
): THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial> {
  const g = new THREE.SphereGeometry(500, 48, 32);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(p, i).add(SEEN.from);
    if (v.z < -1.5) v.z = -1.5;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: {
        uPit: { value: picture },
        uFrom: { value: SEEN.from },
        uPower: { value: 1 },
      },
      side: THREE.DoubleSide,
      toneMapped: false,
      depthWrite: false,
      vertexShader:
        'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D uPit; uniform vec3 uFrom; uniform float uPower; varying vec3 vP;
        void main(){
          if (vP.z < 0.0 && abs(vP.x) < ${(YARD.wide - 2).toFixed(1)} && vP.y < ${(YARD.high - 2).toFixed(1)}) discard;
          vec3 d = normalize(vP - uFrom);
          vec2 q = vec2(0.5 + atan(d.x, d.z) / 6.2831853, 1.0 - (0.5 - asin(clamp(d.y, -1.0, 1.0)) / 3.14159265) / ${SEEN.deep.toFixed(5)});
          vec3 c = textureLod(uPit, vec2(q.x, clamp(q.y, 0.002, 1.0)), 0.0).rgb;
          gl_FragColor = vec4(c * uPower, 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );
  m.renderOrder = -1;
  m.frustumCulled = false;
  return m;
}

export class OldMineScene {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(62, 1, 0.08, 1200);
  readonly phone: boolean;
  /** x turns, y walks, run. */
  pad = { x: 0, y: 0, run: false };
  readonly walker: Walker = newWalker();
  /** How far in you are (m), told when it changes by a metre. */
  onDeep: (s: number) => void = () => {};
  /** The mine's own frame, standing where it does in the pit. */
  readonly frame3 = new THREE.Group();
  private mine: MineView;
  private yard: THREE.Group;
  private pit: ReturnType<typeof pitPicture>;
  private sun: THREE.DirectionalLight;
  private open: THREE.Group;
  private hand: MineHand;
  private handLight: THREE.SpotLight;
  private brow: THREE.SpotLight;
  private env: THREE.Texture;
  private budget: FrameBudget;
  private t: number;
  private last = 0;
  private raf = 0;
  private told = -1;

  /** `t`: the clock at the start: the cart is then on its way out to you. */
  constructor(canvas: HTMLCanvasElement, { autoplay = true, t = 33 } = {}) {
    this.t = t;
    this.phone = isPhone(window.matchMedia?.('(pointer: coarse)').matches ?? false);
    const r = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer = r;
    this.budget = newBudget(startStep(window.devicePixelRatio || 1, this.phone));
    r.setPixelRatio(RATIO_STEPS[this.budget.step]);
    r.toneMapping = THREE.ACESFilmicToneMapping;
    if (r.shadowMap) {
      r.shadowMap.enabled = true;
      r.shadowMap.type = THREE.PCFShadowMap;
    }
    this.env = spaceEnv(r);
    this.scene.environment = this.env;
    this.scene.background = new THREE.Color(0x000000);
    this.scene.fog = new THREE.FogExp2(MARS_SKY, MARS_FOG);

    const f = this.frame3;
    f.position.set(MINE.x + MOUTH_AT.p[0], MARS_GROUND + MOUTH_AT.p[1], MINE.z + MOUTH_AT.p[2]);
    f.rotation.y = MOUTH_AT.yaw;
    f.updateMatrixWorld(true);
    this.scene.add(f);
    this.mine = mineInside({ phone: this.phone });
    this.hand = mineHand(this.env, inside);
    this.mine.group.add(this.hand.group);
    f.add(this.mine.group);

    // Outside: the yard under the sun, and the pit round it.
    this.open = new THREE.Group();
    f.add(this.open);
    this.yard = mineYard({ thin: this.phone ? 2 : 1 }).group;
    const picture = new THREE.TextureLoader().load(
      `/old-mine/${this.phone ? 'pit-small' : 'pit'}.webp`,
    );
    picture.colorSpace = THREE.SRGBColorSpace;
    picture.wrapS = THREE.RepeatWrapping;
    picture.generateMipmaps = false;
    picture.minFilter = THREE.LinearFilter;
    this.pit = pitPicture(picture);
    this.open.add(this.yard, this.pit);
    const L = MARS_SUNLIGHT;
    this.sun = new THREE.DirectionalLight(L.sun, L.power);
    const at = new THREE.Vector3(0, 0, 10).applyMatrix4(f.matrixWorld);
    this.sun.target.position.copy(at);
    this.sun.position
      .set(...MARS_LIGHT)
      .multiplyScalar(120)
      .add(at);
    this.sun.castShadow = true;
    const s = this.sun.shadow;
    s.mapSize.setScalar(this.phone ? 1024 : 2048);
    Object.assign(s.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 300 });
    s.bias = -0.0006;
    s.normalBias = 0.05;
    // Nothing moves in the yard: its shadows are drawn once.
    s.autoUpdate = false;
    s.needsUpdate = true;
    this.scene.add(this.sun, this.sun.target, new THREE.HemisphereLight(L.sky, L.sand, L.fill));

    this.handLight = this.lampLight(POWER.hand);
    this.brow = this.lampLight(POWER.brow);
    this.brow.angle = 0.62;
    this.brow.penumbra = 0.9;
    this.brow.castShadow = false;
    this.step(0);
    this.resize(canvas.clientWidth || canvas.width, canvas.clientHeight || canvas.height);
    if (autoplay) this.start();
  }

  private lampLight(power: number): THREE.SpotLight {
    const l = new THREE.SpotLight(BROW, power, 40, 0.5, 0.65, 1.5);
    l.castShadow = !this.phone;
    l.shadow.mapSize.setScalar(1024);
    l.shadow.camera.near = 0.3;
    l.shadow.bias = -0.002;
    l.shadow.normalBias = 0.02;
    this.scene.add(l, l.target);
    return l;
  }

  resize(w: number, h: number) {
    this.renderer.setSize(Math.max(1, w), Math.max(1, h), false);
    this.camera.aspect = Math.max(1, w) / Math.max(1, h);
    // A tall phone sees less to the sides, so it looks wider.
    this.camera.fov = this.camera.aspect < 1 ? 74 : 58;
    this.camera.updateProjectionMatrix();
  }

  /** Drag to look round; shares of the screen. */
  look(dx: number, dy: number) {
    lookRound(this.walker, dx, dy);
  }

  start() {
    const loop = (now: number) => {
      const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 1 / 60;
      const ratio = this.last ? budgetFrame(this.budget, (now - this.last) / 1000) : null;
      this.last = now;
      if (ratio) this.renderer.setPixelRatio(ratio);
      this.step(dt);
      this.renderer.render(this.scene, this.camera);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  /** Everything of a frame but the drawing of it. */
  step(dt: number) {
    this.t += dt;
    const { walker: w, camera } = this;
    const t = this.t;
    const { s } = stepWalker(w, this.pad, t, dt);
    const mid = s > 0 ? wayAt(s) : null;
    let floor = yardAt(w.x, w.z);
    if (mid) {
      const [tx, tz] = wayTo(s);
      floor = mid[1] + floorAt(s, -(w.x - mid[0]) * tz + (w.z - mid[2]) * tx);
    }
    camera.position.set(w.x, floor + eyesAt(w), w.z).applyMatrix4(this.frame3.matrixWorld);
    const sway = 0.004 * Math.sin((w.gone / 1.5) * Math.PI * 2);
    camera.rotation.set(
      Math.max(LOOK.down, w.pitch),
      MOUTH_AT.yaw + w.yaw,
      sway * Math.min(1, Math.abs(w.speed)),
      'YXZ',
    );
    camera.updateMatrixWorld();

    // Your eyes take a moment to get used to the dark, and to the day again.
    const { open, day } = eyesFor(w.z);
    const r = this.renderer;
    const k = dt ? 1 - Math.exp(-2.2 * dt) : 1;
    r.toneMappingExposure += (open - r.toneMappingExposure) * k;
    MINE_AIR.uDay.value.setRGB(1, 0.56, 0.29).multiplyScalar(day);
    this.open.visible = s < HIDDEN;
    this.sun.visible = this.open.visible;
    this.pit.material.uniforms.uPower.value = (r.toneMappingExposure / SEEN.open) ** 0.8;

    stepAir(t);
    this.mine.update(t, camera.position);
    this.push(t);
    this.brow.intensity = POWER.brow * Math.min(1, Math.max(0, -w.z / 3));
    this.shine(this.brow, camera.position, camera.getWorldDirection(new THREE.Vector3()));
    if (Math.abs(s - this.told) >= 1) {
      this.told = Math.round(s);
      this.onDeep(s);
    }
  }

  /** The one who pushes the cart, and the lamp on that brow: it is the one that shows in the dust. */
  private push(t: number) {
    const c = cartAt(t);
    const back = c.way === 1 ? -1 : 1;
    const s = c.s + back * 1.62;
    const { group, lamp, pose } = this.hand;
    group.position.set(...beside(s, 0, Math.max(0.02, floorAt(s, 0) + 0.03)));
    const [x, z] = wayTo(s);
    group.rotation.y = Math.atan2(-x * back, -z * back);
    pose(-c.s * back, 1, 0.12 * Math.sin(t * 0.5));
    group.updateWorldMatrix(true, true);
    const from = lamp.getWorldPosition(new THREE.Vector3());
    const to = lamp.getWorldDirection(new THREE.Vector3());
    to.y -= 0.12;
    to.normalize();
    this.shine(this.handLight, from.addScaledVector(to, 0.06), to);
    MINE_AIR.uHeadP.value.copy(from);
    MINE_AIR.uHeadD.value.copy(to);
    MINE_AIR.uHeadC.value.copy(BROW).multiplyScalar(82);
  }

  private shine(l: THREE.SpotLight, from: THREE.Vector3, to: THREE.Vector3) {
    l.position.copy(from);
    l.target.position.copy(from).addScaledVector(to, 5);
    l.target.updateMatrixWorld();
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.mine.dispose();
    this.open.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.geometry.dispose();
      for (const m of [o.material].flat()) m.dispose();
    });
    (this.pit.material.uniforms.uPit.value as THREE.Texture).dispose();
    for (const l of [this.sun, this.handLight, this.brow]) l.dispose();
    this.env.dispose();
    letGo(this.renderer);
  }
}
