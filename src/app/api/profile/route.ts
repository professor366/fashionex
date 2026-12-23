import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser, getUserById } from "@/lib/auth";
import { getDb } from "@/lib/db";

const updateProfileSchema = z.object({
  username: z.string().trim().min(2).max(40).optional(),
  favoriteStyles: z.array(z.string()).max(10).optional(),
  preferences: z
    .object({
      presentation: z.string().max(60).optional(),
      ageRange: z.string().max(40).optional(),
      bodyProportions: z.string().max(100).optional(),
      favoriteColors: z.array(z.string()).max(12).optional(),
      budget: z.string().max(40).optional(),
      location: z.string().max(80).optional(),
      culturalNotes: z.string().max(240).optional(),
    })
    .optional(),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  return NextResponse.json({ user });
}

export async function PATCH(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const body = await req.json();
  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid profile fields." }, { status: 400 });
  }

  const db = getDb();
  const nextUsername = parsed.data.username ?? user.username;
  const nextStyles = parsed.data.favoriteStyles ?? user.favoriteStyles;
  const nextPrefs = { ...user.preferences, ...(parsed.data.preferences || {}) };

  db.prepare(
    `UPDATE users SET username = ?, favorite_styles_json = ?, preferences_json = ? WHERE id = ?`
  ).run(nextUsername, JSON.stringify(nextStyles), JSON.stringify(nextPrefs), user.id);

  return NextResponse.json({ user: getUserById(user.id) });
}
