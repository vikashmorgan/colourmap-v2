'use client';

/**
 * The aliens' Sky Maps lab (docs/specs/drive-sky-lab.md): you walk between six benches, stop at one to
 * try its three ideas with your hand, and choose at the table what all of them work on.
 */

import { type CSSProperties, type PointerEvent, useEffect, useRef, useState } from 'react';
import AtomWait from '@/components/AtomWait';
import { KeyLine, KeyMap, KeysButton } from '@/components/keys/GameKeys';
import { padOf } from '@/components/Mothership';
import type { LabScene, LabStatus } from '@/components/sky-lab/scene';
import { loadMainCape } from '@/components/space/CapePick';
import { loadMainCharacter } from '@/components/space/CharacterPick';
import { painted } from '@/components/space/first-picture';
import { CREAM, pill, round, Stage, serif, ThumbStick } from '@/components/story/hud';
import WaitLink from '@/components/WaitLink';
import { BENCHES, stopOf, THEMES } from '@/lib/art/sky-lab';
import { SKY_COMPOUND_HREF } from '@/lib/art/space-robots';
import { tap } from '@/lib/hooks/tap';
import { meetRobot } from '@/lib/my-robot';

const small: CSSProperties = { ...pill, padding: '8px 16px' };
const below = 'calc(24px + env(safe-area-inset-bottom))';
const title: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-glow), Georgia, serif',
  fontWeight: 400,
  fontStyle: 'italic',
  fontSize: 32,
  lineHeight: 1.2,
  color: '#fbe3bb',
};
const shade = '0 1px 2px rgba(20,12,8,0.9), 0 1px 12px rgba(20,12,8,0.9)';
const sheet: CSSProperties = {
  position: 'absolute',
  left: 16,
  right: 16,
  bottom: below,
  margin: '0 auto',
  maxWidth: 480,
  display: 'grid',
  gap: 12,
  pointerEvents: 'none',
};

export default function SkyLab() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<LabScene | null>(null);
  const [status, setStatus] = useState<LabStatus | null>(null);
  const [failed, setFailed] = useState(false);
  const [touch, setTouch] = useState(true);

  useEffect(() => {
    setTouch(window.matchMedia?.('(pointer: coarse)').matches ?? false);
    const canvas = canvasRef.current;
    if (!canvas) return;
    let gone = false;
    const keys = new Set<string>();
    const walk = () => {
      if (sceneRef.current) sceneRef.current.pad = padOf(keys);
    };
    const down = (e: KeyboardEvent) => {
      const s = sceneRef.current;
      const k = e.key.toLowerCase();
      if (!e.repeat && k === 'enter' && !(e.target instanceof HTMLButtonElement)) s?.stop();
      if (!e.repeat && k === 'escape') s?.leave();
      if (!e.repeat && k === 'r') s?.roll();
      if (k === 'arrowright') s?.step(1);
      if (k === 'arrowleft') s?.step(-1);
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
    Promise.all([import('@/components/sky-lab/scene'), meetRobot()])
      .then(async ([{ LabScene }]) => {
        await painted();
        if (gone) return;
        const at = stopOf(new URLSearchParams(window.location.search).get('at'));
        const scene = new LabScene(canvas, {
          who: loadMainCharacter(),
          cape: loadMainCape(),
          at,
        });
        sceneRef.current = scene;
        scene.onStatus = setStatus;
      })
      .catch(() => {
        if (!gone) setFailed(true);
      });
    window.addEventListener('resize', fit);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', still);
    return () => {
      gone = true;
      window.removeEventListener('resize', fit);
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', still);
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, []);

  // At a bench your finger warms and turns what floats; on foot it turns your head.
  const finger = useRef<{ id: number; x: number; y: number } | null>(null);
  const placeOf = (e: PointerEvent<HTMLCanvasElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - b.left) / Math.max(1, b.width)) * 2 - 1,
      y: 1 - ((e.clientY - b.top) / Math.max(1, b.height)) * 2,
    };
  };
  const at = status?.at ?? null;
  const fingerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (finger.current) return;
    finger.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture?.(e.pointerId);
    if (at !== null) sceneRef.current?.touch(placeOf(e));
  };
  const fingerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const f = finger.current;
    if (f?.id !== e.pointerId) return;
    if (at === null) sceneRef.current?.turnHead(e.clientX - f.x, e.clientY - f.y);
    else {
      sceneRef.current?.push(e.clientX - f.x);
      sceneRef.current?.touch(placeOf(e));
    }
    finger.current = { id: f.id, x: e.clientX, y: e.clientY };
  };
  const fingerUp = (e: PointerEvent<HTMLCanvasElement>) => {
    if (finger.current?.id !== e.pointerId) return;
    finger.current = null;
    sceneRef.current?.touch(null);
  };

  const bench = typeof at === 'number' ? BENCHES[at] : null;
  const near = status?.near ?? null;
  const theme = THEMES[status?.theme ?? 0];

  return (
    <Stage>
      <canvas
        ref={canvasRef}
        data-testid="lab-canvas"
        onPointerDown={fingerDown}
        onPointerMove={fingerMove}
        onPointerUp={fingerUp}
        onPointerCancel={fingerUp}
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
      {!failed && <AtomWait line="To the Sky Maps lab" done={status !== null} />}
      <header
        style={{
          position: 'absolute',
          top: 'calc(16px + env(safe-area-inset-top))',
          left: 16,
          right: 16,
          display: 'flex',
          gap: 8,
          alignItems: 'flex-start',
          pointerEvents: 'none',
        }}
      >
        {at === null ? (
          <>
            <WaitLink
              href={`${SKY_COMPOUND_HREF}?room=design`}
              line="To the compound"
              style={small}
            >
              The compound
            </WaitLink>
            {status && <KeysButton style={small} />}
          </>
        ) : (
          <div
            style={{
              flexGrow: 1,
              display: 'flex',
              gap: 16,
              justifyContent: 'space-between',
              alignItems: 'flex-start',
            }}
          >
            <div style={{ maxWidth: 420, textShadow: shade }}>
              <h1 style={title}>{bench ? bench.name : theme.name}</h1>
              <p style={{ margin: '4px 0 0', fontSize: 20, lineHeight: 1.2, fontStyle: 'italic' }}>
                {bench ? bench.ask : 'Every bench works on it.'}
              </p>
            </div>
            <button
              type="button"
              {...tap(() => sceneRef.current?.leave())}
              style={{ ...small, flexShrink: 0 }}
            >
              Step back
            </button>
          </div>
        )}
      </header>

      {bench && status && (
        <div style={sheet}>
          {/* Held upright, the sheet of notes in the air is out of the picture. */}
          <p
            className="landscape:hidden"
            style={{ margin: 0, fontSize: 16, lineHeight: 1.5, textShadow: shade }}
          >
            So far: {bench.know}
            <br />
            Next: {bench.next}
          </p>
          <p
            style={{
              margin: 0,
              textAlign: 'center',
              fontSize: 16,
              lineHeight: 1.5,
              textShadow: shade,
            }}
          >
            Touch to warm it. Drag to turn it.
          </p>
          <fieldset
            aria-label="Ideas to try"
            style={{
              border: 0,
              margin: 0,
              padding: 0,
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 8,
            }}
          >
            {bench.ways.map((name, i) => {
              const on = status.ways[at as number] === i;
              return (
                <button
                  key={name}
                  type="button"
                  aria-pressed={on}
                  {...tap(() => sceneRef.current?.setWay(i))}
                  style={{
                    ...pill,
                    padding: '12px 8px',
                    ...(on && { background: '#fbe3bb', color: '#5C3018' }),
                  }}
                >
                  {name}
                </button>
              );
            })}
          </fieldset>
        </div>
      )}

      {at === 'table' && status && (
        <fieldset
          aria-label="Themes"
          style={{
            ...sheet,
            border: 0,
            padding: 0,
            gap: 8,
            gridTemplateColumns: 'repeat(4, 1fr)',
          }}
        >
          {THEMES.map(({ id, name, colours }, i) => {
            const on = status.theme === i;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={on}
                {...tap(() => sceneRef.current?.choose(i))}
                style={{
                  height: 72,
                  padding: 4,
                  borderRadius: 16,
                  border: `2px solid ${on ? CREAM : 'transparent'}`,
                  background: `linear-gradient(${colours[0]}, ${colours[1]})`,
                  color: '#2c150a',
                  fontFamily: serif,
                  fontSize: 16,
                  fontWeight: 600,
                  cursor: 'pointer',
                  pointerEvents: 'auto',
                  touchAction: 'none',
                }}
              >
                {name}
              </button>
            );
          })}
        </fieldset>
      )}

      {status && at === null && (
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
          {near !== null && (
            <button
              type="button"
              {...tap(() => sceneRef.current?.stop())}
              style={{ ...pill, position: 'absolute', right: 16, bottom: below }}
            >
              {near === 'table' ? 'Choose a theme' : `Try ${BENCHES[near].name.toLowerCase()}`}
            </button>
          )}
        </>
      )}
    </Stage>
  );
}
