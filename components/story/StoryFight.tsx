'use client';

/** The fight the story opens with, right above Mars (docs/specs/drive-story.md, steps 1 and 2). */

import { useEffect, useRef, useState } from 'react';
import { loadMods, loadSpaceDesign, MARK_EDGE } from '@/components/SpaceFlight';
import type { SpaceScene, SpaceStatus } from '@/components/space/scene';
import { loadDesign, shipParts } from '@/lib/art/drive-design';
import type { BattleEvent } from '@/lib/art/space';
import { STORY_SHIP_COLOUR } from '@/lib/art/space-paint';
import { FIGHT, FIGHT_LINES, lineAt } from '@/lib/art/story';
import { WEATHERS } from '@/lib/art/weather';
import { useHold } from '@/lib/hooks/use-hold';
import { AMBER, Bar, CREAM, fireLook, round, Said, Stage, ThumbStick } from './hud';

type Phase = keyof typeof FIGHT_LINES;
/** How far off the point lies when it shows (m). */
export const POINT_AWAY = 1900;
/** Seconds: from the gold shot to the light, the light to the desert; and before you fly again. */
export const TIMES = { spin: 2.6, light: 0.9, again: 3 };
const KEYS: Record<string, 'left' | 'right' | 'up' | 'down' | 'fire' | 'boost'> = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  Space: 'fire',
  ShiftLeft: 'boost',
  ShiftRight: 'boost',
};

export default function StoryFight({ onDown }: { onDown: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const goalRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<SpaceScene | null>(null);
  const [phase, setPhase] = useState<Phase>('open');
  const [now, setNow] = useState({ hp: 1, kills: 0, t: 0 });
  const [goal, setGoal] = useState('');
  const [light, setLight] = useState(false);
  const [failed, setFailed] = useState(false);
  const [touch, setTouch] = useState(true);
  const down = useRef(onDown);
  down.current = onDown;

  useEffect(() => {
    setTouch(window.matchMedia?.('(pointer: coarse)').matches ?? false);
    const canvas = canvasRef.current;
    if (!canvas) return;
    let gone = false;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const later = (s: number, act: () => void) => timers.push(setTimeout(act, s * 1000));
    let at: Phase = 'open';
    let since = performance.now();
    let falling = false;
    /** A whole hull: every ship has its own. */
    let whole = 1;
    const go = (next: Phase) => {
      at = next;
      since = performance.now();
      setPhase(next);
    };
    /** The gold shot: whoever sent it does not miss. */
    const struck = (scene: SpaceScene) => {
      if (at !== 'free') return;
      go('hit');
      scene.aim = null;
      scene.strike();
      later(TIMES.spin, () => setLight(true));
      later(TIMES.spin + TIMES.light, () => down.current());
    };
    const held = new Set<string>();
    const steer = () => {
      const s = sceneRef.current;
      if (!s) return;
      s.pad.turn = Number(held.has('right')) - Number(held.has('left'));
      s.pad.climb = Number(held.has('up')) - Number(held.has('down'));
      s.pad.fire = held.has('fire');
      s.pad.boost = held.has('boost');
    };
    const key = (on: boolean) => (e: KeyboardEvent) => {
      const k = KEYS[e.code];
      if (!k) return;
      e.preventDefault();
      if (on) held.add(k);
      else held.delete(k);
      steer();
    };
    const [press, lift] = [key(true), key(false)];
    const still = () => {
      held.clear();
      steer();
    };
    const wake = () => sceneRef.current?.sound.start();
    const size = () => sceneRef.current?.resize(canvas.clientWidth, canvas.clientHeight);

    // three.js is loaded only here, in the browser.
    Promise.all([import('@/components/space/scene'), import('@/components/space/mars-below')])
      .then(([{ SpaceScene }, { MARS_BELOW }]) => {
        if (gone) return;
        const scene = new SpaceScene(canvas, {
          story: true,
          parts: shipParts(
            loadDesign(
              window.localStorage,
              WEATHERS.map((w) => w.id),
            ),
          ),
          design: { ...loadSpaceDesign(), colour: STORY_SHIP_COLOUR },
          mods: loadMods(),
        });
        sceneRef.current = scene;
        size();
        wake();
        scene.onStatus = (s: SpaceStatus) => {
          whole = Math.max(whole, s.hp);
          setNow({ hp: s.hp / whole, kills: s.kills, t: (performance.now() - since) / 1000 });
          if (at === 'open' && s.hp > 0 && s.kills >= FIGHT.kills) {
            const you = scene.battle.crafts.find((c) => c.player);
            if (!you) return;
            const { x, y, z } = MARS_BELOW.dir;
            scene.aim = {
              name: 'The way through',
              pos: [
                you.pos[0] + x * POINT_AWAY,
                you.pos[1] + y * POINT_AWAY,
                you.pos[2] + z * POINT_AWAY,
              ],
            };
            go('free');
          }
          // Shot down by the pirates: the fight begins again.
          if (at !== 'hit' && s.hp <= 0 && !falling) {
            falling = true;
            later(TIMES.again, () => {
              falling = false;
              scene.aim = null;
              scene.reset();
              go('open');
            });
          }
        };
        scene.onEvent = (e: BattleEvent) => {
          if (e.type === 'travel') struck(scene);
        };
        let said = '';
        scene.onGoal = (m) => {
          const el = goalRef.current;
          if (el) {
            const clamp = (v: number, most: number) =>
              Math.max(MARK_EDGE, Math.min(most - MARK_EDGE, v));
            el.style.display = m.visible ? 'block' : 'none';
            const [x, y] = [clamp(m.x, window.innerWidth), clamp(m.y, window.innerHeight)];
            el.style.transform = `translate(${x}px, ${y}px)`;
          }
          if (!m.visible) return;
          const text = `${m.name}, ${Math.round(m.range / 10) * 10} m`;
          if (text !== said) {
            said = text;
            setGoal(text);
          }
          if (m.range < FIGHT.near) struck(scene);
        };
      })
      .catch(() => {
        if (!gone) setFailed(true);
      });
    window.addEventListener('resize', size);
    window.addEventListener('keydown', press);
    window.addEventListener('keyup', lift);
    window.addEventListener('blur', still);
    window.addEventListener('pointerdown', wake);
    window.addEventListener('keydown', wake);
    return () => {
      gone = true;
      for (const t of timers) clearTimeout(t);
      window.removeEventListener('resize', size);
      window.removeEventListener('keydown', press);
      window.removeEventListener('keyup', lift);
      window.removeEventListener('blur', still);
      window.removeEventListener('pointerdown', wake);
      window.removeEventListener('keydown', wake);
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, []);

  const fire = useHold((on) => {
    if (sceneRef.current) sceneRef.current.pad.fire = on;
  });
  const boost = useHold((on) => {
    if (sceneRef.current) sceneRef.current.pad.boost = on;
  });
  const push = (x: number, y: number) => {
    if (sceneRef.current) Object.assign(sceneRef.current.pad, { turn: x, climb: y });
  };
  const line = lineAt(FIGHT_LINES[phase], now.t);
  const flying = phase !== 'hit' && !failed;

  return (
    <Stage>
      <canvas
        ref={canvasRef}
        data-testid="fight-canvas"
        style={{ width: '100%', height: '100%', display: 'block' }}
      />
      {failed && (
        <p
          role="alert"
          style={{ position: 'absolute', top: '40%', width: '100%', textAlign: 'center' }}
        >
          This needs WebGL, which this browser has turned off.
        </p>
      )}
      {flying && (
        <header
          style={{
            position: 'absolute',
            top: 'calc(16px + env(safe-area-inset-top))',
            left: 16,
            right: 16,
            display: 'flex',
            justifyContent: 'space-between',
            gap: 16,
            pointerEvents: 'none',
          }}
        >
          <Bar label="Hull" value={now.hp} />
          {phase === 'open' && (
            <p
              style={{
                margin: 0,
                fontSize: 16,
                textAlign: 'right',
                textShadow: '0 1px 8px rgba(20,12,8,0.9)',
              }}
            >
              Pirates down
              <span style={{ display: 'block', fontSize: 20 }}>
                {Math.min(now.kills, FIGHT.kills)} of {FIGHT.kills}
              </span>
            </p>
          )}
        </header>
      )}
      <div
        ref={goalRef}
        data-testid="goal"
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          display: 'none',
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: -28,
            top: -28,
            width: 56,
            height: 56,
            borderRadius: '50%',
            border: `2px solid ${AMBER}`,
          }}
        />
        <span
          style={{
            position: 'absolute',
            top: 36,
            left: -64,
            width: 128,
            textAlign: 'center',
            fontSize: 14,
            textShadow: '0 1px 8px rgba(20,12,8,0.9)',
          }}
        >
          {goal}
        </span>
      </div>
      {line && <Said {...line} film={false} />}
      {flying && now.hp <= 0 && <Said text="No. That is not how it went." film />}
      {flying && <ThumbStick hint={touch} onPush={push} />}
      {flying && !touch && (
        <p style={{ position: 'absolute', left: 16, bottom: 16, margin: 0, fontSize: 14 }}>
          WASD or arrows steer · Space fire · Shift boost
        </p>
      )}
      {flying && (
        <nav
          aria-label="Controls"
          style={{
            position: 'absolute',
            right: 16,
            bottom: 'calc(40px + env(safe-area-inset-bottom))',
            display: 'flex',
            alignItems: 'flex-end',
            gap: 16,
          }}
        >
          <button type="button" {...boost} style={round(72)}>
            Boost
          </button>
          <button type="button" {...fire} style={fireLook}>
            Fire
          </button>
        </nav>
      )}
      <div
        aria-hidden
        data-testid="light"
        style={{
          position: 'absolute',
          inset: 0,
          background: CREAM,
          opacity: light ? 1 : 0,
          transition: `opacity ${TIMES.light}s ease-in`,
          pointerEvents: 'none',
        }}
      />
    </Stage>
  );
}
