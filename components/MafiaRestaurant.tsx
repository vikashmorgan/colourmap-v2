'use client';

/**
 * The mafia's restaurant in the Mars city (docs/specs/drive-mafia-restaurant.md): the colours stay in
 * the street, you sit down across from the Boss, and eat a plate of pasta.
 */

import { type CSSProperties, type PointerEvent, useEffect, useRef, useState } from 'react';
import AtomWait from '@/components/AtomWait';
import { CellarMusic } from '@/components/jazz/music';
import { KeyLine, KeyMap, KeysButton } from '@/components/keys/GameKeys';
import { SoundButton, SoundCorner } from '@/components/keys/SoundButton';
import { padOf } from '@/components/Mothership';
import type { RestaurantScene, RestaurantStatus } from '@/components/restaurant/scene';
import { loadMainCape } from '@/components/space/CapePick';
import { loadMainCharacter } from '@/components/space/CharacterPick';
import { painted } from '@/components/space/first-picture';
import { Bars, pill, round, Stage, ThumbStick } from '@/components/story/hud';
import WaitLink from '@/components/WaitLink';
import { WALTZ } from '@/lib/art/mafia-restaurant';
import { streetFrom } from '@/lib/art/neon-people';
import { ROAM_HREF } from '@/lib/art/space-robots';
import { tap } from '@/lib/hooks/tap';
import { meetRobot } from '@/lib/my-robot';

const small: CSSProperties = { ...pill, padding: '8px 16px' };
const below = 'calc(24px + env(safe-area-inset-bottom))';

export default function MafiaRestaurant() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<RestaurantScene | null>(null);
  const [status, setStatus] = useState<RestaurantStatus | null>(null);
  const [failed, setFailed] = useState(false);
  const [touch, setTouch] = useState(true);

  useEffect(() => {
    setTouch(window.matchMedia?.('(pointer: coarse)').matches ?? false);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const music = new CellarMusic(() => 0, undefined, undefined, WALTZ);
    const wake = () => music.start();
    const wakes = ['pointerdown', 'keydown'] as const;
    let gone = false;
    const keys = new Set<string>();
    const act = () => {
      const scene = sceneRef.current;
      if (scene?.now().sitting) scene.eat();
      else scene?.sit(true);
    };
    const walk = () => {
      if (sceneRef.current) sceneRef.current.pad = padOf(keys);
    };
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (!e.repeat && k === 'enter' && !(e.target instanceof HTMLButtonElement)) act();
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
    Promise.all([import('@/components/restaurant/scene'), meetRobot()])
      .then(async ([{ RestaurantScene }]) => {
        await painted();
        if (gone) return;
        const scene = new RestaurantScene(canvas, {
          who: loadMainCharacter(),
          cape: loadMainCape(),
        });
        sceneRef.current = scene;
        scene.onStatus = setStatus;
        scene.onNear = (near) => music.hear(near);
      })
      .catch(() => {
        if (!gone) setFailed(true);
      });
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
      music.dispose();
      sceneRef.current?.dispose();
      sceneRef.current = null;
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
        data-testid="restaurant-canvas"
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
      {status?.sitting && <SoundCorner style={small} />}
      {failed && !status && (
        <p
          role="alert"
          style={{ position: 'absolute', top: '40%', width: '100%', textAlign: 'center' }}
        >
          This needs WebGL, which this browser has turned off.
        </p>
      )}
      {!failed && <AtomWait line="A table at the back" done={status !== null} />}
      {status?.sitting && (
        <>
          <Bars />
          <div style={{ position: 'absolute', right: 16, bottom: below, display: 'flex', gap: 8 }}>
            <button type="button" {...tap(() => sceneRef.current?.sit(false))} style={pill}>
              Get up
            </button>
            <button type="button" {...tap(() => sceneRef.current?.eat())} style={pill}>
              {status.left > 0 ? 'Eat' : 'Another plate'}
            </button>
          </div>
        </>
      )}
      {!status?.sitting && (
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
      {status && !status.sitting && (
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
          {status.door ? (
            <WaitLink
              href={streetFrom('restaurant')}
              line="Back to the street"
              style={{ ...pill, position: 'absolute', right: 16, bottom: below }}
            >
              Back to the street
            </WaitLink>
          ) : (
            <button
              type="button"
              {...tap(() => sceneRef.current?.sit(true))}
              style={{ ...pill, position: 'absolute', right: 16, bottom: below }}
            >
              Sit down
            </button>
          )}
        </>
      )}
    </Stage>
  );
}
