import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { AiNotConfiguredError, AiRequestError, suggestFromWardrobe } from "@/lib/ai";
import { getDb, logAiUsage } from "@/lib/db";

const schema = z.object({
  occasion: z.string().min(1).max(80).default("Daily Smart Casual"),
  season: z.string().min(1).max(40).default("All-Season"),
  stylePersonality: z.string().min(1).max(60).default("Minimalist"),
});

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const db = getDb();
  const items = db
    .prepare(
      `SELECT id, name, category, color, season, notes FROM wardrobe_items WHERE user_id = ?`
    )
    .all(user.id) as Array<{
      id: string;
      name: string;
      category: string;
      color: string;
      season: string;
      notes: string | null;
    }>;

  if (items.length < 2) {
    return NextResponse.json(
      { error: "Add at least 2 garments to your digital wardrobe before requesting outfit pairings." },
      { status: 400 }
    );
  }

  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid styling preferences." }, { status: 400 });
    }

    const result = await suggestFromWardrobe({ items, ...parsed.data });
    logAiUsage(user.id, "wardrobe_suggest", result.provider);
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof AiNotConfiguredError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: 503 });
    }
    if (err instanceof AiRequestError) {
      return NextResponse.json({ error: err.message, code: "AI_ERROR" }, { status: err.status });
    }
    return NextResponse.json({ error: "Unable to style wardrobe items right now." }, { status: 500 });
  }
}
