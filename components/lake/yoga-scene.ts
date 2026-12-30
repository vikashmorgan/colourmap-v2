/**
 * Jack's yoga on the roof, to look at from all sides (docs/specs/drive-jack-yoga.md): the scene of
 * components/JackYoga.tsx. What happens when is lib/art/jack-yoga.ts; the morning is morning-scene.ts.
 */

import { Guard } from '@/components/croc/guard';
import { jackSkin } from '@/components/croc/skin';
import { YogaJack } from '@/components/croc/yoga';
import { later } from '@/components/space/slices';
import {
  COACH,
  firstLook,
  GUARDS,
  momentAt,
  ROACH,
  ROOF,
  type Said,
  YOGI,
} from '@/lib/art/jack-yoga';
import { MorningScene } from './morning-scene';
import { Coach, Roach } from './yoga-coach';
import { Notes, yogaRoof } from './yoga-roof';

export interface YogaStatus {
  said: Said | null;
}

export class YogaScene extends MorningScene {
  onStatus: (s: YogaStatus) => void = () => {};
  private jack: YogaJack | null = null;
  private coach: Coach | null = null;
  private roach: Roach | null = null;
  private guards: Guard[] = [];
  private notes: Notes;
  private shown: Said | null | undefined;

  constructor(canvas: HTMLCanvasElement, { autoplay = true }: { autoplay?: boolean } = {}) {
    super(canvas, firstLook, { y: ROOF.y, wide: 14, high: 11 });
    this.notes = new Notes(this.fine ? 220 : 110);
    this.scene.add(this.notes.mesh);
    if (autoplay) this.start();
  }

  protected build() {
    const { fine } = this;
    const hide = jackSkin(this.env, { value: 1 });
    // The mats are this thick.
    const mat = ROOF.y + 0.055;
    later(() => this.scene.add(yogaRoof(this.skin, fine)));
    later(() => {
      this.jack = new YogaJack(this.env, fine);
      this.stand(this.jack.group, YOGI, mat);
    });
    GUARDS.forEach((p, i) => {
      later(() => {
        this.guards[i] = new Guard(hide, fine, i === 1);
        this.stand(this.guards[i].group, p, ROOF.y);
      });
    });
    later(() => {
      this.coach = new Coach(this.skin, fine);
      this.stand(this.coach.group, COACH, mat);
    });
    later(() => {
      this.roach = new Roach(this.skin, fine);
      this.stand(this.roach.group, ROACH, mat);
    });
  }

  protected move(t: number) {
    const m = momentAt(this.time);
    this.jack?.update(t, m.shake, m.fall);
    this.coach?.update(t, Math.max(m.cross, m.fall > 0 && m.burst < 2.4 ? 1 : 0));
    this.roach?.update(t);
    GUARDS.forEach((p, i) => {
      // They watch him, and where he went.
      const to = Math.atan2(YOGI.x + 4 * m.fall - p.x, YOGI.z - p.z) - p.yaw;
      this.guards[i]?.update(t, to * 0.8);
    });
    this.notes.update(m.burst);
  }

  protected tell() {
    const { said } = momentAt(this.time);
    if (said === this.shown) return;
    this.shown = said;
    this.onStatus({ said });
  }

  protected drop() {
    this.jack?.dispose();
  }
}
