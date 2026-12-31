'use client';

/**
 * Jack's place by the lake (docs/specs/drive-jack-lake.md): you come over the jetty, he speaks to you,
 * and then you may look round. The story mounts it with what it knows; alone it is its own page.
 */

import Link from 'next/link';
import {
  type CSSProperties,
  type PointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import AtomWait from '@/components/AtomWait';
import { KeyLine, KeyMap, KeysButton } from '@/components/keys/GameKeys';
import { SoundButton, SoundCorner } from '@/components/keys/SoundButton';
import type { LakeScene, LakeStatus } from '@/components/lake/scene';
import { LakeSong, songAt } from '@/components/lake/song';
import { padOf } from '@/components/Mothership';
import { loadMainCape } from '@/components/space/CapePick';
import { loadMainCharacter } from '@/components/space/CharacterPick';
import { painted } from '@/components/space/first-picture';
import { Bars, Goal, pill, round, Said, Stage, ThumbStick } from '@/components/story/hud';
import Talk from '@/components/talk/Talk';
import type { MainCharacter } from '@/lib/art/main-character';
import type { Answer } from '@/lib/art/story';
import { COATS } from '@/lib/art/talk';
import { tap } from '@/lib/hooks/tap';
import { meetRobot } from '@/lib/my-robot';

/** For a story that mounts it. */
export interface LakeMount {
  /** Who goes in; the one you chose if it is left out. */
  who?: MainCharacter;
  /** What you told the chief of the lizard men you are. */
  told?: Answer;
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

export default function JackLake({ who, told, onLeave, onDone }: LakeMount) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<LakeScene | null>(null);
  const [status, setStatus] = useState<LakeStatus | null>(null);
  const [failed, setFailed] = useState(false);
  const [touch, setTouch] = useState(true);
  /** As it was mounted: a word more from the story does not begin it again. */
  const first = useRef({ who, told });

  useEffect(() => {
    setTouch(window.matchMedia?.('(pointer: coarse)').matches ?? false);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { who, told } = first.current;
    const song = new LakeSong();
    let gone = false;
    const keys = new Set<string>();
    const wake = () => song.start();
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
        scene.onStatus = (s) => {
          setStatus(s);
          song.hear(songAt(s.stage, s.goal?.far ?? 0));
        };
        // In the story you have tapped already; alone it waits for your first tap.
        song.start();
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
      song.dispose();
    };
  }, []);

  const mouth = useCallback(() => sceneRef.current?.mouth() ?? null, []);
  const goOn = useCallback(() => sceneRef.current?.goOn(), []);
  const answer = useCallback((id: string) => sceneRef.current?.answer(id), []);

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
      {(!status || talks) && <SoundCorner style={small} />}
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
              height: '48%',
              background: 'linear-gradient(rgba(20,12,8,0), rgba(20,12,8,0.6) 80%)',
              pointerEvents: 'none',
            }}
          />
          <Bars />
        </>
      )}
      {status?.line && !talks && <Said {...status.line} film={false} />}
      {status && talks && (
        <Talk
          line={status.line}
          coat={COATS.jack}
          choices={status.choices}
          mouth={mouth}
          onNext={goOn}
          onPick={answer}
        />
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
              <SoundButton style={small} />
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
    </Stage>
  );
}
