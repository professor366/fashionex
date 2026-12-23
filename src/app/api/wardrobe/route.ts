import crypto from "crypto";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { PLAN_LIMITS } from "@/lib/constants";
import { getDb, saveProtectedMedia } from "@/lib/db";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const db = getDb();
  const rows = db
    .prepare(
      `SELECT id, name, category, color, season, notes, media_id, created_at
       FROM wardrobe_items WHERE user_id = ? ORDER BY created_at DESC`
    )
    .all(user.id) as Array<{
      id: string;
      name: string;
      category: string;
      color: string;
      season: string;
      notes: string | null;
      media_id: string | null;
      created_at: string;
    }>;

  const items = rows.map((r) => ({
    id: r.id,
    name: r.name,
    category: r.category,
    color: r.color,
    season: r.season,
    notes: r.notes,
    imageUrl: r.media_id ? `/api/media/${r.media_id}` : null,
    mediaId: r.media_id,
    createdAt: r.created_at,
  }));

  return NextResponse.json({ items });
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const db = getDb();
  const currentCount = (
    db.prepare(`SELECT COUNT(*) as cnt FROM wardrobe_items WHERE user_id = ?`).get(user.id) as { cnt: number }
  ).cnt;
  const maxItems = PLAN_LIMITS[user.plan].maxWardrobeItems;

  if (currentCount >= maxItems) {
    return NextResponse.json(
      {
        error: `Wardrobe limit reached (${maxItems} pieces on ${PLAN_LIMITS[user.plan].name}). Upgrade to Premium for up to 250 pieces.`,
        code: "PLAN_LIMIT_REACHED",
      },
      { status: 429 }
    );
  }

  try {
    const form = await req.formData();
    const name = String(form.get("name") || "").trim().slice(0, 80);
    const category = String(form.get("category") || "Shirts").trim().slice(0, 50);
    const color = String(form.get("color") || "Black").trim().slice(0, 40);
    const season = String(form.get("season") || "All-Season").trim().slice(0, 40);
    const notes = String(form.get("notes") || "").trim().slice(0, 200);
    const file = form.get("file");

    if (!name) {
      return NextResponse.json({ error: "Give your garment a short name." }, { status: 400 });
    }

    let mediaId: string | null = null;
    if (file instanceof File && file.size > 0) {
      const buffer = Buffer.from(await file.arrayBuffer());
      const saved = saveProtectedMedia({
        userId: user.id,
        buffer,
        originalName: file.name,
        purpose: "wardrobe",
      });
      mediaId = saved.id;
    }

    const id = crypto.randomUUID();
    db.prepare(
      `INSERT INTO wardrobe_items (id, user_id, name, category, color, season, notes, media_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(id, user.id, name, category, color, season, notes || null, mediaId);

    return NextResponse.json(
      {
        item: {
          id,
          name,
          category,
          color,
          season,
          notes: notes || null,
          mediaId,
          imageUrl: mediaId ? `/api/media/${mediaId}` : null,
          createdAt: new Date().toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not add wardrobe item." },
      { status: 400 }
    );
  }
}
