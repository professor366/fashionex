import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { AiNotConfiguredError, AiRequestError, recommendOutfits } from "@/lib/ai";
import { PLAN_LIMITS } from "@/lib/constants";
import { countUsageToday, logAiUsage } from "@/lib/db";

const schema = z.object({
  presentation: z.string().min(1).max(60),
  ageRange: z.string().min(1).max(40),
  bodyProportions: z.string().max(120).optional(),
  favoriteColors: z.array(z.string()).max(10).default([]),
  stylePreferences: z.array(z.string()).max(10).default([]),
  budget: z.string().min(1).max(40),
  occasion: z.string().min(1).max(80),
  weather: z.string().max(80).default("Mild / Clear"),
  location: z.string().max(80).default("Global"),
  culturalNotes: z.string().max(240).optional(),
});

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to receive personalized AI styling recommendations." },
      { status: 401 }
    );
  }

  const limits = PLAN_LIMITS[user.plan];
  const usedToday = countUsageToday(user.id, "generate_outfit");
  if (usedToday >= limits.dailyGenerations) {
    return NextResponse.json(
      {
        error: `Daily styling generation limit reached (${limits.dailyGenerations}/${limits.dailyGenerations}). Upgrade to Premium for expanded access.`,
        code: "PLAN_LIMIT_REACHED",
      },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Please complete the styling fields." },
        { status: 400 }
      );
    }

    const result = await recommendOutfits(parsed.data);
    logAiUsage(user.id, "generate_outfit", result.provider);
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof AiNotConfiguredError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: 503 });
    }
    if (err instanceof AiRequestError) {
      return NextResponse.json({ error: err.message, code: "AI_ERROR" }, { status: err.status });
    }
    return NextResponse.json({ error: "Unable to generate recommendations right now." }, { status: 500 });
  }
}
