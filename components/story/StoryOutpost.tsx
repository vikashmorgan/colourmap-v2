'use client';

/** The hidden outpost in the story (docs/specs/drive-story.md): you walk in, and meet the detective. */

import { type PointerEvent, useCallback, useEffect, useRef, useState } from 'react';
import AtomWait from '@/components/AtomWait';
import { KeyLine, KeyMap, KeysButton } from '@/components/keys/GameKeys';
import { SoundButton, SoundCorner } from '@/components/keys/SoundButton';
import { padOf } from '@/components/Mothership';
import { loadMainCape } from '@/components/space/CapePick';
import { painted } from '@/components/space/first-picture';
import Talk from '@/components/talk/Talk';
import type { Answer } from '@/lib/art/story';
import { COATS } from '@/lib/art/talk';
import { tap } from '@/lib/hooks/tap';
import { meetRobot } from '@/lib/my-robot';
import { Bars, Goal, pill, round, Said, Stage, ThumbStick } from './hud';
import { useNarrator } from './narrator';
import type { OutpostScene, OutpostStatus } from './outpost-scene';
import type { Score } from './score';

export default function StoryOutpost({
  score,
  told,
  onEnd,
  onLeave,
}: {
  score: Score;
  /** What you told the chief you are. */
  told?: Answer;
  onEnd: () => void;
  onLeave: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<OutpostScene | null>(null);
  const [status, setStatus] = useState<OutpostStatus | null>(null);
  const [failed, setFailed] = useState(false);
  const [touch, setTouch] = useState(true);
  const end = useRef(onEnd);
  end.current = onEnd;
  const heard = useRef(told);
  const narrator = useNarrator();

  useEffect(() => {
    setTouch(window.matchMedia?.('(pointer: coarse)').matches ?? false);
    const canvas = canvasRef.current;
    if (!canvas) return;
    let gone = false;
    const keys = new Set<string>();
    const wake = () => score.start();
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
    Promise.all([import('./outpost-scene'), meetRobot()])
      .then(async ([{ OutpostScene }]) => {
        await painted();
        if (gone) return;
        const scene = new OutpostScene(canvas, { cape: loadMainCape(), told: heard.current });
        sceneRef.current = scene;
        scene.onStory = setStatus;
        scene.onStage = (stage) => {
          if (stage === 'light') score.play('wide');
          if (stage !== 'over') return;
          narrator?.hush();
          end.current();
        };
        if (!score.playing) score.play('walk');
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
    };
  }, [score, narrator]);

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

  const walks = status?.stage === 'in' || status?.stage === 'lamp';
  const talks = status?.stage === 'keeper' || status?.stage === 'hat';
  return (
    <Stage>
      <canvas
        ref={canvasRef}
        data-testid="outpost-canvas"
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
      {!walks && <SoundCorner style={{ ...pill, padding: '8px 16px' }} />}
      {failed && !status && (
        <p
          role="alert"
          style={{ position: 'absolute', top: '40%', width: '100%', textAlign: 'center' }}
        >
          This needs WebGL, which this browser has turned off.
        </p>
      )}
      {!failed && <AtomWait line="Into the rocks" done={status !== null} />}
      {status && !walks && (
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
      {status?.line && !talks && <Said {...status.line} film={!walks} />}
      {status && talks && (
        <Talk
          line={status.line}
          coat={status.stage === 'hat' ? COATS.detective : COATS.keeper}
          choices={status.choices}
          mouth={mouth}
          onNext={goOn}
          onPick={answer}
        />
      )}
      {walks && (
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
              <button type="button" {...tap(onLeave)} style={{ ...pill, padding: '8px 16px' }}>
                Leave
              </button>
              <KeysButton style={{ ...pill, padding: '8px 16px' }} />
              <SoundButton style={{ ...pill, padding: '8px 16px' }} />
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
              bottom: 'calc(48px + env(safe-area-inset-bottom))',
            }}
          >
            Roll
          </button>
          <KeyLine game="storyTown" />
        </>
      )}
      {status?.stage === 'light' && (
        <button
          type="button"
          {...tap(goOn)}
          style={{
            ...pill,
            position: 'absolute',
            right: 16,
            bottom: 'calc(24px + env(safe-area-inset-bottom))',
          }}
        >
          Go on
        </button>
      )}
    </Stage>
  );
}
