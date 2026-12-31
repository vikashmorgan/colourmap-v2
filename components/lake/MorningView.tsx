'use client';

/**
 * What Jack's two morning yoga pages share (docs/specs/drive-jack-yoga.md, drive-jack-float.md): the
 * picture you go round with a finger, the mouse or the arrow keys, the atom while it is built, the band
 * from your first tap, and the way back to the first view.
 */

import {
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react';
import AtomWait from '@/components/AtomWait';
import { CellarMusic } from '@/components/jazz/music';
import { SoundButton } from '@/components/keys/SoundButton';
import { painted } from '@/components/space/first-picture';
import { pill, Stage } from '@/components/story/hud';
import { tap } from '@/lib/hooks/tap';

/** What the page needs of its scene. */
export interface Turned {
  turn(dx: number, dy: number, near?: number): void;
  reset(): void;
  resize(w: number, h: number): void;
  dispose(): void;
}

export const small: CSSProperties = { ...pill, padding: '8px 16px' };
/** An arrow key goes this far, as if you had dragged (px). */
const STEP = 32;
const ARROWS: Record<string, [number, number]> = {
  arrowleft: [STEP, 0],
  arrowright: [-STEP, 0],
  arrowup: [0, STEP],
  arrowdown: [0, -STEP],
};
const NEARER: Record<string, number> = { '+': 0.92, '=': 0.92, '-': 1.08 };

export default function MorningView({
  make,
  name,
  line,
  open,
  quiet = false,
  leave,
  children,
}: {
  /** Loads the scene and sets it on the canvas; null when nobody waits for it any more. */
  make: (canvas: HTMLCanvasElement, gone: () => boolean) => Promise<Turned | null>;
  /** For the tests: the canvas is `name`-canvas. */
  name: string;
  /** What the atom says while you wait. */
  line: string;
  /** The first picture is there. */
  open: boolean;
  /** Somebody else plays the music. */
  quiet?: boolean;
  /** The way out, top left. */
  leave: ReactNode;
  children?: ReactNode;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<Turned | null>(null);
  const [failed, setFailed] = useState(false);
  const [moved, setMoved] = useState(false);

  const turn = (dx: number, dy: number, near = 1) => {
    if (!sceneRef.current) return;
    sceneRef.current.turn(dx, dy, near);
    setMoved(true);
  };
  /** As it was mounted: a word more from the story does not begin it again. */
  const first = useRef({ make, quiet, turn });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { make, quiet, turn } = first.current;
    // The band of the jazz cellar, a little way off.
    const music = quiet ? null : new CellarMusic(() => 0);
    music?.hear(0.6);
    let gone = false;
    const wake = () => music?.start();
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const go = ARROWS[k];
      const near = NEARER[k];
      if (go) turn(...go);
      else if (near) turn(0, 0, near);
      else return;
      e.preventDefault();
    };
    // Not React's own: that one may not keep the page from scrolling.
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      turn(0, 0, Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.002));
    };
    const fit = () => sceneRef.current?.resize(canvas.clientWidth, canvas.clientHeight);
    painted()
      .then(() => (gone ? null : make(canvas, () => gone)))
      .then((scene) => {
        if (gone) scene?.dispose();
        else sceneRef.current = scene;
      })
      .catch(() => {
        if (!gone) setFailed(true);
      });
    const wakes = ['pointerdown', 'keydown'] as const;
    window.addEventListener('resize', fit);
    window.addEventListener('keydown', down);
    canvas.addEventListener('wheel', wheel, { passive: false });
    for (const w of wakes) window.addEventListener(w, wake);
    return () => {
      gone = true;
      window.removeEventListener('resize', fit);
      window.removeEventListener('keydown', down);
      canvas.removeEventListener('wheel', wheel);
      for (const w of wakes) window.removeEventListener(w, wake);
      sceneRef.current?.dispose();
      sceneRef.current = null;
      music?.dispose();
    };
  }, []);

  // One finger goes round them; two come closer.
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const apart = () => {
    const [a, b] = [...fingers.current.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };
  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    const was = fingers.current.get(e.pointerId);
    if (!was) return;
    const wide = apart();
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.current.size === 1) turn(e.clientX - was.x, e.clientY - was.y);
    else if (wide > 0 && apart() > 0) turn(0, 0, wide / apart());
  };
  const lift = (e: PointerEvent<HTMLCanvasElement>) => {
    fingers.current.delete(e.pointerId);
  };

  return (
    <Stage>
      <canvas
        ref={canvasRef}
        data-testid={`${name}-canvas`}
        onPointerDown={(e) => {
          fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          e.currentTarget.setPointerCapture?.(e.pointerId);
        }}
        onPointerMove={move}
        onPointerUp={lift}
        onPointerCancel={lift}
        style={{ width: '100%', height: '100%', display: 'block', touchAction: 'none' }}
      />
      {failed && !open && (
        <p
          role="alert"
          style={{ position: 'absolute', top: '40%', width: '100%', textAlign: 'center' }}
        >
          This needs WebGL, which this browser has turned off.
        </p>
      )}
      {!failed && <AtomWait line={line} done={open} />}
      {children}
      <header
        style={{
          position: 'absolute',
          top: 'calc(16px + env(safe-area-inset-top))',
          left: 16,
          right: 16,
          display: 'flex',
          justifyContent: 'space-between',
          pointerEvents: 'none',
        }}
      >
        <div style={{ display: 'flex', gap: 8, pointerEvents: 'auto' }}>
          {leave}
          <SoundButton style={small} />
        </div>
        {moved && (
          <button
            type="button"
            {...tap(() => {
              sceneRef.current?.reset();
              setMoved(false);
            })}
            style={{ ...small, pointerEvents: 'auto' }}
          >
            First view
          </button>
        )}
      </header>
    </Stage>
  );
}

/** The dark at the foot of the picture, for the words to be read on. */
export function Dusk() {
  return (
    <div
      aria-hidden
      style={{
        position: 'absolute',
        inset: 'auto 0 0',
        height: 240,
        background: 'linear-gradient(rgba(20,12,8,0), rgba(20,12,8,0.72) 70%)',
        pointerEvents: 'none',
      }}
    />
  );
}
