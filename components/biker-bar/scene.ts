/**
 * The bikers' bar, to walk in (docs/specs/drive-biker-bar.md): the scene of components/BikerBar.tsx. How
 * you walk and look is components/jazz/bar-scene.ts; where you can go is lib/art/biker-bar.ts.
 */

import * as THREE from 'three';
import { type BarPlace, BarScene, type BarSceneOpts } from '@/components/jazz/bar-scene';
import { later } from '@/components/space/slices';
import {
  atHole,
  atJuke,
  backFrom,
  COMES_IN,
  closedAt,
  KEEP,
  nearJuke,
  REACH,
  SIZE,
  shotAt,
  solids,
  underRoof,
} from '@/lib/art/biker-bar';
import { nextRecord, RECORDS } from '@/lib/art/juke-box';
import { type BarFolk, barFolk } from './folk';
import { type BikerBar, bikerBar } from './room';

export interface BikerBarStatus {
  /** You sit and look at it as in a film. */
  sitting: boolean;
  /** You stand in the hole, the town behind you. */
  hole: boolean;
  /** You stand before the jukebox. */
  juke: boolean;
}

const WRECK: BarPlace = {
  size: SIZE,
  reach: REACH,
  closedAt,
  solids,
  comesIn: COMES_IN,
  opening: { at: [1.15, 1.6, 8.2], look: [-0.35, 1.6, -3] },
  keep: KEEP,
  backFrom,
  underRoof,
  shotAt,
  eye: [0.8, 1.7, -0.9],
  far: 420,
  exposure: 1.22,
  dark: '#120805',
};

export class BikerBarScene extends BarScene<BikerBarStatus> {
  private bar: BikerBar | null = null;
  private folk: BarFolk | null = null;
  private record = 0;

  constructor(canvas: HTMLCanvasElement, opts: BarSceneOpts = {}) {
    super(canvas, WRECK, opts);
  }

  protected build(inside: THREE.Group) {
    const few = this.phone;
    later(() => {
      const photos = new THREE.TextureLoader().load('/biker-bar/riders.webp');
      photos.colorSpace = THREE.SRGBColorSpace;
      photos.anisotropy = 8;
      this.bar = bikerBar(photos, { fine: !few, size: SIZE, lamps: few ? 'few' : 'most' });
      this.bar.dress(this.env);
      this.scene.add(this.bar.group);
    });
    later(() => {
      if (!this.bar) return;
      this.folk = barFolk(this.env, this.bar.lamp, { fine: false, few });
      inside.add(this.folk.group);
    });
  }

  /** The next record; `nr` when the sound says which. */
  play(nr = nextRecord(this.record)) {
    this.record = nr;
    this.tune = 0;
  }

  protected people() {
    return [this.folk?.group];
  }
  protected seats() {
    return this.folk?.seats ?? [];
  }
  protected loop() {
    return RECORDS[this.record].loop;
  }
  protected perform(tune: number) {
    this.bar?.update(tune);
    this.folk?.update(tune, RECORDS[this.record].beat);
  }
  protected near() {
    return nearJuke(this.walker.pos);
  }

  now(): BikerBarStatus {
    const sitting = this.listens !== null;
    const { pos } = this.walker;
    return { sitting, hole: !sitting && atHole(pos), juke: !sitting && atJuke(pos) };
  }
}
