/**
 * The robot soldiers before the Canyon Race, alive (docs/specs/drive-race-parade.md): they march up to
 * the riders, halt, salute, turn and march off to both sides, and salute whoever rides by. What they do
 * when is lib/art/space-race-drill.ts. All of the block share one pose, so all of them are a few
 * drawings; their looks come from the file (components/canyon/army-pack.ts).
 */

import * as THREE from 'three';
import { type ArmyName, jointsOf, pose, soldierBones } from '@/components/canyon/army';
import { ARMY_FILE, soldierShape } from '@/components/canyon/army-pack';
import { type FolkShape, LEVELS, type Level, loadFolk } from '@/components/canyon/folk-pack';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import type { RaceTrack } from '@/lib/art/race-track';
import { MARS_GROUND } from '@/lib/art/space';
import {
  ASIDE,
  attention,
  type Drill,
  drillAt,
  drillFor,
  EDGE,
  LEG_LONG,
  type Moment,
  type Pose,
  retreat,
  type Soldier,
  soldiers,
} from '@/lib/art/space-race-drill';
import { GROUNDS, openAt } from '@/lib/art/space-race-fans';
import { type DroneShot, lengthOf } from '@/lib/art/space-race-opening';
import { type Rally, yourRacer } from '@/lib/art/space-rally';
import { crowdSkin, lightAt } from './canyon-crowd';
import { AIR, AIR_GLSL } from './mars-air';

/** Nearer than this to the start line (m) they are there; nearer than this to them, in full. */
export const SEEN = { far: 1500, near: 60, phone: 26 } as const;
/** How big they stand by the track, of how they are built. */
const SIZE = LEG_LONG / 0.92;
/** A racer this near makes them step aside (m). */
const SCARE = 7;
/** Seconds after the go before they go back to the edges, and how far back their first file stands. */
const LEAVE = 6;
/** How far a stamp is heard (m). */
const HEARD = 220;

const LOOKS: ArmyName[] = ['first', 'second', 'third'];
const GENERALS: ArmyName[] = ['general', 'marshal'];
/** A general stands this much taller than his men. */
const TALL = 1.17;
const JOINTS = 17;

/** Their places in the pose they were drawn in, undone. */
const undo: THREE.Matrix4[] = [];
const bones = soldierBones();
const grow = new THREE.Matrix4().makeScale(SIZE, SIZE, SIZE);
const shrink = grow.clone().invert();
/** What each joint does to the points that hang from it. Two rows: the block, and the officer. */
function takePose(p: Pose, row: number, out: THREE.Matrix4[]) {
  const all = jointsOf(bones);
  if (!undo.length) {
    pose(bones, attention());
    for (const j of all) undo.push(j.matrixWorld.clone().invert());
  }
  pose(bones, p);
  all.forEach((j, i) => {
    out[row * JOINTS + i]
      .multiplyMatrices(j.matrixWorld, undo[i])
      .premultiply(grow)
      .multiply(shrink);
  });
}

const uJoint = { value: Array.from({ length: 2 * JOINTS }, () => new THREE.Matrix4()) };
const HANG = `attribute vec3 aHang; uniform mat4 uJoint[${2 * JOINTS}];
  mat4 hangs(float row) {
    int from = int(row + 0.5) * ${JOINTS};
    return uJoint[from + int(aHang.x + 0.5)] * aHang.z + uJoint[from + int(aHang.y + 0.5)] * (1.0 - aHang.z);
  }`;
const skin = () =>
  crowdSkin({
    key: 'canyon-army',
    pars: HANG,
    // Fresh from the barracks: less dust on them than on those who live by the track.
    dust: 0.12,
    bright: 0.34,
    uniforms: { uJoint },
    move: `mat4 hang = hangs(aWho.x);
        transformed = (hang * vec4(position, 1.0)).xyz; turned = mat3(hang) * normal;`,
  });

let dark: THREE.ShaderMaterial | null = null;
/** Their long shadows on the sand, every leg in them. Where two lie over each other it is no darker. */
function shade(): THREE.ShaderMaterial {
  dark ??= new THREE.ShaderMaterial({
    uniforms: { ...AIR, uJoint },
    vertexShader: `attribute vec2 aWho; attribute float aSlope; varying vec3 vP; ${HANG}
      void main(){
        vec4 w = modelMatrix * instanceMatrix * (hangs(aWho.x) * vec4(position, 1.0));
        float foot = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).y;
        float up = max(0.0, w.y - foot);
        w.xz -= vec2(${MARS_LIGHT[0].toFixed(4)}, ${MARS_LIGHT[2].toFixed(4)}) / ${MARS_LIGHT[1].toFixed(4)} * up;
        w.y = foot + 0.1 + aSlope * up;
        vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; gl_Position.z -= 0.0004 * gl_Position.w;
      }`,
    fragmentShader: `varying vec3 vP; ${AIR_GLSL}
      void main(){ gl_FragColor = vec4(marsAir(marsLit(vec3(0.33, 0.165, 0.09)), vP), 1.0); }`,
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    fog: false,
    toneMapped: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.MinEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
  });
  return dark;
}

export interface ArmyMoment {
  /** The race you are in on this track, or null. */
  rally: Rally | null;
  /** The film before it, and how far it is (s); null once it is over. */
  film: { shots: DroneShot[]; t: number } | null;
  dt: number;
  camera: THREE.Camera;
}

export interface ArmyView {
  group: THREE.Group;
  /** Where each of them stands now, in the world: the officer first. */
  readonly at: THREE.Vector3[];
  /** How loud all their boots came down in this step, 0 to 1. */
  readonly stamp: number;
  /** Gives them their looks, once the file has come. */
  dress(shapes: Map<string, FolkShape>): void;
  update(now: ArmyMoment): void;
}

interface Lot {
  who: number[];
  meshes: Record<Level, [body: THREE.InstancedMesh, shadow: THREE.InstancedMesh]>;
}

export function armyView(track: RaceTrack, phone = false): ArmyView {
  const group = new THREE.Group();
  group.name = 'army';
  group.position.y = MARS_GROUND;
  const start = track.gates[0];
  const men = soldiers(phone);
  const line = new THREE.Vector3(start.x, MARS_GROUND + track.floor(start.x, start.z), start.z);
  /** A place told from the line, over the desert floor, and the way the track runs there. */
  const place = (along: number, left: number) => {
    const c = track.at(start.s + along);
    const [x, z] = [c.x + Math.cos(c.yaw) * left, c.z - Math.sin(c.yaw) * left];
    return { x, y: track.floor(x, z), z, yaw: c.yaw };
  };
  const nameOf = (m: Soldier): ArmyName => {
    if (m.officer) return 'officer';
    return m.general ? GENERALS[m.side > 0 ? 0 : 1] : LOOKS[m.look];
  };

  const lots: Lot[] = [];
  const at = men.map(() => new THREE.Vector3());
  const dodge = men.map(() => 0);
  const [eye, o] = [new THREE.Vector3(), new THREE.Object3D()];
  let race: Rally | null = null;
  let drill: Drill | null = null;
  /** Seconds since the film began, when it was cut short, and when they began to go back. */
  let clock = 0;
  let long = 0;
  let cut: number | null = null;
  let back: number | null = null;
  let boots = 0;
  let stamp = 0;

  const momentNow = (rally: Rally | null): Moment => {
    if (!drill || !rally) {
      // Nobody to salute: at ease by the way.
      const p = attention();
      return { ahead: 0, out: EDGE, turn: -1, pose: p, officer: p, boots: 0 };
    }
    if (back !== null) return retreat(GROUNDS[track.id].back - ASIDE - 7, clock - back);
    return drillAt(drill, clock, cut);
  };

  loadFolk(ARMY_FILE)
    .then((shapes) => view.dress(shapes))
    .catch((e) => console.error('The soldiers did not load', e));

  const view: ArmyView = {
    group,
    at,
    get stamp() {
      return stamp;
    },
    dress(shapes) {
      for (const name of ['officer', ...LOOKS, ...GENERALS] as ArmyName[]) {
        const who = men.flatMap((m, i) => (nameOf(m) === name ? [i] : []));
        if (!who.length) continue;
        const make = (level: Level): Lot['meshes'][Level] => {
          const geo = soldierShape(shapes, name, level, SIZE);
          for (const [key, size] of [
            ['aLit', 3],
            ['aWho', 2],
            ['aDye', 3],
            ['aSlope', 1],
          ] as const)
            geo.setAttribute(
              key,
              new THREE.InstancedBufferAttribute(new Float32Array(who.length * size), size),
            );
          const body = new THREE.InstancedMesh(geo, skin(), who.length);
          const shadow = new THREE.InstancedMesh(geo, shade(), who.length);
          shadow.instanceMatrix = body.instanceMatrix;
          shadow.renderOrder = 4;
          body.name = `${name} ${level}`;
          shadow.name = `${name} ${level} shadow`;
          who.forEach((_, i) => {
            geo.attributes.aWho.setX(i, name === 'officer' ? 1 : 0);
            geo.attributes.aDye.setXYZ(i, 1, 1, 1);
          });
          for (const m of [body, shadow]) {
            m.frustumCulled = false;
            m.visible = false;
            group.add(m);
          }
          return [body, shadow];
        };
        lots.push({ who, meshes: { near: make('near'), far: make('far') } });
      }
    },
    update({ rally, film, dt, camera }) {
      camera.getWorldPosition(eye);
      const far = eye.distanceTo(line);
      group.visible = far < SEEN.far;
      stamp = 0;
      if (rally !== race) {
        race = rally;
        drill = null;
        cut = null;
        back = null;
        clock = 0;
        dodge.fill(0);
      }
      if (film) {
        drill ??= drillFor(film.shots);
        long = lengthOf(film.shots);
        clock = film.t;
      } else if (rally) {
        drill ??= drillFor([]);
        if (cut === null && clock < long - 0.1) cut = clock;
        clock += dt;
      }
      const racing = !!rally && rally.phase !== 'grid';
      if (racing && back === null && rally.time > LEAVE && yourRacer(rally).way > 40) back = clock;
      if (!group.visible) return;

      const now = momentNow(rally);
      takePose(now.pose, 0, uJoint.value);
      takePose(now.officer, 1, uJoint.value);
      const lead = racing ? Math.max(...rally.racers.map((c) => c.way)) : 0;
      men.forEach((m, i) => {
        const made = racing ? (ASIDE - EDGE) * openAt(m.at[0], lead, rally.time) : 0;
        const left = m.at[1] + m.side * (now.out + made);
        let spot = place(m.at[0] + now.ahead, left + m.side * dodge[i]);
        let fright = 0;
        if (racing)
          for (const c of rally.racers)
            fright = Math.max(fright, SCARE - Math.hypot(c.pos[0] - spot.x, c.pos[2] - spot.z));
        if (fright > 0) dodge[i] += fright * Math.min(1, dt * 14);
        else dodge[i] *= Math.max(0, 1 - dt * 0.8);
        if (dodge[i] > 0.02) spot = place(m.at[0] + now.ahead, left + m.side * dodge[i]);
        at[i].set(spot.x, spot.y + MARS_GROUND, spot.z);
        o.position.set(spot.x, spot.y, spot.z);
        o.rotation.set(0, spot.yaw + Math.PI - (m.side * now.turn * Math.PI) / 2, 0);
        o.scale.setScalar(m.general ? TALL : 1);
        o.updateMatrix();
        // How the sand rises where his shadow falls, for each metre of him.
        const reach = 1.5 / MARS_LIGHT[1];
        const tip = track.floor(spot.x - MARS_LIGHT[0] * reach, spot.z - MARS_LIGHT[2] * reach);
        const lit = lightAt(spot.x, spot.y, spot.z);
        for (const lot of lots) {
          const n = lot.who.indexOf(i);
          if (n < 0) continue;
          for (const level of LEVELS) {
            const [body] = lot.meshes[level];
            body.setMatrixAt(n, o.matrix);
            const { aLit, aSlope } = body.geometry.attributes;
            aLit.setXYZ(n, ...lit);
            aSlope.setX(n, (tip - spot.y) / 1.5);
          }
        }
      });
      const close = Math.min(...at.map((p) => p.distanceTo(eye)));
      const level: Level = close < (phone ? SEEN.phone : SEEN.near) ? 'near' : 'far';
      for (const { meshes } of lots)
        for (const l of LEVELS) {
          const [body, shadow] = meshes[l];
          body.visible = l === level;
          shadow.visible = l === level;
          if (l !== level) continue;
          const { aLit, aSlope } = body.geometry.attributes;
          for (const a of [body.instanceMatrix, aLit, aSlope]) a.needsUpdate = true;
        }
      if (now.boots > boots && rally && now.boots - boots < 5)
        stamp = Math.max(0, 1 - close / HEARD) ** 2;
      boots = now.boots;
    },
  };
  return view;
}
