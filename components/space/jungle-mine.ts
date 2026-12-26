/**
 * The great mine, drawn (plan: lib/art/jungle-mine.ts; docs/specs/drive-space.md, "The jungle
 * side"): one sunbeam falling 600 m through smoke, a town on four ledges, wheels and rams on springs
 * in a lake of the red, wagons going up as others come down, fires that swell with the planet's
 * breath, and a forest that has never seen more than an hour of sun. The light itself, beam and glow
 * and smoke, is in jungle-air.ts, so everything down here stands in the same one.
 */

import * as THREE from 'three';
import type { Tree, TreeKind } from '@/lib/art/jungle';
import {
  CAVE_DEEP,
  CAVE_LIP,
  CAVE_SIDE,
  caveFloor,
  DEEP_LAKE,
  dice,
  LEDGES,
  MINE,
} from '@/lib/art/jungle-land';
import { BOWLS, LIFTS, MINE_HOUSES, RAMS, STACKS, wagonAt } from '@/lib/art/jungle-mine';
import { BREATH_SPEED, breath } from '@/lib/art/mars-breath';
import { Forge, PULSE, type Spill } from './copper';
import { MIST, MIST_GLSL, SHADE_LAYER } from './jungle-air';
import { houses, lampOf } from './jungle-houses';
import { grove, rockSkin, type Vine, vines } from './jungle-plants';
import {
  cascade,
  clearGlass,
  fallSkin,
  RED_GLSL,
  redGlass,
  tubeGeometry,
  type Vent,
} from './jungle-red';
import { carved, type Mover, moving, STAND, stoneRing, Yard } from './jungle-stone';
import { fires, type MarsFire } from './mars-fire';
import {
  BOWL,
  burner,
  COIL,
  COLLAR,
  chimney,
  collar,
  collarSpring,
  drive,
  gear,
  gearRow,
  gearTurns,
  ramAt,
  ramFrame,
  ramHead,
  ramSpring,
} from './spring-works';
import { TALL, trueSize } from './true-size';

const TAU = Math.PI * 2;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** Seconds after the red lake that something up here breathes. */
const lagAt = (x: number, y: number, z: number) => Math.hypot(x, y + CAVE_DEEP, z) / BREATH_SPEED;

/** The cavern's rock, in one skin from the lip to under the lake. */
function walls(): THREE.Mesh {
  const [pos, index]: number[][] = [[], []];
  const rows: [number, number][] = [];
  CAVE_SIDE.forEach((q, i) => {
    const last = CAVE_SIDE[i - 1];
    if (last) {
      const n = Math.max(1, Math.round(Math.hypot(q[0] - last[0], q[1] - last[1]) / 15));
      for (let k = 1; k < n; k++)
        rows.push([last[0] + ((q[0] - last[0]) * k) / n, last[1] + ((q[1] - last[1]) * k) / n]);
    }
    rows.push(q);
  });
  const round = 264;
  rows.forEach(([r, y], j) => {
    for (let i = 0; i < round; i++) {
      const a = (i / round) * TAU;
      // Broad buttresses, six and twelve to the circle, and rough beds; ledges and floor stay true.
      const steep =
        j && j < rows.length - 1
          ? Math.abs(rows[j + 1][1] - rows[j - 1][1]) /
            (Math.abs(rows[j + 1][0] - rows[j - 1][0]) +
              Math.abs(rows[j + 1][1] - rows[j - 1][1]) +
              1e-6)
          : 0;
      const wall = steep * (y < -90 ? 1 : 0.25);
      const out =
        r +
        wall *
          (9 * Math.cos(12 * a) +
            7 * Math.sin(a * 23 + y * 0.03) +
            5 * Math.sin(a * 41 - y * 0.05) +
            5 * Math.sin(y * 0.19 + Math.sin(a * 6) * 2));
      pos.push(
        Math.cos(a) * out,
        y + (1 - steep) * 1.6 * Math.sin(a * 37 + r * 0.1),
        Math.sin(a) * out,
      );
      if (j) {
        const [k, n] = [j * round, (i + 1) % round];
        index.push(k + i, k + i - round, k + n, k + n, k + i - round, k + n - round);
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  const m = new THREE.Mesh(
    g,
    // Seams of ore wind round the rock, level by level, and the breath climbs them.
    rockSkin(
      'cavern',
      `if (caveDeep(vAirP) > 20.0) {
         float b = caveBreath(vAirP); float wave = cFbm(vAirP * 0.013 + 5.0);
         float seam = abs(fract(vAirP.y / 43.0 + wave * 1.5) - 0.5); float open = smoothstep(0.42, 0.58, cFbm(vAirP * 0.011 + 31.0));
         float ore = smoothstep(0.034, 0.0, seam) * open * (0.4 + 0.9 * cFbm(vAirP * 0.09));
         vec3 hot = mix(vec3(1.0, 0.15, 0.03), vec3(1.0, 0.50, 0.12), smoothstep(-420.0, -60.0, vAirP.y - CAVE.y));
         totalEmissiveRadiance += hot * ore * (0.05 + 1.3 * b * b);
         totalEmissiveRadiance += hot * 0.16 * smoothstep(0.2, 0.0, seam) * open * b * b;
       }`,
    ),
  );
  m.layers.enable(SHADE_LAYER);
  m.userData.cavern = true;
  return m;
}

/** The lake of the red down there: it swells with the breath, and rings go out over it. */
function deepLake(): THREE.Mesh {
  const g = new THREE.CircleGeometry(DEEP_LAKE + 14, 96);
  g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { ...MIST },
      vertexShader: `varying vec3 vP; varying vec2 vQ; void main(){ vQ = position.xz; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `varying vec3 vP; varying vec2 vQ; ${MIST_GLSL}${RED_GLSL}
        void main(){
          float r = length(vQ); float b = marsBreath(uAirT, r / 36.0);
          float turn = uAirT * 0.05 + 190.0 / (r + 70.0); vec2 q = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * vQ;
          float silk = airNoise(q * 0.018 + 3.0) * 0.5 + airNoise(q * 0.05 - uAirT * 0.05) * 0.32 + airNoise(q * 0.14 + uAirT * 0.12) * 0.18;
          // A skin of dark crust, torn open where it is hottest.
          float torn = smoothstep(0.075, 0.0, abs(silk - 0.5)); float heat = 0.16 + 0.42 * smoothstep(0.4, 0.75, silk) + 0.75 * torn * (0.35 + 0.8 * b) + 0.35 * exp(-r / 60.0) + 0.25 * smoothstep(${(DEEP_LAKE - 22).toFixed(1)}, ${DEEP_LAKE.toFixed(1)}, r) * b;
          vec3 c = mix(R_DEEP * 0.7, R_BODY * 1.1, smoothstep(0.22, 0.62, heat)); c = mix(c, R_HOT * 1.9, smoothstep(0.6, 1.0, heat)); c = mix(c, vec3(3.2, 1.35, 0.36), 0.85 * smoothstep(0.9, 1.35, heat));
          vec3 v = normalize(cameraPosition - vP); float fres = pow(1.0 - max(v.y, 0.0), 4.0);
          vec2 s = (vP.xz - CAVE.xz) / 290.0; float mouth = smoothstep(1.0, 0.75, length(s + reflect(-v, vec3(0.0, 1.0, 0.0)).xz * 2.0));
          c = shown(c) + vec3(0.55, 0.52, 0.36) * fres * mouth * 0.6;
          gl_FragColor = vec4(jungleAir(c, vP), 1.0);
        }`,
      fog: false,
      toneMapped: false,
    }),
  );
  m.position.y = -CAVE_DEEP;
  m.userData.deepLake = true;
  return m;
}

/** Motes that rise the whole height of the cavern, brighter where the breath passes. */
function motes(): THREE.Points {
  const r = dice(77);
  const n = 1500;
  const at = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const a = r() * TAU;
    const d = 470 * Math.sqrt(r());
    at.set([Math.cos(a) * d, r(), Math.sin(a) * d, r()], i * 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('aAt', new THREE.BufferAttribute(at, 4));
  const m = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      uniforms: { ...MIST },
      vertexShader: `attribute vec4 aAt; varying float vA; varying float vKind; ${TALL} ${MIST_GLSL}
        void main(){
          float u = fract(aAt.y + uAirT * (0.006 + 0.012 * aAt.w)); vec3 p = vec3(aAt.x, mix(${(-CAVE_DEEP).toFixed(1)}, -20.0, u), aAt.z);
          p.xz *= mix(1.0, 0.56, smoothstep(0.72, 1.0, u)); p.xz += 14.0 * vec2(sin(uAirT * 0.17 + aAt.w * 40.0), cos(uAirT * 0.13 + aAt.w * 70.0));
          vec4 w = modelMatrix * vec4(p, 1.0); float b = caveBreath(w.xyz); vKind = step(0.55, aAt.w);
          vA = smoothstep(0.0, 0.06, u) * smoothstep(1.0, 0.85, u) * (0.25 + 1.0 * b);
          vec4 q = viewMatrix * w; gl_Position = projectionMatrix * q; gl_PointSize = clamp((1.25 + 1.25 * aAt.w) / -q.z, 0.0017, 0.0125) * uTall;
        }`,
      fragmentShader: `varying float vA; varying float vKind;
        void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; float a = pow(max(1.0 - r, 0.0), 1.6) * vA;
          gl_FragColor = vec4(mix(vec3(1.0, 0.50, 0.16), vec3(0.72, 0.86, 0.42), vKind) * a, a); }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
      toneMapped: false,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 6;
  m.userData.motes = n;
  return trueSize(m);
}

/** Round the mouth: a carved ring of stone, its gold edge, and the lifts' great wheels. */
function mouth(y: Yard, moves: Mover[]) {
  const [s, c] = [y.stone, y.copper];
  stoneRing(s, 322, 40, 17, 96);
  y.at(0, 5, 0, 0, () => stoneRing(s, 350, 14, 9, 108, 'burnt'));
  c.gilded(() => c.hoop(302, 1.5, 8.6, 'copper', 0, TAU, 160));
  c.hoop(301, 0.5, 5.4, 'neon', 0, TAU, 160);
  for (const { a, top } of LIFTS) {
    // A head-frame leans out over the drop, with a wheel on its brow.
    y.at(0, 0, 0, -a, () => {
      for (const e of [-1, 1]) {
        s.box([34, 26, 12], [330, 6, e * 21], 'sand', { taper: 0.86, plate: 6 });
        c.truss(V(338, 28, e * 20), V(268, 74, e * 9), 6, 1.2, 'burnt');
        c.bar(V(318, 30, e * 21), V(268, 74, e * 9), 1.8, 'copper');
        c.lamp(330, 36, e * 21, 60, 1.4, 20);
      }
      c.gilded(() =>
        c.turned(Forge.curve(8, 1, 0, Math.PI / 2), [330, 32, -21], 'copper', { seg: 22 }),
      );
      c.gilded(() =>
        c.turned(Forge.curve(8, 1, 0, Math.PI / 2), [330, 32, 21], 'copper', { seg: 22 }),
      );
      c.at(268, 74, 0, STAND, () => c.shaft([4, 4, 24], [0, -12, 0], 'sand', { seg: 16 }));
      c.bar(V(268, 74, 0), V(262, 26, 0), 0.7, 'iron');
    });
    moves.push(
      moving(
        (f) => gear(f, 21, 5),
        (g, t) => {
          g.position.set(Math.cos(a) * 268, 74, Math.sin(a) * 268);
          g.rotation.set(0, -a, 0);
          g.rotateZ(t * 0.5 * (top[1] > 0 ? 1 : -1));
        },
      ),
    );
  }
}

/** In the middle of the lake: a tower of stone and gold with wheels lying round it, rams on springs
 * about its foot, and gears that drive the wheels. */
function heartOfTheMine(y: Yard, moves: Mover[]) {
  const [s, c] = [y.stone, y.copper];
  const low = -CAVE_DEEP;
  y.at(0, low, 0, 0, () => {
    for (let k = 0; k < 4; k++) {
      s.shaft([60 - k * 11, 58 - k * 11, 13], [0, k * 13 - 9, 0], k % 2 ? 'copper' : 'sand', {
        seg: 48,
        plate: 8,
      });
      c.hoop(59 - k * 11, 0.5, k * 13 + 4.4, 'neon', 0, TAU, 64);
    }
    c.turned(
      [
        [19, 42],
        [13, 60],
        [11, 150],
        [14, 214],
        [21, 226],
        [21, 226],
        [21, 233],
        [21, 233],
        [16, 238],
      ],
      [0, 0, 0],
      'copper',
      { seg: 36 },
    );
    c.round(8, () => c.bar(V(17, 44, 0), V(13.6, 212, 0), 1.6, 'burnt'));
    for (const h of [78, 112, 146, 180]) {
      c.shaft([15.6, 15.6, 5], [0, h, 0], 'burnt', { seg: 28 });
      c.round(8, () =>
        c.at(
          15.8,
          h + 2.5,
          0,
          new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -Math.PI / 2),
          () => c.pane(1.5, 0.2),
        ),
      );
    }
    c.shaft([16, 16, 11], [0, 238, 0], 'window', { seg: 28 });
    c.round(12, () => c.box([1.4, 11, 1.4], [16.6, 238, 0], 'burnt'));
    c.gilded(() => {
      c.turned(Forge.curve(21, 0.95, 0, Math.PI / 2), [0, 249, 0], 'copper', { seg: 40 });
      for (let i = 0; i < 12; i++) c.rib(21.2, 0.5, 0.95, 249, (i / 12) * TAU, 'sand');
      c.shaft([1.6, 0.2, 26], [0, 268, 0], 'copper', { seg: 8 });
    });
    c.lamp(0, 244, 20, 130, 2, 60);
  });
  // The wheels: broad rings on spokes, turning one against the other, each with its lamps.
  for (const [k, [r, h, spin]] of [
    [96, 66, 0.07],
    [74, 104, -0.11],
    [56, 140, 0.16],
    [42, 176, -0.22],
  ].entries())
    moves.push(
      moving(
        (f) => {
          const t = 5 - k * 0.6;
          f.turned(
            [
              [r - t, -2.4],
              [r + t, -2.4],
              [r + t, -2.4],
              [r + t, 2.4],
              [r + t, 2.4],
              [r - t, 2.4],
              [r - t, 2.4],
              [r - t, -2.4],
            ],
            [0, 0, 0],
            k % 2 ? 'burnt' : 'copper',
            { seg: 72 },
          );
          f.gilded(() => f.hoop(r + t, 0.8, 2.4, 'copper', 0, TAU, 80));
          f.round(8, () => f.bar(V(13, 0, 0), V(r - t, 0, 0), 1.7, 'burnt'));
          f.round(Math.round(r * 0.6), () => f.box([4, 3.4, 3], [r + t + 1.4, -1.7, 0], 'sand'));
          f.round(12, () => f.lamp(r, 5, 0, 26, 0.8, 9));
        },
        (g, t) => {
          g.position.set(0, low + h + 2 * breath(t, h / BREATH_SPEED), 0);
          g.rotation.y = spin * t + (k % 2 ? -0.3 : 0.3) * breath(t, h / BREATH_SPEED);
        },
      ),
    );
  RAMS.forEach(({ x, z, a }, i) => {
    const size = 0.92;
    const lag = lagAt(x, low, z) + (i % 2) * 1.6;
    y.at(x, low, z, -a, () => {
      s.shaft([33, 31, 9], [0, -6, 0], 'sand', { seg: 32, plate: 7 });
      c.at(0, 3, 0, 0, () => ramFrame(c, size));
    });
    const put = (g: THREE.Group, h: number) => {
      g.position.set(x, low + h, z);
      g.rotation.y = -a;
    };
    moves.push(
      moving(
        (f) => ramSpring(f, size),
        (g, t) => {
          put(g, 9);
          g.scale.y = ramAt(t, lag);
        },
      ),
      moving(
        (f) => ramHead(f, size),
        (g, t) => put(g, 9 + COIL * size * ramAt(t, lag)),
      ),
    );
  });
  // Three trains of gears on the bank, tooth in tooth.
  const radii = [34, 19, 26, 13];
  const row = gearRow(radii);
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * TAU + Math.PI / 6;
    const base = V(Math.cos(a) * 330, caveFloor(330), Math.sin(a) * 330);
    const along = V(-Math.sin(a), 0, Math.cos(a));
    const turn = -a - Math.PI / 2;
    radii.forEach((r, i) => {
      const at = base
        .clone()
        .addScaledVector(along, row[i] - 58)
        .add(V(0, 42, 0));
      y.at(at.x, caveFloor(330), at.z, turn, () => {
        for (const e of [-1, 1]) c.bar(V(e * 8, -2, e * 7), V(0, 42, e * 5), 1.8, 'burnt');
      });
      moves.push(
        moving(
          (f) => gear(f, r, 7),
          (g, t) => {
            g.position.copy(at);
            g.rotation.set(0, turn, 0);
            // Seen from the row's own side, so the teeth still meet.
            g.rotateZ(gearTurns(radii, drive(t, lagAt(at.x, at.y, at.z)))[i]);
          },
        ),
      );
    });
  }
}

/** A wagon: a copper car with round ends and lit windows, and a heap of glowing ore. */
function wagon(f: Forge) {
  f.box([7, 9, 10], [0, -4.5, 0], 'copper', { plate: 4 });
  for (const e of [-1, 1]) {
    f.box([7.6, 1.4, 10.6], [0, e * 5 - 0.7, 0], 'burnt');
    f.box([0.4, 3, 6.4], [e * 3.6, -1, 0], 'window');
    f.box([5, 3, 0.4], [0, -1, e * 5.1], 'window');
  }
  f.gilded(() =>
    f.turned(Forge.curve(3.6, 0.8, 0, Math.PI / 2, 6), [0, 5.6, 0], 'copper', { seg: 14 }),
  );
  f.lamp(0, -9, 0, 40, 1.4, 26);
}

/** The lifts: six glass tubes, each with its pair of wagons; and a train on a rail round the wall. */
function lifts(
  y: Yard,
  glass: THREE.BufferGeometry[],
  clear: THREE.BufferGeometry[],
  group: THREE.Group,
  moves: Mover[],
) {
  const c = y.copper;
  LIFTS.forEach(({ a, top, foot }, i) => {
    const [from, to] = [V(...top), V(...foot)];
    const side = V(-Math.sin(a), 0, Math.cos(a));
    const way = to.clone().sub(from).normalize();
    const lie = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), way.clone().negate());
    const turn = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), -a);
    for (const e of [-1, 1]) {
      const off = side.clone().multiplyScalar(e * 10.5);
      const [p, q] = [from.clone().add(off), to.clone().add(off)];
      const mids = [0, 0.25, 0.5, 0.75, 1].map((u) => p.clone().lerp(q, u));
      clear.push(tubeGeometry(mids, 7.8, i * 31).g);
      for (let k = 0; k <= 11; k++) {
        const at = p.clone().lerp(q, k / 11);
        c.at(at.x, at.y, at.z, lie, () =>
          c.turned(
            [
              [8, -1.4],
              [9.4, -1.2],
              [9.4, -1.2],
              [9.4, 1.2],
              [9.4, 1.2],
              [8, 1.4],
            ],
            [0, 0, 0],
            k % 3 ? 'burnt' : 'copper',
            { seg: 22 },
          ),
        );
      }
      moves.push(
        moving(wagon, (g, t) => {
          const u = wagonAt(t, i);
          g.position.copy(p).lerp(q, 0.03 + 0.94 * (e > 0 ? u : 1 - u));
          g.quaternion.copy(lie).multiply(turn);
        }),
      );
    }
    // Between the two runs a thin one of the red, on its way up to the works.
    glass.push(
      tubeGeometry(
        [0, 0.33, 0.66, 1].map((u) => to.clone().lerp(from, u)),
        1.9,
        i * 77,
      ).g,
    );
    for (let k = 0; k <= 11; k++) {
      const at = from.clone().lerp(to, k / 11);
      c.bar(
        at.clone().addScaledVector(side, -10),
        at.clone().addScaledVector(side, 10),
        1.3,
        'copper',
      );
    }
    y.at(foot[0], caveFloor(372), foot[2], -a, () => {
      y.stone.box([36, 26, 48], [2, -4, 0], 'sand', { taper: 0.9, plate: 7 });
      carved(y.stone, [33, 4, 44], [2, 16, 0], 'copper');
    });
  });
  // The ring line, half way down, on brackets out of the rock.
  const [R, h] = [452, LEDGES[1].y + 34];
  for (const e of [-1, 1]) c.hoop(R + e * 2.6, 0.55, h, 'sand', 0, TAU, 220);
  const ties = 72;
  c.round(ties, (i) => {
    c.box([9, 0.9, 2], [R, h - 1.4, 0], 'burnt');
    if (i % 2 === 0) {
      c.bar(V(R, h - 1, 0), V(548, h - 34, 0), 1.5, 'burnt');
      c.bar(V(R, h - 1, 0), V(548, h - 4, 0), 1.2, 'copper');
    }
  });
  const train = new THREE.Group();
  for (let k = 0; k < 9; k++) {
    const car = moving(
      (f) => (k ? f.at(0, 0, 0, 0, () => wagon(f)) : f.gilded(() => wagon(f))),
      () => {},
    ).g;
    const a = (k * 13.6) / R;
    car.position.set(Math.cos(a) * R, 6, Math.sin(a) * R);
    car.rotation.y = -a;
    train.add(car);
  }
  group.add(train);
  moves.push({
    g: train,
    move: (g, t) => {
      g.position.y = h;
      g.rotation.y = t * 0.06;
    },
  });
}

/** The furnaces: chimneys with collars that pump on springs, and bowls of fire round the lake. */
function furnaces(y: Yard, moves: Mover[]): MarsFire[] {
  const c = y.copper;
  const out: MarsFire[] = [];
  for (const { x, z, r, h } of STACKS) {
    const foot = caveFloor(Math.hypot(x, z));
    const lag = lagAt(x, foot, z);
    y.at(x, foot, z, Math.atan2(x, z), () => {
      y.stone.shaft([34, 31, 8], [0, -5, 0], 'burnt', { seg: 32, plate: 7 });
      chimney(c, r, h);
    });
    const up = h * COLLAR.from;
    moves.push(
      moving(
        (f) => collarSpring(f, r, h),
        (g, t) => {
          g.position.set(x, foot + up, z);
          g.scale.y = ramAt(t, lag);
        },
      ),
      moving(
        (f) => collar(f, r),
        (g, t) => g.position.set(x, foot + up + h * COLLAR.coil * ramAt(t, lag), z),
      ),
    );
    out.push({ at: [x, foot + h, z], r: r * 1.5, high: 118, lag });
  }
  for (const { x, z, r } of BOWLS) {
    const foot = caveFloor(Math.hypot(x, z));
    y.at(x, foot, z, 0, () => burner(c, r));
    out.push({ at: [x, foot + r * BOWL, z], r: r * 0.95, high: 62, lag: lagAt(x, foot, z) });
  }
  return out;
}

/** What lives down here: pale parasols and rings on the banks, and curtains off the lip and ledges. */
function wild(): { trees: Tree[]; hung: Vine[] } {
  const r = dice(3301);
  const trees: Tree[] = [];
  const hung: Vine[] = [];
  const kinds: TreeKind[] = ['parasol', 'halo', 'curl', 'parasol', 'spire', 'crown', 'crown'];
  const tree = (a: number, d: number, y: number, h: number) =>
    trees.push({
      kind: kinds[Math.floor(r() * kinds.length)],
      x: Math.cos(a) * d,
      y: y - 1,
      z: Math.sin(a) * d,
      h,
      turn: r() * TAU,
      tint: r() * 0.6,
    });
  for (let i = 0; i < 620; i++) {
    const [a, d] = [r() * TAU, 300 + 178 * Math.sqrt(r())];
    const [x, z] = [Math.cos(a) * d, Math.sin(a) * d];
    if (STACKS.some((q) => Math.hypot(q.x - x, q.z - z) < 40)) continue;
    if (LIFTS.some((q) => Math.hypot(q.foot[0] - x, q.foot[2] - z) < 38)) continue;
    if ([0, 1, 2].some((k) => Math.cos(a - (k / 3) * TAU - Math.PI / 6) > 0.965 && d < 372))
      continue;
    tree(a, d, caveFloor(d), 24 + 34 * r());
  }
  for (const l of LEDGES)
    for (let i = 0; i < 74; i++) {
      const a = r() * TAU;
      tree(a, l.edge + 5 + 15 * r(), l.y, 11 + 12 * r());
      hung.push({
        at: [Math.cos(a) * (l.edge - 1), l.y - 2, Math.sin(a) * (l.edge - 1)],
        long: 22 + 46 * r(),
      });
    }
  for (let i = 0; i < 210; i++) {
    const a = r() * TAU;
    hung.push({ at: [Math.cos(a) * 296, -6, Math.sin(a) * 296], long: 40 + 130 * r() ** 2 });
  }
  return { trees, hung };
}

export interface MineView {
  group: THREE.Group;
  /** All of it that lies under the lip. */
  deep: THREE.Group;
  /** The rock round it and the lake at its bottom: what shows from furthest off. */
  shell: THREE.Group;
  spills: Spill[];
  vents: Vent[];
  update(t: number): void;
}

/** The whole mine, its lip at 0, standing at its place in the valley. */
export function jungleMine(light = false): MineView {
  const whole = new THREE.Group();
  whole.position.set(MINE.x, CAVE_LIP, MINE.z);
  const group = new THREE.Group();
  const rim = new Yard();
  const y = new Yard(light);
  const moves: Mover[] = [];
  const wheels: Mover[] = [];
  const glass: THREE.BufferGeometry[] = [];
  const clear: THREE.BufferGeometry[] = [];
  mouth(rim, wheels);
  heartOfTheMine(y, moves);
  lifts(y, glass, clear, group, moves);
  const burning = furnaces(y, moves);
  MINE_HOUSES.forEach((h, i) => {
    if (i % 6 === 0)
      y.copper.spills.push({
        at: lampOf(h),
        reach: 0.1,
        power: 0,
        halo: 11 + 9 * h.tint,
        blink: 0,
      });
  });
  const { group: built, spills } = y.finish();
  const lip = rim.finish();
  whole.add(group, lip.group);
  for (const m of wheels) whole.add(m.g);
  const { trees, hung } = wild();
  const shell = new THREE.Group();
  shell.add(walls(), deepLake());
  whole.add(shell);
  group.add(
    motes(),
    built,
    houses(MINE_HOUSES, V(0, -340, 0), 900, light),
    grove(trees, light, 260),
    vines(hung),
  );
  const flames = fires(burning);
  flames.userData.fires = burning.length;
  group.add(flames);
  for (const m of moves) if (!m.g.parent) group.add(m.g);
  const red = redGlass();
  for (const g of glass) group.add(new THREE.Mesh(g, red));
  const seen = clearGlass();
  for (const g of clear) {
    const m = new THREE.Mesh(g, seen);
    m.renderOrder = 4;
    group.add(m);
  }
  // The river comes over the lip in the west; five springs answer it, out of the wall.
  const falling = fallSkin();
  group.add(new THREE.Mesh(cascade([-296, -7, 0], 0, 26, -CAVE_DEEP), falling));
  const foam: Vent[] = [{ at: V(-296 + 32, -CAVE_DEEP + 4, 0), r: 34, up: 190, n: 16, rose: 0.9 }];
  for (let i = 1; i < 6; i++) {
    const a = Math.PI + (i / 6) * TAU;
    const at: [number, number, number] = [
      Math.cos(a) * (LEDGES[0].edge - 1),
      LEDGES[0].y,
      Math.sin(a) * (LEDGES[0].edge - 1),
    ];
    group.add(
      new THREE.Mesh(cascade(at, a + Math.PI, 9, caveFloor(LEDGES[0].edge - 24), i * 90), falling),
    );
    foam.push({
      at: V(Math.cos(a) * 414, -566, Math.sin(a) * 414),
      r: 15,
      up: 90,
      n: 8,
      rose: 0.8,
    });
  }
  return {
    group: whole,
    deep: group,
    shell,
    spills: [...spills, ...lip.spills],
    vents: foam,
    update(t) {
      PULSE.value = t;
      for (const m of wheels) m.move(m.g, t);
      if (group.visible) for (const m of moves) m.move(m.g, t);
    },
  };
}
