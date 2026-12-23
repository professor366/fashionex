import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { hashPassword, mapUser, setSessionCookie } from "@/lib/auth";

const registerSchema = z.object({
  username: z.string().trim().min(2, "Username must be at least 2 characters").max(40),
  email: z.string().trim().email("Enter a valid email address").max(120),
  password: z.string().min(8, "Password must be at least 8 characters").max(100),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid registration details." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const db = getDb();
    const existing = db.prepare(`SELECT id FROM users WHERE email = ?`).get(email);
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const id = crypto.randomUUID();
    const passwordHash = await hashPassword(parsed.data.password);

    db.prepare(
      `INSERT INTO users (id, username, email, password_hash, plan, preferences_json, favorite_styles_json)
       VALUES (?, ?, ?, ?, 'free', '{}', '["minimalist"]')`
    ).run(id, parsed.data.username, email, passwordHash);

    await setSessionCookie(id);

    const row = db.prepare(`SELECT * FROM users WHERE id = ?`).get(id) as Parameters<typeof mapUser>[0];
    return NextResponse.json({ user: mapUser(row) }, { status: 201 });
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "Unable to create account right now." }, { status: 500 });
  }
}
