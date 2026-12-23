import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { countUsageToday, getDb } from "@/lib/db";
import { PLAN_LIMITS } from "@/lib/constants";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ user: null, usage: null });
  }

  const db = getDb();
  const ratingsToday = countUsageToday(user.id, "rate_outfit");
  const generationsToday = countUsageToday(user.id, "generate_outfit");
  const wardrobeCount = (
    db.prepare(`SELECT COUNT(*) as cnt FROM wardrobe_items WHERE user_id = ?`).get(user.id) as { cnt: number }
  ).cnt;
  const savedCount = (
    db.prepare(`SELECT COUNT(*) as cnt FROM saved_outfits WHERE user_id = ?`).get(user.id) as { cnt: number }
  ).cnt;
  const ratingsCount = (
    db.prepare(`SELECT COUNT(*) as cnt FROM outfit_ratings WHERE user_id = ?`).get(user.id) as { cnt: number }
  ).cnt;

  const limits = PLAN_LIMITS[user.plan];

  return NextResponse.json({
    user,
    usage: {
      ratingsToday,
      dailyRatingsLimit: limits.dailyRatings,
      generationsToday,
      dailyGenerationsLimit: limits.dailyGenerations,
      wardrobeCount,
      maxWardrobeItems: limits.maxWardrobeItems,
      savedCount,
      ratingsCount,
    },
  });
}
