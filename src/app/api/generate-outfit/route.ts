import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { AiNotConfiguredError, AiRequestError, generateOutfitCombinations } from "@/lib/ai";
import { PLAN_LIMITS } from "@/lib/constants";
import { countUsageToday, logAiUsage } from "@/lib/db";

const schema = z.object({
  selectedCategories: z.array(z.string().min(1)).min(1, "Select at least one category").max(12),
  stylePersonality: z.string().min(1).max(60),
  occasion: z.string().min(1).max(80),
  season: z.string().min(1).max(40),
  budget: z.string().min(1).max(40),
  colors: z.array(z.string()).max(8).default([]),
  notes: z.string().max(240).optional(),
});

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to generate AI outfit combinations." },
      { status: 401 }
    );
  }

  const limits = PLAN_LIMITS[user.plan];
  const usedToday = countUsageToday(user.id, "generate_outfit");
  if (usedToday >= limits.dailyGenerations) {
    return NextResponse.json(
      {
        error: `Daily generation limit reached (${limits.dailyGenerations}/${limits.dailyGenerations}). Upgrade to Premium for expanded access.`,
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
        { error: parsed.error.issues[0]?.message || "Invalid outfit generator inputs." },
        { status: 400 }
      );
    }

    const result = await generateOutfitCombinations(parsed.data);
    logAiUsage(user.id, "generate_outfit", result.provider);
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof AiNotConfiguredError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: 503 });
    }
    if (err instanceof AiRequestError) {
      return NextResponse.json({ error: err.message, code: "AI_ERROR" }, { status: err.status });
    }
    return NextResponse.json({ error: "Unable to generate outfit combinations." }, { status: 500 });
  }
}
