'use client';

/**
 * The aliens' music room (docs/specs/drive-music-room.md): you sit before a black pool of magnetic
 * liquid, seven aliens play round it, and you can play each of them yourself.
 */

import { type CSSProperties, type PointerEvent, useEffect, useRef, useState } from 'react';
import AtomWait from '@/components/AtomWait';
import { KeyMap } from '@/components/keys/GameKeys';
import { padOf } from '@/components/Mothership';
import type { Mode, MusicScene, RoomStatus } from '@/components/music-room/scene';
import { RoomSound } from '@/components/music-room/sound';
import { loadMainCape } from '@/components/space/CapePick';
import { loadMainCharacter } from '@/components/space/CharacterPick';
import { painted } from '@/components/space/first-picture';
import { pill, Stage, ThumbStick } from '@/components/story/hud';
import WaitLink from '@/components/WaitLink';
import { SKY_COMPOUND_HREF } from '@/lib/art/space-robots';
import { tap } from '@/lib/hooks/tap';
import { meetRobot } from '@/lib/my-robot';

const small: CSSProperties = { ...pill, padding: '8px 16px', minHeight: 44 };
const below = 'calc(24px + env(safe-area-inset-bottom))';
/** One key for each of them, from left to right as you see them, and the ball in the middle. */
const KEYS: Record<string, number> = { a: 5, s: 3, d: 1, f: 0, g: 2, h: 4, j: 6, ' ': 7 };
const MODES: Record<Mode, { to: Mode; say: string }[]> = {
  seat: [
    { to: 'film', say: 'Film' },
    { to: 'walk', say: 'Walk in' },
  ],
  film: [
    { to: 'seat', say: 'Play' },
    { to: 'walk', say: 'Walk in' },
  ],
  walk: [
    { to: 'film', say: 'Film' },
    { to: 'seat', say: 'Sit and play' },
  ],
};

export default function MusicRoom() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<MusicScene | null>(null);
  const [status, setStatus] = useState<RoomStatus | null>(null);
  const [failed, setFailed] = useState(false);
  const [touch, setTouch] = useState(true);
  const [heard, setHeard] = useState(false);

  useEffect(() => {
    setTouch(window.matchMedia?.('(pointer: coarse)').matches ?? false);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const sound = new RoomSound();
    let gone = false;
    const keys = new Set<string>();
    const wake = () => {
      const scene = sceneRef.current;
      if (!scene || !sound.start()) return;
      // It comes in where they are.
      sound.play(scene.jam.standing());
      setHeard(true);
    };
    const walks = () => sceneRef.current?.now().mode === 'walk';
    const walk = () => {
      if (sceneRef.current) sceneRef.current.pad = padOf(walks() ? keys : new Set());
    };
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const scene = sceneRef.current;
      if (e.repeat || e.metaKey || e.ctrlKey || !scene) return;
      const button = e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement;
      if (walks()) {
        if (k === 'r') scene.roll();
        if (k === 'enter' && !button) scene.go('seat');
      } else if (k in KEYS && !(button && k === ' ')) {
        e.preventDefault();
        scene.key(KEYS[k], true);
      } else if (k === 'arrowright') scene.step(1);
      else if (k === 'arrowleft') scene.step(-1);
      keys.add(k);
      walk();
    };
    const up = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (keys.delete(k) && k in KEYS && !walks()) sceneRef.current?.key(KEYS[k], false);
      walk();
    };
    const still = () => {
      for (const k of keys) if (k in KEYS && !walks()) sceneRef.current?.key(KEYS[k], false);
      keys.clear();
      walk();
    };
    const away = () => sound.rest(document.hidden);
    const fit = () => sceneRef.current?.resize(canvas.clientWidth, canvas.clientHeight);
    // three.js is loaded only here, in the browser; the robot you built may be newer in your account.
    Promise.all([import('@/components/music-room/scene'), meetRobot()])
      .then(async ([{ MusicScene }]) => {
        await painted();
        if (gone) return;
        const scene = new MusicScene(canvas, { who: loadMainCharacter(), cape: loadMainCape() });
        sceneRef.current = scene;
        scene.onStatus = setStatus;
        scene.onNear = (near) => sound.hear(near);
        scene.onPlay = (news) => sound.play(news);
      })
      .catch(() => {
        if (!gone) setFailed(true);
      });
    const wakes = ['pointerdown', 'pointerup', 'keydown'] as const;
    window.addEventListener('resize', fit);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', still);
    document.addEventListener('visibilitychange', away);
    for (const w of wakes) window.addEventListener(w, wake);
    return () => {
      gone = true;
      window.removeEventListener('resize', fit);
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', still);
      document.removeEventListener('visibilitychange', away);
      for (const w of wakes) window.removeEventListener(w, wake);
      sceneRef.current?.dispose();
      sceneRef.current = null;
      sound.dispose();
    };
  }, []);

  const at = (e: PointerEvent<HTMLCanvasElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - b.left) / (b.width || 1)) * 2 - 1,
      y: 1 - ((e.clientY - b.top) / (b.height || 1)) * 2,
    };
  };
  // A finger that plays nobody, and is not on the stick, turns your head.
  const look = useRef<{ id: number; x: number; y: number } | null>(null);
  const end = (e: PointerEvent<HTMLCanvasElement>) => {
    sceneRef.current?.release(e.pointerId);
    if (look.current?.id === e.pointerId) look.current = null;
  };

  const mode = status?.mode ?? 'walk';
  const where = status?.where ?? 'sand';
  // Once you have been in the middle you know the way.
  const arrived = useRef(false);
  if (where === 'middle') arrived.current = true;
  let hint = '';
  if (status && mode === 'walk' && !arrived.current) {
    const go = touch ? 'Roll your left thumb to walk' : 'Walk with the arrow keys';
    if (where === 'sand') hint = `${go}. The door is right before you.`;
    else if (where === 'hall') hint = 'Walk on into the liquid, to the middle of the wheel.';
    else hint = 'It feels your steps. Go on to the middle.';
  } else if (status && !heard) hint = 'Touch anywhere for the sound';
  else if (status && !status.played && mode === 'seat')
    hint = 'Hold an alien to play it. Hold a colour to stay in it.';

  return (
    <Stage>
      <canvas
        ref={canvasRef}
        data-testid="music-canvas"
        aria-label="Seven aliens play round a pool of magnetic liquid. Hold one to play it."
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture?.(e.pointerId);
          if (sceneRef.current?.press(e.pointerId, at(e)) || look.current) return;
          look.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
        }}
        onPointerMove={(e) => {
          sceneRef.current?.drag(e.pointerId, at(e));
          const l = look.current;
          if (l?.id !== e.pointerId) return;
          sceneRef.current?.turnHead(e.clientX - l.x, e.clientY - l.y);
          look.current = { id: l.id, x: e.clientX, y: e.clientY };
        }}
        onPointerUp={end}
        onPointerCancel={end}
        style={{ width: '100%', height: '100%', display: 'block', touchAction: 'none' }}
      />
      <KeyMap game="storyTown" />
      {failed && !status && (
        <p
          role="alert"
          style={{ position: 'absolute', top: '40%', width: '100%', textAlign: 'center' }}
        >
          This needs WebGL, which this browser has turned off.
        </p>
      )}
      {!failed && <AtomWait line="To the music room" done={status !== null} />}
      <header
        style={{
          position: 'absolute',
          top: 'calc(16px + env(safe-area-inset-top))',
          left: 16,
          right: 16,
          display: 'flex',
          justifyContent: 'space-between',
          gap: 8,
          pointerEvents: 'none',
        }}
      >
        <WaitLink href={SKY_COMPOUND_HREF} line="Back to the compound" style={small}>
          The compound
        </WaitLink>
        {status && (
          <div style={{ display: 'flex', gap: 8 }}>
            {MODES[mode].map(({ to, say }) => (
              <button key={to} type="button" {...tap(() => sceneRef.current?.go(to))} style={small}>
                {say}
              </button>
            ))}
          </div>
        )}
      </header>
      {hint && (
        <p
          style={{
            position: 'absolute',
            // On your feet the stick is down there.
            ...(mode === 'walk'
              ? { top: 'calc(84px + env(safe-area-inset-top))' }
              : { bottom: below }),
            left: 24,
            right: 24,
            margin: 0,
            textAlign: 'center',
            fontSize: 20,
            lineHeight: 1.4,
            textShadow: '0 1px 12px rgba(5,3,6,0.95), 0 0 3px rgba(5,3,6,0.9)',
            pointerEvents: 'none',
          }}
        >
          {hint}
        </p>
      )}
      {mode === 'walk' && (
        <ThumbStick
          hint={touch}
          onPush={(x, y, run) => {
            if (sceneRef.current) sceneRef.current.pad = { x, y, run };
          }}
        />
      )}
    </Stage>
  );
}
