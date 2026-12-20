-- SpeakUp Interview Academy — Cloudflare D1 (SQLite) Schema
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username_normalized TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL,
  pin_salt TEXT NOT NULL,
  pin_hash TEXT NOT NULL,
  level TEXT,
  goal TEXT,
  buddy_id TEXT,
  profile_complete INTEGER DEFAULT 0,
  xp INTEGER DEFAULT 0,
  streak INTEGER DEFAULT 0,
  streak_freeze INTEGER DEFAULT 0,
  last_active_date TEXT,
  weekly_goal INTEGER DEFAULT 3,
  theme TEXT DEFAULT 'light',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions_auth (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  role TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS interviews (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  category TEXT NOT NULL,
  subject TEXT,
  target_length INTEGER,
  judge_variant INTEGER DEFAULT 0,
  status TEXT DEFAULT 'in_progress',
  current_question_index INTEGER DEFAULT 0,
  turns_json TEXT DEFAULT '[]',
  camera_used INTEGER DEFAULT 0,
  camera_notes_json TEXT DEFAULT '[]',
  elapsed_sec INTEGER DEFAULT 0,
  started_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  completed_at TEXT,
  report_id TEXT
);

CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  interview_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  overall_score INTEGER NOT NULL,
  scores_json TEXT NOT NULL,
  mistakes_json TEXT DEFAULT '[]',
  filler_words_json TEXT DEFAULT '{}',
  wpm INTEGER DEFAULT 0,
  pauses INTEGER DEFAULT 0,
  avg_answer_words INTEGER DEFAULT 0,
  strengths_json TEXT DEFAULT '[]',
  weaknesses_json TEXT DEFAULT '[]',
  tips_json TEXT DEFAULT '[]',
  model_answers_json TEXT DEFAULT '[]',
  coach_summary TEXT DEFAULT '',
  next_practice_json TEXT DEFAULT '[]',
  sources_json TEXT DEFAULT '[]',
  shared_with_teacher INTEGER DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS quizzes (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  level TEXT NOT NULL,
  topic TEXT NOT NULL,
  due_date TEXT,
  audience TEXT NOT NULL,
  target_user_ids_json TEXT DEFAULT '[]',
  status TEXT DEFAULT 'draft',
  questions_json TEXT DEFAULT '[]',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS quiz_attempts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  quiz_id TEXT NOT NULL,
  quiz_title TEXT NOT NULL,
  is_daily INTEGER DEFAULT 0,
  score INTEGER NOT NULL,
  total INTEGER NOT NULL,
  percentage INTEGER NOT NULL,
  topic_results_json TEXT DEFAULT '{}',
  answers_json TEXT DEFAULT '[]',
  completed_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS custom_questions (
  id TEXT PRIMARY KEY,
  level TEXT NOT NULL,
  subject TEXT NOT NULL,
  question TEXT NOT NULL,
  follow_up TEXT DEFAULT '',
  ideal_note TEXT DEFAULT '',
  active INTEGER DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS grammar_progress (
  user_id TEXT PRIMARY KEY,
  topic_mastery_json TEXT DEFAULT '{}',
  fixed_mistake_keys_json TEXT DEFAULT '[]',
  review_queue_json TEXT DEFAULT '[]',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS badges (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  badge_key TEXT NOT NULL,
  earned_at TEXT NOT NULL,
  UNIQUE(user_id, badge_key)
);

CREATE TABLE IF NOT EXISTS notes (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  message TEXT NOT NULL,
  read INTEGER DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  data_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
