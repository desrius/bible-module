CREATE TABLE enrollments (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  plan_id TEXT NOT NULL,
  start_date TEXT NOT NULL,
  timezone TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('active', 'paused', 'archived', 'completed')),
  schedule_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE UNIQUE INDEX one_active_plan ON enrollments(user_id) WHERE status = 'active';
CREATE INDEX enrollments_user ON enrollments(user_id, created_at);

CREATE TABLE reading_completions (
  enrollment_id TEXT NOT NULL REFERENCES enrollments(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  day INTEGER NOT NULL,
  passage TEXT NOT NULL,
  completed_at TEXT NOT NULL,
  PRIMARY KEY(enrollment_id, day, passage)
);
CREATE INDEX reading_completions_user ON reading_completions(user_id);

CREATE TABLE annotations (
  user_id TEXT NOT NULL,
  passage TEXT NOT NULL,
  bookmarked INTEGER NOT NULL DEFAULT 0 CHECK(bookmarked IN (0, 1)),
  note TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL,
  PRIMARY KEY(user_id, passage)
);

CREATE TABLE memory_cards (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  passage TEXT NOT NULL,
  translation_id TEXT NOT NULL,
  state_json TEXT NOT NULL,
  due_at TEXT NOT NULL,
  suspended INTEGER NOT NULL DEFAULT 0 CHECK(suspended IN (0, 1)),
  version INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  UNIQUE(user_id, passage)
);
CREATE INDEX memory_due ON memory_cards(user_id, suspended, due_at);

CREATE TABLE memory_reviews (
  id TEXT PRIMARY KEY,
  card_id TEXT NOT NULL REFERENCES memory_cards(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  reviewed_at TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 4),
  response_mode TEXT NOT NULL,
  state_before TEXT NOT NULL,
  state_after TEXT NOT NULL,
  review_log TEXT NOT NULL,
  scheduler_version TEXT NOT NULL
);
CREATE INDEX memory_reviews_user ON memory_reviews(user_id, reviewed_at);
