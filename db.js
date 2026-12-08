import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const db = new Database(process.env.DB_PATH || path.join(__dirname, 'data.db'));
db.pragma('journal_mode = WAL');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL, email TEXT UNIQUE NOT NULL, pass_hash TEXT NOT NULL,
  salt TEXT NOT NULL, headline TEXT DEFAULT '', city TEXT DEFAULT '',
  years REAL DEFAULT 0, links TEXT DEFAULT '{}', goal TEXT DEFAULT '',
  cv_text TEXT DEFAULT '', cv_score INTEGER DEFAULT 0, cv_quality TEXT DEFAULT '{}',
  cv_parsed TEXT DEFAULT '{}', created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS skills (
  user_id INTEGER NOT NULL, skill_id TEXT NOT NULL, level INTEGER DEFAULT 0,
  source TEXT DEFAULT 'manual', updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, skill_id)
);
CREATE TABLE IF NOT EXISTS jobs (
  id TEXT PRIMARY KEY, title TEXT, company TEXT, city TEXT, mode TEXT, type TEXT,
  level TEXT, salary TEXT, min_years REAL DEFAULT 1, posted TEXT, requirements TEXT, tags TEXT, logo TEXT, color TEXT, kind TEXT
);
CREATE TABLE IF NOT EXISTS applications (
  id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, job_id TEXT,
  status TEXT DEFAULT 'review', created_at TEXT DEFAULT CURRENT_TIMESTAMP, note TEXT DEFAULT ''
);
CREATE TABLE IF NOT EXISTS tests (
  id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, skill_id TEXT,
  score INTEGER, taken_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS plans (
  user_id INTEGER PRIMARY KEY, job_id TEXT, plan TEXT, updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
`)
