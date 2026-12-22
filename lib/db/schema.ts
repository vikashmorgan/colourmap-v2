import {
  boolean,
  date,
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export type CheckInFacingEntry = {
  label: string;
  answers: string[];
};

export type CheckInFacing = Record<string, CheckInFacingEntry>;

export type CheckInPulses = Partial<Record<'body' | 'attitude' | 'structure', number>>;

export type CheckInFeelingCompass = Partial<
  Record<'attitude' | 'emotions' | 'presence' | 'body', number>
>;

export const checkIns = pgTable('check_ins', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull(),
  sliderValue: integer('slider_value').notNull(),
  note: text('note'),
  tags: text('tags').array(),
  missionId: uuid('mission_id'),
  emotionName: text('emotion_name'),
  emotionColor: text('emotion_color'),
  facing: jsonb('facing').$type<CheckInFacing | null>(),
  pulses: jsonb('pulses').$type<CheckInPulses | null>(),
  challenge: text('challenge'),
  flow: text('flow'),
  feelingCompass: jsonb('feeling_compass').$type<CheckInFeelingCompass | null>(),
  feelingStage: integer('feeling_stage'),
  feelingSupport: jsonb('feeling_support').$type<string[] | null>(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

/*
 * A mission is a thing you intend to do, written from wherever you are.
 *
 * The four columns added below are what let the tree show STATE rather than
 * only structure. Today the figure counts routes, which is true and static;
 * with these it can say what is moving, what has stalled and what is close.
 *
 * `branch` is the one that needs defending. `lib/branches.ts` holds the rule
 * that A BRANCH IS COMPUTED, NEVER STORED — nothing is filed anywhere, and
 * which branch a thing appears under is a pure function over what it is.
 *
 * A mission is the exception, and it is not a contradiction. A route has a
 * path the function can read; a sentence you typed on a phone has nothing to
 * compute from. Guessing "Corriger Sanitas" into Admin from its text would be
 * a classifier pretending to be a rule. So the person says, once, and the
 * column holds the answer — which is storage of a STATEMENT, not filing of an
 * item. Leave it null and the mission simply belongs to no branch, which is
 * also true of plenty of things.
 */
export const missions = pgTable('missions', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull(),
  title: text('title').notNull(),
  description: text('description'),
  blocking: text('blocking'),
  nextStep: text('next_step'),
  completed: boolean('completed').default(false).notNull(),
  /** 'art' | 'admin' | 'energy', or null for a mission that belongs to none. */
  branch: text('branch'),
  /** A date, not a timestamp: "the 30th" is the fact, not 09:00 on the 30th. */
  dueOn: date('due_on'),
  /**
   * When something real last happened to this mission.
   *
   * The whole honesty of "actively growing" rests on this column. It is set by
   * a recorded event — an edit, a status write-back from the terminal — and
   * never by opening the app or looking at the mission. Movement has to be a
   * fact or the tree is decoration.
   */
  movedAt: timestamp('moved_at', { withTimezone: true }),
  /** Free text from whatever did the work, so the app can show why it moved. */
  movedNote: text('moved_note'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

/**
 * What the scheduled reader wrote back.
 *
 * Deliberately NOT the notebook. `docs/specs/integrated-system.md` is explicit
 * that the notebook's entire value is that nobody has edited it, so anything
 * generated lands in its own table and the app shows it as generated.
 *
 * One row per run. Short, replaceable, and safe to delete — none of this is a
 * record of what the person thought.
 */
export const digests = pgTable('digests', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull(),
  /** 'weekly' today. Room for others without a migration. */
  kind: text('kind').notNull().default('weekly'),
  /** The rendered text, exactly as the terminal would have printed it. */
  body: text('body').notNull(),
  /** Where it ran, so a surprising digest can be traced. */
  source: text('source').notNull().default('github-actions'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const backlog = pgTable('backlog', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull(),
  title: text('title').notNull(),
  notes: text('notes'),
  done: boolean('done').default(false).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const lifeScans = pgTable('life_scans', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull(),
  door: text('door').notNull(),
  sliders: jsonb('sliders').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const scanReflections = pgTable('scan_reflections', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull(),
  scanGroup: uuid('scan_group').notNull(),
  question: text('question').notNull(),
  answer: text('answer').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const cockpitSections = pgTable('cockpit_sections', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull(),
  name: text('name').notNull(),
  position: integer('position').default(0).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const sectionTrackers = pgTable('section_trackers', {
  id: uuid('id').defaultRandom().primaryKey(),
  sectionId: uuid('section_id').notNull(),
  label: text('label').notNull(),
  type: text('type').notNull(),
  position: integer('position').default(0).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const lifeScanAnswers = pgTable('life_scan_answers', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull(),
  key: text('key').notNull(),
  value: text('value').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const notebookEntries = pgTable('notebook_entries', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull(),
  category: text('category').notNull(),
  title: text('title').notNull(),
  content: text('content'),
  tags: text('tags').array(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

// ─── Daily objectives (today + push for tomorrow) ───
export const dailyObjectives = pgTable('daily_objectives', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull(),
  text: text('text').notNull(),
  done: boolean('done').notNull().default(false),
  list: text('list').notNull().default('today'), // 'today' | 'tomorrow'
  notes: text('notes'),
  position: integer('position').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

// ─── Agenda blocks ───
export const agendaBlocks = pgTable('agenda_blocks', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull(),
  text: text('text').notNull(),
  date: date('date').notNull(),
  startHour: integer('start_hour').notNull(),
  duration: integer('duration_minutes').notNull().default(60), // in minutes
  color: text('color').notNull().default('#C4A060'),
  kind: text('kind').notNull().default('mission'), // 'mission' | 'emotion'
  tagName: text('tag_name'),
  tagColor: text('tag_color'),
  tagCategoryId: text('tag_category_id'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

// ─── Life categories ───
export const lifeCategories = pgTable('life_categories', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull(),
  name: text('name').notNull(),
  color: text('color').notNull().default('#C4A060'),
  compass: text('compass'), // 'caring' | 'doing' | 'sharing' | null
  state: text('state'), // 'flowing' | 'stuck' | null
  position: integer('position').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

// ─── Outings / social life ───
export const outings = pgTable('outings', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull(),
  text: text('text').notNull(),
  date: date('date').notNull(),
  color: text('color').notNull().default('#6B7F4E'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const dailyTrackerEntries = pgTable('daily_tracker_entries', {
  id: uuid('id').defaultRandom().primaryKey(),
  trackerId: uuid('tracker_id').notNull(),
  userId: uuid('user_id').notNull(),
  date: date('date').notNull(),
  value: integer('value').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

// ─── Circles — shared spaces ───
export const circles = pgTable('circles', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  code: text('code').notNull(),
  color: text('color').notNull().default('#D4805A'),
  createdBy: uuid('created_by').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const circleMembers = pgTable('circle_members', {
  id: uuid('id').defaultRandom().primaryKey(),
  circleId: uuid('circle_id').notNull(),
  userId: uuid('user_id').notNull(),
  name: text('name').notNull(),
  color: text('color').notNull().default('#D4805A'),
  pulse: text('pulse'),
  pulseColor: text('pulse_color'),
  sharePulse: boolean('share_pulse').default(false).notNull(),
  joinedAt: timestamp('joined_at', { withTimezone: true }).defaultNow().notNull(),
});

export const circleMissions = pgTable('circle_missions', {
  id: uuid('id').defaultRandom().primaryKey(),
  circleId: uuid('circle_id').notNull(),
  text: text('text').notNull(),
  claimedBy: uuid('claimed_by'),
  done: boolean('done').default(false).notNull(),
  dueDate: date('due_date'),
  createdBy: uuid('created_by').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const circleNotes = pgTable('circle_notes', {
  id: uuid('id').defaultRandom().primaryKey(),
  circleId: uuid('circle_id').notNull(),
  authorId: uuid('author_id').notNull(),
  authorName: text('author_name').notNull(),
  text: text('text').notNull(),
  sessionId: uuid('session_id'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const circleSessions = pgTable('circle_sessions', {
  id: uuid('id').defaultRandom().primaryKey(),
  circleId: uuid('circle_id').notNull(),
  startedBy: uuid('started_by').notNull(),
  startedAt: timestamp('started_at', { withTimezone: true }).defaultNow().notNull(),
  endedAt: timestamp('ended_at', { withTimezone: true }),
  summary: text('summary'),
});

export const circleDecisions = pgTable('circle_decisions', {
  id: uuid('id').defaultRandom().primaryKey(),
  circleId: uuid('circle_id').notNull(),
  title: text('title').notNull(),
  description: text('description'),
  status: text('status').notNull().default('proposed'),
  decision: text('decision'),
  decidedAt: timestamp('decided_at', { withTimezone: true }),
  createdBy: uuid('created_by').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const circleDecisionVotes = pgTable('circle_decision_votes', {
  id: uuid('id').defaultRandom().primaryKey(),
  decisionId: uuid('decision_id').notNull(),
  memberId: uuid('member_id').notNull(),
  memberName: text('member_name').notNull(),
  value: text('value').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

// ─── Designer observations — feedback log captured via the
// triple-tap dev overlay. Each entry is one block of feedback
// + the part of the app it's about (Day, Music, Circles, etc.).
export const designerObservations = pgTable('designer_observations', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull(),
  area: text('area'),
  text: text('text').notNull(),
  done: boolean('done').default(false).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

// ─── Sparks ───────────────────────────────────────────────────────────────────

export type SparkCategory = 'fun' | 'creative' | 'professional' | 'growth';
export type SparkTimeWindow = 'this_week' | 'this_month' | 'no_rush';
export type SparkStatus = 'active' | 'fulfilled' | 'expired';
export type ResonanceType = 'resonate' | 'join_request';
export type ResonanceStatus = 'pending' | 'accepted' | 'ignored';

export const sparks = pgTable('sparks', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull(),
  circleId: uuid('circle_id'),
  text: varchar('text', { length: 200 }).notNull(),
  category: text('category').notNull().default('fun'),
  timeWindow: text('time_window').notNull().default('this_week'),
  isOpen: boolean('is_open').notNull().default(false),
  lat: doublePrecision('lat'),
  lng: doublePrecision('lng'),
  zoneLabel: text('zone_label'),
  status: text('status').notNull().default('active'),
  expiresAt: timestamp('expires_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const sparkResonances = pgTable('spark_resonances', {
  id: uuid('id').defaultRandom().primaryKey(),
  sparkId: uuid('spark_id').notNull(),
  userId: uuid('user_id').notNull(),
  type: text('type').notNull().default('resonate'),
  status: text('status').notNull().default('pending'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

// ─── Music recordings ────────────────────────────────────────────────────────

export const recordings = pgTable('recordings', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull(),
  title: text('title').notNull(),
  storagePath: text('storage_path').notNull(),
  publicUrl: text('public_url').notNull(),
  durationSecs: integer('duration_secs'),
  songId: uuid('song_id'),
  category: text('category').notNull().default('solo'),
  notes: text('notes'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

// ─── Chill Machine (public) ──────────────────────────────────────────────────
// Spec: docs/specs/chill-machine-public.md. Migration: 0029_chill_machine.sql.

export const chillFeedback = pgTable('chill_feedback', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id'), // null → guest
  name: text('name'),
  message: text('message').notNull(),
  palette: text('palette'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const chillMixes = pgTable('chill_mixes', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull(),
  title: text('title').notNull(),
  settings: jsonb('settings').$type<Record<string, unknown>>().notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export type ChillCue = { at: number; label: string };

export const chillRecordings = pgTable('chill_recordings', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull(),
  title: text('title').notNull(),
  storagePath: text('storage_path').notNull(),
  mimeType: text('mime_type').notNull(),
  durationSecs: integer('duration_secs'),
  palette: text('palette'),
  cues: jsonb('cues').$type<ChillCue[]>(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

// ─── Chat ────────────────────────────────────────────────────────────────────

export type ChatEntityType = 'circle' | 'spark';

export const conversations = pgTable('conversations', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name'), // null → 1:1 DM
  entityType: text('entity_type').$type<ChatEntityType>(), // 'circle' | 'spark' | null
  entityId: uuid('entity_id'), // FK to circle/spark when entityType is set
  createdBy: uuid('created_by').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const conversationMembers = pgTable('conversation_members', {
  conversationId: uuid('conversation_id').notNull(),
  userId: uuid('user_id').notNull(),
  joinedAt: timestamp('joined_at', { withTimezone: true }).defaultNow().notNull(),
});

export const channels = pgTable('channels', {
  id: uuid('id').defaultRandom().primaryKey(),
  conversationId: uuid('conversation_id').notNull(),
  name: text('name').notNull(),
  position: integer('position').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const messages = pgTable('messages', {
  id: uuid('id').defaultRandom().primaryKey(),
  channelId: uuid('channel_id').notNull(),
  userId: uuid('user_id').notNull(),
  text: text('text').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

// ── Day-sync tables ───────────────────────────────────────────────────────────
// Append-only event log for all time-series tracking (axis readings, notes,
// ritual completions, behavior logs). New event kinds = new `type` string;
// no schema change required.
export const dayEvents = pgTable('day_events', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull(),
  date: date('date').notNull(),
  type: text('type').notNull(),
  payload: jsonb('payload').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

// Key-value store for config blobs and preferences that aren't time-series:
// ritual/behavior definitions, card lists, UI settings, etc.
export const userPrefs = pgTable('user_prefs', {
  userId: uuid('user_id').notNull(),
  key: text('key').notNull(),
  value: jsonb('value').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

/*
 * VOICE NOTES — THE AUDIO IS THE RECORD, THE TRANSCRIPT IS A DERIVATIVE.
 *
 * The previous design transcribed in the browser with the Web Speech API and
 * stored only the text. That made capture able to fail: a bad transcription,
 * an unsupported browser, a dropped connection, and the thought was simply
 * gone. On iOS the microphone did not render at all, which is where this app
 * is actually used.
 *
 * So the row is created the moment audio lands in storage, before anybody has
 * tried to understand it. `transcript` is nullable on purpose — a note with no
 * transcript is a real, complete, replayable note that has not been read yet.
 * Transcription can fail, be retried, or be replaced with a better model, and
 * none of that can lose what was said.
 */
export const voiceNotes = pgTable('voice_notes', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull(),
  /** Path inside the Supabase storage bucket. The note itself. */
  storagePath: text('storage_path').notNull(),
  durationSecs: integer('duration_secs'),
  /** 'captured' | 'transcribing' | 'transcribed' | 'failed' */
  status: text('status').notNull().default('captured'),
  transcript: text('transcript'),
  /** What the model heard it in. Not asserted up front — it is detected. */
  lang: text('lang'),
  /** Which branch of the tree this belongs to, once something has read it. */
  branch: text('branch'),
  /** Why transcription failed, kept so a retry is an informed decision. */
  error: text('error'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  transcribedAt: timestamp('transcribed_at', { withTimezone: true }),
});

/*
 * THE PROMPT QUEUE — what to build, kept apart from what to do.
 *
 * `missions` is Victor's own list. This is the list of things to build. They
 * are the same shape and different work, and holding both in one table made
 * the mission list two-thirds noise to the person reading it.
 *
 * The real argument for a second table rather than a flag is the lifecycle: a
 * mission is done when a person did it, a prompt is done when code shipped,
 * and a prompt carries the pull request that answered it.
 *
 * Notes from the same panel go to `notebookEntries`, not here. One notebook,
 * two doors into it.
 */
export const prompts = pgTable('prompts', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull(),
  body: text('body').notNull(),
  /** 'queued' | 'taken' | 'done' | 'parked' */
  status: text('status').notNull().default('queued'),
  /** Where the answer landed. Null until something ships. */
  prUrl: text('pr_url'),
  note: text('note'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  doneAt: timestamp('done_at', { withTimezone: true }),
});

/*
 * CODING MARKS — the study page at /coding.
 *
 * One row per box the user has done something with: a mark ("got" =
 * understood, "mid" = confused, "late" = no time yet), a note (a question or a
 * comment), or both. A row with neither is deleted rather than kept empty. `item_key` is
 * the page's own key for a box, e.g. "s3|while", so marks survive the page
 * being redeployed.
 *
 * (user_id, item_key) is unique in the migration; that is what lets a box be
 * saved with one upsert.
 */
export const codingMarks = pgTable('coding_marks', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull(),
  itemKey: text('item_key').notNull(),
  /** 'got' | 'mid' | 'late', or null when the box only has a question */
  mark: text('mark'),
  /** The user's own words about this box */
  note: text('note'),
  /** 'question' | 'comment': what kind of note it is. Null when there is no note. */
  noteKind: text('note_kind'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

/*
 * CODING NOTES — any number of questions and comments per box of /coding.
 * `answer` holds a reply written from the terminal; it sits beside the note
 * and never replaces the user's own words. `read_at` is when the user marked
 * that answer read.
 */
export const codingNotes = pgTable('coding_notes', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull(),
  itemKey: text('item_key').notNull(),
  /** 'question' | 'comment' */
  kind: text('kind').notNull(),
  body: text('body').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  answer: text('answer'),
  answeredAt: timestamp('answered_at', { withTimezone: true }),
  readAt: timestamp('read_at', { withTimezone: true }),
});

/*
 * HEALTH LOG — the /health page's day by day: a tick (`am|lift-sky` = '1'), a
 * pain number (`pain|knee` = '0'..'10') or the day's note (`feel`). One value
 * per user, day and key (unique in migration 0027).
 */
export const healthLog = pgTable('health_log', {
  userId: uuid('user_id').notNull(),
  day: date('day').notNull(),
  itemKey: text('item_key').notNull(),
  value: text('value').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

/*
 * HEALTH NOTES — questions, comments and things to research on an exercise, a
 * section or the whole routine. Same shape as coding_notes: `answer` is written
 * from the terminal beside the note, `read_at` is when it was read.
 */
export const healthNotes = pgTable('health_notes', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull(),
  itemKey: text('item_key').notNull(),
  /** 'question' | 'comment' | 'research' */
  kind: text('kind').notNull(),
  body: text('body').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  answer: text('answer'),
  answeredAt: timestamp('answered_at', { withTimezone: true }),
  readAt: timestamp('read_at', { withTimezone: true }),
});

/*
 * HEALTH PREFS — standing choices on /health that are not about a day: the
 * order of a section's exercises (`order|knee`) and the ones set aside
 * (`aside|step-down`). One value per user and key.
 */
export const healthPrefs = pgTable('health_prefs', {
  userId: uuid('user_id').notNull(),
  itemKey: text('item_key').notNull(),
  value: text('value').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

/*
 * THE BRAIN (2026-12-19) — one place for everything, on one path from
 * fragments to unity: rings me / us / city / world, clusters inside a ring,
 * cards inside a cluster. See lib/brain.ts and docs/specs/brain.md.
 */
export const brainItems = pgTable('brain_items', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull(),
  /** 'me' | 'us' | 'city' | 'world' */
  ring: text('ring').notNull(),
  cluster: text('cluster').notNull(),
  /** 'idea' | 'decision' | 'step' | 'link' | 'note' */
  kind: text('kind').notNull().default('note'),
  title: text('title').notNull(),
  body: text('body'),
  url: text('url'),
  /** Order on the next-steps line. Steps only. */
  position: integer('position'),
  done: boolean('done').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});
