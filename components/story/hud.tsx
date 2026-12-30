'use client';

/** What lies over the picture in the story (docs/specs/drive-story.md): few things, big and quiet. */

import { type CSSProperties, type PointerEvent, type ReactNode, useRef, useState } from 'react';
import { NO_SELECT, walkOf } from '@/components/Mothership';
import { STICK_REACH } from '@/components/SpaceFlight';
import { useSpoken } from './narrator';

export const ink = 'rgba(245,236,220,';
export const serif = 'var(--font-serif), Georgia, serif';
export const CREAM = '#F5ECDC';
export const AMBER = '#f2ac3a';

export const pill: CSSProperties = {
  border: `1px solid ${ink}0.35)`,
  background: 'rgba(28,20,14,0.6)',
  color: CREAM,
  fontFamily: serif,
  borderRadius: 999,
  padding: '12px 20px',
  fontSize: 16,
  cursor: 'pointer',
  pointerEvents: 'auto',
  touchAction: 'none',
};
export const round = (size: number): CSSProperties => ({
  ...pill,
  width: size,
  height: size,
  borderRadius: '50%',
  padding: 0,
});
export const fireLook: CSSProperties = {
  ...round(96),
  border: '1px solid rgba(242,172,58,0.9)',
  background: 'rgba(120,48,20,0.55)',
  fontSize: 20,
};

/** Punch sits over Fire, in the same letters. */
export const punchLook: CSSProperties = { ...pill, fontSize: 18 };

/** The whole screen, over the site's own bars. */
export function Stage({ children }: { children: ReactNode }) {
  return (
    <main
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1300,
        overflow: 'hidden',
        background: '#1c120c',
        fontFamily: serif,
        color: CREAM,
        touchAction: 'none',
        ...NO_SELECT,
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {children}
    </main>
  );
}

/** A bar for how much is left, 0 to 1. */
export function Bar({ label, value }: { label: string; value: number }) {
  return (
    <div style={{ display: 'grid', gap: 4 }}>
      <span style={{ fontSize: 14 }}>{label}</span>
      <div
        style={{
          width: 'min(40vw, 240px)',
          height: 12,
          padding: 2,
          borderRadius: 999,
          border: `1px solid ${ink}0.45)`,
          background: 'rgba(28,20,14,0.6)',
        }}
      >
        <div
          style={{
            width: `${Math.round(value * 100)}%`,
            height: '100%',
            borderRadius: 999,
            background: value > 0.3 ? AMBER : '#e2562a',
            transition: 'width 240ms ease-out',
          }}
        />
        <meter className="sr-only" aria-label={label} max={1} value={value} />
      </div>
    </div>
  );
}

/** What is said: low in a film, higher up while your thumbs are at work. */
export function Said({ text, who, film }: { text: string; who?: string; film: boolean }) {
  useSpoken(text, who);
  return (
    <p
      data-testid="line"
      aria-live="polite"
      style={{
        position: 'absolute',
        left: 16,
        right: 16,
        ...(film
          ? { bottom: 'calc(96px + env(safe-area-inset-bottom))' }
          : { top: 'calc(144px + env(safe-area-inset-top))' }),
        margin: '0 auto',
        width: 'fit-content',
        maxWidth: 640,
        boxSizing: 'border-box',
        padding: '8px 16px',
        borderRadius: 12,
        // Its own dark ground: the sand and the fires behind it are as light as the letters.
        background: 'rgba(28,20,14,0.72)',
        textAlign: 'center',
        fontSize: film ? 20 : 16,
        lineHeight: 1.5,
        color: CREAM,
        pointerEvents: 'none',
      }}
    >
      {who && (
        <span style={{ display: 'block', fontSize: 14, letterSpacing: '0.12em', color: '#f0c98a' }}>
          {who}
        </span>
      )}
      {text}
    </p>
  );
}

/** The two dark bands of a film. */
export function Bars() {
  const band = { position: 'absolute', left: 0, right: 0, height: '7vh', background: '#140c08' };
  return (
    <>
      <div aria-hidden style={{ ...band, position: 'absolute', top: 0 }} />
      <div aria-hidden style={{ ...band, position: 'absolute', bottom: 0 }} />
    </>
  );
}

/** The lines at the top right: what to do, and under it, smaller, what for. */
const AIMS: CSSProperties = {
  maxWidth: 'min(48vw, 320px)',
  fontSize: 16,
  lineHeight: 1.2,
  textAlign: 'right',
  textWrap: 'balance',
  textShadow: '0 1px 2px rgba(20,12,8,0.9), 0 1px 8px rgba(20,12,8,0.9)',
};
const Why = ({ text }: { text: string }) => (
  <span style={{ display: 'block', marginTop: 4, fontSize: 14 }}>{text}</span>
);

/** What to do, where there is no one place to go to; how many are left, and what it is for. */
export function Task({ text, why, left }: { text: string; why?: string; left?: number }) {
  return (
    <div data-testid="task" style={AIMS}>
      {text}
      {left !== undefined && (
        <span style={{ display: 'block', marginTop: 4, fontSize: 20 }}>{left} left</span>
      )}
      {why && <Why text={why} />}
    </div>
  );
}

export interface Aim {
  name: string;
  /** What you go there for. */
  why?: string;
  /** Metres. */
  far: number;
  /** + to your right (radians). */
  side: number;
}

/** Where to go: its name, how far, what for, and an arrow that turns with you. */
export function Goal({ name, why, far, side }: Aim) {
  return (
    <div data-testid="goal" style={{ ...AIMS, display: 'flex', alignItems: 'center', gap: 12 }}>
      <span style={{ flexGrow: 1 }}>
        {name}
        <span style={{ display: 'block', marginTop: 4, fontSize: 14 }}>{far} m</span>
        {why && <Why text={why} />}
      </span>
      <svg
        aria-hidden
        width={32}
        height={32}
        viewBox="-16 -16 32 32"
        style={{ transform: `rotate(${side}rad)`, flexShrink: 0 }}
      >
        <path d="M0 -13 L9 10 L0 5 L-9 10 Z" fill={AMBER} />
      </svg>
    </div>
  );
}

/** The thumb stick: put a thumb down anywhere low on the left and roll it. */
export function ThumbStick({
  hint,
  onPush,
}: {
  /** Draws where it can be put down, for a finger. */
  hint: boolean;
  /** `run`: pushed all the way. */
  onPush: (x: number, y: number, run: boolean) => void;
}) {
  const from = useRef<{ id: number; x: number; y: number } | null>(null);
  const [at, setAt] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null);
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (from.current) return;
    from.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setAt({ x: e.clientX, y: e.clientY, dx: 0, dy: 0 });
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const f = from.current;
    if (!f || f.id !== e.pointerId) return;
    const p = walkOf(e.clientX - f.x, e.clientY - f.y);
    onPush(p.x, p.y, p.run);
    setAt({ x: f.x, y: f.y, dx: p.x * STICK_REACH, dy: -p.y * STICK_REACH });
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    if (from.current?.id !== e.pointerId) return;
    from.current = null;
    setAt(null);
    onPush(0, 0, false);
  };
  return (
    <>
      <div
        data-testid="stick-zone"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        style={{ position: 'absolute', left: 0, top: '40%', bottom: 0, width: '50%' }}
      />
      {(hint || at) && (
        <div
          aria-hidden
          style={{
            position: 'absolute',
            ...(at
              ? { left: at.x - STICK_REACH, top: at.y - STICK_REACH }
              : { left: 32, bottom: 'calc(48px + env(safe-area-inset-bottom))' }),
            width: STICK_REACH * 2,
            height: STICK_REACH * 2,
            borderRadius: '50%',
            border: `1px solid ${ink}0.3)`,
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: STICK_REACH - 20 + (at?.dx ?? 0),
              top: STICK_REACH - 20 + (at?.dy ?? 0),
              width: 40,
              height: 40,
              borderRadius: '50%',
              background: `${ink}0.25)`,
            }}
          />
        </div>
      )}
    </>
  );
}
