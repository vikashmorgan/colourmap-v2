/**
 * The picture on the card of your own robot (docs/specs/drive-blade.md, "Who fights"): it is drawn
 * from the robot itself, because nobody else has it. The others' pictures were taken the same way and
 * lie in public/blade/fighters.
 */

import { DuelScene } from '@/components/blade/scene';
import { STAGES } from '@/lib/art/blade-duel';
import type { FighterId } from '@/lib/art/blade-fighters';

export function portraitOf(id: FighterId, fine = true, size = 512): string {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  // Past the last stage: nobody else is built.
  const scene = new DuelScene(canvas, { autoplay: false, stage: STAGES.length, you: id, fine });
  try {
    scene.resize(size, size);
    return scene.portrait();
  } finally {
    scene.dispose();
  }
}
