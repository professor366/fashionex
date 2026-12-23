import Database from "better-sqlite3";
import crypto from "crypto";
import fs from "fs";
import path from "path";

const DATA_DIR = process.env.FASHIONEX_DATA_DIR
  ? path.resolve(process.env.FASHIONEX_DATA_DIR)
  : path.join(process.cwd(), "data");

export const UPLOADS_DIR = path.join(DATA_DIR, "uploads");
const DB_PATH = path.join(DATA_DIR, "fashionex.db");

function ensureDirectories() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

declare global {
  var __fashionexDb: Database.Database | undefined;
}

export function getDb(): Database.Database {
  if (global.__fashionexDb) {
    return global.__fashionexDb;
  }

  ensureDirectories();
  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      avatar_media_id TEXT,
      plan TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'premium')),
      preferences_json TEXT NOT NULL DEFAULT '{}',
      favorite_styles_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS media_files (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      stored_name TEXT NOT NULL UNIQUE,
      mime_type TEXT NOT NULL,
      original_name TEXT,
      size_bytes INTEGER NOT NULL,
      purpose TEXT NOT NULL DEFAULT 'general',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS outfit_ratings (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      media_id TEXT NOT NULL,
      overall_score REAL NOT NULL,
      confidence_level TEXT NOT NULL DEFAULT 'medium',
      occasion TEXT,
      provider TEXT NOT NULL,
      model TEXT NOT NULL,
      analysis_json TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (media_id) REFERENCES media_files(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS wardrobe_items (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      color TEXT NOT NULL,
      season TEXT NOT NULL DEFAULT 'All-Season',
      notes TEXT,
      media_id TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (media_id) REFERENCES media_files(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS saved_outfits (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      source TEXT NOT NULL DEFAULT 'stylist',
      occasion TEXT,
      style_personality TEXT,
      items_json TEXT NOT NULL DEFAULT '[]',
      media_id TEXT,
      rationale TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (media_id) REFERENCES media_files(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS ai_usage_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      action TEXT NOT NULL,
      provider TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_ratings_user_date ON outfit_ratings(user_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_wardrobe_user ON wardrobe_items(user_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_saved_user ON saved_outfits(user_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_usage_user_action ON ai_usage_logs(user_id, action, created_at DESC);
  `);

  global.__fashionexDb = db;
  return db;
}

export function getDataDir(): string {
  ensureDirectories();
  return DATA_DIR;
}

export function detectImageMime(buffer: Buffer): { mime: string; ext: string } | null {
  if (buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: "image/jpeg", ext: "jpg" };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return { mime: "image/png", ext: "png" };
  }
  // WEBP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { mime: "image/webp", ext: "webp" };
  }
  return null;
}

export const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8 MB

export function saveProtectedMedia(params: {
  userId: string;
  buffer: Buffer;
  originalName?: string;
  purpose: "outfit_rating" | "wardrobe" | "avatar" | "generated_outfit";
}): { id: string; mimeType: string; storedName: string } {
  ensureDirectories();
  if (params.buffer.length === 0 || params.buffer.length > MAX_IMAGE_BYTES) {
    throw new Error("Image must be between 1 byte and 8 MB.");
  }
  const detected = detectImageMime(params.buffer);
  if (!detected) {
    throw new Error("Unsupported image format. Please upload JPEG, PNG, or WebP.");
  }

  const id = crypto.randomUUID();
  const storedName = `${id}.${detected.ext}`;
  const fullPath = path.join(UPLOADS_DIR, storedName);

  // Guard against path traversal
  if (!fullPath.startsWith(UPLOADS_DIR + path.sep)) {
    throw new Error("Invalid media destination.");
  }

  fs.writeFileSync(fullPath, params.buffer);

  const db = getDb();
  db.prepare(
    `INSERT INTO media_files (id, user_id, stored_name, mime_type, original_name, size_bytes, purpose)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    params.userId,
    storedName,
    detected.mime,
    params.originalName ? path.basename(params.originalName).slice(0, 120) : null,
    params.buffer.length,
    params.purpose
  );

  return { id, mimeType: detected.mime, storedName };
}

export function getProtectedMediaPath(storedName: string): string {
  const safeName = path.basename(storedName);
  return path.join(UPLOADS_DIR, safeName);
}

export function deleteProtectedMedia(userId: string, mediaId: string) {
  const db = getDb();
  const row = db
    .prepare(`SELECT stored_name FROM media_files WHERE id = ? AND user_id = ?`)
    .get(mediaId, userId) as { stored_name: string } | undefined;
  if (!row) return;
  const fullPath = getProtectedMediaPath(row.stored_name);
  if (fs.existsSync(fullPath)) {
    fs.unlinkSync(fullPath);
  }
  db.prepare(`DELETE FROM media_files WHERE id = ? AND user_id = ?`).run(mediaId, userId);
}

export function countUsageToday(userId: string, action: string): number {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT COUNT(*) as cnt FROM ai_usage_logs
       WHERE user_id = ? AND action = ? AND date(created_at) = date('now')`
    )
    .get(userId, action) as { cnt: number };
  return row?.cnt ?? 0;
}

export function logAiUsage(userId: string, action: string, provider?: string) {
  const db = getDb();
  db.prepare(
    `INSERT INTO ai_usage_logs (id, user_id, action, provider) VALUES (?, ?, ?, ?)`
  ).run(crypto.randomUUID(), userId, action, provider ?? null);
}
