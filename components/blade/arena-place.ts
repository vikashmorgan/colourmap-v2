/**
 * The duel arenas as places for a blade fight (docs/specs/drive-blade.md): each stands at its
 * real spot in the game, with what lies round it, and its Force is what a full push calls. Loaded
 * only when one is chosen: the jungle and the mine come with it.
 */

import * as THREE from 'three';
import type { Place } from '@/components/blade/place';
import { type Dwellers, mineDwellers } from '@/components/small-robots/dwellers';
import { NEAR } from '@/components/space/arena-kit';
import { aroundArena, BUILD_ARENA } from '@/components/space/duel-arenas';
import { FarBlast } from '@/components/space/far-blast';
import { BODIES, type Fighter, type Power } from '@/lib/art/blade-duel';
import { ARENAS, type ArenaId, FORCE, forceTouches, VISTAS } from '@/lib/art/duel-arenas';
import { ARENA_BLASTS, ARENA_SEEN, type BlastSpot, blastDue } from '@/lib/art/far-blast';
import type { Mover } from '@/lib/art/fire-bowls';
import { loadHelper } from '@/lib/art/small-robots';
import { MARS_GROUND } from '@/lib/art/space';

const DOES: Record<ArenaId, Power['does']> = {
  temple: 'hold',
  mesa: 'wall',
  dome: 'strike',
  mine: 'strike',
  ring: 'strike',
  throne: 'hold',
  halo: 'wall',
  fire: 'strike',
};

export function arenaPower(id: ArenaId): Power {
  const { name, wind, land, over } = FORCE[id];
  return {
    name,
    wind,
    land,
    over,
    does: DOES[id],
    // The bell's wave runs out from whoever rings it.
    fromCaller: id === 'dome',
    touches: (at, age, p, o) => forceTouches(id, at, age, p, o),
  };
}

/** How tall a shadow somebody throws (m): only who stands up on two legs. */
const TALL = 1.9;
const tallness = (f: Fighter) => (f.act === 'down' || !BODIES[f.kind].armed ? 0 : TALL);

/** Where the far explosion stands: beside the arena's best view. */
function blastSpot(
  id: ArenaId,
  { aside, far, lift }: BlastSpot,
  stage: THREE.Object3D,
): THREE.Vector3 {
  const way = VISTAS[id][0] + aside;
  stage.updateWorldMatrix(true, false);
  const at = stage.localToWorld(new THREE.Vector3(Math.sin(way) * far, 0, Math.cos(way) * far));
  return at.setY((ARENAS[id].world === 'space' ? ARENAS[id].at[1] : MARS_GROUND) + lift);
}

/** `light`: the lighter copy of what lies round it, for a phone. */
export function arenaPlace(id: ArenaId, renderer: THREE.WebGLRenderer, light: boolean): Place {
  const view = BUILD_ARENA[id](light);
  const around = aroundArena(id, renderer, light);
  const group = new THREE.Group();
  group.add(around.group, view.group);
  const plan = ARENA_BLASTS[id];
  const blast = plan && new FarBlast(ARENAS[id].world !== 'space');
  const spot = plan ? blastSpot(id, plan, view.stage) : new THREE.Vector3();
  if (blast) group.add(blast.group);
  // Small robots were left behind in the pit.
  const left: Dwellers | null = id === 'mine' ? mineDwellers(loadHelper().build, light) : null;
  if (left) view.stage.add(left.group);
  const eye = new THREE.Vector3();
  /** The way the camera looks and the way to the explosion, both level. */
  const look = new THREE.Vector3();
  const toBlast = new THREE.Vector3(0, 0, 1);
  let since = 0;
  let movers: Mover[] = [];
  return {
    group,
    stage: view.stage,
    sunlit: true,
    far: ARENAS[id].world === 'space' ? 12000 : 9000,
    power: arenaPower(id),
    floor: true,
    vistas: VISTAS[id],
    background: around.background,
    fog: around.fog,
    step(t, dt, hits, camera) {
      view.step(t, hits);
      view.feel?.(movers, hits, dt);
      if (!camera) return;
      around.update(t, camera);
      blast?.update(dt, camera.getWorldPosition(eye));
      camera.getWorldDirection(look).setY(0);
      toBlast.copy(spot).sub(eye).setY(0);
    },
    // The far explosion: once you look its way, and again behind locked blades.
    follow(d, dt) {
      if (left) {
        const won = d.over === 'won' ? { ...d.you, speed: Math.hypot(...d.you.vel) } : undefined;
        left.step(
          dt,
          [d.you, ...d.foes].map((f) => f.pos),
          won,
        );
      }
      if (view.feel)
        movers = [d.you, ...d.foes].map((f) => ({
          at: f.pos,
          vel: [f.vel[0] + f.shove[0], f.vel[1] + f.shove[1]],
          up: f.y,
          tall: tallness(f),
        }));
      if (!blast || !plan) return;
      since += dt;
      const seen = toBlast.angleTo(look) < ARENA_SEEN;
      if (blastDue(since, blast.age, { seen, locked: !!d.lock }))
        blast.go(spot, plan.tall, plan.mist);
    },
    force: (at, age, from) => view.force(at, age, from),
    near(away) {
      NEAR.value = away;
    },
    dispose() {
      left?.dispose();
      view.dispose();
      blast?.dispose();
    },
  };
}
