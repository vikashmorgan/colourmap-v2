'use client';

/**
 * The throne room of Dalí, emperor of the universe (docs/specs/drive-dali.md), over the whole
 * screen. Drag to look at him from another side; one button takes you back.
 */

import { type PointerEvent, useEffect, useRef, useState } from 'react';
import AtomWait from '@/components/AtomWait';
import type { ThroneScene } from '@/components/dali/throne-scene';
import { NO_LAND, openPlace } from '@/components/space/first-picture';

const serif = 'var(--font-serif), Georgia, serif';

export default function ThroneRoom({
  onLeave,
  back = 'Back to Mars',
}: {
  onLeave: () => void;
  /** What the button back says. */
  back?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<ThroneScene | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const leaveRef = useRef(onLeave);
  leaveRef.current = onLeave;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let gone = false;
    const fit = () => sceneRef.current?.resize(canvas.clientWidth, canvas.clientHeight);
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') leaveRef.current();
    };
    import('@/components/dali/throne-scene')
      .then(async ({ ThroneScene }) => {
        const make = () => new ThroneScene(canvas, { autoplay: false });
        const scene = await openPlace(NO_LAND, make, () => gone);
        if (!scene) return;
        sceneRef.current = scene;
        scene.start();
        setReady(true);
      })
      .catch(() => {
        if (!gone) setFailed(true);
      });
    window.addEventListener('resize', fit);
    window.addEventListener('keydown', key);
    return () => {
      gone = true;
      window.removeEventListener('resize', fit);
      window.removeEventListener('keydown', key);
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, []);

  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const down = (e: PointerEvent) => {
    if (drag.current) return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    const d = drag.current;
    if (d?.id !== e.pointerId) return;
    const size = Math.max(320, window.innerWidth);
    sceneRef.current?.look((e.clientX - d.x) / size, (e.clientY - d.y) / size);
    drag.current = { id: d.id, x: e.clientX, y: e.clientY };
  };
  const up = (e: PointerEvent) => {
    if (drag.current?.id === e.pointerId) drag.current = null;
  };

  return (
    <section
      aria-label="The throne room"
      style={{ position: 'absolute', inset: 0, background: '#2a0d1c', fontFamily: serif }}
    >
      <canvas
        ref={canvasRef}
        data-testid="throne-canvas"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        style={{
          width: '100%',
          height: '100%',
          display: 'block',
          touchAction: 'none',
          cursor: 'grab',
          opacity: ready ? 1 : 0,
          transition: 'opacity 800ms ease-out',
        }}
      />
      {failed ? (
        <p
          role="alert"
          style={{
            position: 'absolute',
            top: '40%',
            width: '100%',
            margin: 0,
            textAlign: 'center',
            fontSize: 16,
            color: '#F5ECDC',
          }}
        >
          The door would not open on this device.
        </p>
      ) : (
        <AtomWait line="Stepping through the paint" done={ready} />
      )}
      <header>
        <button
          type="button"
          onClick={onLeave}
          style={{
            position: 'absolute',
            top: 'calc(12px + env(safe-area-inset-top))',
            right: 16,
            border: '1px solid rgba(245,236,220,0.35)',
            background: 'rgba(28,20,14,0.6)',
            color: '#F5ECDC',
            fontFamily: serif,
            fontSize: 16,
            borderRadius: 999,
            padding: '12px 20px',
            cursor: 'pointer',
          }}
        >
          {back}
        </button>
      </header>
    </section>
  );
}
