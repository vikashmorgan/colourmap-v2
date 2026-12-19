'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  type BrainItem,
  type Cluster,
  clustersOf,
  KIND_LABELS,
  nextSteps,
  type Placed,
  placeClusters,
  RING_LABELS,
  RING_LINES,
  RING_RADIUS,
  RINGS,
  type Ring,
} from '@/lib/brain';

/*
 * THE BRAIN PAGE (2026-12-19) — the mandala on the left, the order on the
 * right ("left visual, right organised": both brains).
 *
 * The mandala is the G tree's star dust, laid out as four rings from the
 * centre: Me, Us, City, World. Each cluster is a ball of stars on its ring.
 * Open a cluster and the stars leave their rings and gather into a circle
 * round it, the way the G menu's tree opens into the wheel; close it and they
 * flow back. Everything moves slowly.
 *
 * Above both, one line: the next steps, in order.
 */

const GOLD: [number, number, number] = [196, 160, 96];
const CREAM = '#F5ECDC';
const OCHRE = '#C4A060';
const INK_BG = '#0b0806';
const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
const STARS = 1600;
/** The next-steps line shows the first few; the rest wait behind one tap. */
const SHOWN_STEPS = 3;
/** Very slow: the outer ring takes about seven minutes to turn once. */
const TURN: Record<Ring, number> = { me: 0.0011, us: -0.0007, city: 0.0005, world: -0.00025 };

type Star = {
  ring: Ring;
  /** Angle on its ring, and how far off the ring line it sits. */
  a: number;
  off: number;
  /** Set when the star belongs to a cluster's ball of stars. */
  cluster: number | null;
  x: number;
  y: number;
  size: number;
  twinkle: number;
};

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

function makeStars(placed: Placed[]): Star[] {
  const stars: Star[] = [];
  const perCluster = placed.length ? Math.min(60, Math.floor((STARS * 0.35) / placed.length)) : 0;
  placed.forEach((p, i) => {
    for (let k = 0; k < perCluster; k++) {
      stars.push({
        ring: p.cluster.ring,
        a: Math.random() * Math.PI * 2,
        off: Math.sqrt(Math.random()) * 0.035,
        cluster: i,
        x: 0,
        y: 0,
        size: 0.6 + Math.random() * 1.1,
        twinkle: Math.random() * Math.PI * 2,
      });
    }
  });
  while (stars.length < STARS) {
    const r = Math.random();
    const ring: Ring = r < 0.18 ? 'me' : r < 0.42 ? 'us' : r < 0.7 ? 'city' : 'world';
    stars.push({
      ring,
      a: Math.random() * Math.PI * 2,
      off: (Math.random() - 0.5) * (ring === 'me' ? 0.3 : 0.05),
      cluster: null,
      x: 0,
      y: 0,
      size: 0.4 + Math.random() * 0.9,
      twinkle: Math.random() * Math.PI * 2,
    });
  }
  return stars;
}

function Mandala({
  placed,
  open,
  onOpen,
}: {
  placed: Placed[];
  open: number | null;
  onOpen: (i: number | null) => void;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const openRef = useRef(open);
  const [size, setSize] = useState(0);
  /** The cluster names follow their balls of stars, moved from the draw loop, not by React. */
  const labels = useRef<(HTMLButtonElement | null)[]>([]);

  openRef.current = open;

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const measure = () => setSize(Math.min(el.clientWidth, el.clientHeight));
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);

  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext?.('2d');
    if (!c || !ctx || size === 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = size * dpr;
    c.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const stars = makeStars(placed);
    const half = size / 2;
    const R = half * 0.94;
    let t = 0;
    let gather = 0;
    let target = -1;
    let raf = 0;
    let first = true;

    const home = (s: Star, time: number): [number, number] => {
      if (s.cluster !== null) {
        const p = placed[s.cluster];
        const a = p.angle + time * TURN[p.cluster.ring];
        const cx = half + Math.cos(a) * p.radius * R;
        const cy = half + Math.sin(a) * p.radius * R;
        return [cx + Math.cos(s.a + time * 0.004) * s.off * R, cy + Math.sin(s.a) * s.off * R];
      }
      const a = s.a + time * TURN[s.ring];
      const r = (s.ring === 'me' ? RING_RADIUS.me * 0.55 : RING_RADIUS[s.ring]) + s.off;
      return [half + Math.cos(a) * r * R, half + Math.sin(a) * r * R];
    };

    const draw = () => {
      t += still ? 0 : 1;
      const o = openRef.current;
      if (o !== null) target = o;
      gather += ((o === null ? 0 : 1) - gather) * (still ? 1 : 0.035);

      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = first ? INK_BG : 'rgba(11, 8, 6, 0.28)';
      ctx.fillRect(0, 0, size, size);
      first = false;
      // The mandala's frame: a hair line on each ring and ticks round the rim, very faint.
      ctx.strokeStyle = 'rgba(196, 160, 96, 0.07)';
      ctx.lineWidth = 1;
      for (const ring of RINGS) {
        if (ring === 'me') continue;
        ctx.beginPath();
        ctx.arc(half, half, RING_RADIUS[ring] * R, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (let k = 0; k < 48; k++) {
        const a = (k / 48) * Math.PI * 2 + t * TURN.world;
        const r0 = R * (k % 4 === 0 ? 0.95 : 0.97);
        ctx.beginPath();
        ctx.moveTo(half + Math.cos(a) * r0, half + Math.sin(a) * r0);
        ctx.lineTo(half + Math.cos(a) * R, half + Math.sin(a) * R);
        ctx.stroke();
      }
      ctx.globalCompositeOperation = 'lighter';

      const g = ease(Math.min(1, Math.max(0, gather)));
      let gx = half;
      let gy = half;
      if (target >= 0 && placed[target]) {
        const p = placed[target];
        const a = p.angle + t * TURN[p.cluster.ring];
        gx = half + Math.cos(a) * p.radius * R;
        gy = half + Math.sin(a) * p.radius * R;
      }
      const circle = R * 0.3;

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const [hx, hy] = home(s, t);
        let x = hx;
        let y = hy;
        if (g > 0.001 && s.cluster !== target) {
          // The opening: every star takes a place on one circle round the open cluster.
          const ca = (i / stars.length) * Math.PI * 2 + t * 0.0015;
          const cr = circle * (1 + Math.sin(s.twinkle) * 0.04);
          const tx = gx + Math.cos(ca) * cr;
          const ty = gy + Math.sin(ca) * cr;
          x = hx + (tx - hx) * g;
          y = hy + (ty - hy) * g;
        }
        s.x = x;
        s.y = y;
        const tw = 0.55 + 0.45 * Math.sin(s.twinkle + t * 0.02);
        const lit = s.cluster !== null && (o === null || s.cluster === o) ? 1 : 0.55;
        ctx.fillStyle = `rgba(${GOLD[0]}, ${GOLD[1]}, ${GOLD[2]}, ${0.22 + 0.5 * tw * lit})`;
        ctx.fillRect(x, y, s.size, s.size);
      }

      // The core: a small warm light, breathing very slowly.
      const breath = 0.85 + 0.15 * Math.sin(t * 0.008);
      const core = ctx.createRadialGradient(half, half, 0, half, half, R * 0.09);
      core.addColorStop(0, `rgba(245, 236, 220, ${0.5 * breath * (1 - g)})`);
      core.addColorStop(1, 'rgba(196, 160, 96, 0)');
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(half, half, R * 0.09, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalCompositeOperation = 'source-over';

      placed.forEach((p, i) => {
        const el = labels.current[i];
        if (!el) return;
        const a = p.angle + t * TURN[p.cluster.ring];
        el.style.left = `${half + Math.cos(a) * p.radius * R}px`;
        el.style.top = `${half + Math.sin(a) * p.radius * R}px`;
      });

      if (!still) raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [placed, size]);

  const half = size / 2;
  const R = half * 0.94;

  return (
    <div ref={wrap} className="brain-mandala">
      <canvas
        ref={canvas}
        style={{ width: size, height: size }}
        role="img"
        aria-label="The brain as a mandala of stars: Me, Us, City and World"
      />
      {size > 0 &&
        RINGS.map((ring) => (
          <span
            key={ring}
            className="brain-ring-name"
            style={{ left: half, top: half - RING_RADIUS[ring] * R - (ring === 'me' ? 0 : 14) }}
          >
            {RING_LABELS[ring]}
          </span>
        ))}
      {size > 0 &&
        placed.map((p, i) => {
          const dim = open !== null && open !== i;
          return (
            <button
              key={`${p.cluster.ring}|${p.cluster.name}`}
              ref={(el) => {
                labels.current[i] = el;
              }}
              type="button"
              className="brain-cluster"
              data-open={open === i}
              style={{
                left: half + Math.cos(p.angle) * p.radius * R,
                top: half + Math.sin(p.angle) * p.radius * R,
                opacity: dim ? 0.35 : 1,
              }}
              onClick={() => onOpen(open === i ? null : i)}
            >
              {p.cluster.name}
            </button>
          );
        })}
    </div>
  );
}

function Card({ item, onTick }: { item: BrainItem; onTick: (item: BrainItem) => void }) {
  return (
    <li className="brain-card" data-done={item.done}>
      <div className="brain-card-kind">{KIND_LABELS[item.kind]}</div>
      <div className="brain-card-title">{item.title}</div>
      {item.body && <p className="brain-card-body">{item.body}</p>}
      <div className="brain-card-foot">
        {item.url && (
          <a href={item.url} target="_blank" rel="noreferrer">
            Open
          </a>
        )}
        {item.kind === 'step' && (
          <button type="button" onClick={() => onTick(item)}>
            {item.done ? 'Not done yet' : 'Done'}
          </button>
        )}
      </div>
    </li>
  );
}

function Importer({ onDone }: { onDone: () => void }) {
  const [state, setState] = useState<'idle' | 'busy' | string>('idle');

  async function bring(file: File) {
    setState('busy');
    try {
      const res = await fetch('/api/brain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: await file.text(),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setState(json.error ?? 'That file could not be read');
        return;
      }
      setState('idle');
      onDone();
    } catch {
      setState('That file could not be read');
    }
  }

  return (
    <div className="brain-import">
      <p className="brain-hero">Your brain is empty.</p>
      <p className="brain-line">Bring in a brain file to see everything in one place.</p>
      <label className="brain-pill">
        {state === 'busy' ? 'Bringing it in' : 'Bring in a brain file'}
        <input
          type="file"
          accept="application/json,.json"
          disabled={state === 'busy'}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void bring(f);
          }}
        />
      </label>
      {state !== 'idle' && state !== 'busy' && (
        <p className="brain-error" role="alert">
          {state}
        </p>
      )}
    </div>
  );
}

export function BrainMandala() {
  const [items, setItems] = useState<BrainItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const [allSteps, setAllSteps] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/brain');
      if (!res.ok) throw new Error(String(res.status));
      setItems((await res.json()) as BrainItem[]);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const clusters = useMemo(() => clustersOf(items ?? []), [items]);
  const placed = useMemo(() => placeClusters(clusters), [clusters]);
  const steps = useMemo(() => nextSteps(items ?? []), [items]);
  const openCluster: Cluster | null = open !== null ? (placed[open]?.cluster ?? null) : null;

  async function tick(item: BrainItem) {
    const done = !item.done;
    setItems((all) => all?.map((i) => (i.id === item.id ? { ...i, done } : i)) ?? all);
    const res = await fetch(`/api/brain/${item.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ done }),
    }).catch(() => null);
    if (!res?.ok) {
      setItems((all) => all?.map((i) => (i.id === item.id ? { ...i, done: !done } : i)) ?? all);
    }
  }

  const side = useRef<HTMLElement>(null);
  const openByName = (c: Cluster) => {
    setOpen(placed.findIndex((p) => p.cluster === c));
    side.current?.scrollIntoView?.({ block: 'start', behavior: 'smooth' });
  };

  return (
    <main className="brain-page">
      <style>{CSS}</style>

      <header className="brain-top">
        <h1 className="brain-title">Brain</h1>
        <p className="brain-sub">From fragments to unity</p>
        {steps.length > 0 && (
          <ol className="brain-steps" aria-label="Next steps">
            {(allSteps ? steps : steps.slice(0, SHOWN_STEPS)).map((s, i) => (
              <li key={s.id} data-now={i === 0}>
                <span className="brain-step-n">{i === 0 ? 'Now' : i + 1}</span>
                <span>{s.title}</span>
              </li>
            ))}
            {steps.length > SHOWN_STEPS && (
              <li className="brain-steps-more">
                <button type="button" onClick={() => setAllSteps((v) => !v)}>
                  {allSteps ? 'Fewer' : `${steps.length - SHOWN_STEPS} more`}
                </button>
              </li>
            )}
          </ol>
        )}
      </header>

      {failed && (
        <p className="brain-error" role="alert">
          The brain could not be loaded.{' '}
          <button type="button" onClick={() => void load()}>
            Try again
          </button>
        </p>
      )}

      {items === null && !failed && <p className="brain-line">Gathering</p>}

      {items !== null && items.length === 0 && <Importer onDone={() => void load()} />}

      {items !== null && items.length > 0 && (
        <div className="brain-body">
          <Mandala placed={placed} open={open} onOpen={setOpen} />

          <section ref={side} className="brain-side">
            {openCluster ? (
              <>
                <button type="button" className="brain-back" onClick={() => setOpen(null)}>
                  All rings
                </button>
                <div className="brain-ring-label">{RING_LABELS[openCluster.ring]}</div>
                <h2 className="brain-hero">{openCluster.name}</h2>
                <ul className="brain-cards">
                  {openCluster.items.map((item) => (
                    <Card key={item.id} item={item} onTick={tick} />
                  ))}
                </ul>
              </>
            ) : (
              <ul className="brain-rings">
                {RINGS.map((ring) => {
                  const on = clusters.filter((c) => c.ring === ring);
                  return (
                    <li key={ring} className="brain-ring-box">
                      <div className="brain-ring-label">{RING_LABELS[ring]}</div>
                      <p className="brain-line">{RING_LINES[ring]}</p>
                      {on.length > 0 ? (
                        <div className="brain-pills">
                          {on.map((c) => (
                            <button
                              key={c.name}
                              type="button"
                              className="brain-pill"
                              onClick={() => openByName(c)}
                            >
                              {c.name}
                              <span className="brain-count">{c.items.length}</span>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <p className="brain-line brain-quiet">Nothing here yet</p>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      )}
    </main>
  );
}

const CSS = `
.brain-page { min-height: 100vh; background: ${INK_BG}; color: ${CREAM}; padding: 64px 24px 48px;
  font-family: var(--font-heading), Georgia, serif; }
.brain-top { max-width: 1200px; margin: 0 auto 24px; text-align: center; }
.brain-title { font-size: 48px; line-height: 1.2; font-weight: 400; letter-spacing: .02em; margin: 0;
  color: #f7ead0; text-shadow: 0 0 18px rgba(233, 194, 124, .55), 0 0 42px rgba(196, 160, 96, .3); }
.brain-sub { font-family: ${MONO}; font-size: 12px; letter-spacing: .3em; text-transform: uppercase;
  color: ${OCHRE}; margin: 8px 0 24px; }
.brain-steps { list-style: none; display: flex; flex-wrap: wrap; justify-content: center; gap: 8px;
  padding: 0; margin: 0; }
.brain-steps li { display: inline-flex; align-items: center; gap: 8px; padding: 8px 16px;
  border: 1px solid rgba(196,160,96,.4); border-radius: 999px; font-size: 16px; }
.brain-step-n { font-family: ${MONO}; font-size: 13px; color: ${OCHRE}; letter-spacing: .15em; text-transform: uppercase; }
.brain-steps li[data-now="true"] { border-color: rgba(233,194,124,.8); box-shadow: 0 0 18px rgba(196,160,96,.25); }
.brain-steps li.brain-steps-more { border: 0; padding: 8px; }
.brain-steps-more button { background: none; border: 0; color: ${OCHRE}; font-family: ${MONO}; font-size: 13px;
  letter-spacing: .2em; text-transform: uppercase; cursor: pointer; }
.brain-body { max-width: 1200px; margin: 0 auto; display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
  gap: 32px; align-items: start; }
@media (max-width: 860px) {
  .brain-page { padding: 48px 16px 32px; }
  .brain-body { grid-template-columns: 1fr; }
  .brain-mandala { position: relative; top: 0; }
  /* Too small for names on a phone: the stars stay, the list below does the naming. */
  .brain-cluster, .brain-ring-name { display: none; }
}
.brain-mandala { position: sticky; top: 24px; width: 100%; aspect-ratio: 1 / 1; display: flex; align-items: center;
  justify-content: center; }
.brain-mandala canvas { display: block; border-radius: 50%; }
.brain-ring-name { position: absolute; transform: translate(-50%, -50%); font-family: ${MONO}; font-size: 12px;
  letter-spacing: .3em; text-transform: uppercase; color: rgba(196,160,96,.75); pointer-events: none; }
.brain-cluster { position: absolute; transform: translate(-50%, 24px); background: rgba(11,8,6,.55);
  border: 1px solid transparent; border-radius: 999px; padding: 4px 12px; color: #f7ead0; font: inherit;
  font-size: 15px; cursor: pointer; white-space: nowrap; transition: opacity .8s ease, border-color .4s ease;
  text-shadow: 0 0 10px rgba(233,194,124,.6); }
.brain-cluster:hover, .brain-cluster:focus-visible, .brain-cluster[data-open="true"] {
  border-color: rgba(196,160,96,.6); outline: none; }
.brain-side { min-width: 0; scroll-margin-top: 96px; }
.brain-rings, .brain-cards { list-style: none; padding: 0; margin: 0; display: grid; gap: 16px; }
.brain-ring-box, .brain-card { border: 1px solid rgba(196,160,96,.3); border-radius: 16px; padding: 16px 24px;
  background: transparent; }
.brain-ring-label { font-family: ${MONO}; font-size: 13px; letter-spacing: .3em; text-transform: uppercase;
  color: ${OCHRE}; }
.brain-line { color: rgba(245,236,220,.75); font-size: 16px; line-height: 1.5; margin: 8px 0 0; }
.brain-quiet { font-style: italic; color: rgba(245,236,220,.5); }
.brain-pills { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.brain-pill { position: relative; display: inline-flex; align-items: center; gap: 8px; padding: 8px 16px;
  border: 1px solid rgba(196,160,96,.5); border-radius: 999px; background: transparent; color: #f7ead0;
  font: inherit; font-size: 16px; cursor: pointer; }
.brain-pill:hover, .brain-pill:focus-within, .brain-pill:focus-visible { background: rgba(196,160,96,.12); outline: none; }
.brain-pill input { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
.brain-count { font-family: ${MONO}; font-size: 12px; color: ${OCHRE}; }
.brain-hero { font-size: 32px; line-height: 1.2; margin: 8px 0 16px; font-weight: 400; color: #f7ead0;
  text-shadow: 0 0 16px rgba(233,194,124,.5), 0 0 36px rgba(196,160,96,.25); }
.brain-back { background: none; border: 0; color: ${OCHRE}; font-family: ${MONO}; font-size: 13px;
  letter-spacing: .2em; text-transform: uppercase; cursor: pointer; padding: 0 0 16px; }
.brain-card[data-done="true"] { opacity: .5; }
.brain-card-kind { font-family: ${MONO}; font-size: 12px; letter-spacing: .25em; text-transform: uppercase;
  color: ${OCHRE}; }
.brain-card-title { font-size: 20px; line-height: 1.3; margin-top: 4px; }
.brain-card-body { color: rgba(245,236,220,.8); font-size: 16px; line-height: 1.5; margin: 8px 0 0;
  max-width: 65ch; white-space: pre-line; }
.brain-card-foot { display: flex; gap: 16px; margin-top: 8px; }
.brain-card-foot a, .brain-card-foot button { background: none; border: 0; padding: 0; color: ${OCHRE};
  font-family: ${MONO}; font-size: 13px; letter-spacing: .2em; text-transform: uppercase; cursor: pointer;
  text-decoration: none; }
.brain-import { max-width: 560px; margin: 64px auto; text-align: center; display: grid; justify-items: center; gap: 8px; }
.brain-error { color: #e8b48a; text-align: center; }
.brain-error button { background: none; border: 0; color: ${OCHRE}; text-decoration: underline; cursor: pointer; font: inherit; }
`;
