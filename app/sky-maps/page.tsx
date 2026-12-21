import type { Metadata, Viewport } from 'next';
import { Fraunces, Shrikhand } from 'next/font/google';

import styles from './sky-maps.module.css';

/** The public Sky Maps website (docs/specs/sky-maps-site.md): no login, no app around it. */

const title = Shrikhand({ subsets: ['latin'], weight: '400', variable: '--sm-title' });
const body = Fraunces({ subsets: ['latin'], weight: ['300', '400'], variable: '--sm-body' });

export const metadata: Metadata = {
  title: 'Sky Maps',
  description:
    'Find the people and places that make you feel most alive. One small gathering a week, in Milan.',
};

export const viewport: Viewport = { themeColor: '#120b08' };

const STEPS = [
  ['Tap', 'What you seek', 'What you are up for, when you are free, how big a group, your budget.'],
  ['Match', 'Your people', 'Sky Maps finds people nearby who chose the same thing.'],
  ['Monday', 'One proposal', 'A theme, a place, a time. Cook and share dinner, Thursday 8 pm.'],
  ["I'm in", 'It happens', 'When four people say I’m in, it is on. Groups stay small.'],
] as const;

const STATES = ['Hard', 'Working well', 'Working on'] as const;

const LIFE = [
  ['Emotions', '#9d8ad6'],
  ['Health', '#e8956a'],
  ['Social', '#d88aa6'],
  ['Family', '#d9825a'],
  ['Work', '#8ea6c4'],
  ['Purpose', '#8fb28a'],
] as const;

/** A sample feeling card, the core of the app (sample words, nobody's own). */
function FeelingCard() {
  return (
    <figure className={styles.card} aria-label="A sample feeling card">
      <p className={styles.cardTag}>
        <span className={styles.dot} style={{ background: '#d88aa6' }} />
        Feelings · Social
      </p>
      <blockquote className={styles.quote}>
        “I’d love to cook with new people this week.”
      </blockquote>
      <p className={styles.cardFrom}>From your notes · Monday</p>
      <span className={styles.desireButton}>Make it a desire</span>
      <p className={styles.cardLabel}>Right now it is</p>
      <ul className={styles.pills}>
        {STATES.map((state) => (
          <li key={state} className={state === 'Working on' ? styles.on : undefined}>
            {state}
          </li>
        ))}
      </ul>
      <p className={styles.cardLabel}>Part of your life</p>
      <ul className={styles.pills}>
        {LIFE.map(([part, colour]) => (
          <li key={part} className={part === 'Social' ? styles.on : undefined}>
            <span className={styles.dot} style={{ background: colour }} />
            {part}
          </li>
        ))}
      </ul>
    </figure>
  );
}

const AREA = [
  'San Cristoforo',
  'Naviglio Grande',
  'Porta Genova',
  'Darsena',
  'Ticinese',
  'Bocconi',
] as const;

function Star() {
  return (
    <svg className={styles.star} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 0c.7 6.6 4.4 10.6 12 12-7.6 1.4-11.3 5.4-12 12-.7-6.6-4.4-10.6-12-12C7.6 10.6 11.3 6.6 12 0z" />
    </svg>
  );
}

export default function SkyMapsPage() {
  return (
    <div className={`${styles.site} ${title.variable} ${body.variable}`}>
      <div className={styles.embers} aria-hidden="true">
        {Array.from({ length: 14 }, (_, i) => (
          <span key={i} />
        ))}
      </div>

      <main className={styles.main}>
        <header className={styles.hero}>
          <h1 className={styles.brand}>
            <Star />
            <span>Sky Maps</span>
          </h1>
          <p className={styles.lead}>Find the people and places that make you feel most alive.</p>
          <p className={styles.sub}>
            Tell Sky Maps what you are up for. It finds people nearby who want the same, and
            proposes one small gathering a week. Starting in Milan.
          </p>
          <a className={styles.cta} href="#join">
            Join the Android test
          </a>
        </header>

        <section className={styles.section} aria-labelledby="problem">
          <h2 id="problem">Lonely in a city full of people.</h2>
          <p>
            We get exactly the music and films we want. The people we meet are still left to chance.
            So we stay stuck in the same places, with the same faces, while the people who want what
            we want live a few streets away.
          </p>
        </section>

        <section className={styles.section} aria-labelledby="idea">
          <h2 id="idea">From what we feel to what we do together.</h2>
          <p>
            People say what they feel and desire. Sky Maps shows where shared desires heat up, so
            people meet and act together.
          </p>
          <p className={styles.flow}>
            <span className={styles.gold}>Feelings</span>
            <span className={styles.arrow}>→</span>
            <span className={styles.blue}>Desires</span>
            <span className={styles.arrow}>→</span>
            <span className={styles.lava}>Action</span>
          </p>
          <div className={styles.phones}>
            <figure className={styles.phone}>
              <img
                src="/sky-maps/desires.webp"
                alt="Desires: the themes people share, and the plans filling up"
                width={780}
                height={1688}
                loading="lazy"
              />
            </figure>
            <figure className={styles.phone}>
              <img
                src="/sky-maps/map.webp"
                alt="The map of Milan, glowing where shared desires heat up"
                width={780}
                height={1688}
                loading="lazy"
              />
            </figure>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="cards">
          <h2 id="cards">Every feeling becomes a card.</h2>
          <p>
            Say it or write it. Sky Maps turns it into a card: how it is going, and which part of
            your life it touches. One tap makes it a desire, ready to meet the same desire in other
            people.
          </p>
          <FeelingCard />
        </section>

        <section className={styles.section} aria-labelledby="how">
          <h2 id="how">Four steps, one gathering a week.</h2>
          <ol className={styles.steps}>
            {STEPS.map(([step, name, text]) => (
              <li key={step}>
                <span className={styles.stepName}>{step}</span>
                <strong>{name}</strong>
                <span>{text}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className={styles.section} aria-labelledby="private">
          <h2 id="private">Your words stay yours.</h2>
          <p>
            What you write is private. Only the themes you choose to share can meet other people,
            and only when both sides shared the same one. No ads, nothing sold.
          </p>
        </section>

        <section className={styles.section} aria-labelledby="milan">
          <h2 id="milan">First, Milan.</h2>
          <p>From San Cristoforo to Bocconi, a small set of hand-picked places, not only bars.</p>
          <ul className={styles.area}>
            {AREA.map((place) => (
              <li key={place}>{place}</li>
            ))}
          </ul>
        </section>

        <section className={styles.section} aria-labelledby="bigger">
          <h2 id="bigger">Chance, turned into synchronicity.</h2>
          <p>
            Sky Maps is the city&apos;s collective intelligence. Once desires are mapped, acting on
            them together becomes easy.
          </p>
        </section>

        <section id="join" className={`${styles.section} ${styles.join}`} aria-labelledby="test">
          <h2 id="test">Join the first test.</h2>
          <p>
            The Android test opens on <strong>7 January 2027</strong>, for a small group in Milan.
            Sign-up opens on this page soon.
          </p>
        </section>
      </main>

      <footer className={styles.footer}>Sky Maps · Milan</footer>
    </div>
  );
}
