'use client';

/**
 * Walking inside the motherships (docs/specs/drive-mothership.md). You are a Lantern; walk the
 * Rebel mothership's hangar, command room, sacred room and temple, or the pirates' ball room.
 * Stand by your ship on the round pod to choose it (each flies a little differently), then board:
 * it lifts, lines up and boosts out through the triangle gate into the Space battle.
 */

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type PointerEvent, useEffect, useRef, useState } from 'react';
import type { MothershipScene, MothershipStatus } from '@/components/mothership/scene';
import { loadSpaceDesign, STICK_REACH, saveSpaceDesign, stickOf } from '@/components/SpaceFlight';
import { ROOM_NAMES, type Side } from '@/lib/art/mothership';
import { EMBER_KINDS, type EmberKind, SHIP_TRAITS } from '@/lib/art/space';
import { SPACE_CATEGORIES } from '@/lib/art/space-design';

const ink = 'rgba(245,236,220,';
const serif = 'var(--font-serif), Georgia, serif';

const START: MothershipStatus = {
  room: 'hangar',
  action: null,
  atPod: false,
  launching: false,
  events: [],
};

/** A ship's name as the Space menu says it. */
export function shipName(kind: EmberKind): string {
  const ships = SPACE_CATEGORIES.find((c) => c.id === 'ship')?.options ?? [];
  return ships.find((o) => o.id === kind)?.name ?? kind;
}

/** Keys held now, as a stick: W/S or up/down walk, A/D or left/right turn, Shift runs. */
export function padOf(keys: Set<string>) {
  const on = (...k: string[]) => k.some((x) => keys.has(x));
  return {
    x: (on('d', 'arrowright') ? 1 : 0) - (on('a', 'arrowleft') ? 1 : 0),
    y: (on('w', 'arrowup') ? 1 : 0) - (on('s', 'arrowdown') ? 1 : 0),
    run: on('shift'),
  };
}

/** The thumb stick as a walking pad: push up to walk, sideways to turn, all the way to run. */
export function walkOf(dx: number, dy: number) {
  const p = stickOf(dx, dy);
  return { x: p.turn + 0, y: p.climb + 0, run: Math.hypot(dx, dy) >= STICK_REACH * 0.95 };
}

/** No text selection, long-press menu or magnifier anywhere on a game screen. */
export const NO_SELECT = {
  userSelect: 'none',
  WebkitUserSelect: 'none',
  WebkitTouchCallout: 'none',
} as const;

export default function Mothership() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<MothershipScene | null>(null);
  const router = useRouter();
  const routerRef = useRef(router);
  routerRef.current = router;
  const [side, setSide] = useState<Side>('rebels');
  const [status, setStatus] = useState<MothershipStatus>(START);
  const [say, setSay] = useState('');
  const [kind, setKind] = useState<EmberKind>('manta');
  const [failed, setFailed] = useState(false);
  const kindRef = useRef(kind);
  kindRef.current = kind;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const saved = loadSpaceDesign().ship;
    const start: EmberKind = saved === 'garage' ? 'manta' : saved;
    setKind(start);
    let scene: MothershipScene;
    let gone = false;
    let fit: (() => void) | null = null;
    const keys = new Set<string>();
    const onKey = (e: KeyboardEvent, down: boolean) => {
      const k = e.key.toLowerCase();
      if (down && (k === 'e' || k === 'enter' || k === ' ')) {
        sceneRef.current?.act();
        return;
      }
      if (down && (k === 'q' || k === 'r')) {
        if (sceneRef.current?.status().atPod) stepRef.current(k === 'q' ? -1 : 1);
        return;
      }
      if (down) keys.add(k);
      else keys.delete(k);
      if (sceneRef.current) sceneRef.current.pad = padOf(keys);
    };
    const down = (e: KeyboardEvent) => onKey(e, true);
    const up = (e: KeyboardEvent) => onKey(e, false);
    // three.js is loaded only here, in the browser.
    import('@/components/mothership/scene')
      .then(({ MothershipScene }) => {
        if (gone) return;
        try {
          scene = new MothershipScene(canvas, { side, ship: start });
        } catch {
          setFailed(true);
          return;
        }
        sceneRef.current = scene;
        scene.onStatus = (s) => {
          setStatus(s);
          for (const e of s.events) {
            if (e.type === 'say') setSay(e.text);
            if (e.type === 'room') setSay('');
            if (e.type === 'launched') {
              saveSpaceDesign({ ...loadSpaceDesign(), ship: kindRef.current });
              routerRef.current.push('/geometry-field/space?from=hangar');
            }
          }
        };
        fit = () => scene.resize(canvas.clientWidth, canvas.clientHeight);
        window.addEventListener('resize', fit);
        window.addEventListener('keydown', down);
        window.addEventListener('keyup', up);
      })
      .catch(() => setFailed(true));
    return () => {
      gone = true;
      if (fit) window.removeEventListener('resize', fit);
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [side]);

  const step = (dir: number) => {
    const s = sceneRef.current;
    if (!s) return;
    const k = s.stepShip(dir);
    setKind(k);
  };
  const stepRef = useRef(step);
  stepRef.current = step;

  // The thumb stick, like flying: put a thumb down anywhere low on the left and roll it.
  const stickRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const [stick, setStick] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null);
  const stickDown = (e: PointerEvent<HTMLDivElement>) => {
    if (stickRef.current) return;
    stickRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setStick({ x: e.clientX, y: e.clientY, dx: 0, dy: 0 });
  };
  const stickMove = (e: PointerEvent<HTMLDivElement>) => {
    const st = stickRef.current;
    if (!st || st.id !== e.pointerId) return;
    const p = walkOf(e.clientX - st.x, e.clientY - st.y);
    if (sceneRef.current) sceneRef.current.pad = p;
    setStick({ x: st.x, y: st.y, dx: p.x * STICK_REACH, dy: -p.y * STICK_REACH });
  };
  const stickUp = (e: PointerEvent<HTMLDivElement>) => {
    if (stickRef.current?.id !== e.pointerId) return;
    stickRef.current = null;
    setStick(null);
    if (sceneRef.current) sceneRef.current.pad = { x: 0, y: 0, run: false };
  };

  const pill = {
    border: `1px solid ${ink}0.35)`,
    background: 'rgba(28,20,14,0.6)',
    color: `${ink}0.92)`,
    fontFamily: serif,
    borderRadius: 999,
    padding: '8px 16px',
    fontSize: 14,
    cursor: 'pointer',
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        // Over the site's bars and round button, like the Arena: the game takes the whole screen.
        zIndex: 1300,
        background: '#0b0907',
        fontFamily: serif,
        color: `${ink}0.92)`,
        touchAction: 'none',
        ...NO_SELECT,
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <canvas
        ref={canvasRef}
        data-testid="mothership-canvas"
        style={{ width: '100%', height: '100%', display: 'block' }}
      />
      {failed && (
        <p
          role="alert"
          style={{ position: 'absolute', top: '40%', width: '100%', textAlign: 'center' }}
        >
          This needs WebGL, which this browser has turned off.
        </p>
      )}
      <header
        style={{
          position: 'absolute',
          top: 'calc(12px + env(safe-area-inset-top))',
          left: 16,
          right: 16,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <div style={{ display: 'grid', gap: 4 }}>
          <span style={{ fontSize: 12, letterSpacing: '0.3em', color: `${ink}0.6)` }}>
            {side === 'rebels' ? 'REBEL MOTHERSHIP' : 'PIRATE MOTHERSHIP'}
          </span>
          <span data-testid="room" style={{ fontSize: 20 }}>
            {ROOM_NAMES[status.room]}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {(['rebels', 'pirates'] as Side[]).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={side === s}
              onClick={() => setSide(s)}
              style={{ ...pill, borderColor: side === s ? 'rgba(255,140,60,0.8)' : pill.border }}
            >
              {s === 'rebels' ? 'Rebels' : 'Pirates'}
            </button>
          ))}
          <Link href="/geometry-field/space" style={{ ...pill, textDecoration: 'none' }}>
            Space
          </Link>
        </div>
      </header>
      {say && (
        <p
          data-testid="say"
          style={{
            position: 'absolute',
            top: 'calc(84px + env(safe-area-inset-top))',
            left: 16,
            right: 16,
            margin: 0,
            textAlign: 'center',
            fontSize: 16,
            lineHeight: 1.5,
            color: '#F5ECDC',
            textShadow: '0 1px 8px rgba(11,9,7,0.9)',
          }}
        >
          {say}
        </p>
      )}
      {status.atPod && !status.launching && (
        <section
          data-testid="pod"
          aria-label="Choose your ship"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 'calc(264px + env(safe-area-inset-bottom))',
            display: 'grid',
            justifyItems: 'center',
            gap: 8,
            pointerEvents: 'none',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, pointerEvents: 'auto' }}>
            <button type="button" aria-label="Previous ship" onClick={() => step(-1)} style={pill}>
              ←
            </button>
            <span
              data-testid="pod-ship"
              style={{ fontSize: 20, minWidth: 160, textAlign: 'center' }}
            >
              {shipName(kind)}
            </span>
            <button type="button" aria-label="Next ship" onClick={() => step(1)} style={pill}>
              →
            </button>
          </div>
          <span data-testid="pod-power" style={{ fontSize: 14, color: `${ink}0.7)` }}>
            {SHIP_TRAITS[kind].power} · {EMBER_KINDS.indexOf(kind) + 1} of {EMBER_KINDS.length}
          </span>
        </section>
      )}
      <div
        data-testid="walk-stick"
        onPointerDown={stickDown}
        onPointerMove={stickMove}
        onPointerUp={stickUp}
        onPointerCancel={stickUp}
        style={{ position: 'absolute', left: 0, top: '45%', bottom: 0, width: '55%' }}
      />
      {stick ? (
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
      ) : (
        <div
          aria-hidden
          data-testid="stick-hint"
          style={{
            position: 'absolute',
            left: 32,
            bottom: 'calc(96px + env(safe-area-inset-bottom))',
            width: STICK_REACH * 2,
            height: STICK_REACH * 2,
            borderRadius: '50%',
            border: `1px solid ${ink}0.18)`,
            display: 'grid',
            placeItems: 'center',
            pointerEvents: 'none',
          }}
        >
          <div style={{ width: 40, height: 40, borderRadius: '50%', background: `${ink}0.14)` }} />
        </div>
      )}
      <nav
        aria-label="Controls"
        style={{
          position: 'absolute',
          left: 16,
          right: 16,
          bottom: 'calc(72px + env(safe-area-inset-bottom))',
          display: 'flex',
          justifyContent: 'flex-end',
          alignItems: 'flex-end',
          // Only the action button takes touches; the rest stays free for the stick.
          pointerEvents: 'none',
        }}
      >
        {status.action && (
          <button
            type="button"
            data-testid="action"
            onClick={() => sceneRef.current?.act()}
            style={{
              ...pill,
              border: '1px solid rgba(255,140,60,0.8)',
              background: 'rgba(120,48,20,0.6)',
              boxShadow: '0 0 16px rgba(255,110,40,0.35)',
              padding: '12px 24px',
              fontSize: 16,
              pointerEvents: 'auto',
            }}
          >
            {status.action}
          </button>
        )}
      </nav>
    </div>
  );
}
