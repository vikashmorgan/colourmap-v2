'use client';

/**
 * The jazz cellar under the Mars city (docs/specs/drive-jazz-bars.md): you walk between the tables,
 * stop to listen to the band, and go back up the iron stair to the neon street.
 */

import { type CSSProperties, type PointerEvent, useEffect, useRef, useState } from 'react';
import AtomWait from '@/components/AtomWait';
import { CellarMusic } from '@/components/jazz/music';
import type { CellarScene, CellarStatus } from '@/components/jazz/scene';
import { KeyLine, KeyMap, KeysButton } from '@/components/keys/GameKeys';
import { SoundButton, SoundCorner } from '@/components/keys/SoundButton';
import { padOf } from '@/components/Mothership';
import { loadMainCape } from '@/components/space/CapePick';
import { loadMainCharacter } from '@/components/space/CharacterPick';
import { painted } from '@/components/space/first-picture';
import { Bars, pill, round, Stage, ThumbStick } from '@/components/story/hud';
import WaitLink from '@/components/WaitLink';
import { streetFrom } from '@/lib/art/neon-people';
import { ROAM_HREF } from '@/lib/art/space-robots';
import { tap } from '@/lib/hooks/tap';
import { meetRobot } from '@/lib/my-robot';

const small: CSSProperties = { ...pill, padding: '8px 16px' };
const below = 'calc(24px + env(safe-area-inset-bottom))';

export default function JazzCellar() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<CellarScene | null>(null);
  const [status, setStatus] = useState<CellarStatus | null>(null);
  const [failed, setFailed] = useState(false);
  const [touch, setTouch] = useState(true);

  useEffect(() => {
    setTouch(window.matchMedia?.('(pointer: coarse)').matches ?? false);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const music = new CellarMusic(() => sceneRef.current?.tuneAt() ?? 0);
    let gone = false;
    const keys = new Set<string>();
    const wake = () => music.start();
    const walk = () => {
      if (sceneRef.current) sceneRef.current.pad = padOf(keys);
    };
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (!e.repeat && k === 'enter' && !(e.target instanceof HTMLButtonElement))
        sceneRef.current?.listen();
      if (!e.repeat && k === 'r') sceneRef.current?.roll();
      keys.add(k);
      walk();
    };
    const up = (e: KeyboardEvent) => {
      keys.delete(e.key.toLowerCase());
      walk();
    };
    const still = () => {
      keys.clear();
      walk();
    };
    const fit = () => sceneRef.current?.resize(canvas.clientWidth, canvas.clientHeight);
    // three.js is loaded only here, in the browser; the robot you built may be newer in your account.
    Promise.all([import('@/components/jazz/scene'), meetRobot()])
      .then(async ([{ CellarScene }]) => {
        await painted();
        if (gone) return;
        const scene = new CellarScene(canvas, { who: loadMainCharacter(), cape: loadMainCape() });
        sceneRef.current = scene;
        scene.onStatus = setStatus;
        scene.onNear = (near) => music.hear(near);
        scene.heard = () => music.now();
      })
      .catch(() => {
        if (!gone) setFailed(true);
      });
    const wakes = ['pointerdown', 'keydown'] as const;
    window.addEventListener('resize', fit);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', still);
    for (const w of wakes) window.addEventListener(w, wake);
    return () => {
      gone = true;
      window.removeEventListener('resize', fit);
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', still);
      for (const w of wakes) window.removeEventListener(w, wake);
      sceneRef.current?.dispose();
      sceneRef.current = null;
      music.dispose();
    };
  }, []);

  // Any finger that is not on the stick, or the mouse, turns your head.
  const look = useRef<{ id: number; x: number; y: number } | null>(null);
  const lookMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const l = look.current;
    if (l?.id !== e.pointerId) return;
    sceneRef.current?.turnHead(e.clientX - l.x, e.clientY - l.y);
    look.current = { id: l.id, x: e.clientX, y: e.clientY };
  };
  const lookUp = (e: PointerEvent<HTMLCanvasElement>) => {
    if (look.current?.id === e.pointerId) look.current = null;
  };

  return (
    <Stage>
      <canvas
        ref={canvasRef}
        data-testid="cellar-canvas"
        onPointerDown={(e) => {
          if (look.current) return;
          look.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
          e.currentTarget.setPointerCapture?.(e.pointerId);
        }}
        onPointerMove={lookMove}
        onPointerUp={lookUp}
        onPointerCancel={lookUp}
        style={{ width: '100%', height: '100%', display: 'block', touchAction: 'none' }}
      />
      <KeyMap game="storyTown" />
      {status?.listening && <SoundCorner style={small} />}
      {failed && !status && (
        <p
          role="alert"
          style={{ position: 'absolute', top: '40%', width: '100%', textAlign: 'center' }}
        >
          This needs WebGL, which this browser has turned off.
        </p>
      )}
      {!failed && <AtomWait line="Down to the jazz cellar" done={status !== null} />}
      {status?.listening && (
        <>
          <Bars />
          <button
            type="button"
            {...tap(() => sceneRef.current?.listen(false))}
            style={{ ...pill, position: 'absolute', right: 16, bottom: below }}
          >
            Get up
          </button>
        </>
      )}
      {!status?.listening && (
        <header
          style={{
            position: 'absolute',
            top: 'calc(16px + env(safe-area-inset-top))',
            left: 16,
            display: 'flex',
            gap: 8,
          }}
        >
          <WaitLink href={ROAM_HREF} line="All places" style={small}>
            All places
          </WaitLink>
          {status && <KeysButton style={small} />}
          {status && <SoundButton style={small} />}
        </header>
      )}
      {status && !status.listening && (
        <>
          <ThumbStick
            hint={touch}
            onPush={(x, y, run) => {
              if (sceneRef.current) sceneRef.current.pad = { x, y, run };
            }}
          />
          <button
            type="button"
            {...tap(() => sceneRef.current?.roll())}
            style={{
              ...round(72),
              position: 'absolute',
              right: 24,
              bottom: 'calc(96px + env(safe-area-inset-bottom))',
            }}
          >
            Roll
          </button>
          <KeyLine game="storyTown" />
          {status.stair ? (
            <WaitLink
              href={streetFrom('cellar')}
              line="Up the stairs"
              style={{ ...pill, position: 'absolute', right: 16, bottom: below }}
            >
              Up the stairs
            </WaitLink>
          ) : (
            <button
              type="button"
              {...tap(() => sceneRef.current?.listen(true))}
              style={{ ...pill, position: 'absolute', right: 16, bottom: below }}
            >
              Listen to the band
            </button>
          )}
        </>
      )}
    </Stage>
  );
}
