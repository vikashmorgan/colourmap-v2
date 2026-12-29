'use client';

/**
 * Jack's morning yoga on the roof over his lake (docs/specs/drive-jack-yoga.md): you look on, go round
 * them and come closer, while the coach shouts and the band plays. Nothing to win, nothing is saved.
 */

import { type CSSProperties, type PointerEvent, useEffect, useRef, useState } from 'react';
import AtomWait from '@/components/AtomWait';
import { CellarMusic } from '@/components/jazz/music';
import type { YogaScene, YogaStatus } from '@/components/lake/yoga-scene';
import { painted } from '@/components/space/first-picture';
import { pill, Said, Stage } from '@/components/story/hud';
import WaitLink from '@/components/WaitLink';
import { ROAM_HREF } from '@/lib/art/space-robots';
import { tap } from '@/lib/hooks/tap';

const small: CSSProperties = { ...pill, padding: '8px 16px' };
/** An arrow key goes this far, as if you had dragged (px). */
const STEP = 32;
const ARROWS: Record<string, [number, number]> = {
  arrowleft: [STEP, 0],
  arrowright: [-STEP, 0],
  arrowup: [0, STEP],
  arrowdown: [0, -STEP],
};
const NEARER: Record<string, number> = { '+': 0.92, '=': 0.92, '-': 1.08 };

export default function JackYoga() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<YogaScene | null>(null);
  const [status, setStatus] = useState<YogaStatus | null>(null);
  const [failed, setFailed] = useState(false);
  const [moved, setMoved] = useState(false);

  const turn = (dx: number, dy: number, near = 1) => {
    if (!sceneRef.current) return;
    sceneRef.current.turn(dx, dy, near);
    setMoved(true);
  };
  const turnRef = useRef(turn);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // The band of the jazz cellar, a little way off.
    const music = new CellarMusic(() => 0);
    music.hear(0.6);
    let gone = false;
    const wake = () => music.start();
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const go = ARROWS[k];
      const near = NEARER[k];
      if (go) turnRef.current(...go);
      else if (near) turnRef.current(0, 0, near);
      else return;
      e.preventDefault();
    };
    // Not React's own: that one may not keep the page from scrolling.
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      turnRef.current(0, 0, Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.002));
    };
    const fit = () => sceneRef.current?.resize(canvas.clientWidth, canvas.clientHeight);
    // three.js is loaded only here, in the browser.
    import('@/components/lake/yoga-scene')
      .then(async ({ YogaScene }) => {
        await painted();
        if (gone) return;
        const scene = new YogaScene(canvas);
        sceneRef.current = scene;
        scene.onStatus = setStatus;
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
      music.dispose();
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

  const said = status?.said;
  return (
    <Stage>
      <canvas
        ref={canvasRef}
        data-testid="yoga-canvas"
        onPointerDown={(e) => {
          fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          e.currentTarget.setPointerCapture?.(e.pointerId);
        }}
        onPointerMove={move}
        onPointerUp={lift}
        onPointerCancel={lift}
        style={{ width: '100%', height: '100%', display: 'block', touchAction: 'none' }}
      />
      {failed && !status && (
        <p
          role="alert"
          style={{ position: 'absolute', top: '40%', width: '100%', textAlign: 'center' }}
        >
          This needs WebGL, which this browser has turned off.
        </p>
      )}
      {!failed && <AtomWait line="Up to the roof" done={status !== null} />}
      {said && (
        <>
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
          <Said who={said.who} text={said.text} film />
        </>
      )}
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
        <WaitLink href={ROAM_HREF} line="All places" style={{ ...small, pointerEvents: 'auto' }}>
          All places
        </WaitLink>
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
