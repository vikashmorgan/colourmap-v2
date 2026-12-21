'use client';

/**
 * The ship's intelligence (docs/specs/drive-space.md; his picture, 2026-12-21: "geometric cool
 * shapes … that kind of takes shape … when you lock onto an enemy, when you approach an enemy
 * mothership … subtle, it doesn't fill your screen"): thin rings, ticks, arcs and brackets that
 * fly in from wide and settle round the target, layer after layer, then turn slowly. Pure markup:
 * the panel places it.
 */

import { useEffect, useState } from 'react';

export interface IntelReticleProps {
  /** Its width in pixels. */
  size: number;
  /** The line colour. */
  color: string;
  /** A new key builds it again from wide (a new target). */
  lockKey: string | number;
}

/** An arc of a circle as an SVG path, angles in degrees (0 = up, clockwise). */
export function arcPath(r: number, from: number, to: number): string {
  const pt = (a: number) => {
    const rad = ((a - 90) * Math.PI) / 180;
    return `${(Math.cos(rad) * r).toFixed(2)} ${(Math.sin(rad) * r).toFixed(2)}`;
  };
  const large = to - from > 180 ? 1 : 0;
  return `M ${pt(from)} A ${r} ${r} 0 ${large} 1 ${pt(to)}`;
}

/** How long each layer waits before flying in, in milliseconds. */
export const LAYER_DELAY = 90;

export function IntelReticle({ size, color, lockKey }: IntelReticleProps) {
  const [on, setOn] = useState(false);
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new key restarts the build-in
  useEffect(() => {
    setOn(false);
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setOn(true)));
    return () => cancelAnimationFrame(id);
  }, [lockKey]);
  const layer = (i: number, spin?: { secs: number; dir: 1 | -1 }, children?: React.ReactNode) => (
    <g
      data-layer={i}
      style={{
        transformOrigin: '0 0',
        transform: on ? 'scale(1)' : 'scale(1.7)',
        opacity: on ? 1 : 0,
        transition: `transform 420ms cubic-bezier(.2,.8,.2,1) ${i * LAYER_DELAY}ms, opacity 300ms ease ${i * LAYER_DELAY}ms`,
      }}
    >
      <g>
        {spin && (
          <animateTransform
            attributeName="transform"
            type="rotate"
            from={`0 0 0`}
            to={`${spin.dir * 360} 0 0`}
            dur={`${spin.secs}s`}
            repeatCount="indefinite"
          />
        )}
        {children}
      </g>
    </g>
  );
  const ticks = Array.from({ length: 36 }, (_, i) => {
    const a = (i * 10 * Math.PI) / 180;
    const long = i % 9 === 0;
    const r0 = long ? 41 : 43;
    return (
      <line
        key={i}
        x1={Math.sin(a) * r0}
        y1={-Math.cos(a) * r0}
        x2={Math.sin(a) * 46}
        y2={-Math.cos(a) * 46}
      />
    );
  });
  return (
    <svg
      data-testid="intel-reticle"
      width={size}
      height={size}
      viewBox="-60 -60 120 120"
      style={{
        position: 'absolute',
        left: -size / 2,
        top: -size / 2,
        overflow: 'visible',
        opacity: 0.6,
      }}
      fill="none"
      stroke={color}
      strokeWidth={0.6}
      aria-hidden="true"
    >
      {layer(
        0,
        undefined,
        [45, 135, 225, 315].map((c) => <path key={c} d={arcPath(54, c - 22, c + 22)} />),
      )}
      {layer(1, { secs: 40, dir: 1 }, ticks)}
      {layer(2, { secs: 24, dir: -1 }, <circle r={36} strokeDasharray="2 5" />)}
      {layer(
        3,
        undefined,
        [0, 90, 180, 270].map((a) => (
          <g key={a} transform={`rotate(${a})`}>
            <path d="M -8 -28 L -8 -24 M 8 -28 L 8 -24 M -8 -28 L 8 -28" />
          </g>
        )),
      )}
      {layer(
        4,
        undefined,
        <>
          <path d="M 0 -20 L 0 -12 M 0 12 L 0 20 M -20 0 L -12 0 M 12 0 L 20 0" />
          <path d="M 0 -62 L 3 -58 L 0 -54 L -3 -58 Z" fill={color} />
          <circle cx={-38} cy={38} r={1.2} fill={color} />
          <circle cx={38} cy={38} r={1.2} fill={color} />
        </>,
      )}
    </svg>
  );
}
