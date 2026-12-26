'use client';

/**
 * Walking in the old mine (docs/specs/drive-space.md, "The old mine"), over the whole screen: the
 * thumb stick or WASD walks, dragging looks round, one button takes you back.
 */

import Link from 'next/link';
import { type PointerEvent, useEffect, useRef, useState } from 'react';
import { NO_SELECT, padOf, walkOf } from '@/components/Mothership';
import { STICK_REACH } from '@/components/SpaceFlight';
import type { OldMineScene } from '@/components/space/old-mine-scene';
import { tap } from '@/lib/hooks/tap';

const ink = 'rgba(245,236,220,';
const serif = 'var(--font-serif), Georgia, serif';
const STILL = { x: 0, y: 0, run: false };

const pill = {
  border: `1px solid ${ink}0.35)`,
  background: 'rgba(28,20,14,0.6)',
  color: '#F5ECDC',
  fontFamily: serif,
  fontSize: 16,
  borderRadius: 999,
  padding: '12px 20px',
  cursor: 'pointer',
  textDecoration: 'none',
} as const;

/** `onLeave`: back to the ship you came with; without it, the way out is a link to Mars. */
export default function OldMine({ onLeave }: { onLeave?: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<OldMineScene | null>(null);
  const [state, setState] = useState<'coming' | 'open' | 'failed'>('coming');
  const [walked, setWalked] = useState(false);
  const leaveRef = useRef(onLeave);
  leaveRef.current = onLeave;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let gone = false;
    const keys = new Set<string>();
    const pad = () => {
      if (sceneRef.current) sceneRef.current.pad = padOf(keys);
    };
    const fit = () => sceneRef.current?.resize(canvas.clientWidth, canvas.clientHeight);
    const down = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return leaveRef.current?.();
      keys.add(e.key.toLowerCase());
      pad();
    };
    const up = (e: KeyboardEvent) => {
      keys.delete(e.key.toLowerCase());
      pad();
    };
    // Leaving the window lets go of everything held.
    const still = () => {
      keys.clear();
      pad();
    };
    import('@/components/space/old-mine-scene')
      .then(({ OldMineScene }) => {
        if (gone) return;
        const scene = new OldMineScene(canvas);
        scene.onDeep = (s) => {
          if (s > 2) setWalked(true);
        };
        sceneRef.current = scene;
        setState('open');
      })
      .catch(() => {
        if (!gone) setState('failed');
      });
    window.addEventListener('resize', fit);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', still);
    return () => {
      gone = true;
      window.removeEventListener('resize', fit);
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', still);
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, []);

  // One thumb low on the left walks; any other finger, anywhere, looks round.
  const walking = useRef<{ id: number; x: number; y: number } | null>(null);
  const looking = useRef<{ id: number; x: number; y: number } | null>(null);
  const [stick, setStick] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null);
  const down = (e: PointerEvent) => {
    const at = { id: e.pointerId, x: e.clientX, y: e.clientY };
    const low = e.clientY > window.innerHeight * 0.4 && e.clientX < window.innerWidth * 0.5;
    if (e.pointerType !== 'mouse' && low && !walking.current) {
      walking.current = at;
      setStick({ x: at.x, y: at.y, dx: 0, dy: 0 });
    } else if (!looking.current) looking.current = at;
    else return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    const [w, l] = [walking.current, looking.current];
    if (w?.id === e.pointerId) {
      const p = walkOf(e.clientX - w.x, e.clientY - w.y);
      if (sceneRef.current) sceneRef.current.pad = p;
      setStick({ x: w.x, y: w.y, dx: p.x * STICK_REACH, dy: -p.y * STICK_REACH });
    } else if (l?.id === e.pointerId) {
      const size = Math.max(320, window.innerWidth);
      sceneRef.current?.look((e.clientX - l.x) / size, (e.clientY - l.y) / size);
      looking.current = { id: l.id, x: e.clientX, y: e.clientY };
    }
  };
  const up = (e: PointerEvent) => {
    if (looking.current?.id === e.pointerId) looking.current = null;
    if (walking.current?.id !== e.pointerId) return;
    walking.current = null;
    setStick(null);
    if (sceneRef.current) sceneRef.current.pad = STILL;
  };

  return (
    <section
      aria-label="The old mine"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1300,
        background: '#0b0907',
        color: '#F5ECDC',
        fontFamily: serif,
        touchAction: 'none',
        ...NO_SELECT,
      }}
    >
      <canvas
        ref={canvasRef}
        data-testid="old-mine-canvas"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onContextMenu={(e) => e.preventDefault()}
        style={{
          width: '100%',
          height: '100%',
          display: 'block',
          touchAction: 'none',
          opacity: state === 'open' ? 1 : 0,
          transition: 'opacity 800ms ease-out',
        }}
      />
      {state !== 'open' && (
        <p
          role={state === 'failed' ? 'alert' : 'status'}
          style={{
            position: 'absolute',
            top: '40%',
            width: '100%',
            margin: 0,
            textAlign: 'center',
            fontSize: 16,
          }}
        >
          {state === 'failed' ? 'The mine would not open on this device.' : 'Walking to the mine'}
        </p>
      )}
      {state === 'open' && !walked && (
        <p
          data-testid="how"
          style={{
            position: 'absolute',
            left: 16,
            right: 16,
            bottom: 'calc(24px + env(safe-area-inset-bottom))',
            margin: 0,
            textAlign: 'center',
            fontSize: 16,
            lineHeight: 1.5,
            textShadow: '0 1px 8px rgba(11,9,7,0.9)',
            pointerEvents: 'none',
          }}
        >
          Left thumb or WASD to walk, drag to look round
        </p>
      )}
      {stick && (
        <div
          aria-hidden
          style={{
            position: 'absolute',
            left: stick.x - STICK_REACH,
            top: stick.y - STICK_REACH,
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
              left: STICK_REACH - 20 + stick.dx,
              top: STICK_REACH - 20 + stick.dy,
              width: 40,
              height: 40,
              borderRadius: '50%',
              background: `${ink}0.25)`,
            }}
          />
        </div>
      )}
      <div
        style={{ position: 'absolute', top: 'calc(12px + env(safe-area-inset-top))', right: 16 }}
      >
        {onLeave ? (
          <button type="button" {...tap(onLeave)} style={pill}>
            Back to your ship
          </button>
        ) : (
          <Link href="/space-play" style={pill}>
            Out to Mars
          </Link>
        )}
      </div>
    </section>
  );
}
