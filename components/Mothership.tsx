'use client';

/**
 * Walking inside the motherships (docs/specs/drive-mothership.md). You are a Lantern; walk the
 * Rebel mothership's hangar, command room, sacred room and temple, or the pirates' ball room.
 * Stand by your ship on the round pod to choose it (each flies a little differently), then board:
 * it lifts, lines up and boosts out through the triangle gate into the Space battle.
 */

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import type { MothershipScene, MothershipStatus } from '@/components/mothership/scene';
import { loadSpaceDesign, saveSpaceDesign } from '@/components/SpaceFlight';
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

  const stick = (x: number, y: number) => {
    if (sceneRef.current) sceneRef.current.pad = { x, y, run: false };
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
      }}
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
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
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
      <nav
        aria-label="Controls"
        style={{
          position: 'absolute',
          left: 16,
          right: 16,
          bottom: 'calc(72px + env(safe-area-inset-bottom))',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
        }}
      >
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 48px)', gap: 4 }}>
          {[
            ['', 0, 0],
            ['Walk', 0, 1],
            ['', 0, 0],
            ['Left', -1, 0],
            ['', 0, 0],
            ['Right', 1, 0],
            ['', 0, 0],
            ['Back', 0, -1],
            ['', 0, 0],
          ].map(([label, x, y], i) =>
            label ? (
              <button
                key={i}
                type="button"
                aria-label={String(label)}
                onPointerDown={() => stick(Number(x), Number(y))}
                onPointerUp={() => stick(0, 0)}
                onPointerLeave={() => stick(0, 0)}
                style={{ ...pill, width: 48, height: 48, padding: 0, fontSize: 16 }}
              >
                {label === 'Walk' ? '↑' : label === 'Back' ? '↓' : label === 'Left' ? '←' : '→'}
              </button>
            ) : (
              <span key={i} />
            ),
          )}
        </div>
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
            }}
          >
            {status.action}
          </button>
        )}
      </nav>
    </div>
  );
}
