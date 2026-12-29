/**
 * The crowd at the start of a race on Mars, alive (docs/specs/drive-race-start.md): fans who jump and
 * swing flags close to the riders, red smoke, banners, and flag bearers marching round before the grid.
 * At the count the bearers run off to both sides; once the riders are gone everybody goes back to the
 * edges, and whoever a racer comes too near to jumps aside. Who stands where: lib/art/space-race-fans.ts.
 * The people are the canyon's own (canyon-crowd.ts).
 */

import * as THREE from 'three';
import type { FolkName } from '@/components/canyon/folk';
import { loadFolk } from '@/components/canyon/folk-pack';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import type { RaceTrack } from '@/lib/art/race-track';
import { MARS_GROUND } from '@/lib/art/space';
import {
  BANNERS,
  type Fan,
  FLAG_KINDS,
  fansAt,
  GROUNDS,
  PARADE,
  paradeAt,
} from '@/lib/art/space-race-fans';
import { type Rally, yourRacer } from '@/lib/art/space-rally';
import { type CrowdView, crowdView, DYES, type Person } from './canyon-crowd';
import { AIR, AIR_GLSL } from './mars-air';
import { banner, type Flying, flagsView } from './race-flags';
import { redSmoke, type Torch } from './race-smoke';

/** Nearer than this to the start line (m) they are there at all. */
export const SEEN = 1500;
/** How fast they go back once the riders are gone, and the bearers run off (m/s). */
const PACE = { back: 7, run: 11 };
/** A racer this near makes them jump aside (m). */
const SCARE = 9;

const CHEERS: FolkName[] = ['ace', 'veteran', 'marshal'];
const WAVES: FolkName[] = ['ace', 'veteran', 'marshal', 'keeper'];
const BEARERS: FolkName[] = ['pilgrim', 'drover', 'porter'];

/** Where the raised hand is, before a body and to its left, for each thing they do (m). */
const HAND = { cheer: [-0.56, 2.75, 0.18], wave: [-0.66, 2.8, 0.12], walk: [-0.65, 0.95, 0.66] };

type Moment = {
  /** The race you are in on this track, or null. */
  rally: Rally | null;
  /** The drone is still filming. */
  film: boolean;
  /** The bearers clear the way. */
  clear: boolean;
  t: number;
  dt: number;
  camera: THREE.Camera;
};

export interface FansView {
  group: THREE.Group;
  /** How loud they are where you are, 0 to 1. */
  readonly loud: number;
  update(now: Moment): void;
}

interface One {
  fan: Fan | null;
  person: Person;
  /** Along and left, now. */
  at: [number, number];
  /** How far it was pushed aside, to its own side. */
  dodge: number;
  /** Seconds after the go before they walk back. */
  waits: number;
  flying: Flying | null;
  torch: Torch | null;
}

const near = (from: number, to: number, k: number) =>
  from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;

/** What they throw on the sand: a long soft shadow away from the sun, one drawing for all. */
function shadows(many: number): { mesh: THREE.InstancedMesh; put(all: One[]): void } {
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
      all.forEach(({ person }, i) => {
        o.position.set(person.at[0], person.at[1] + 0.12, person.at[2]);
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

  const one = (fan: Fan | null, i: number): One => {
    const at: [number, number] = fan ? [...fan.close] : paradeAt(i, bearers, 0).at;
    const from = fan ? (fan.mood === 'cheer' ? CHEERS : WAVES) : BEARERS;
    const look = fan?.look ?? (i * 0.377) % 1;
    const beat = fan?.beat ?? (i * 0.618) % 1;
    const tall = 0.93 + 0.17 * ((look * 7.3) % 1);
    const spot = place(...at);
    const flag = fan
      ? fan.flag
      : { kind: FLAG_KINDS[i % 2 ? 1 : 2 + (i % 3)], size: 5.4, paint: i % 4 };
    const flying: Flying | null = flag && {
      at: new THREE.Vector3(),
      yaw: 0,
      flag,
      wild: 0.5,
      beat,
    };
    return {
      fan,
      person: {
        name: from[Math.floor(((look * 13.7) % 1) * from.length)],
        mood: fan?.mood ?? 'walk',
        at: spot.at,
        yaw: spot.yaw,
        size: [tall, tall],
        lit: [1, 1, 0],
        beat,
        lively: fan ? 3 : -1.2,
        dye: DYES[Math.floor(((look * 17.7) % 1) * DYES.length)],
      },
      at,
      dodge: 0,
      waits: 3 + 5 * beat,
      flying,
      torch: fan?.torch ? { at: new THREE.Vector3(), size: 1 } : null,
    };
  };
  // In the canyon the soldiers march there instead (race-army.ts).
  const bearers = track.id === 'canyon' ? 0 : phone ? PARADE.phone : PARADE.many;
  const fans = fansAt(track.id, phone).map(one);
  const parade = Array.from({ length: bearers }, (_, i) => one(null, i));
  const all = [...fans, ...parade];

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
  const flags = flagsView(all.flatMap((a) => a.flying ?? []));
  const smoke = redSmoke([...all.flatMap((a) => a.torch ?? []), ...potsAt], phone);
  const dark = shadows(all.length);
  const signs = BANNERS[track.id].map((b, i) => {
    const o = banner(b.says, 3.4, i);
    group.add(o);
    return { ...b, o };
  });
  // Everything but the people counts from the desert floor too.
  const low = new THREE.Group();
  low.position.y = MARS_GROUND;
  low.add(flags.mesh, smoke.mesh, dark.mesh);
  group.add(people.group, low);

  const line = new THREE.Vector3(start.x, MARS_GROUND + track.floor(start.x, start.z), start.z);
  const eye = new THREE.Vector3();
  let race: Rally | null = null;
  /** Seconds the bearers have marched, and since the way was cleared (-1 while they march). */
  let marched = 0;
  let cleared = -1;
  /** 0 close to the riders, 1 back at the edges, for what does not walk by itself. */
  let gone = 0;
  let loud = 0;
  let burn = 1;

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
    marched = 0;
    cleared = -1;
    gone = 0;
    for (const a of all) {
      a.dodge = 0;
      if (a.fan) a.at = [...a.fan.close];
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
    update({ rally, film, clear, t, dt, camera }) {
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

      if (clear || racing) cleared = Math.max(0, cleared) + dt;
      else marched += dt;
      const back = racing && time > 3 && yourRacer(rally).way > 40;
      gone += ((back ? 1 : 0) - gone) * Math.min(1, dt * 0.35);

      for (const [i, a] of all.entries()) {
        const { person, fan } = a;
        let moving = false;
        let turn: number | null = null;
        const was = a.at;
        if (fan) moving = back && time > a.waits && go(a, fan.back, PACE.back, dt);
        else if (cleared < 0) {
          const p = paradeAt(i - fans.length, bearers, marched);
          a.at = p.at;
          turn = p.turn;
          moving = true;
        } else {
          const side = a.at[1] >= 0 ? 1 : -1;
          const n = i - fans.length;
          const out = back && time > a.waits;
          const to = [
            PARADE.along - 5 + 3.4 * (n % 5),
            side * (out ? ground.back : ground.close - 3.2),
          ] as const;
          moving = go(a, to, out ? PACE.back : PACE.run, dt);
        }
        if (moving && turn === null) turn = Math.atan2(a.at[1] - was[1], a.at[0] - was[0]);
        const side = a.at[1] >= 0 ? 1 : -1;
        let spot = place(a.at[0], a.at[1] + side * a.dodge);
        // Out of the way of whoever comes too near.
        let fright = 0;
        if (racing)
          for (const c of rally.racers) {
            const d = Math.hypot(c.pos[0] - spot.at[0], c.pos[2] - spot.at[2]);
            fright = Math.max(fright, SCARE - d);
          }
        if (fright > 0) a.dodge += fright * Math.min(1, dt * 14);
        else a.dodge *= Math.max(0, 1 - dt * 0.8);
        if (a.dodge > 0.02) spot = place(a.at[0], a.at[1] + side * a.dodge);
        person.at = spot.at;
        // Toward the riders and a little up the way they come, or the way they walk.
        const face =
          turn === null
            ? spot.yaw - (side * Math.PI) / 2 - side * (0.35 + 0.5 * (person.beat - 0.5))
            : spot.yaw + turn;
        person.yaw = near(person.yaw, face, Math.min(1, dt * 7));
        if (fan) person.lively = (1.4 + 3.4 * person.beat) * wild + 3 * Math.min(1, a.dodge);
        else person.lively = moving ? (cleared < 0 ? -1.25 : -1.9) : -0.2;
        if (a.flying) {
          hold(person, a.flying.at);
          // The pole goes through the hand, its foot by the hip.
          a.flying.at.y -= fan ? 1.5 : 0.35;
          a.flying.yaw = person.yaw;
          a.flying.wild = fan ? wild : cleared < 0 ? 0.32 : 0.75;
        }
        if (a.torch) hold(person, a.torch.at, 0.35);
      }
      pots.forEach((p, i) => {
        const left = p.side * (ground.close + 3 + (ground.back - ground.close) * gone);
        potsAt[i].at.set(...place(p.along, left).at);
        potsAt[i].at.y += 0.4;
      });
      for (const s of signs) {
        const left = s.side * (ground.close + 8.5 + (ground.back - ground.close) * gone);
        const spot = place(s.along, left);
        s.o.position.set(spot.at[0], spot.at[1] + MARS_GROUND - 0.6, spot.at[2]);
        // It is read from the way.
        s.o.rotation.y = spot.yaw - (s.side * Math.PI) / 2;
      }
      people.update(camera);
      flags.update();
      smoke.update(burn);
      dark.put(all);
    },
  };
}
