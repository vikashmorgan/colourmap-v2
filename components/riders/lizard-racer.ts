/**
 * Skink, the lizard who races (docs/specs/drive-bike-racers.md): a living one, in sand-coloured
 * scales, with a smooth head, black flying goggles, a Siberian fur hat and a long tail that goes out against every bend.
 * Asked 2026-12-29: "we need other characters. One of them is a lizard for the
 * bike racers." The body is the living lizard men's (components/blade/scale-man.ts), hung on the
 * joints everybody rides with.
 */

import * as THREE from 'three';
import { buildHand } from '@/components/blade/hands';
import { EYE, skull } from '@/components/blade/scale-head';
import { BONE, HIPS_WIDE, livingMats, musclesOf, ScaleMan } from '@/components/blade/scale-man';
import { port } from '@/components/canyon/glass';
import { bones, type Dressed } from '@/components/mothership/cowboy';
import { NECK } from '@/components/mothership/lantern-suit';
import { ease, stuffs } from '@/components/mothership/tailor';
import { buildHat } from '@/components/robots/hats';
import { finish } from '@/components/robots/head';
import { hang, pipe, type Site, shop, type Tone } from '@/components/robots/kit';
import type { V3 } from '@/lib/art/blade-moves';
import { onto } from '@/lib/art/flesh';
import { CrocTail } from './croc-tail';
import { garment, under } from './hide';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const GOGGLES: Tone = {
  plate: '#8a5a34',
  second: '#5c3520',
  dark: '#2a1c14',
  trim: '#a9743f',
  pad: '#4a2f1e',
  light: null,
  painted: true,
};

/** Where the vest ends: open down the front, bare arms, a dip at the neck. Over 0 is leather. */
const vest = ([x, y, z]: V3) => {
  const front = ease(z, -0.02, 0.05);
  const open = 0.022 + 0.05 * ease(y, 0.2, 0.52);
  return Math.min(
    0.232 - 0.03 * ease(y, 0.5, 0.36) - Math.abs(x),
    y - 0.035 - 0.012 * Math.sin(x * 21),
    0.585 - 0.05 * front - y,
    front > 0 ? Math.abs(x) - open * front : 1,
  );
};
/** Trousers from the waist to below the knee, torn there; `y` along the leg at rest. */
const trousers = ([x, y, z]: V3) =>
  Math.min(
    0.062 - y,
    y + 0.665 + 0.022 * Math.sin(x * 60 + z * 47) + 0.012 * Math.sin(z * 130 + x * 20),
  );
const belt = ([, y]: V3) => 0.024 - Math.abs(y - 0.048);

/** The goggles, on the head: two round black glasses, and the strap that holds them. */
function goggles(env: THREE.Texture | null, fine: boolean) {
  const g = new THREE.Group();
  const s: Site = { p: shop(env, fine), g, t: GOGGLES };
  const { p, t } = s;
  const lumps = skull('racer').filter((l) => !l.hollow);
  const w = 0.86;
  const eye = (x: number) => V(x * (EYE[0] * w + 0.006), EYE[1] + 0.006, EYE[2] + 0.004);
  for (const x of [1, -1]) {
    const cup = hang(g, eye(x), V(x * 0.86, 0.2, 0.62));
    cup.position.addScaledVector(V(x * 0.86, 0.2, 0.62).normalize(), 0.004);
    port(s, cup, 0.037, p.black());
  }
  const on = (x: number, y: number, z: number, off = 0.003) => V(...onto(lumps, [x, y, z], off));
  // Over the nose from one to the other, and round the back of the head.
  for (const dy of [-0.006, 0.006])
    pipe(
      s,
      g,
      [-0.03, -0.015, 0, 0.015, 0.03].map((x) => on(x, 0.29 + dy, 0.135 + dy)),
      0.005,
      p.pad(t.pad),
    );
  for (const dy of [-0.012, -0.004, 0.004, 0.012])
    pipe(
      s,
      g,
      Array.from({ length: 25 }, (_, i) => {
        const a = -2.05 + (i / 24) * 4.1;
        return on(-Math.sin(a) * 0.14, 0.232 + dy + 0.012 * Math.cos(a), -Math.cos(a) * 0.16);
      }),
      0.0052,
      p.pad(t.pad),
    );
  return finish(g);
}

/** Its vest, trousers and belt, and which of its skin still shows: cut once, for every one after. */
const cut = new Map<boolean, { clothes: THREE.BufferGeometry[]; seen: THREE.BufferAttribute }>();
function leathers(fine: boolean, skin: THREE.BufferGeometry) {
  const had = cut.get(fine);
  if (had) return had;
  const { trunk, all } = musclesOf('racer');
  const legs = all.filter(
    (l) => l.bone >= BONE.leg && l.bone < BONE.tail && (l.bone - BONE.leg) % 4 !== 3,
  );
  // Leather lies straight over the muscles of the chest.
  const chest = trunk.map((l) => (l.soft && l.soft < 0.02 ? { ...l, soft: 0.07 } : l));
  const seat = trunk.filter((l) => l.bone === BONE.hips || l.bone === BONE.waist);
  const same = { hem: '#b98a58', fine: fine ? 0.012 : 0.019 };
  const clothes = [
    garment({ ...same, over: chest, off: 0.017, keep: vest, base: '#33211a', worn: '#7d5a3e' }),
    garment({
      ...same,
      over: [...seat, ...legs],
      off: 0.012,
      keep: trousers,
      base: '#6d5236',
      worn: '#b1905f',
    }),
    garment({ ...same, over: seat, off: 0.024, keep: belt, base: '#3c2415', worn: '#7d5530' }),
  ];
  const seen = under(skin, (p, bone) => {
    if (bone >= BONE.tail) return false;
    const legged = bone >= BONE.leg || bone <= BONE.waist;
    return (legged && trousers(p) > 0.03) || ((legged || bone < BONE.arm) && vest(p) > 0.03);
  });
  const made = { clothes, seen };
  cut.set(fine, made);
  return made;
}

/** Where its fur hat sits on its head, behind the goggles, and how big it is. */
const HAT = { at: V(0, 0.278, -0.022), size: 0.84, back: -0.16 };

export function lizardRacer(env: THREE.Texture | null, fine = true): Dressed {
  const d = bones();
  d.head.position.set(0, NECK, 0);
  d.legs.forEach((l, i) => {
    l.group.position.x = i ? -HIPS_WIDE : HIPS_WIDE;
  });
  // The flesh hangs on the joints of the same names, side by side as it knows them.
  const inner = new THREE.Group();
  const [chest, hips] = [new THREE.Group(), new THREE.Group()];
  d.root.add(inner);
  inner.add(chest, hips);
  const mats = livingMats('racer', env);
  const man = new ScaleMan('racer', mats, chest, hips, env, fine);
  chest.add(man.head);
  inner.add(man.root);

  const stuff = stuffs(env);
  const leather = stuff.soft;
  const { clothes, seen: bare } = leathers(fine, man.skin.geometry);
  for (const g of clothes) man.wear(g.clone(), leather);
  man.skin.geometry.setIndex(bare.clone());
  man.jaw.group.add(goggles(env, fine).group);
  const hat = buildHat('siberian', stuff, fine);
  hat.position.copy(HAT.at);
  hat.rotation.x = HAT.back;
  hat.scale.setScalar(HAT.size);
  man.jaw.group.add(hat);

  const hands = ([1, -1] as const).map((s) => {
    const h = buildHand(mats, s, 0.98);
    h.fist.visible = true;
    h.open.visible = false;
    inner.add(h.group);
    return h.group;
  });

  const into = new THREE.Matrix4();
  const basis = new THREE.Matrix4();
  /** Where one of the joints is, seen from the root. */
  const seen = (o: THREE.Object3D) => new THREE.Matrix4().multiplyMatrices(into, o.matrixWorld);
  const at = (o: THREE.Object3D) => new THREE.Vector3().setFromMatrixPosition(seen(o));
  /** Which way a limb is bent; a straight one says nothing, so its owner adds a little. */
  const bow = (top: THREE.Vector3, mid: THREE.Vector3, end: THREE.Vector3) =>
    mid.clone().sub(top.clone().add(end).multiplyScalar(0.5));
  let t = 0;
  let dt = 0;
  const tail = new CrocTail();
  /** How high it was last. */
  let high: number | null = null;

  /** Puts the flesh where the joints went. */
  const follow = () => {
    d.root.updateMatrixWorld(true);
    into.copy(d.root.matrixWorld).invert();
    for (const [flesh, joint] of [
      [hips, d.hips],
      [chest, d.chest],
    ])
      seen(joint).decompose(flesh.position, flesh.quaternion, flesh.scale);
    man.head.position.copy(d.head.position);
    man.head.quaternion.copy(d.head.quaternion);
    man.trunk();
    d.arms.forEach((a, i) => {
      const s = i ? -1 : 1;
      const [top, mid, end] = [a.group, a.low, a.tip].map(at);
      const pole = bow(top, mid, end).add(V(s * 0.004, -0.006, -0.003));
      man.limb(false, i, { top, mid, end, pole });
      // The fist goes on along the forearm, shut round a bar that lies across.
      const ahead = end.clone().sub(mid).normalize();
      const across = V(-s, 0, 0)
        .addScaledVector(ahead, s * ahead.x)
        .normalize();
      hands[i].quaternion.setFromRotationMatrix(
        basis.makeBasis(across.clone().cross(ahead), across, ahead),
      );
      hands[i].position.copy(end).addScaledVector(ahead, 0.066);
    });
    d.legs.forEach((l, i) => {
      const [top, mid, end] = [l.group, l.low, l.tip].map(at);
      const pole = bow(top, mid, end).add(V(0, 0, 0.008));
      const foot = new THREE.Euler().setFromRotationMatrix(seen(l.tip));
      man.limb(true, i, { top, mid, end, pole }, foot);
    });
    const out = d.hips.rotation.z / -0.35;
    const y = d.root.matrixWorld.elements[13];
    const pull = {
      out: THREE.MathUtils.clamp(out, -1, 1),
      tip: d.hips.rotation.x,
      rise: dt > 0 && high !== null ? (y - high) / dt : 0,
      haste: ease(d.hips.rotation.x, 0.2, 0.32),
    };
    if (high === null) tail.settle(pull);
    else tail.step(dt, pull);
    high = y;
    tail.pose(man.tail.links);
    man.after(dt);
    man.jaw.pose(t, 0.1 + 0.25 * Math.abs(out), 0);
    dt = 0;
  };
  const fist = new THREE.Group();
  fist.position.y = -0.075;
  d.arms[1].tip.add(fist);
  const body: Dressed = {
    ...d,
    fist,
    sway(now) {
      dt = Math.min(0.1, Math.max(0, now - t));
      t = now;
    },
    drape: follow,
  };
  // Standing, as it was made: arms a little out, so there is something to see before it is posed.
  d.arms.forEach((a, i) => a.group.rotation.set(-0.2, 0, i ? -0.3 : 0.3));
  follow();
  return body;
}
