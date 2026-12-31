'use client';

/**
 * One of the communists' three rooms (docs/specs/drive-communist-insides.md): you walk among them, stop to
 * look around as in a film, and go through the door to the next.
 */

import { type CSSProperties, type PointerEvent, useEffect, useRef, useState } from 'react';
import AtomWait from '@/components/AtomWait';
import { RoomSound } from '@/components/insides/room-sound';
import type { InsideScene, InsideStatus } from '@/components/insides/scene';
import { KeyLine, KeyMap, KeysButton } from '@/components/keys/GameKeys';
import { SoundButton, SoundCorner } from '@/components/keys/SoundButton';
import { padOf } from '@/components/Mothership';
import { loadMainCape } from '@/components/space/CapePick';
import { loadMainCharacter } from '@/components/space/CharacterPick';
import { painted } from '@/components/space/first-picture';
import { Bars, pill, round, Stage, ThumbStick } from '@/components/story/hud';
import WaitLink from '@/components/WaitLink';
import { PLANS, type RoomId } from '@/lib/art/communist-insides';
import { communeHref, ROAM_HREF } from '@/lib/art/space-robots';
import { tap } from '@/lib/hooks/tap';
import { meetRobot } from '@/lib/my-robot';

const small: CSSProperties = { ...pill, padding: '8px 16px' };
const below = 'calc(24px + env(safe-area-inset-bottom))';

export default function CommuneRoom({ room }: { room: RoomId }) {
  const { name, door } = PLANS[room];
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<InsideScene | null>(null);
  const [status, setStatus] = useState<InsideStatus | null>(null);
  const [failed, setFailed] = useState(false);
  const [touch, setTouch] = useState(true);

  useEffect(() => {
    setTouch(window.matchMedia?.('(pointer: coarse)').matches ?? false);
    const canvas = canvasRef.current;
    if (!canvas) return;
    let gone = false;
    const sound = new RoomSound(room);
    const wake = () => sound.start();
    const keys = new Set<string>();
    const walk = () => {
      if (sceneRef.current) sceneRef.current.pad = padOf(keys);
    };
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (!e.repeat && k === 'enter' && !(e.target instanceof HTMLButtonElement))
        sceneRef.current?.lookAround();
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
    Promise.all([import('@/components/insides/scene'), meetRobot()])
      .then(async ([{ InsideScene }]) => {
        await painted();
        if (gone) return;
        const scene = new InsideScene(canvas, {
          room,
          who: loadMainCharacter(),
          cape: loadMainCape(),
        });
        sceneRef.current = scene;
        scene.onStatus = setStatus;
        scene.onNear = (near) => sound.hear(near);
      })
      .catch(() => {
        if (!gone) setFailed(true);
      });
    window.addEventListener('resize', fit);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', still);
    // A finger counts as a tap for the sound only when it is lifted.
    window.addEventListener('pointerup', wake);
    window.addEventListener('keydown', wake);
    return () => {
      gone = true;
      window.removeEventListener('resize', fit);
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', still);
      window.removeEventListener('pointerup', wake);
      window.removeEventListener('keydown', wake);
      sound.dispose();
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [room]);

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
        data-testid="room-canvas"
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
      {status?.looking && <SoundCorner style={small} />}
      {failed && !status && (
        <p
          role="alert"
          style={{ position: 'absolute', top: '40%', width: '100%', textAlign: 'center' }}
        >
          This needs WebGL, which this browser has turned off.
        </p>
      )}
      {!failed && <AtomWait line={name} done={status !== null} />}
      {status?.looking && (
        <>
          <Bars />
          <button
            type="button"
            {...tap(() => sceneRef.current?.lookAround(false))}
            style={{ ...pill, position: 'absolute', right: 16, bottom: below }}
          >
            Walk on
          </button>
        </>
      )}
      {!status?.looking && (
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
      {status && !status.looking && (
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
              href={communeHref(door.to)}
              line={PLANS[door.to].name}
              style={{ ...pill, position: 'absolute', right: 16, bottom: below }}
            >
              {door.label}
            </WaitLink>
          ) : (
            <button
              type="button"
              {...tap(() => sceneRef.current?.lookAround(true))}
              style={{ ...pill, position: 'absolute', right: 16, bottom: below }}
            >
              Look around
            </button>
          )}
        </>
      )}
    </Stage>
  );
}
