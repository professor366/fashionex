import bcrypt from "bcryptjs";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { getDataDir, getDb } from "./db";

export const SESSION_COOKIE_NAME = "fashionex_session";

function getJwtSecret(): Uint8Array {
  if (process.env.AUTH_SECRET && process.env.AUTH_SECRET.length >= 16) {
    return new TextEncoder().encode(process.env.AUTH_SECRET);
  }
  // Persist a generated secret in data/ so sessions survive dev server restarts without hardcoding secrets
  const secretPath = path.join(getDataDir(), ".auth-secret");
  if (fs.existsSync(secretPath)) {
    const existing = fs.readFileSync(secretPath, "utf8").trim();
    if (existing.length >= 32) {
      return new TextEncoder().encode(existing);
    }
  }
  const generated = crypto.randomBytes(48).toString("hex");
  fs.writeFileSync(secretPath, generated, { mode: 0o600 });
  return new TextEncoder().encode(generated);
}

export interface UserPreferences {
  presentation?: string;
  ageRange?: string;
  bodyProportions?: string;
  favoriteColors?: string[];
  budget?: string;
  location?: string;
  culturalNotes?: string;
}

export interface PublicUser {
  id: string;
  username: string;
  email: string;
  avatarUrl: string | null;
  plan: "free" | "premium";
  preferences: UserPreferences;
  favoriteStyles: string[];
  createdAt: string;
}

interface DbUserRow {
  id: string;
  username: string;
  email: string;
  password_hash: string;
  avatar_media_id: string | null;
  plan: "free" | "premium";
  preferences_json: string;
  favorite_styles_json: string;
  created_at: string;
}

export function mapUser(row: DbUserRow): PublicUser {
  let preferences: UserPreferences = {};
  let favoriteStyles: string[] = [];
  try {
    preferences = JSON.parse(row.preferences_json || "{}");
  } catch {
    preferences = {};
  }
  try {
    favoriteStyles = JSON.parse(row.favorite_styles_json || "[]");
  } catch {
    favoriteStyles = [];
  }
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    avatarUrl: row.avatar_media_id ? `/api/media/${row.avatar_media_id}` : null,
    plan: row.plan,
    preferences,
    favoriteStyles,
    createdAt: row.created_at,
  };
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function signSessionToken(userId: string): Promise<string> {
  return new SignJWT({ sub: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("14d")
    .sign(getJwtSecret());
}

export async function setSessionCookie(userId: string) {
  const token = await signSessionToken(userId);
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.COOKIE_SECURE !== "false",
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function getSessionUser(): Promise<PublicUser | null> {
  try {
    const store = await cookies();
    const token = store.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;

    const { payload } = await jwtVerify(token, getJwtSecret());
    const userId = payload.sub;
    if (!userId || typeof userId !== "string") return null;

    const db = getDb();
    const row = db
      .prepare(`SELECT * FROM users WHERE id = ?`)
      .get(userId) as DbUserRow | undefined;

    if (!row) return null;
    return mapUser(row);
  } catch {
    return null;
  }
}

export function getUserById(userId: string): PublicUser | null {
  const db = getDb();
  const row = db.prepare(`SELECT * FROM users WHERE id = ?`).get(userId) as DbUserRow | undefined;
  return row ? mapUser(row) : null;
}
