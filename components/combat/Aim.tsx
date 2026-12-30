'use client';

/**
 * Aiming on foot, the same wherever you fight (docs/specs/drive-combat.md, "Where you look, you
 * shoot"): the right thumb or the mouse turns your look, on the right of the screen or on the Fire
 * button itself; the cross in the middle is where the shot goes; Punch shows itself up close.
 */

import { type CSSProperties, type PointerEvent, useRef } from 'react';
import { tap } from '@/lib/hooks/tap';

/** How far the world turns for a finger's or a mouse's move (radians a pixel). */
export const TURN = { finger: 0.0042, mouse: 0.0021 };

/** What the page knows of your hands on foot. */
export interface Hands {
  /** You aim by hand: the cross is up. */
  aims: boolean;
  /** Somebody is under the cross; somebody is near enough to punch. */
  on: boolean;
  close: boolean;
  /** The big ray is ready; and you run, so the Roll button slides you. */
  full: boolean;
  slides: boolean;
}
export const IDLE: Hands = {
  aims: false,
  on: false,
  close: false,
  full: false,
  slides: false,
};

/** The handlers of whatever you aim with; `shoots`: it is the Fire button too. */
export function useAim(turn: (yaw: number, pitch: number) => void, fire: (on: boolean) => void) {
  const at = useRef<{ id: number; x: number; y: number } | null>(null);
  return (shoots: boolean) => {
    const up = (e: PointerEvent<HTMLElement>) => {
      if (at.current?.id === e.pointerId) at.current = null;
      if (shoots) fire(false);
    };
    return {
      onPointerDown: (e: PointerEvent<HTMLElement>) => {
        at.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
        e.currentTarget.setPointerCapture?.(e.pointerId);
        if (shoots) fire(true);
      },
      onPointerMove: (e: PointerEvent<HTMLElement>) => {
        const was = at.current;
        if (was?.id !== e.pointerId) return;
        const k = e.pointerType === 'mouse' ? TURN.mouse : TURN.finger;
        turn(-(e.clientX - was.x) * k, -(e.clientY - was.y) * k * 0.8);
        at.current = { id: was.id, x: e.clientX, y: e.clientY };
      },
      onPointerUp: up,
      onPointerCancel: up,
    };
  };
}

/** The part of the screen your aiming thumb has to itself; put it under the buttons. */
export const AIM_ZONE: CSSProperties = {
  position: 'absolute',
  inset: '0 0 0 50%',
  touchAction: 'none',
};

/** Where the shot goes: four short strokes, close together once you can shoot, warm on somebody. With
 * the big ray ready a thin warm circle closes round it. */
export function Cross({
  wide = false,
  on = false,
  full = false,
}: {
  wide?: boolean;
  on?: boolean;
  full?: boolean;
}) {
  const [out, near] = wide ? [-20, -13] : [-12, -6];
  const ink = on ? '#FFB46A' : '#F5ECDC';
  return (
    <svg
      aria-hidden
      data-testid="cross"
      width="64"
      height="64"
      viewBox="-32 -32 64 64"
      style={{
        position: 'absolute',
        left: '50%',
        top: '50%',
        transform: 'translate(-50%, -50%)',
        pointerEvents: 'none',
        opacity: wide ? 0.55 : 1,
      }}
    >
      {[0, 90, 180, 270].map((a) => (
        <g key={a} transform={`rotate(${a})`}>
          <line y1={out} y2={near} stroke="#2a160c" strokeWidth="4" />
          <line y1={out} y2={near} stroke={ink} strokeWidth="1.75" />
        </g>
      ))}
      {full && (
        <g data-testid="full" fill="none">
          <circle r="17" stroke="#2a160c" strokeWidth="4" />
          <circle r="17" stroke="#FFB46A" strokeWidth="2" />
        </g>
      )}
      <circle r="1.6" fill={ink} />
    </svg>
  );
}

/** Over the Fire button, only while somebody is near. */
export function PunchButton({ onPunch, look }: { onPunch: () => void; look: CSSProperties }) {
  return (
    <button
      type="button"
      data-testid="punch"
      {...tap(onPunch)}
      style={{
        ...look,
        width: 88,
        height: 88,
        borderRadius: '50%',
        padding: 0,
        border: '1px solid rgba(255,214,140,1)',
        background: 'rgba(150,78,24,0.78)',
        color: '#F5ECDC',
      }}
    >
      Punch
    </button>
  );
}
