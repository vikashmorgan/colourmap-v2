'use client';

/**
 * The bikers' bar in the wreck of the Rebel town (docs/specs/drive-biker-bar.md): you walk in through the
 * hole in the hull, kick the jukebox for the next record, take a seat, and go back out to the town.
 */

import { type CSSProperties, type PointerEvent, useEffect, useRef, useState } from 'react';
import AtomWait from '@/components/AtomWait';
import { JukeMusic } from '@/components/biker-bar/music';
import type { BikerBarScene, BikerBarStatus } from '@/components/biker-bar/scene';
import { KeyLine, KeyMap, KeysButton } from '@/components/keys/GameKeys';
import { SoundButton, SoundCorner } from '@/components/keys/SoundButton';
import { padOf } from '@/components/Mothership';
import { loadMainCape } from '@/components/space/CapePick';
import { loadMainCharacter } from '@/components/space/CharacterPick';
import { painted } from '@/components/space/first-picture';
import { Bars, pill, round, Stage, ThumbStick } from '@/components/story/hud';
import WaitLink from '@/components/WaitLink';
import { labelOf } from '@/lib/art/juke-box';
import { ROAM_HREF, TOWN_FROM_BAR } from '@/lib/art/space-robots';
import { tap } from '@/lib/hooks/tap';
import { meetRobot } from '@/lib/my-robot';

const small: CSSProperties = { ...pill, padding: '8px 16px' };
const below = 'calc(24px + env(safe-area-inset-bottom))';
const act: CSSProperties = { ...pill, position: 'absolute', right: 16, bottom: below };

export default function BikerBar() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<BikerBarScene | null>(null);
  const [status, setStatus] = useState<BikerBarStatus | null>(null);
  const [label, setLabel] = useState('');
  const kickRef = useRef<() => void>(() => {});
  const [failed, setFailed] = useState(false);
  const [touch, setTouch] = useState(true);

  useEffect(() => {
    setTouch(window.matchMedia?.('(pointer: coarse)').matches ?? false);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const music = new JukeMusic();
    let gone = false;
    let read = 0;
    const kick = () => {
      const scene = sceneRef.current;
      if (!scene?.now().juke) return;
      const nr = music.kick();
      scene.play(nr);
      setLabel(labelOf(nr));
      window.clearTimeout(read);
      read = window.setTimeout(() => setLabel(''), 4000);
    };
    kickRef.current = kick;
    const keys = new Set<string>();
    const wake = () => music.start();
    const walk = () => {
      if (sceneRef.current) sceneRef.current.pad = padOf(keys);
    };
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (!e.repeat && k === 'enter' && !(e.target instanceof HTMLButtonElement)) {
        if (sceneRef.current?.now().juke) kick();
        else sceneRef.current?.listen();
      }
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
    Promise.all([import('@/components/biker-bar/scene'), meetRobot()])
      .then(async ([{ BikerBarScene }]) => {
        await painted();
        if (gone) return;
        const scene = new BikerBarScene(canvas, { who: loadMainCharacter(), cape: loadMainCape() });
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
      window.clearTimeout(read);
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
        data-testid="biker-bar-canvas"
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
      {!failed && <AtomWait line="Into the bikers’ bar" done={status !== null} />}
      {status?.sitting && (
        <>
          <Bars />
          <button type="button" {...tap(() => sceneRef.current?.listen(false))} style={act}>
            Get up
          </button>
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
          {status.hole ? (
            <WaitLink href={TOWN_FROM_BAR} line="Out to the Rebel town" style={act}>
              Out to the town
            </WaitLink>
          ) : (
            <button
              type="button"
              {...tap(() => (status.juke ? kickRef.current() : sceneRef.current?.listen(true)))}
              style={act}
            >
              {status.juke ? 'Kick the jukebox' : 'Take a seat'}
            </button>
          )}
        </>
      )}
      <p
        aria-live="polite"
        style={{
          position: 'absolute',
          top: '24%',
          width: '100%',
          margin: 0,
          padding: '0 24px',
          textAlign: 'center',
          fontSize: 20,
          pointerEvents: 'none',
          textShadow: '0 1px 8px rgba(28,18,12,0.9)',
        }}
      >
        {label}
      </p>
    </Stage>
  );
}
