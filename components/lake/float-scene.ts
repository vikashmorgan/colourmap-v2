/**
 * Jack's yoga on a wooden platform on his lake (docs/specs/drive-jack-float.md): the scene of
 * components/JackFloat.tsx. Where everybody stands is lib/art/jack-float.ts; the morning is
 * morning-scene.ts.
 */

import { YogaJack } from '@/components/croc/yoga';
import { Bodyguard } from '@/components/mafia/bodyguards';
import { later } from '@/components/space/slices';
import { FLOATER, floatLook, PLANKS, WATCH, WOMEN } from '@/lib/art/jack-float';
import { floats } from './float';
import { MorningScene } from './morning-scene';
import { Stretcher } from './stretch';

export class FloatScene extends MorningScene {
  /** Once, when you see it. */
  onOpen: () => void = () => {};
  private jack: YogaJack | null = null;
  private women: Stretcher[] = [];
  private watch: Bodyguard[] = [];
  private told = false;

  constructor(canvas: HTMLCanvasElement, { autoplay = true }: { autoplay?: boolean } = {}) {
    super(canvas, floatLook, { y: PLANKS, wide: 17, high: 13 });
    if (autoplay) this.start();
  }

  protected build() {
    const { fine } = this;
    later(() => this.scene.add(floats(this.skin, fine)));
    const mat = PLANKS + 0.055;
    later(() => {
      this.jack = new YogaJack(this.env, fine);
      this.stand(this.jack.group, FLOATER, mat);
    });
    WOMEN.forEach((w, i) => {
      later(() => {
        const s = new Stretcher(w.who, w.pose, this.skin, fine);
        if (w.mirror) s.mirror();
        this.women[i] = s;
        this.stand(s.group, w, mat);
      });
    });
    WATCH.forEach((p, i) => {
      later(() => {
        // Each somewhere else in his round, so that no two do the same.
        const g = new Bodyguard(p.who, this.env, fine ? 0.6 : 0.3, i * 6);
        this.watch[i] = g;
        this.stand(g.group, p, PLANKS);
      });
    });
  }

  protected move(t: number) {
    this.jack?.update(t, 0.12 + 0.12 * Math.sin(t * 0.37));
    for (const w of this.women) w?.update(t);
    for (const g of this.watch) g?.update(t);
  }

  protected tell() {
    if (this.told) return;
    this.told = true;
    this.onOpen();
  }

  protected drop() {
    this.jack?.dispose();
    for (const w of this.women) w?.dispose();
  }
}
