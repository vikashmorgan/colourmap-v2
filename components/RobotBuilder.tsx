'use client';

/**
 * Build your own robot (docs/specs/drive-robot-builder.md). Asked 2026-12-27: "a robot builder, where I
 * can build my robot, choose the colors of the paint, and there's a cool background to it, like Mars
 * behind it … and you can spin him around". The place and the robot are components/robot-builder;
 * here is the panel: a card on the right, or a sheet along the bottom of a phone.
 */

import Link from 'next/link';
import {
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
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
  isCape,
  LIGHTS,
  loadBuild,
  MOUTHS,
  PAINTS,
  PLACES,
  type RobotBuild,
  SIZES,
  STARTS,
  saveBuild,
  shuffled,
  TOPS,
  TRIMS,
  TROUSER_CLOTHS,
  TROUSER_CUTS,
  takesMouth,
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

/** A screw head, as on the robot's plates. */
const SCREW =
  'radial-gradient(circle at 36% 30%, #f5dcb0 0 8%, #b98149 34%, #6b4122 62%, #24160d 72%, transparent 76%)';
/** Four of them, in the corners of a plate. */
const SCREWS = (at: number) =>
  [`left ${at}px top ${at}px`, `right ${at}px top ${at}px`]
    .concat([`left ${at}px bottom ${at}px`, `right ${at}px bottom ${at}px`])
    .map((place) => `${SCREW} ${place} / 12px 12px no-repeat`)
    .join(', ');

/** The menu is made like the robot: its frame wears the robot's main paint, old and chipped, screwed
 * on; the keys are dark iron, and the one you chose is a pressed one in chipped cream. */
const CSS = `
  .rb { --chips: url(/robot-builder/chips.webp); --cream: #d6cab0;
    --calm: radial-gradient(farthest-side, var(--cream) 62%, transparent 100%); --ink: var(--light-pill-text, #5C3018);
    position: fixed; inset: 0; z-index: 1300; background: #1c120c; overflow: hidden;
    font-family: var(--font-cowboy), 'Courier New', serif; color: #F5ECDC;
    user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
  .rb canvas { width: 100%; height: 100%; display: block; touch-action: none; cursor: grab; }
  .rb canvas:active { cursor: grabbing; }
  .rb canvas:focus-visible, .rb button:focus-visible, .rb a:focus-visible, .rb label:focus-within {
    outline: 2px solid #F5ECDC; outline-offset: 2px; }
  .rb canvas:focus-visible { outline-offset: -4px; }
  .rb-head { position: absolute; left: 16px; right: 416px; top: calc(16px + env(safe-area-inset-top));
    display: flex; justify-content: space-between; align-items: center; gap: 8px; pointer-events: none; }
  .rb-head h1 { margin: 0; white-space: nowrap; min-height: 40px; display: flex; align-items: center; padding: 0 24px;
    border-radius: 8px; font-size: 16px; font-weight: 700; line-height: 1.2; color: var(--ink);
    background: ${SCREW} left 6px center / 12px 12px no-repeat,
      ${SCREW} right 6px center / 12px 12px no-repeat, var(--calm), var(--chips) 40px 90px / 256px, var(--cream);
    box-shadow: inset 0 1px 0 rgba(255,246,228,0.7), inset 0 -2px 2px rgba(60,30,14,0.4),
      0 2px 6px rgba(28,18,12,0.5); }
  .rb-head > div { display: flex; gap: 8px; pointer-events: auto; }
  .rb-pill { display: inline-flex; align-items: center; justify-content: center; gap: 8px; flex: none;
    min-height: 40px; padding: 8px 12px; border-radius: 8px; border: 1px solid #150e09;
    background: linear-gradient(#54443a, #35291f); color: #F5ECDC; font: inherit; font-size: 15px;
    line-height: 1.2; cursor: pointer; text-decoration: none; text-shadow: 0 -1px 0 rgba(21,14,9,0.8);
    box-shadow: inset 0 1px 0 rgba(255,232,196,0.28), inset 0 -2px 3px rgba(21,14,9,0.5),
      0 2px 0 #150e09, 0 4px 6px rgba(21,14,9,0.4); }
  .rb-pill:active, .rb-pill[aria-pressed='true'], .rb-pill[aria-selected='true'] {
    transform: translateY(2px); box-shadow: inset 0 2px 5px rgba(60,30,14,0.6), 0 0 0 #150e09; }
  .rb-pill[aria-pressed='true'], .rb-pill[aria-selected='true'] { color: var(--ink); font-weight: 700;
    background: var(--calm), var(--chips) 90px 20px / 256px, var(--cream); text-shadow: 0 1px 0 rgba(255,246,228,0.5); }
  .rb-walk { position: absolute; left: 16px; bottom: 16px; }
  .rb-panel { position: absolute; right: 16px; top: calc(16px + env(safe-area-inset-top)); bottom: 16px;
    width: 384px; padding: 20px; display: flex; border-radius: 16px;
    background: ${SCREWS(5)}, var(--chips), linear-gradient(105deg, rgba(255,236,204,0.2), transparent 40%,
      rgba(28,18,12,0.3)), var(--paint);
    box-shadow: inset 0 1px 1px rgba(255,240,214,0.6), inset 0 -3px 4px rgba(28,18,12,0.55),
      0 8px 24px rgba(28,18,12,0.55); }
  .rb-well { flex: 1; min-width: 0; display: flex; flex-direction: column; border-radius: 8px;
    background: radial-gradient(120% 60% at 50% 0, #33271f, #1e1510);
    box-shadow: inset 0 3px 8px rgba(12,7,4,0.9), 0 1px 0 rgba(255,240,214,0.4); }
  .rb-tabs { display: flex; flex-wrap: wrap; gap: 8px; padding: 12px; border-bottom: 2px solid #130c08;
    box-shadow: 0 1px 0 rgba(255,232,196,0.14); }
  .rb-tab { flex: 1 0 auto; }
  .rb-rows { flex: 1; min-height: 0; overflow-y: auto; padding: 16px 12px; display: grid; gap: 24px;
    align-content: start; }
  .rb-row { display: grid; gap: 12px; min-width: 0; }
  .rb-row h2 { margin: 0; font-size: 15px; font-weight: 700; line-height: 1.2; color: #dcc7a0; }
  .rb-choices { display: flex; flex-wrap: wrap; gap: 8px; }
  .rb-pot { position: relative; width: 40px; height: 40px; flex: none; border-radius: 50%; padding: 0;
    border: 1px solid #150e09; cursor: pointer;
    background: radial-gradient(circle at 34% 26%, rgba(255,246,228,0.55), transparent 26%), var(--pot);
    box-shadow: inset 0 0 0 3px #a9743f, inset 0 0 0 4px #3a2314, inset 0 4px 7px 3px rgba(21,14,9,0.45),
      0 2px 4px rgba(21,14,9,0.6); }
  .rb-pot[aria-pressed='true'] { outline: 3px solid #F5ECDC; outline-offset: 2px; }
  .rb-mix { position: relative; }
  .rb-mix input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; }
  .rb-dot { width: 14px; height: 14px; border-radius: 50%; border: 1px solid #150e09;
    box-shadow: inset 0 1px 1px rgba(255,246,228,0.5); }
  .rb-note { margin: 0; padding: 0 12px; font-size: 14px; line-height: 1.5; }
  .rb-say { position: absolute; left: 0; right: 0; top: 44%; margin: 0; padding: 0 24px;
    text-align: center; font-size: 16px; pointer-events: none; }
  @media (max-width: 760px) {
    .rb-head { left: 12px; right: 12px; top: calc(12px + env(safe-area-inset-top)); }
    .rb-head, .rb-head > div { gap: 4px; }
    .rb-head .rb-pill { padding: 8px; font-size: 14px; }
    .rb-head h1 { padding: 0 8px; font-size: 14px; background: var(--calm), var(--chips) 40px 90px / 256px, var(--cream); }
    .rb-panel { left: 0; right: 0; top: auto; bottom: 0; width: auto; height: 40%; min-height: 248px;
      padding: 20px 8px 0; border-radius: 16px 16px 0 0; }
    .rb-well { border-radius: 8px 8px 0 0; }
    .rb-walk { left: 12px; bottom: calc(max(40%, 248px) + 12px); }
    .rb-tabs { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; padding: 8px 12px 12px; }
    .rb-tabs::-webkit-scrollbar, .rb-choices::-webkit-scrollbar { display: none; }
    .rb-rows { gap: 12px; padding: 12px 0 calc(16px + env(safe-area-inset-bottom)); }
    .rb-row { gap: 4px; }
    .rb-row h2 { padding: 0 12px; }
    .rb-choices { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; padding: 4px 12px 8px; }
  }
  @media (max-width: 380px) { .rb-head h1, .rb-head .rb-pill { font-size: 13px; } }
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
  const [walking, setWalking] = useState(false);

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

  const tabRef = useRef<Tab>('start');
  /** The camera goes to what this tab is about. */
  const look = useCallback(() => {
    const focus = TABS.find((t) => t.id === tabRef.current)?.focus ?? 'whole';
    // A cape is seen whole.
    const cape = focus === 'back' && isCape(buildRef.current.back);
    sceneRef.current?.setFocus(cape ? 'behind' : focus);
  }, []);

  const change = useCallback(
    (next: Partial<RobotBuild>) => {
      const b = { ...buildRef.current, ...next };
      buildRef.current = b;
      setBuild(b);
      setKept(saveBuild(storage(), b));
      sceneRef.current?.setRobot(b);
      look();
    },
    [look],
  );

  const open = (id: Tab) => {
    setTab(id);
    tabRef.current = id;
    look();
  };

  // One finger turns the robot, and looks at it from above or below; two pinch to come closer.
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
    const [dx, dy, dt] = [e.clientX - f.x, e.clientY - f.y, (e.timeStamp - f.at) / 1000];
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY, at: e.timeStamp });
    if (fingers.current.size > 1) {
      if (before > 0) sceneRef.current?.zoomBy(apart() / before);
    } else sceneRef.current?.drag(dx, dy, dt);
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
            style={{ '--pot': p.hex } as CSSProperties}
            onClick={() => change({ [key]: p.hex })}
          />
        ))}
        <label className="rb-pill rb-mix">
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
    <div className="rb" style={{ '--paint': build.main } as CSSProperties}>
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
          const way = {
            ArrowLeft: [-0.2, 0],
            ArrowRight: [0.2, 0],
            ArrowUp: [0, 0.12],
            ArrowDown: [0, -0.12],
          }[e.key];
          if (!way) return;
          e.preventDefault();
          sceneRef.current?.nudge(way[0], way[1]);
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
      <button
        type="button"
        className="rb-pill rb-walk"
        aria-pressed={walking}
        onClick={() => {
          setWalking(!walking);
          sceneRef.current?.setWalk(!walking);
        }}
      >
        Walk
      </button>
      {(failed || !ready) && (
        <p className="rb-say" role={failed ? 'alert' : 'status'}>
          {failed
            ? 'The builder could not open. It needs WebGL, which this browser may have turned off.'
            : 'Landing on Mars…'}
        </p>
      )}
      <aside ref={panelRef} className="rb-panel" aria-label="Choose the parts">
        <div className="rb-well">
          <div className="rb-tabs" role="tablist" aria-label="Parts">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                id={`rb-tab-${t.id}`}
                aria-selected={tab === t.id}
                aria-controls="rb-rows"
                className="rb-pill rb-tab"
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
                  <p role="status" className="rb-note">
                    This browser does not keep your robot. It is gone when you leave the page.
                  </p>
                )}
              </>
            )}
            {tab === 'head' && (
              <>
                {pills('Head', 'head', HEADS)}
                {pills('Eyes', 'eyes', EYES)}
                {pills('Size', 'size', SIZES)}
                {takesMouth(build) && pills('Mouth and chin', 'mouth', MOUTHS)}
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
            {tab === 'back' && (
              <>
                {pills('On his back', 'back', BACKS)}
                {isCape(build.back) && pills('Cape colour', 'capeDye', DYES)}
              </>
            )}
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
        </div>
      </aside>
    </div>
  );
}
