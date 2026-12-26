'use client';

/**
 * The cockpit view's frame and dials (docs/specs/drive-space.md, "Round 8"; asked 2026-12-21: "a
 * view from inside the spaceship with the kind of spaceship cockpit and the numbers and dials that
 * look cool, and look futuristic"). Thin dark struts at the screen's corners, a warm speed dial on
 * the left, the hull dial on the right, a heading line of ticks along the top. Cream and amber on
 * near-black, never blue: the same look as the gun rings, for Sky Maps' menus later.
 */

import { arcPath } from './IntelReticle';

const AMBER = '#ffb070';
const CREAM = '#F5ECDC';
const RED = '#e0442a';

export interface CockpitProps {
  /** 0..1 */
  speed: number;
  /** 0..1 */
  hull: number;
  jammed: boolean;
}

/** A round dial: a dim track and a warm arc that fills clockwise from the bottom left. */
export function Dial({
  value,
  label,
  colour,
  size = 76,
}: {
  value: number;
  label: string;
  colour: string;
  size?: number;
}) {
  const v = Math.max(0, Math.min(1, value));
  const r = size / 2 - 6;
  const c = size / 2;
  // 270° of travel, from the bottom left (-135°, 0° is up) round to the bottom right.
  const from = -135;
  const to = from + 270 * v;
  const ticks = Array.from({ length: 10 }, (_, i) => from + i * 30);
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={`${label} ${Math.round(v * 100)}%`}
    >
      <g transform={`translate(${c} ${c})`}>
        <path d={arcPath(r, from, from + 270)} fill="none" stroke={`${CREAM}33`} strokeWidth={2} />
        {v > 0.005 && <path d={arcPath(r, from, to)} fill="none" stroke={colour} strokeWidth={3} />}
        {ticks.map((a) => {
          const rad = ((a - 90) * Math.PI) / 180;
          return (
            <line
              key={a}
              x1={Math.cos(rad) * (r - 6)}
              y1={Math.sin(rad) * (r - 6)}
              x2={Math.cos(rad) * (r - 2)}
              y2={Math.sin(rad) * (r - 2)}
              stroke={`${CREAM}66`}
              strokeWidth={1}
            />
          );
        })}
      </g>
      <text
        x={c}
        y={c + 2}
        textAnchor="middle"
        fontSize={16}
        fill={CREAM}
        fontFamily="var(--font-serif), Georgia, serif"
      >
        {Math.round(v * 100)}
      </text>
      <text
        x={c}
        y={c + 18}
        textAnchor="middle"
        fontSize={8}
        letterSpacing={2}
        fill={`${CREAM}aa`}
        fontFamily="var(--font-serif), Georgia, serif"
      >
        {label.toUpperCase()}
      </text>
    </svg>
  );
}

export function Cockpit({ speed, hull, jammed }: CockpitProps) {
  return (
    <div
      data-testid="cockpit"
      aria-hidden={false}
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
    >
      {/* The canopy's struts: dark wedges at the four corners and a thin brow line. */}
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        style={{ position: 'absolute', inset: 0 }}
        aria-hidden
      >
        <polygon points="0,0 14,0 4,22 0,30" fill="#120d0a" opacity={0.92} />
        <polygon points="100,0 86,0 96,22 100,30" fill="#120d0a" opacity={0.92} />
        <polygon points="0,100 0,74 8,86 22,100" fill="#120d0a" opacity={0.92} />
        <polygon points="100,100 100,74 92,86 78,100" fill="#120d0a" opacity={0.92} />
        <path
          d="M14,0 Q50,7 86,0"
          fill="none"
          stroke={jammed ? RED : AMBER}
          strokeWidth={0.25}
          opacity={0.7}
        />
        <path d="M4,22 L8,86 M96,22 L92,86" stroke={`${AMBER}`} strokeWidth={0.12} opacity={0.4} />
      </svg>
      {/* Upright on a phone the panel is where the line would be: it goes under it. */}
      <style>{`
        .cockpit-heading { top: 64px }
        @media (orientation: portrait) and (max-width: 600px) {
          .cockpit-heading { top: calc(126px + env(safe-area-inset-top)) }
        }
      `}</style>
      {/* The heading line: ticks along the top, a small mark in the middle. */}
      <svg
        width={220}
        height={20}
        viewBox="0 0 220 20"
        className="cockpit-heading"
        style={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)' }}
        aria-hidden
      >
        {Array.from({ length: 23 }, (_, i) => (
          <line
            key={`t${i * 10}`}
            x1={i * 10}
            y1={i % 4 === 0 ? 4 : 8}
            x2={i * 10}
            y2={14}
            stroke={`${CREAM}77`}
            strokeWidth={1}
          />
        ))}
        <path d="M106,18 L110,12 L114,18" fill="none" stroke={AMBER} strokeWidth={1.5} />
      </svg>
      {/* Side by side, or one over the other where the buttons leave no room for two. */}
      <div
        style={{
          position: 'absolute',
          left: 12,
          bottom: 120,
          width: 'min(160px, 100vw - 236px)',
          display: 'flex',
          flexWrap: 'wrap-reverse',
          gap: 8,
        }}
      >
        <Dial value={speed} label="Speed" colour={AMBER} />
        <Dial value={hull} label="Hull" colour={hull < 0.3 ? RED : CREAM} />
      </div>
    </div>
  );
}
