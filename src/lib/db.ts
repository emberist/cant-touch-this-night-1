import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import Database from "better-sqlite3";

const DEFAULT_DB_PATH = resolve(process.cwd(), "data/minipanel.db");

/** Singleton map keyed by resolved absolute path. */
const instances = new Map<string, Database.Database>();

/** Initialize the schema — tables and indexes — on a fresh connection. */
function initSchema(db: Database.Database): void {
  db.pragma("journal_mode = WAL");

  db.exec(`
    CREATE TABLE IF NOT EXISTS events (
      id         TEXT PRIMARY KEY,
      event_name TEXT NOT NULL,
      device_id  TEXT,
      user_id    TEXT,
      properties TEXT NOT NULL,
      timestamp  TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_events_event_name ON events (event_name);
    CREATE INDEX IF NOT EXISTS idx_events_device_id  ON events (device_id);
    CREATE INDEX IF NOT EXISTS idx_events_user_id    ON events (user_id);
    CREATE INDEX IF NOT EXISTS idx_events_timestamp  ON events (timestamp);

    CREATE TABLE IF NOT EXISTS identity_mappings (
      device_id  TEXT PRIMARY KEY,
      user_id    TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_identity_mappings_user_id ON identity_mappings (user_id);

    CREATE TABLE IF NOT EXISTS saved_queries (
      id         TEXT PRIMARY KEY,
      name       TEXT NOT NULL,
      type       TEXT NOT NULL,
      config     TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_saved_queries_type ON saved_queries (type);
  `);
}

/**
 * Returns a singleton better-sqlite3 Database for the given path.
 * Creates the directory and initialises the schema on first call.
 *
 * @param dbPath Absolute or relative path to the SQLite file.
 *               Defaults to `data/minipanel.db` in the project root.
 */
export function getDb(dbPath: string = DEFAULT_DB_PATH): Database.Database {
  const absPath = resolve(dbPath);

  const existing = instances.get(absPath);
  if (existing) return existing;

  mkdirSync(dirname(absPath), { recursive: true });

  const db = new Database(absPath);
  initSchema(db);
  instances.set(absPath, db);
  return db;
}

/**
 * Deletes all rows from the `events` and `identity_mappings` tables in a
 * single transaction. Used by the seed generator to reset state before
 * re-populating the database.
 */
export function clearAllData(db: Database.Database = getDb()): void {
  const doDelete = db.transaction(() => {
    db.prepare("DELETE FROM events").run();
    db.prepare("DELETE FROM identity_mappings").run();
    db.prepare("DELETE FROM saved_queries").run();
  });
  doDelete();
}

/**
 * Closes the database connection for the given path and removes it from
 * the singleton registry so that a subsequent `getDb()` call opens a fresh
 * connection. Primarily useful for test teardown and graceful shutdown.
 */
export function closeDb(dbPath: string = DEFAULT_DB_PATH): void {
  const absPath = resolve(dbPath);
  const db = instances.get(absPath);
  if (db) {
    db.close();
    instances.delete(absPath);
  }
}
