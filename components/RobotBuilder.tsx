'use client';

/**
 * Build your own robot (docs/specs/drive-robot-builder.md). Asked 2026-12-27: "a robot builder, where I
 * can build my robot, choose the colors of the paint, and there's a cool background to it, like Mars
 * behind it … and you can spin him around". The place and the robot are components/robot-builder;
 * here is the panel: a card on the right, or a sheet along the bottom of a phone.
 */

import Link from 'next/link';
import { type PointerEvent, type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import type { BuilderScene, Focus } from '@/components/robot-builder/scene';
import {
  ARMS,
  BACKS,
  BUBBLES,
  BUILDS,
  CHESTS,
  COATS,
  DEFAULT_BUILD,
  DYES,
  EARS,
  EYES,
  FINISHES,
  FOREARMS,
  HEADS,
  LIGHTS,
  loadBuild,
  MOUTHS,
  PAINTS,
  PLACES,
  type RobotBuild,
  STARTS,
  saveBuild,
  shuffled,
  TOPS,
  TRIMS,
  TROUSER_CLOTHS,
  TROUSER_CUTS,
} from '@/lib/art/robot-build';

const TABS = [
  { id: 'start', name: 'Start', focus: 'whole' },
  { id: 'head', name: 'Head', focus: 'head' },
  { id: 'body', name: 'Body', focus: 'whole' },
  { id: 'back', name: 'Back', focus: 'back' },
  { id: 'clothes', name: 'Clothes', focus: 'whole' },
  { id: 'paint', name: 'Paint', focus: 'whole' },
  { id: 'place', name: 'Place', focus: 'whole' },
] as const satisfies readonly { id: string; name: string; focus: Focus }[];
type Tab = (typeof TABS)[number]['id'];

const CSS = `
  .rb { position: fixed; inset: 0; z-index: 1300; background: #1c120c; overflow: hidden;
    font-family: var(--font-serif), Georgia, serif; color: rgba(245,236,220,0.94);
    user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
  .rb canvas { width: 100%; height: 100%; display: block; touch-action: none; cursor: grab; }
  .rb canvas:active { cursor: grabbing; }
  .rb canvas:focus-visible, .rb button:focus-visible, .rb a:focus-visible, .rb label:focus-within {
    outline: 2px solid #F5ECDC; outline-offset: 2px; }
  .rb canvas:focus-visible { outline-offset: -4px; }
  .rb-head { position: absolute; left: 16px; right: 400px; top: calc(12px + env(safe-area-inset-top));
    display: flex; justify-content: space-between; align-items: center; gap: 8px; pointer-events: none;
    text-shadow: 0 1px 8px rgba(28,18,12,0.9); }
  .rb-head h1 { margin: 0; font-size: 20px; font-weight: 400; line-height: 1.2; }
  .rb-head > div { display: flex; gap: 8px; pointer-events: auto; }
  .rb-pill { display: inline-flex; align-items: center; justify-content: center; gap: 8px; flex: none;
    min-height: 40px; padding: 8px 16px; border-radius: 999px; border: 1px solid rgba(245,236,220,0.28);
    background: rgba(28,20,14,0.6); color: rgba(245,236,220,0.92); font: inherit; font-size: 14px;
    line-height: 1.2; cursor: pointer; text-decoration: none; text-shadow: none; }
  .rb-pill[aria-pressed='true'] { background: #F5ECDC; border-color: #F5ECDC;
    color: var(--light-pill-text, #5C3018); }
  .rb-panel { position: absolute; right: 16px; top: calc(12px + env(safe-area-inset-top)); bottom: 16px;
    width: 368px; display: flex; flex-direction: column; border-radius: 16px;
    border: 1px solid rgba(245,236,220,0.16); background: rgba(28,20,14,0.8); }
  .rb-tabs { display: flex; flex-wrap: wrap; gap: 4px; padding: 12px 12px 8px;
    border-bottom: 1px solid rgba(245,236,220,0.12); }
  .rb-tab { flex: none; min-height: 40px; padding: 8px 12px; border: 0; background: none;
    border-bottom: 2px solid transparent; color: rgba(245,236,220,0.72); font: inherit; font-size: 16px;
    cursor: pointer; }
  .rb-tab[aria-selected='true'] { color: #F5ECDC; border-bottom-color: #C4A060; }
  .rb-rows { flex: 1; min-height: 0; overflow-y: auto; padding: 16px; display: grid; gap: 24px;
    align-content: start; }
  .rb-row { display: grid; gap: 8px; min-width: 0; }
  .rb-row h2 { margin: 0; font-size: 14px; font-weight: 400; color: rgba(245,236,220,0.76); }
  .rb-choices { display: flex; flex-wrap: wrap; gap: 8px; }
  .rb-pot { position: relative; width: 40px; height: 40px; flex: none; border-radius: 50%; padding: 0;
    border: 1px solid rgba(245,236,220,0.4); cursor: pointer; }
  .rb-pot[aria-pressed='true'], .rb-pot[data-on='true'] { box-shadow: 0 0 0 3px #1c140e, 0 0 0 5px #F5ECDC; }
  .rb-mix input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; }
  .rb-dot { width: 12px; height: 12px; border-radius: 50%; border: 1px solid rgba(92,48,24,0.4); }
  .rb-say { position: absolute; left: 0; right: 0; top: 44%; margin: 0; padding: 0 24px;
    text-align: center; font-size: 16px; pointer-events: none; }
  @media (max-width: 760px) {
    .rb-head { right: 16px; }
    .rb-panel { left: 0; right: 0; top: auto; bottom: 0; width: auto; height: 38%; min-height: 232px;
      border-radius: 16px 16px 0 0; border-width: 1px 0 0; background: rgba(28,20,14,0.9); }
    .rb-tabs { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; padding: 4px 8px 0; }
    .rb-tabs::-webkit-scrollbar, .rb-choices::-webkit-scrollbar { display: none; }
    .rb-rows { gap: 16px; padding: 12px 0 calc(16px + env(safe-area-inset-bottom)); }
    .rb-row h2 { padding: 0 16px; }
    .rb-choices { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; padding: 4px 16px; }
  }
`;

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    // Storage is closed in this browser: the robot lasts as long as the page.
    return null;
  }
}

function Row({ name, children }: { name: string; children: ReactNode }) {
  return (
    <section className="rb-row" aria-label={name}>
      <h2>{name}</h2>
      <div className="rb-choices">{children}</div>
    </section>
  );
}

export default function RobotBuilder() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const headRef = useRef<HTMLElement>(null);
  const sceneRef = useRef<BuilderScene | null>(null);
  const buildRef = useRef<RobotBuild>(DEFAULT_BUILD);
  const [build, setBuild] = useState<RobotBuild>(DEFAULT_BUILD);
  const [tab, setTab] = useState<Tab>('start');
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [kept, setKept] = useState(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const first = loadBuild(storage());
    buildRef.current = first;
    setBuild(first);
    let gone = false;
    const frameIt = () => {
      const panel = panelRef.current?.getBoundingClientRect();
      const [w, h] = [canvas.clientWidth, canvas.clientHeight];
      // Narrower than the picture, the panel is the card at its side; else the sheet at its foot.
      const card = !!panel && panel.left > 0;
      sceneRef.current?.resize(w, h, {
        right: card ? w - panel.left : 0,
        bottom: panel && !card ? h - panel.top : 0,
        top: headRef.current?.getBoundingClientRect().bottom ?? 0,
      });
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      sceneRef.current?.zoomBy(Math.exp(-e.deltaY * 0.0012));
    };
    // three.js is loaded only here, in the browser.
    import('@/components/robot-builder/scene')
      .then(({ BuilderScene }) => {
        if (gone) return;
        sceneRef.current = new BuilderScene(canvas, buildRef.current);
        frameIt();
        setReady(true);
        window.addEventListener('resize', frameIt);
        canvas.addEventListener('wheel', wheel, { passive: false });
      })
      .catch((error) => {
        console.error('The robot builder could not open', error);
        setFailed(true);
      });
    return () => {
      gone = true;
      window.removeEventListener('resize', frameIt);
      canvas.removeEventListener('wheel', wheel);
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, []);

  const change = useCallback((next: Partial<RobotBuild>) => {
    const b = { ...buildRef.current, ...next };
    buildRef.current = b;
    setBuild(b);
    setKept(saveBuild(storage(), b));
    sceneRef.current?.setRobot(b);
  }, []);

  const open = (id: Tab) => {
    setTab(id);
    sceneRef.current?.setFocus(TABS.find((t) => t.id === id)?.focus ?? 'whole');
  };

  // One finger turns the robot; two pinch to come closer.
  const fingers = useRef(new Map<number, { x: number; y: number; at: number }>());
  const apart = () => {
    const [a, b] = [...fingers.current.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };
  const down = (e: PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY, at: e.timeStamp });
    sceneRef.current?.hold();
  };
  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    const f = fingers.current.get(e.pointerId);
    if (!f) return;
    const before = apart();
    const [dx, dt] = [e.clientX - f.x, (e.timeStamp - f.at) / 1000];
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY, at: e.timeStamp });
    if (fingers.current.size > 1) {
      if (before > 0) sceneRef.current?.zoomBy(apart() / before);
    } else sceneRef.current?.drag(dx, dt);
  };
  const up = (e: PointerEvent<HTMLCanvasElement>) => {
    fingers.current.delete(e.pointerId);
    if (!fingers.current.size) sceneRef.current?.release();
  };

  const pills = <K extends keyof RobotBuild>(
    name: string,
    key: K,
    list: readonly { id: RobotBuild[K]; name: string; hex?: string | null }[],
  ) => (
    <Row name={name}>
      {list.map((o) => (
        <button
          key={o.id}
          type="button"
          className="rb-pill"
          aria-pressed={build[key] === o.id}
          onClick={() => change({ [key]: o.id })}
        >
          {o.hex && <span aria-hidden className="rb-dot" style={{ background: o.hex }} />}
          {o.name}
        </button>
      ))}
    </Row>
  );

  const pots = (name: string, key: 'main' | 'second') => {
    const mixed = !PAINTS.some((p) => p.hex === build[key]);
    return (
      <Row name={name}>
        {PAINTS.map((p) => (
          <button
            key={p.hex}
            type="button"
            className="rb-pot"
            aria-label={p.name}
            title={p.name}
            aria-pressed={build[key] === p.hex}
            style={{ background: p.hex }}
            onClick={() => change({ [key]: p.hex })}
          />
        ))}
        <label
          className="rb-pill rb-mix"
          style={{ position: 'relative', ...(mixed && { borderColor: '#F5ECDC' }) }}
        >
          {mixed && <span aria-hidden className="rb-dot" style={{ background: build[key] }} />}
          Mix your own
          <input
            type="color"
            aria-label={`${name}: mix your own`}
            value={build[key]}
            onChange={(e) => change({ [key]: e.target.value })}
          />
        </label>
      </Row>
    );
  };

  return (
    <div className="rb">
      <style>{CSS}</style>
      <canvas
        ref={canvasRef}
        tabIndex={0}
        role="img"
        aria-label="Your robot. Drag to spin it, or use the left and right arrow keys."
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onKeyDown={(e) => {
          const way = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
          if (way) sceneRef.current?.nudge(way * 0.2);
        }}
      />
      <header ref={headRef} className="rb-head">
        <h1>Robot Builder</h1>
        <div>
          <button type="button" className="rb-pill" onClick={() => change(shuffled(build))}>
            Surprise me
          </button>
          <Link href="/rebel-town" className="rb-pill">
            Rebel town
          </Link>
        </div>
      </header>
      {(failed || !ready) && (
        <p className="rb-say" role={failed ? 'alert' : 'status'}>
          {failed
            ? 'The builder could not open. It needs WebGL, which this browser may have turned off.'
            : 'Landing on Mars…'}
        </p>
      )}
      <aside ref={panelRef} className="rb-panel" aria-label="Choose the parts">
        <div className="rb-tabs" role="tablist" aria-label="Parts">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`rb-tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls="rb-rows"
              className="rb-tab"
              onClick={() => open(t.id)}
            >
              {t.name}
            </button>
          ))}
        </div>
        <div
          key={tab}
          id="rb-rows"
          className="rb-rows"
          role="tabpanel"
          aria-labelledby={`rb-tab-${tab}`}
        >
          {tab === 'start' && (
            <>
              <Row name="Start from">
                {STARTS.map((s) => (
                  <button
                    key={s.name}
                    type="button"
                    className="rb-pill"
                    onClick={() => change({ ...s.build, place: build.place })}
                  >
                    {s.name}
                  </button>
                ))}
              </Row>
              {pills('Build', 'build', BUILDS)}
              {!kept && (
                <p role="status" style={{ margin: 0, padding: '0 16px', fontSize: 14 }}>
                  This browser does not keep your robot. It is gone when you leave the page.
                </p>
              )}
            </>
          )}
          {tab === 'head' && (
            <>
              {pills('Head', 'head', HEADS)}
              {pills('Eyes', 'eyes', EYES)}
              {pills('Mouth and chin', 'mouth', MOUTHS)}
              {pills('Ears', 'ears', EARS)}
              {pills('On top', 'top', TOPS)}
              {pills('Helmet', 'bubble', BUBBLES)}
            </>
          )}
          {tab === 'body' && (
            <>
              {pills('Build', 'build', BUILDS)}
              {pills('Chest', 'chest', CHESTS)}
              {pills('Arms', 'arms', ARMS)}
              {pills('Forearms', 'forearms', FOREARMS)}
            </>
          )}
          {tab === 'back' && pills('On his back', 'back', BACKS)}
          {tab === 'clothes' && (
            <>
              {pills('Jacket', 'coat', COATS)}
              {build.coat !== 'none' && pills('Jacket colour', 'dye', DYES)}
              {pills('Trousers', 'cut', TROUSER_CUTS)}
              {pills('Trouser cloth', 'cloth', TROUSER_CLOTHS)}
            </>
          )}
          {tab === 'paint' && (
            <>
              {pots('Main paint', 'main')}
              {pots('Second paint', 'second')}
              {pills('Finish', 'finish', FINISHES)}
              {pills('Metal parts', 'trim', TRIMS)}
              {pills('Lights', 'light', LIGHTS)}
            </>
          )}
          {tab === 'place' && pills('Behind him', 'place', PLACES)}
        </div>
      </aside>
    </div>
  );
}
