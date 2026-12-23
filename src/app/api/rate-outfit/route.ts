import crypto from "crypto";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { AiNotConfiguredError, AiRequestError, analyzeOutfitImage } from "@/lib/ai";
import { PLAN_LIMITS } from "@/lib/constants";
import { countUsageToday, deleteProtectedMedia, getDb, logAiUsage, saveProtectedMedia } from "@/lib/db";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const db = getDb();
  const rows = db
    .prepare(
      `SELECT id, media_id, overall_score, confidence_level, occasion, provider, model, analysis_json, created_at
       FROM outfit_ratings WHERE user_id = ? ORDER BY created_at DESC LIMIT 50`
    )
    .all(user.id) as Array<{
      id: string;
      media_id: string;
      overall_score: number;
      confidence_level: string;
      occasion: string | null;
      provider: string;
      model: string;
      analysis_json: string;
      created_at: string;
    }>;

  const history = rows.map((r) => ({
    id: r.id,
    imageUrl: `/api/media/${r.media_id}`,
    mediaId: r.media_id,
    overallScore: r.overall_score,
    confidenceLevel: r.confidence_level,
    occasion: r.occasion,
    provider: r.provider,
    model: r.model,
    analysis: JSON.parse(r.analysis_json),
    createdAt: r.created_at,
  }));

  return NextResponse.json({ history });
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to analyze and save your outfit ratings." },
      { status: 401 }
    );
  }

  const limits = PLAN_LIMITS[user.plan];
  const usedToday = countUsageToday(user.id, "rate_outfit");
  if (usedToday >= limits.dailyRatings) {
    return NextResponse.json(
      {
        error: `Daily outfit rating limit reached (${limits.dailyRatings}/${limits.dailyRatings}). Upgrade to Premium for more daily ratings.`,
        code: "PLAN_LIMIT_REACHED",
      },
      { status: 429 }
    );
  }

  let savedMediaId: string | null = null;
  try {
    const form = await req.formData();
    const file = form.get("file");
    const occasion = String(form.get("occasion") || "Daily Smart Casual").slice(0, 80);
    const notes = String(form.get("notes") || "").slice(0, 300);

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Please upload or capture an outfit photo." }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const media = saveProtectedMedia({
      userId: user.id,
      buffer,
      originalName: file.name,
      purpose: "outfit_rating",
    });
    savedMediaId = media.id;

    const { analysis, provider, model } = await analyzeOutfitImage({
      imageBuffer: buffer,
      mimeType: media.mimeType,
      occasion,
      notes,
      userPreferences: user.preferences,
    });

    const id = crypto.randomUUID();
    const score = Math.max(0, Math.min(10, Number(analysis.overallScore) || 0));
    const db = getDb();
    db.prepare(
      `INSERT INTO outfit_ratings (id, user_id, media_id, overall_score, confidence_level, occasion, provider, model, analysis_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      user.id,
      media.id,
      score,
      analysis.confidenceLevel || "medium",
      occasion,
      provider,
      model,
      JSON.stringify(analysis)
    );

    logAiUsage(user.id, "rate_outfit", provider);

    return NextResponse.json({
      rating: {
        id,
        imageUrl: `/api/media/${media.id}`,
        mediaId: media.id,
        overallScore: score,
        confidenceLevel: analysis.confidenceLevel || "medium",
        occasion,
        provider,
        model,
        analysis,
        createdAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    // Do not keep orphaned unrated photos if AI is not configured or fails
    if (savedMediaId) {
      deleteProtectedMedia(user.id, savedMediaId);
    }
    if (err instanceof AiNotConfiguredError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: 503 });
    }
    if (err instanceof AiRequestError) {
      return NextResponse.json({ error: err.message, code: "AI_ERROR" }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unable to analyze outfit image." },
      { status: 400 }
    );
  }
}
