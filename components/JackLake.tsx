'use client';

/**
 * Jack's place by the lake (docs/specs/drive-jack-lake.md): you come over the jetty, he speaks to you,
 * and then you may look round. The story mounts it with what it knows; alone it is its own page.
 */

import Link from 'next/link';
import { type CSSProperties, type PointerEvent, useEffect, useRef, useState } from 'react';
import AtomWait from '@/components/AtomWait';
import { KeyLine, KeyMap, KeysButton } from '@/components/keys/GameKeys';
import type { LakeScene, LakeStatus } from '@/components/lake/scene';
import { padOf } from '@/components/Mothership';
import { loadMainCape } from '@/components/space/CapePick';
import { loadMainCharacter } from '@/components/space/CharacterPick';
import { painted } from '@/components/space/first-picture';
import { Answers, Bars, Goal, pill, round, Said, Stage, ThumbStick } from '@/components/story/hud';
import { Score } from '@/components/story/score';
import type { MainCharacter } from '@/lib/art/main-character';
import type { Answer } from '@/lib/art/story';
import { tap } from '@/lib/hooks/tap';
import { meetRobot } from '@/lib/my-robot';

/** For a story that mounts it. */
export interface LakeMount {
  /** Who goes in; the one you chose if it is left out. */
  who?: MainCharacter;
  /** What you told the chief of the lizard men you are. */
  told?: Answer;
  /** The story's own music, to go on playing. */
  score?: Score;
  /** Leave, in place of the way back to space. */
  onLeave?: () => void;
  /** Jack has said his piece, and you go on. */
  onDone?: () => void;
}

const small: CSSProperties = { ...pill, padding: '8px 16px' };
const go: CSSProperties = {
  ...pill,
  position: 'absolute',
  right: 16,
  bottom: 'calc(24px + env(safe-area-inset-bottom))',
};

export default function JackLake({ who, told, score, onLeave, onDone }: LakeMount) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<LakeScene | null>(null);
  const [status, setStatus] = useState<LakeStatus | null>(null);
  const [failed, setFailed] = useState(false);
  const [touch, setTouch] = useState(true);
  /** As it was mounted: a word more from the story does not begin it again. */
  const first = useRef({ who, told, score });

  useEffect(() => {
    setTouch(window.matchMedia?.('(pointer: coarse)').matches ?? false);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { who, told, score } = first.current;
    const music = score ?? new Score();
    let gone = false;
    const keys = new Set<string>();
    const wake = () => music.start();
    const walk = () => {
      if (sceneRef.current) sceneRef.current.pad = padOf(keys);
    };
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (!e.repeat && k === 'enter') sceneRef.current?.goOn();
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
    Promise.all([import('@/components/lake/scene'), meetRobot()])
      .then(async ([{ LakeScene }]) => {
        await painted();
        if (gone) return;
        const scene = new LakeScene(canvas, {
          who: who ?? loadMainCharacter(),
          cape: loadMainCape(),
          told,
        });
        sceneRef.current = scene;
        scene.onStatus = setStatus;
        // The music of the first lights, for the lamps on the water.
        music.play('lights');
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
      if (!score) music.dispose();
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

  const talks = status?.stage === 'jack';
  const asks = status !== null && status.choices.length > 0;
  return (
    <Stage>
      <canvas
        ref={canvasRef}
        data-testid="lake-canvas"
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
      {failed && !status && (
        <p
          role="alert"
          style={{ position: 'absolute', top: '40%', width: '100%', textAlign: 'center' }}
        >
          This needs WebGL, which this browser has turned off.
        </p>
      )}
      {!failed && <AtomWait line="Out to the lake" done={status !== null} />}
      {talks && (
        <>
          <div
            aria-hidden
            style={{
              position: 'absolute',
              inset: 'auto 0 0',
              height: asks ? '64%' : '48%',
              background: 'linear-gradient(rgba(20,12,8,0), rgba(20,12,8,0.82) 62%)',
              pointerEvents: 'none',
            }}
          />
          <Bars />
        </>
      )}
      {status?.line && (
        <div style={asks ? { position: 'absolute', inset: '0 0 128px' } : undefined}>
          <Said {...status.line} film={talks} />
        </div>
      )}
      {status && !talks && (
        <>
          <header
            style={{
              position: 'absolute',
              top: 'calc(16px + env(safe-area-inset-top))',
              left: 16,
              right: 16,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              gap: 16,
              pointerEvents: 'none',
            }}
          >
            <div style={{ display: 'flex', gap: 8 }}>
              {onLeave ? (
                <button type="button" {...tap(onLeave)} style={small}>
                  Leave
                </button>
              ) : (
                <Link href="/geometry-field/space" style={small}>
                  Leave
                </Link>
              )}
              <KeysButton style={small} />
            </div>
            {status.goal && <Goal {...status.goal} />}
          </header>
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
          {status.stage === 'free' && onDone && (
            <button type="button" {...tap(onDone)} style={go}>
              Go on
            </button>
          )}
        </>
      )}
      {asks && <Answers choices={status.choices} onPick={(id) => sceneRef.current?.answer(id)} />}
      {talks && !asks && (
        <button type="button" {...tap(() => sceneRef.current?.goOn())} style={go}>
          Go on
        </button>
      )}
    </Stage>
  );
}
