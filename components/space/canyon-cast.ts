/**
 * The people with a place of their own at the Canyon Race (docs/specs/drive-canyon-race.md): the
 * starter with the flags, the two who carry air, the miners and the steam robots down in the old
 * mine, and three heavy pirates with ray rifles on the bridges. Each is a whole robot of 100,000 to
 * 220,000 triangles, so only the few nearest to you are ever drawn; the crowd around them is
 * canyon-crowd.ts. Where they stand is `POSTS` in lib/art/space-canyon-land.ts.
 */

import * as THREE from 'three';
import { CANYON_CAST, type CanyonName } from '@/components/canyon/cast';
import { buildStoker, PACE } from '@/components/canyon/stoker';
import { buildRebel } from '@/components/mothership/rebels';
import { buildRecruit, type RecruitId } from '@/components/pirates/recruits';
import { MARS_GROUND } from '@/lib/art/space';
import { inCave, onCanyon, POSTS, type Post } from '@/lib/art/space-canyon-land';
import { beatAt, onBeat } from '@/lib/art/stoker-beat';
import { TALL } from './canyon-crowd';
import { inAir } from './mars-air';
import { LongShadow } from './rally-fx';
import { later } from './slices';

/** As big among the crowd as they are among their own. */
const BIG = TALL / 2.1;
/** How far off they are drawn (m), and how many at once. */
export const SEEN = { far: 230, desk: 3, phone: 1 };
/** They stand among low light: what shines on them is doubled, or they are only outlines. */
const BRIGHT = 2;
/** How far round a neck goes (radians). */
const NECK = 1.1;

interface Someone {
  post: Post;
  group: THREE.Group;
  /** What they throw on the sand, for those who stand on it under the sky. */
  shadow: LongShadow | null;
  /** `look`: how far round to turn the head, + to the left. */
  update(t: number, look: number): void;
}

function body(
  post: Post,
  env: THREE.Texture | null,
  fine: boolean,
): Omit<Someone, 'post' | 'shadow'> {
  if (post.part === 'guard') {
    const v = buildRecruit(post.who as RecruitId, env, fine, true);
    return { group: v.group, update: (t, look) => v.update(t, 0, look) };
  }
  if (post.who === 'stoker') {
    const v = buildStoker(env, fine);
    return {
      group: v.group,
      update: (t, look) => {
        const now = beatAt(t, PACE * BIG);
        const { at, yaw } = onBeat(post, now);
        v.group.position.set(...at);
        v.group.rotation.y = yaw;
        v.update(t, now.walk, look * (1 - Math.abs(now.turned)));
      },
    };
  }
  const c = CANYON_CAST[post.who as CanyonName];
  const v = buildRebel(c.kind, env, c.choice, fine);
  const late = c.manner?.late ?? 0;
  return {
    group: v.group,
    update: (t, look) => {
      v.update(t + late, 0);
      v.look(look);
    },
  };
}

export class CanyonCast {
  readonly group = new THREE.Group();
  private people: Someone[] = [];
  private most: number;

  constructor(env: THREE.Texture | null, phone: boolean) {
    this.group.position.y = MARS_GROUND;
    this.group.userData.cast = true;
    this.most = phone ? SEEN.phone : SEEN.desk;
    for (const post of POSTS)
      if (post.phone || !phone)
        later(() => {
          const one = body(post, env, !phone);
          one.group.name = post.who;
          one.group.position.set(...post.at);
          one.group.rotation.y = post.yaw;
          one.group.scale.multiplyScalar(BIG);
          one.group.visible = false;
          one.group.traverse((o) => {
            if (!(o instanceof THREE.Mesh)) return;
            for (const m of [o.material].flat() as THREE.Material[])
              if (m instanceof THREE.MeshStandardMaterial && !m.transparent && !m.userData.air) {
                inAir(m, { ownSand: true });
                m.envMapIntensity *= BRIGHT;
              }
          });
          one.update(0, 0);
          this.group.add(one.group);
          const [x, y, z] = post.at;
          const open = post.part === 'folk' && inCave(onCanyon(x, z).s) < 0;
          const shadow = open ? new LongShadow(1.1, 0.9, TALL) : null;
          if (shadow) {
            shadow.update(x, y + MARS_GROUND, z, post.yaw);
            // It is laid out in the world, not in this group.
            shadow.mesh.visible = false;
            this.group.add(shadow.mesh);
          }
          this.people.push({ ...one, post, shadow });
        });
  }

  /** Draws the nearest, who turn their heads after `you` (the racer, or the camera). */
  update(t: number, camera: THREE.Vector3, you: THREE.Vector3) {
    const far = (p: Someone) =>
      Math.hypot(
        p.post.at[0] - camera.x,
        p.post.at[1] + MARS_GROUND - camera.y,
        p.post.at[2] - camera.z,
      );
    const near = this.people
      .map((p) => ({ p, d: far(p) }))
      .filter((n) => n.d < SEEN.far)
      .sort((a, b) => a.d - b.d)
      .slice(0, this.most);
    for (const p of this.people) {
      p.group.visible = false;
      if (p.shadow) p.shadow.mesh.visible = false;
    }
    for (const { p } of near) {
      p.group.visible = true;
      if (p.shadow) p.shadow.mesh.visible = true;
      const to = Math.atan2(you.x - p.post.at[0], you.z - p.post.at[2]) - p.post.yaw;
      const turn = Math.atan2(Math.sin(to), Math.cos(to));
      p.update(t, Math.max(-NECK, Math.min(NECK, turn)));
    }
  }
}
