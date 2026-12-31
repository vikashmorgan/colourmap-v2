/**
 * The crowd at the start of a race on Mars, alive (docs/specs/drive-race-start.md): fans who jump
 * and wave close to the riders, red smoke, and the little robots with the flags (race-kids.ts). Once
 * the riders are gone everybody goes back to the edges, and whoever a racer comes too near to jumps aside. Who stands where: lib/art/space-race-fans.ts.
 * The people are the canyon's own (canyon-crowd.ts).
 */

import * as THREE from 'three';
import type { FolkName } from '@/components/canyon/folk';
import { loadFolk } from '@/components/canyon/folk-pack';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import type { RaceTrack } from '@/lib/art/race-track';
import { MARS_GROUND } from '@/lib/art/space';
import { type Fan, fansAt, GROUNDS, openAt, pressAt } from '@/lib/art/space-race-fans';
import { type Rally, yourRacer } from '@/lib/art/space-rally';
import { type CrowdView, crowdView, DYES, type Person } from './canyon-crowd';
import { AIR, AIR_GLSL } from './mars-air';
import { kidsView } from './race-kids';
import { redSmoke, type Torch } from './race-smoke';

/** Nearer than this to the start line (m) they are there at all. */
export const SEEN = 1500;
/** How fast they go back once the riders are gone (m/s). */
const PACE = 7;
/** A racer this near makes them jump aside (m). */
const SCARE = 9;

const CHEERS: FolkName[] = ['ace', 'veteran', 'marshal'];
const WAVES: FolkName[] = ['ace', 'veteran', 'marshal', 'keeper'];

/** Where the raised hand is, before a body and to its left, for each thing they do (m). */
const HAND = { cheer: [-0.56, 2.75, 0.18], wave: [-0.66, 2.8, 0.12] };

type Moment = {
  /** The race you are in on this track, or null. */
  rally: Rally | null;
  /** The drone is still filming. */
  film: boolean;
  /** The film is about to end: the way before the riders belongs to the little ones. */
  clear: boolean;
  /** After the race: nobody runs about with flags where the winners are. */
  party?: boolean;
  t: number;
  dt: number;
  camera: THREE.Camera;
};

/** Where the shadow of somebody who is not there goes. */
const BELOW: [number, number, number] = [0, -1e4, 0];

export interface FansView {
  group: THREE.Group;
  /** How loud they are where you are, 0 to 1. */
  readonly loud: number;
  update(now: Moment): void;
}

interface One {
  fan: Fan;
  person: Person;
  /** Along and left, now. */
  at: [number, number];
  /** How far it was pushed aside, to its own side. */
  dodge: number;
  /** Where that is on Mars, and for which place it was worked out. */
  spot: { at: [number, number, number]; yaw: number };
  told: [number, number];
  /** Seconds after the go before they walk back. */
  waits: number;
  torch: Torch | null;
}

const near = (from: number, to: number, k: number) =>
  from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;

/** What they throw on the sand: a long soft shadow away from the sun, one drawing for all. */
function shadows(many: number): {
  mesh: THREE.InstancedMesh;
  put(all: (readonly [number, number, number])[]): void;
} {
  const flat = Math.hypot(MARS_LIGHT[0], MARS_LIGHT[2]);
  const away = Math.atan2(-MARS_LIGHT[0] / flat, -MARS_LIGHT[2] / flat);
  const g = new THREE.PlaneGeometry(1.5, 5.2).rotateX(-Math.PI / 2).translate(0, 0, 2.1);
  const mesh = new THREE.InstancedMesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: AIR,
      vertexShader: `varying vec2 vU; varying vec3 vP; void main(){ vU = uv; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; gl_Position.z -= 0.0004 * gl_Position.w; }`,
      fragmentShader: `varying vec2 vU; varying vec3 vP; ${AIR_GLSL}
        void main(){
          vec2 q = vec2(abs(vU.x - 0.5) * 2.0, 1.0 - vU.y);
          float a = smoothstep(1.0, 0.1, length(vec2(q.x, max(0.0, 0.3 - q.y) * 3.0))) * smoothstep(1.0, 0.25, q.y);
          gl_FragColor = vec4(marsAir(marsLit(vec3(0.15, 0.065, 0.04)), vP), a * 0.6);
        }`,
      transparent: true,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    }),
    many,
  );
  mesh.name = 'shadows';
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  const o = new THREE.Object3D();
  o.rotation.y = away;
  return {
    mesh,
    put(all) {
      all.forEach(([x, y, z], i) => {
        o.position.set(x, y + 0.12, z);
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

export function fansView(track: RaceTrack, phone = false): FansView {
  const group = new THREE.Group();
  group.name = 'fans';
  const start = track.gates[0];
  const ground = GROUNDS[track.id];
  /** A place told from the line, over the desert floor, and the way the track runs there. */
  const place = (along: number, left: number): { at: [number, number, number]; yaw: number } => {
    const c = track.at(start.s + along);
    const [x, z] = [c.x + Math.cos(c.yaw) * left, c.z - Math.sin(c.yaw) * left];
    return { at: [x, track.floor(x, z), z], yaw: c.yaw };
  };

  const one = (fan: Fan): One => {
    const from = fan.mood === 'cheer' ? CHEERS : WAVES;
    const { look, beat } = fan;
    const tall = 0.93 + 0.17 * ((look * 7.3) % 1);
    const spot = place(...fan.close);
    return {
      fan,
      person: {
        name: from[Math.floor(((look * 13.7) % 1) * from.length)],
        mood: fan.mood,
        at: spot.at,
        yaw: spot.yaw,
        size: [tall, tall],
        lit: [1, 1, 0],
        beat,
        lively: 3,
        dye: DYES[Math.floor(((look * 17.7) % 1) * DYES.length)],
      },
      at: [...fan.close],
      spot,
      told: [...fan.close],
      dodge: 0,
      waits: 3 + 5 * beat,
      torch: fan.torch ? { at: new THREE.Vector3(), size: 1 } : null,
    };
  };
  const all = fansAt(track.id, phone).map(one);
  const kids = kidsView(track, place, phone);

  // Pots on the ground between the rows, for the thick of it.
  const pots = [-70, -46, -20, 6].flatMap((along, i) =>
    [1, -1].map((side) => ({ along: along + 5 * side, side, size: 2 + 0.5 * ((i * 0.6) % 1) })),
  );
  const potsAt = pots.map((p): Torch => ({ at: new THREE.Vector3(), size: p.size }));
  const people: CrowdView = crowdView(
    all.map((a) => a.person),
    phone,
  );
  loadFolk()
    .then((shapes) => people.dress(shapes))
    .catch((e) => console.error('The fans did not load', e));
  const smoke = redSmoke([...all.flatMap((a) => a.torch ?? []), ...potsAt], phone);
  const dark = shadows(all.length + kids.at.length);
  // Everything but the people counts from the desert floor too.
  const low = new THREE.Group();
  low.position.y = MARS_GROUND;
  low.add(kids.group, smoke.mesh, dark.mesh);
  group.add(people.group, low);

  const line = new THREE.Vector3(start.x, MARS_GROUND + track.floor(start.x, start.z), start.z);
  const eye = new THREE.Vector3();
  let race: Rally | null = null;
  /** 0 close to the riders, 1 back at the edges, for what does not walk by itself. */
  let gone = 0;
  let loud = 0;
  let burn = 1;

  /** Where it is; worked out again only when it has moved, for there are hundreds. */
  const spotOf = (a: One) => {
    const left = a.at[1] + Math.sign(a.fan.close[1]) * a.dodge;
    if (a.told[0] !== a.at[0] || a.told[1] !== left) {
      a.told = [a.at[0], left];
      a.spot = place(a.at[0], left);
    }
    return a.spot;
  };
  /** How far along the first rider is, counted from the line. */
  const leadOf = (r: Rally) => Math.max(...r.racers.map((c) => c.way));

  /** Goes toward a place at `pace`; true while on the way. */
  const go = (a: One, to: readonly [number, number], pace: number, dt: number): boolean => {
    const [dx, dy] = [to[0] - a.at[0], to[1] - a.at[1]];
    const d = Math.hypot(dx, dy);
    if (d < 0.05) return false;
    const k = Math.min(1, (pace * dt) / d);
    a.at = [a.at[0] + dx * k, a.at[1] + dy * k];
    return d > 0.6;
  };
  /** Everybody close again: a new race begins. */
  const gather = () => {
    gone = 0;
    for (const a of all) {
      a.dodge = 0;
      a.at = [...a.fan.close];
    }
  };
  /** Hand over the body it belongs to. */
  const hold = (p: Person, at: THREE.Vector3, raise = 0) => {
    const [x, y, z] = HAND[p.mood as keyof typeof HAND];
    const [c, s] = [Math.cos(p.yaw), Math.sin(p.yaw)];
    const jump = Math.abs(p.lively) * 0.05;
    at.set(
      p.at[0] + (x * c + z * s) * p.size[0],
      p.at[1] + y * p.size[1] + raise + jump,
      p.at[2] + (z * c - x * s) * p.size[1],
    );
  };

  return {
    group,
    get loud() {
      return loud;
    },
    update({ rally, film, clear, party, t, dt, camera }) {
      camera.getWorldPosition(eye);
      const far = eye.distanceTo(line);
      group.visible = far < SEEN;
      if (rally !== race) {
        race = rally;
        gather();
      }
      // From loud beside them to nothing half a kilometre away.
      const heard = Math.max(0, 1 - far / 520) ** 1.5;
      const racing = !!rally && rally.phase !== 'grid';
      const time = racing ? rally.time : 0;
      // Wildest as the flag falls, and when somebody comes round again.
      const wild = !rally ? 0.55 : racing ? (time < 6 ? 1 : 0.7) : film ? 0.8 : 1;
      loud = heard * wild;
      if (!group.visible) return;
      burn += ((racing && time > 14 ? 0.55 : 1) - burn) * Math.min(1, dt * 0.6);

      const back = racing && time > 3 && yourRacer(rally).way > 40;
      gone += ((back ? 1 : 0) - gone) * Math.min(1, dt * 0.35);

      const lead = racing ? leadOf(rally) : 0;
      for (const a of all) {
        const { person, fan } = a;
        const was = a.at;
        // They jump aside like a wave before the first rider; the winners have more room.
        const way = racing ? openAt(fan.close[0], lead, time) : party ? 0.4 : 0;
        if (!(back && time > a.waits)) {
          const [c, o] = [fan.close[1], fan.open[1]];
          a.at = way || a.at[1] !== c ? [a.at[0], c + (o - c) * way] : a.at;
        }
        const runs = racing && way > 0 && way < 1;
        const moving = back && time > a.waits && go(a, fan.back, PACE, dt);
        const turn = moving ? Math.atan2(a.at[1] - was[1], a.at[0] - was[0]) : null;
        const side = a.at[1] >= 0 ? 1 : -1;
        let spot = spotOf(a);
        // Out of the way of whoever comes too near.
        let fright = 0;
        if (racing)
          for (const c of rally.racers) {
            const d = Math.hypot(c.pos[0] - spot.at[0], c.pos[2] - spot.at[2]);
            fright = Math.max(fright, SCARE - d);
          }
        if (fright > 0) a.dodge += fright * Math.min(1, dt * 14);
        else a.dodge *= Math.max(0, 1 - dt * 0.8);
        if (a.dodge < 0.02) a.dodge = 0;
        spot = spotOf(a);
        person.at = spot.at;
        // Toward the riders and a little up the way they come, or the way they walk.
        const face =
          turn === null
            ? spot.yaw - (side * Math.PI) / 2 - side * (0.35 + 0.5 * (person.beat - 0.5))
            : spot.yaw + turn;
        person.yaw = near(person.yaw, face, Math.min(1, dt * 7));
        person.lively = (1.4 + 3.4 * person.beat) * wild + 3 * Math.min(1, runs ? 1 : a.dodge);
        if (a.torch) hold(person, a.torch.at, 0.35);
      }
      pots.forEach((p, i) => {
        const near = pressAt(track.id, p.along) + 9;
        const left = p.side * (near + (ground.back + 4 - near) * gone);
        potsAt[i].at.set(...place(p.along, left).at);
        potsAt[i].at.y += 0.4;
      });
      people.update(camera);
      kids.update({ rally, film, clear, back, dt, eye });
      if (party) kids.group.visible = false;
      smoke.update(burn);
      const off = party ? kids.at.map(() => BELOW) : kids.at;
      dark.put([...all.map((a) => a.person.at), ...off]);
    },
  };
}
