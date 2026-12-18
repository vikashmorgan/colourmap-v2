/**
 * The Delta Heroes (docs/specs/drive-arena.md, Delta Heroes): Vikash's friends as fighters
 * (asked 2026-12-18: "We're gonna use my friends as characters", "can be player or enemy", "each
 * may have a funny power, saying quotes when they attack", "in French"). Each can be played as
 * you, met as a boss every fifth wave, or called in as your ally. Moves: lib/art/melee.ts (MOVES).
 * Models: components/drive/{crab,octopus,owl,human}.ts.
 */

import type { Move, Style, WeaponId } from './melee';

export type DeltaId = 'krabir' | 'vatoctopus' | 'ahmed' | 'jim' | 'tunnel' | 'profx' | 'stephane';

/** When a Delta Hero speaks. */
export type LineWhen = 'enter' | 'special' | 'hit' | 'hurt';

export interface DeltaSpec {
  id: DeltaId;
  /** Short name, for lists and buttons. */
  name: string;
  /** Full title, for the ring and the boss bar. */
  title: string;
  /** His story, in French, for the opponent menu. */
  story: string;
  /** His robot helpers and the guards he calls are golden (Ahmed). */
  goldenGuards?: boolean;
  /** Which model builds him. */
  model: 'crab' | 'octopus' | 'owl' | 'human';
  style: Style;
  weapon: WeaponId;
  /** His three special moves; the funny one is marked in `funny`. */
  moves: [Move, Move, Move];
  funny: Move;
  /**
   * His introduction on the stage of the opponents menu (asked 2026-12-18: "a little gesture,
   * Krabir raises his claws, the octopus moves his arms"): one of his moves, played as a pose.
   */
  intro: Move;
  /** What he shouts when he uses a special (French, asked 2026-12-18). */
  /**
   * What he says (asked 2026-12-18: "funny words, plays on words ... when he enters, when he takes
   * damage, when he hits"): walking in, on a special move, landing a blow, taking one.
   */
  lines: Record<LineWhen, string[]>;
  /** As a boss: health before rounds, walking speed. */
  hp: number;
  speed: number;
  radius: number;
  guard: number;
  /** Krabir's shell guards his front like a shield. */
  shield: boolean;
  /** Standing height, metres. */
  height: number;
  /** Who comes in with him as a boss (enemy keys, as in lib/art/arena.ts). */
  helpers: string[];
}

export const DELTA: DeltaSpec[] = [
  {
    id: 'krabir',
    name: 'Krabir',
    title: 'Krabir the Crab Man',
    story:
      "L'homme crabe. Le plus crabe, le plus fort de tous les crabes. Né au fond du port, il a grandi en pinçant les ancres des bateaux. Ses petits crabes le suivent partout, et le grand crabe garde ses arrières. Quand la musique monte, tout le monde danse, de force.",
    model: 'crab',
    style: 'guard',
    weapon: 'claws',
    moves: ['slam', 'scuttle', 'rave'],
    funny: 'rave',
    intro: 'rave',
    lines: {
      enter: [
        'Je suis le craaaaabe !!',
        'Serre-moi la pince !',
        'Le crabe est dans la place !',
        'Je marche de travers, mais je frappe droit !',
      ],
      special: [
        'Je suis le craaaaabe !!',
        'Tout le monde en pince pour moi !',
        'Pince-moi, je rêve !',
        'Danse, crustacé !',
      ],
      hit: ['Pincé !', 'Rentre dans ta coquille !', 'Tu vas finir en bisque !', 'Coup de pince !'],
      hurt: [
        'Aïe, ma carapace !',
        'Pas les pinces !',
        'Je ne suis pas dans mon assiette… de fruits de mer !',
        "Même pas mal, j'ai une carapace !",
      ],
    },
    hp: 520,
    // Slow (asked 2026-12-18: "make Krabir pretty slow, so it's easy to move out").
    speed: 1.8,
    radius: 0.8,
    guard: 0.6,
    shield: true,
    height: 2.4,
    // His crabs (asked 2026-12-18): three little ones and a big one.
    helpers: ['crab:small', 'crab:small', 'crab:small', 'crab:big'],
  },
  {
    id: 'vatoctopus',
    name: 'Vatoctopus',
    title: 'Vatoctopus',
    story:
      "Huit bras, trois cœurs, zéro pitié. Vatoctopus est remonté des abysses avec une seule idée : tout attraper. Il crache son encre pour t'aveugler, puis il t'enroule et te tire jusqu'à lui.",
    model: 'octopus',
    style: 'brawler',
    weapon: 'tentacles',
    moves: ['sweep', 'pull', 'spit'],
    funny: 'spit',
    intro: 'sweep',
    lines: {
      enter: ['Huit bras, zéro pitié !', "J'ai le bras long !"],
      special: ['Encre-oyable !', "Je t'ai à l'œil… et au tentacule !", 'Pieuvre de rien !'],
      hit: ['Tentacule-toi !', 'Je te tiens !', "Ça t'en bouche un coin… d'encre !"],
      hurt: ['Mon encre !', 'Des bleus sur huit bras !'],
    },
    hp: 460,
    speed: 2.8,
    radius: 0.75,
    guard: 0.35,
    shield: false,
    height: 2.5,
    helpers: ['creature:kesh', 'creature:kesh'],
  },
  {
    id: 'ahmed',
    name: 'Ahmed',
    title: 'Ahmed, the King of Hong Kong',
    goldenGuards: true,
    story:
      "Le Roi de Hong Kong. Costume parfait, chaîne en or, montre en or, lunettes noires, et pas un cheveu qui dépasse. Il ne se bat jamais seul : un claquement de doigts et ses gardes arrivent. Et quand il gagne, il fait pleuvoir l'or.",
    model: 'human',
    style: 'swarm',
    weapon: 'goldFists',
    moves: ['coins', 'uppercut', 'guards'],
    funny: 'coins',
    intro: 'guards',
    lines: {
      enter: ['Inclinez-vous devant le Roi !', 'Le Roi de Hong Kong est arrivé.'],
      special: ["Il pleut de l'or !", 'Gardes !', "Ça, c'est du carat !"],
      hit: ['Un coup en or.', 'Royal !', 'Ça brille, hein ?'],
      hurt: ['Pas le costume !', 'Attention à la montre !'],
    },
    hp: 400,
    speed: 4.2,
    radius: 0.45,
    guard: 0.45,
    shield: false,
    height: 1.95,
    helpers: ['robot:rusk', 'robot:rusk'],
  },
  {
    id: 'jim',
    name: 'Jim Bittar',
    title: 'Jim Bittar, the big owl',
    story:
      "Le grand hibou. Il voit tout dans la nuit et ne lâche jamais sa chope. Une gorgée, un lancer : la bière traverse l'arène et te colle aux roues. Un battement d'ailes, et tu es déjà par terre.",
    model: 'owl',
    style: 'brawler',
    weapon: 'talons',
    moves: ['beer', 'gust', 'swoop'],
    funny: 'beer',
    intro: 'beer',
    lines: {
      enter: ["Hou hou ! C'est moi !", 'Une petite bière ?'],
      special: ['Santé !', 'Tournée générale !', 'À la tienne !'],
      hit: ['Chouette coup !', 'Hibou-m !'],
      hurt: ["J'ai perdu une plume !", 'Ma bière !'],
    },
    hp: 480,
    speed: 3.2,
    radius: 0.75,
    guard: 0.4,
    shield: false,
    height: 2.6,
    helpers: ['creature:grenna', 'cactus:burr'],
  },
  {
    id: 'tunnel',
    name: 'Tunnel Man',
    title: 'Tunnel Man',
    story:
      "Long manteau noir, lunettes fines, des lignes vertes qui courent sur sa peau. Il ralentit le temps autour de toi comme dans la Matrice, puis il t'enferme dans sa vision tunnel. Les coups ? Il les esquive en dansant.",
    model: 'human',
    style: 'brawler',
    weapon: 'fists',
    moves: ['matrix', 'tunnel', 'bullet'],
    funny: 'bullet',
    intro: 'matrix',
    lines: {
      enter: ['Bienvenue dans le tunnel.', 'Pilule rouge ou pilule bleue ?'],
      special: ["La cuillère n'existe pas.", 'Ralentis…', 'Vision tunnel !'],
      hit: ['Bug dans ta matrice.', 'Erreur système.'],
      hurt: ['Glitch.', 'Impossible…'],
    },
    hp: 440,
    speed: 4,
    radius: 0.45,
    guard: 0.5,
    shield: false,
    height: 2.05,
    helpers: ['robot:rusk', 'cactus:thorn'],
  },
  {
    id: 'profx',
    name: 'Professeur X',
    title: 'Professeur X',
    story:
      "Grand, mince, cheveux bruns, blouse blanche impeccable. Médecin le jour, savant fou dans l'arène : ses potions t'assomment, ses fléchettes piquent, et son tonique le remet sur pied.",
    model: 'human',
    style: 'swarm',
    weapon: 'twinDaggers',
    moves: ['potion', 'darts', 'tonic'],
    funny: 'tonic',
    intro: 'potion',
    lines: {
      enter: ['Le docteur va vous recevoir.', 'Suivant !'],
      special: ['Ordre du docteur !', 'Dites aaah !', 'Une piqûre de rappel !'],
      hit: ['Ça ne fera pas mal… enfin, si.', 'Diagnostic : KO.'],
      hurt: ['Je suis médecin, pas boxeur !', 'Aïe, docteur !'],
    },
    hp: 420,
    speed: 3.8,
    radius: 0.42,
    guard: 0.4,
    shield: false,
    height: 2.1,
    helpers: ['creature:murk', 'creature:skiv'],
  },
  {
    id: 'stephane',
    name: 'Stéphane',
    title: 'Stéphane le Malicieux',
    story:
      "Stéphane le Malicieux. Sorcier en robe violette, chapeau bob violet bien plat sur la tête, et une guitare électrique à la place d'une baguette. Un accord, et l'arène s'illumine. Un solo, et tout le monde reste électrisé sur place. Malicieux, toujours.",
    model: 'human',
    style: 'brawler',
    weapon: 'fists',
    moves: ['chord', 'riff', 'solo'],
    funny: 'solo',
    intro: 'solo',
    lines: {
      enter: ['Un, deux, trois, quatre !', 'Ça va électriser !'],
      special: ['Un petit solo ?', 'Ça décoiffe !', 'Courant alternatif !'],
      hit: ['Ça te branche ?', 'Haute tension !'],
      hurt: ["J'ai cassé une corde !", 'Fausse note !'],
    },
    hp: 430,
    speed: 3.4,
    radius: 0.5,
    guard: 0.35,
    shield: false,
    height: 2,
    helpers: ['creature:skiv', 'cactus:thorn'],
  },
];

export const DELTA_IDS = DELTA.map((d) => d.id);

export function deltaById(id: string): DeltaSpec {
  return DELTA.find((d) => d.id === id) ?? DELTA[0];
}

/** A line for the moment: his lines for it in turn, by a counter. */
export function lineFor(id: DeltaId, k: number, when: LineWhen = 'special'): string {
  const lines = deltaById(id).lines[when];
  return lines[k % lines.length];
}
