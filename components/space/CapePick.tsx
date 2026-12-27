'use client';

/**
 * Which cape your robot wears (docs/specs/drive-mothership.md, "Its cape"): one button goes round them,
 * next to who you play as. It changes the robot you built, so the builder shows the same one.
 */

import type { CSSProperties } from 'react';
import { CAPE_NAMES, type MainCape, nextCape, parseMainCape } from '@/lib/art/main-cape';
import type { RobotBuild } from '@/lib/art/robot-build';
import { keepRobot, loadRobot } from '@/lib/my-robot';

export const loadMainCape = (): MainCape => parseMainCape(loadRobot().back);

/** The bottles or the pack it had before its first cape: they come back with "none". */
let pack: RobotBuild['back'] = 'none';

function wear(cape: MainCape) {
  const robot = loadRobot();
  if (parseMainCape(robot.back) === 'none') pack = robot.back;
  keepRobot({ ...robot, back: cape === 'none' ? pack : cape });
}

export function CapePick({
  cape,
  onChange,
  pill,
}: {
  cape: MainCape;
  onChange: (cape: MainCape) => void;
  /** The screen's own button style. */
  pill: CSSProperties;
}) {
  return (
    <button
      type="button"
      onClick={() => {
        const next = nextCape(cape);
        wear(next);
        onChange(next);
      }}
      style={{ ...pill, justifySelf: 'start' }}
    >
      Cape: {CAPE_NAMES[cape]}
    </button>
  );
}
