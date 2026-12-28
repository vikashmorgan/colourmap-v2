/**
 * The stage of the opponents menu (docs/specs/drive-arena.md, Choosing opponents): every Delta
 * Hero stands in a torch-lit half circle; the one you pick steps forward into the light and does
 * his introduction (his `intro` move, played as a pose) while the others breathe in the shade.
 */

import * as THREE from 'three';
import { dropPictures, letGo } from '@/components/space/let-go';

import { DELTA, type DeltaId, deltaById } from '@/lib/art/delta';
import { buildDelta } from '../drive/delta';
import { type DeltaView, REST_POSE } from '../drive/delta-rig';
import { warmEnv } from './scene';

/** How long an introduction lasts, in seconds. */
export const INTRO_TIME = 2.6;

/**
 * The strike value through an introduction: the move loads up (arms, claws, beer raised), holds
 * there for the show, then plays out and eases back to rest. 0 outside it.
 */
export function introStrike(t: number): number {
  if (t <= 0 || t >= INTRO_TIME) return 0;
  const smooth = (k: number) => k * k * (3 - 2 * k);
  if (t < 0.5) return 0.4 * smooth(t / 0.5);
  if (t < 1.7) return 0.4;
  return 0.4 + 0.6 * smooth(Math.min(1, (t - 1.7) / 0.7));
}

/**
 * Where each hero stands: the picked one front and centre, the others in a half circle behind
 * him, in the menu's order, facing the camera.
 */
export function stageSpots(ids: DeltaId[], focus: DeltaId) {
  const rest = ids.filter((id) => id !== focus);
  const spots = new Map<DeltaId, { x: number; z: number }>();
  spots.set(focus, { x: 0, z: 1.6 });
  rest.forEach((id, i) => {
    const a = rest.length > 1 ? -1.15 + (2.3 * i) / (rest.length - 1) : 0;
    spots.set(id, { x: Math.sin(a) * 3.6, z: -Math.cos(a) * 2.4 - 0.6 });
  });
  return spots;
}

interface Actor {
  id: DeltaId;
  view: DeltaView;
  x: number;
  z: number;
}

export class Showcase {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
  private actors: Actor[] = [];
  private spot = new THREE.SpotLight('#ffd9a0', 60, 14, 0.42, 0.6, 1.4);
  private focusId: DeltaId;
  private introAt = 0;
  private time = 0;
  private raf = 0;
  private last = 0;
  private env: THREE.Texture;

  constructor(canvas: HTMLCanvasElement, focus: DeltaId = 'krabir') {
    const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.1;
    this.renderer = r;
    this.env = warmEnv(r);
    this.focusId = focus;
    this.build();
    this.focus(focus);
  }

  private build() {
    const s = this.scene;
    s.background = new THREE.Color('#1a0d06');
    s.fog = new THREE.Fog('#1a0d06', 12, 26);
    const sand = new THREE.Mesh(
      new THREE.CircleGeometry(9, 48),
      new THREE.MeshStandardMaterial({ color: '#7a5634', roughness: 1 }),
    );
    sand.rotation.x = -Math.PI / 2;
    s.add(sand);
    s.add(new THREE.HemisphereLight('#ffcf9a', '#3a2010', 1.1));
    // Two torches behind the half circle, and a spotlight on the one stepping forward.
    for (const x of [-5, 5]) {
      const torch = new THREE.PointLight('#ff9a40', 40, 12, 1.4);
      torch.position.set(x, 2.8, -1.5);
      s.add(torch);
      const flame = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 12, 8),
        new THREE.MeshBasicMaterial({ color: '#ffc060' }),
      );
      flame.position.copy(torch.position);
      s.add(flame);
    }
    this.spot.position.set(0, 7, 5);
    this.spot.target.position.set(0, 0.8, 1.6);
    s.add(this.spot, this.spot.target);
    for (const d of DELTA) {
      const view = buildDelta(d.id, this.env);
      s.add(view.group);
      this.actors.push({ id: d.id, view, x: 0, z: -3 });
    }
    const spots = stageSpots(DELTA_ORDER(), this.focusId);
    for (const a of this.actors) {
      const p = spots.get(a.id);
      if (p) {
        a.x = p.x;
        a.z = p.z;
      }
    }
  }

  /** Brings a hero forward for his introduction. */
  focus(id: DeltaId) {
    this.focusId = id;
    this.introAt = this.time;
  }

  get focused() {
    return this.focusId;
  }

  resize(w: number, h: number) {
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / Math.max(1, h);
    // A narrow stage pulls back so the half circle still shows.
    const back = this.camera.aspect < 0.8 ? 1.45 : this.camera.aspect < 1.2 ? 1.15 : 1;
    this.camera.position.set(0, 2.1, 8.2 * back);
    this.camera.lookAt(0, 1.45, 0);
    this.camera.updateProjectionMatrix();
  }

  start() {
    this.last = performance.now();
    const loop = (now: number) => {
      this.raf = requestAnimationFrame(loop);
      this.frame(Math.min(0.05, (now - this.last) / 1000));
      this.last = now;
    };
    this.raf = requestAnimationFrame(loop);
  }

  /** Moves everyone one step and draws. Exposed so tests and screenshots can step it. */
  frame(dt: number) {
    this.time += dt;
    const spots = stageSpots(DELTA_ORDER(), this.focusId);
    const into = this.time - this.introAt;
    for (const a of this.actors) {
      const p = spots.get(a.id);
      if (!p) continue;
      const k = 1 - Math.exp(-dt * 4);
      const dx = p.x - a.x;
      const dz = p.z - a.z;
      a.x += dx * k;
      a.z += dz * k;
      const walking = Math.min(1, Math.hypot(dx, dz) * 1.5);
      const g = a.view.group;
      g.position.set(a.x, 0, a.z);
      // Face the camera; turn toward where they walk while they walk.
      const toCam = Math.atan2(-a.x, 9 - a.z);
      g.rotation.y = walking > 0.3 ? Math.atan2(dx, dz) : toCam;
      const mine = a.id === this.focusId && walking < 0.6;
      const spec = deltaById(a.id);
      a.view.update(
        this.time + spec.hp,
        walking,
        mine ? introStrike(into) : 0,
        mine && into < INTRO_TIME ? { ...REST_POSE, move: spec.intro } : REST_POSE,
      );
      // He starts his introduction once he has stepped forward.
      if (a.id === this.focusId && walking >= 0.6) this.introAt = this.time;
    }
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    dropPictures(this.renderer, this.scene);
    for (const a of this.actors) a.view.dispose();
    this.env.dispose();
    letGo(this.renderer);
  }
}

const DELTA_ORDER = () => DELTA.map((d) => d.id);
