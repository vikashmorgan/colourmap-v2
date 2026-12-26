/**
 * The radio tower as a place for the blade fight (docs/specs/drive-radio-tower.md): the mountain in
 * the real Mars, the robots' fort, the storm the dish calls down, and the four views worth a
 * photograph: the tower as you first see it, the dish as it turns, the sky at its head, and all of
 * Mars from the end of the gangway. Loaded only when you come here.
 */

import * as THREE from 'three';
import { Streaks } from '@/components/blade/light';
import type { Place, Shot } from '@/components/blade/place';
import { groundBlob } from '@/components/drive/vehicles';
import { freeAll } from '@/components/space/arena-kit';
import { AIR, skyToward } from '@/components/space/mars-air';
import { MARS_FOG, MARS_SKY, MARS_SUNLIGHT, marsWorld } from '@/components/space/mars-props';
import { rebelTown } from '@/components/space/rebel-town';
import { BODIES, type Duel, type Vec2 } from '@/lib/art/blade-duel';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { DISH, DISH_WON, LOOKOUT, PEAK } from '@/lib/art/radio-tower';
import { MARS_GROUND } from '@/lib/art/space';
import {
  keepAtTower,
  LAST_FIGHT,
  onTop,
  RIFLE,
  SIZE,
  STORM,
  TOWER_FIGHT,
  towerFloor,
  towerShift,
  towerWon,
} from '@/lib/art/tower-fight';
import { type TowerBeast, towerBeast } from './beast';
import { mountain } from './mountain';
import { radioTower } from './radio-tower';

/** Late in the day, never quite evening. */
const DUSK = 0.55;
/** How long the dish takes to turn once it is yours (s): two breaths of the music. */
export const TURN = 9;
/** The first look at the tower (s), and how long the camera takes from there to your shoulder. */
export const FIRST = { hold: 3.2, glide: 2.6 };

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const ease = (u: number) => THREE.MathUtils.smoothstep(u, 0, 1);
const RED = new THREE.Color(1, 0.1, 0.03);
const HOT = new THREE.Color(1, 0.36, 0.14);
const STORM_LIGHT = new THREE.Color(1, 0.78, 0.52);

/** A ring that fills as the lightning gathers over it. */
function warning(): THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(STORM.r * 2.2, STORM.r * 2.2).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      uniforms: { uAge: { value: -1 } },
      vertexShader:
        'varying vec2 vP; void main(){ vP = (uv - 0.5) * 2.2; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uAge; varying vec2 vP;
        void main(){
          float r = length(vP); float on = clamp(uAge / ${STORM.wind.toFixed(2)}, 0.0, 1.0);
          float a = atan(vP.y, vP.x);
          float edge = smoothstep(0.05, 0.0, abs(r - 1.0)) * (0.7 + 0.3 * sin(a * 24.0 + uAge * 9.0));
          float fill = smoothstep(1.0, 0.9, r) * smoothstep(on - 0.25, on, 1.0 - abs(r - on)) * 0.3;
          float burnt = exp(-r * 2.6) * smoothstep(1.08, 0.7, r) * smoothstep(${STORM.over.toFixed(2)}, ${STORM.wind.toFixed(2)}, uAge) * step(${STORM.wind.toFixed(2)}, uAge) * 1.6;
          float before = 1.0 - step(${STORM.wind.toFixed(2)}, uAge);
          gl_FragColor = vec4(vec3(1.0, 0.42, 0.14) * ((edge + fill) * before * (0.4 + 0.6 * on) + burnt), 1.0);
        }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    }),
  );
  m.position.y = 0.06;
  m.visible = false;
  m.renderOrder = 3;
  return m;
}

/** Long shadows of the low sun, one under each of them: cheaper than casting them, and always there. */
function longShadows(n: number) {
  const group = new THREE.Group();
  const all = Array.from({ length: n }, () => {
    const m = groundBlob('#1a0a06', 1, 1, false, 0.6);
    m.rotation.set(-Math.PI / 2, 0, Math.atan2(MARS_LIGHT[0], MARS_LIGHT[2]));
    m.renderOrder = 1;
    m.visible = false;
    group.add(m);
    return m;
  });
  const flat = Math.hypot(MARS_LIGHT[0], MARS_LIGHT[2]);
  const away: Vec2 = [-MARS_LIGHT[0] / flat, -MARS_LIGHT[2] / flat];
  return {
    group,
    draw(d: Duel, over: (p: Vec2) => number) {
      const them = [d.you, ...d.foes];
      all.forEach((m, i) => {
        const f = them[i];
        m.visible = !!f && f.act !== 'down';
        if (!f) return;
        const { r } = BODIES[f.kind];
        const long = 3 + r * 4;
        // Off the ground its shadow runs away from it.
        const off = long * 0.4 + f.y * 2.4;
        const at: Vec2 = [f.pos[0] + away[0] * off, f.pos[1] + away[1] * off];
        m.position.set(at[0], over(f.pos) + 0.035, at[1]);
        m.scale.set(1 + r * 1.7, long * 1.3, 1);
        (m.material as THREE.MeshBasicMaterial).opacity = 0.62 / (1 + f.y * 0.5);
      });
    },
  };
}

/** `light`: a coarser mountain, for a phone. */
export function towerPlace(renderer: THREE.WebGLRenderer, light: boolean): Place {
  const group = new THREE.Group();
  const stage = new THREE.Group();
  stage.scale.setScalar(SIZE);
  const world = marsWorld();
  // The town in the crashed ship lies in the view from the top; the desert there is level.
  const town = rebelTown(() => MARS_GROUND);
  const hill = mountain(light ? { round: 380, rings: 170 } : { round: 640, rings: 280 });
  const tower = radioTower();
  group.add(world.group, town, hill, tower.group, stage);

  const L = MARS_SUNLIGHT;
  const sun = new THREE.DirectionalLight(L.sun, L.power * (1 - 0.3 * DUSK));
  const mid = V(PEAK.x, MARS_GROUND + PEAK.high + 26, PEAK.z);
  sun.position.copy(mid).addScaledVector(V(...MARS_LIGHT), 600);
  sun.target.position.copy(mid);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(light ? 2048 : 4096);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.05;
  const lens = sun.shadow.camera;
  [lens.left, lens.right, lens.top, lens.bottom, lens.near, lens.far] = [-95, 95, 95, -95, 1, 1400];
  // The tower's shadow is drawn once, before anybody has come: nothing that throws one moves.
  sun.shadow.autoUpdate = false;
  sun.shadow.needsUpdate = true;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const sky = new THREE.HemisphereLight(L.sky, L.sand, L.fill * (1 - 0.35 * DUSK));
  // The fires in the yard, on whoever stands by them.
  const fire = new THREE.PointLight('#ff9040', 0, 70, 1.4);
  fire.position.set(PEAK.x, MARS_GROUND + PEAK.high + 9, PEAK.z);
  const strike = new THREE.PointLight(STORM_LIGHT, 0, 40, 1.2);
  group.add(sun, sun.target, sky, fire);
  stage.add(strike);
  for (const o of [world.group, town])
    o.traverse((m) => {
      m.castShadow = m.receiveShadow = false;
    });

  const bolts = new Streaks(90);
  bolts.mesh.renderOrder = 6;
  const ring = warning();
  const shadows = longShadows(6);
  stage.add(bolts.mesh, ring, shadows.group);

  const fog = new THREE.FogExp2(MARS_SKY, MARS_FOG);
  const beasts: TowerBeast[] = [];
  let ground = 0;
  let you: Vec2 = [0, 0];
  let open = 0;
  let onHigh = false;
  let since = 0;
  /** Since the last of them fell, and since you stood at the end of the gangway (s). */
  let won = -1;
  let there = -1;
  let t = 0;
  const [from, to] = [DISH.way, DISH_WON].map((w) =>
    new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(...w).normalize()),
  );
  const over = (p: Vec2) => (towerFloor(p) - ground) / SIZE;
  /** A spot of the world, `up` metres over the mountain's foot, as the stage has it now. */
  const seen = (x: number, up: number, z: number) =>
    V(PEAK.x + x, MARS_GROUND + up, PEAK.z + z)
      .sub(stage.position)
      .divideScalar(SIZE);

  /** Stands the fight where you are: its floor is always the ground under your feet. */
  const stand = (p: Vec2, dt: number) => {
    const want = towerFloor(p);
    const top = onTop(p);
    ground = top !== onHigh || dt <= 0 ? want : ground + (want - ground) * (1 - Math.exp(-16 * dt));
    onHigh = top;
    const [x, z] = towerShift(p);
    stage.position.set(PEAK.x + x, MARS_GROUND + ground, PEAK.z + z);
    stage.updateWorldMatrix(false, true);
  };
  stand(TOWER_FIGHT.start(0), 0);

  const shoot = (d: Duel) => {
    for (const h of d.hung) {
      if (!h.dir || h.move !== 'cut1' || h.y !== 1.5) continue;
      const at = V(h.pos[0], h.y + over(h.pos), h.pos[1]);
      const back = at.clone().sub(V(h.dir[0] * 1.9, 0, h.dir[1] * 1.9));
      bolts.add(back, at, 0.2, h.mine ? HOT : RED, 1.6, 0.35);
    }
    // Before it shoots a thin red line finds you, and grows sure of itself.
    for (const f of d.foes) {
      if (f.kind !== 'lookout' || f.act !== 'aim') continue;
      const u = Math.min(1, f.t / RIFLE.aim);
      const y = 1.42 + over(f.pos);
      const way = V(Math.sin(f.yaw), 0, Math.cos(f.yaw));
      const a = V(f.pos[0], y, f.pos[1]).addScaledVector(way, 1.5);
      bolts.add(
        a,
        a.clone().addScaledVector(way, RIFLE.most * ease(u * 3)),
        0.035 + 0.04 * u,
        RED,
        0.25 + 0.9 * u ** 3,
      );
    }
  };

  /** Lightning: from the dish's rim down into the ring, never twice the same way. */
  const lightning = (at: Vec2, age: number) => {
    const u = (age - STORM.wind) / 0.42;
    if (u < 0 || u > 1) return;
    const jump = Math.floor(age * 24);
    const k = (1 - u) ** 1.5 * (0.75 + 0.25 * Math.sin(age * 90));
    const foot = V(at[0], over(at), at[1]);
    const head = seen(DISH.at[0], PEAK.high + DISH.at[1] - 4, DISH.at[2]);
    for (let s = 0; s < 3; s++) {
      let last = head.clone();
      const n = 13;
      for (let i = 1; i <= n; i++) {
        const w = i / n;
        const next = head.clone().lerp(foot, w);
        const wild = (s ? 5.5 : 3) * Math.sin(w * Math.PI) + 0.12;
        const h = (j: number) =>
          (Math.abs(Math.sin((i * 12.9 + j * 78.2 + s * 31 + jump * 7.7) * 43.7)) * 91.3) % 1;
        next.add(V((h(1) - 0.5) * wild, (h(2) - 0.5) * wild * 0.6, (h(3) - 0.5) * wild));
        bolts.add(last, next, s ? 0.22 : 0.6, STORM_LIGHT, (s ? 0.6 : 2) * k, s ? 0.1 : 0.3);
        last = next;
      }
    }
    strike.position.copy(foot).setY(foot.y + 3);
    strike.intensity = 85 * k;
  };

  let called: { at: Vec2; age: number } | null = null;
  const shot: Shot = { pos: V(0, 0, 0), look: V(0, 0, 0), fov: 40, k: 0 };

  return {
    group,
    stage,
    sunlit: true,
    far: 26000,
    power: STORM,
    floor: true,
    background: new THREE.Color(MARS_SKY),
    fog,
    quest: TOWER_FIGHT,
    beasts: {
      cast: [
        ['climber', 3],
        ['lookout', 2],
        ['furnace', 1],
        ['operator', 1],
      ],
      build(kind, env) {
        const b = towerBeast(kind, env, () => ground);
        beasts.push(b);
        return b;
      },
    },
    follow(d, dt) {
      t += dt;
      you = d.you.pos;
      open = d.wait >= 0 ? d.stage + 1 : d.stage;
      stand(you, dt);
      shadows.draw(d, over);
      // Cut in two, its fire goes out with it.
      for (const b of beasts) if (!b.group.visible) b.heart.value *= Math.exp(-2.5 * dt);
      won = towerWon(d) ? Math.max(0, won) + dt : -1;
      there = d.over === 'won' ? Math.max(0, there) + dt : -1;
      since =
        d.stage < 0 || (d.stage === 0 && d.foes.length === 0) ? since + dt : Math.max(since, 99);
      tower.red(won < 0 ? 1 : Math.max(0, 1 - won / 0.7) * (0.6 + 0.4 * Math.sin(won * 40)));
      tower.dish.quaternion.slerpQuaternions(from, to, won < 0 ? 0 : ease((won - 1.6) / TURN));
      shoot(d);
      if (called) lightning(called.at, called.age);
      bolts.flush();
      bolts.clear();
    },
    force(at, age) {
      called = age >= 0 && age < STORM.over ? { at: [...at], age } : null;
      ring.visible = called !== null;
      ring.position.set(at[0], over(at) + 0.07, at[1]);
      ring.material.uniforms.uAge.value = age;
      if (!called || age < STORM.wind) strike.intensity = 0;
    },
    eye(pos) {
      const [x, z] = keepAtTower([pos.x, pos.z], open, onHigh ? 6 : 2);
      const floor = Math.max(towerFloor([x, z]), onHigh ? ground : 0);
      return pos.set(x, Math.max(pos.y, (floor - ground) / SIZE + 1.1), z);
    },
    calm: () => won > 2,
    shot(d, _dt, gaze, tall) {
      // The first look: low on the path, a long lens, you small under the tower and its red light.
      const k = 1 - ease((since - FIRST.hold) / FIRST.glide);
      if (k > 0.001) {
        const way = seen(0, 0, 0)
          .setY(0)
          .sub(V(you[0], 0, you[1]))
          .normalize();
        const side = V(-way.z, 0, way.x);
        shot.pos
          .set(you[0], 0.9, you[1])
          .addScaledVector(way, -(tall ? 9 : 7.5) + since * 0.2)
          .addScaledVector(side, tall ? 0.8 : 2.4);
        shot.look
          .copy(shot.pos)
          .add(way)
          .setY(shot.pos.y + Math.tan(tall ? 0.56 : 0.5));
        shot.fov = tall ? 82 : 68;
        shot.k = k;
        return shot;
      }
      if (there >= 0) {
        // All of Mars: you at the edge, a third into the picture, the view turning slowly past you.
        const slow = 0.42 * Math.sin(there * 0.045);
        const a = LOOKOUT.way + slow + gaze[0];
        const out = V(Math.cos(a), 0, Math.sin(a));
        const side = V(-out.z, 0, out.x);
        shot.pos
          .set(you[0], 2.35 - 0.5 * ease(there / 14) + d.you.y, you[1])
          .addScaledVector(out, -(tall ? 8 : 6.4))
          .addScaledVector(side, tall ? 0.9 : 2.3);
        shot.look
          .copy(shot.pos)
          .addScaledVector(out, 30)
          .addScaledVector(side, tall ? 0.6 : 0);
        shot.look.y = shot.pos.y - 3.6 + 30 * Math.tan(gaze[1]);
        shot.fov = tall ? 66 : 50;
        shot.k = ease(there / 5);
        return shot;
      }
      if (won > 0.9 && d.stage === LAST_FIGHT && won < 8.4) {
        // The dish wakes: from beside you, up along the tower to it.
        const head = seen(DISH.at[0], PEAK.high + DISH.at[1], DISH.at[2]);
        const way = V(you[0], 0, you[1]).normalize();
        shot.pos.set(you[0], 1.1, you[1]).addScaledVector(way, tall ? 6 : 4.6);
        shot.pos.addScaledVector(V(-way.z, 0, way.x), 2.6);
        shot.look.copy(V(you[0], 2, you[1]).lerp(head, 0.6));
        shot.fov = tall ? 84 : 70;
        shot.k = ease((won - 0.9) / 1.8) * (1 - ease((won - 6.2) / 2.2));
        return shot;
      }
      return null;
    },
    step(time, _dt, _hits, camera) {
      world.update(time, camera);
      AIR.uDusk.value = DUSK;
      AIR.uGloom.value = 0;
      fire.intensity = 60 * (0.85 + 0.1 * Math.sin(t * 9) + 0.05 * Math.sin(t * 23));
      if (camera)
        skyToward(
          camera.getWorldDirection(V(0, 0, 0)),
          camera.getWorldPosition(V(0, 0, 0)),
          fog.color,
        );
    },
    dispose() {
      AIR.uDusk.value = 0;
      freeAll(group);
    },
  };
}
