import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

const saveOutfitSchema = z.object({
  title: z.string().trim().min(1).max(120),
  source: z.enum(["stylist", "generator", "wardrobe", "rating"]).default("stylist"),
  occasion: z.string().max(80).optional(),
  stylePersonality: z.string().max(60).optional(),
  items: z.array(z.string().max(200)).max(20).default([]),
  mediaId: z.string().uuid().optional().nullable(),
  rationale: z.string().max(1200).optional(),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const db = getDb();
  const rows = db
    .prepare(
      `SELECT id, title, source, occasion, style_personality, items_json, media_id, rationale, created_at
       FROM saved_outfits WHERE user_id = ? ORDER BY created_at DESC LIMIT 100`
    )
    .all(user.id) as Array<{
      id: string;
      title: string;
      source: string;
      occasion: string | null;
      style_personality: string | null;
      items_json: string;
      media_id: string | null;
      rationale: string | null;
      created_at: string;
    }>;

  const outfits = rows.map((r) => ({
    id: r.id,
    title: r.title,
    source: r.source,
    occasion: r.occasion,
    stylePersonality: r.style_personality,
    items: (() => {
      try {
        return JSON.parse(r.items_json);
      } catch {
        return [];
      }
    })(),
    imageUrl: r.media_id ? `/api/media/${r.media_id}` : null,
    rationale: r.rationale,
    createdAt: r.created_at,
  }));

  return NextResponse.json({ outfits });
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const body = await req.json();
  const parsed = saveOutfitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid outfit payload." }, { status: 400 });
  }

  const db = getDb();
  let verifiedMediaId: string | null = null;
  if (parsed.data.mediaId) {
    const owned = db
      .prepare(`SELECT id FROM media_files WHERE id = ? AND user_id = ?`)
      .get(parsed.data.mediaId, user.id) as { id: string } | undefined;
    if (owned) verifiedMediaId = owned.id;
  }

  const id = crypto.randomUUID();
  db.prepare(
    `INSERT INTO saved_outfits (id, user_id, title, source, occasion, style_personality, items_json, media_id, rationale)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    user.id,
    parsed.data.title,
    parsed.data.source,
    parsed.data.occasion || null,
    parsed.data.stylePersonality || null,
    JSON.stringify(parsed.data.items),
    verifiedMediaId,
    parsed.data.rationale || null
  );

  return NextResponse.json({ id }, { status: 201 });
}
