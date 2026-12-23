import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { AiNotConfiguredError, AiRequestError, visualizeOutfitImage } from "@/lib/ai";
import { logAiUsage, saveProtectedMedia } from "@/lib/db";

const schema = z.object({
  prompt: z.string().trim().min(10).max(800),
});

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in to visualize outfits." }, { status: 401 });
  }

  if (user.plan !== "premium") {
    return NextResponse.json(
      {
        error: "AI outfit visualization is a Premium feature. Activate Premium in your Profile to unlock editorial renders.",
        code: "PREMIUM_REQUIRED",
      },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Provide a detailed outfit prompt." }, { status: 400 });
    }

    const generated = await visualizeOutfitImage({ prompt: parsed.data.prompt });
    const media = saveProtectedMedia({
      userId: user.id,
      buffer: generated.buffer,
      originalName: "ai-visualization.png",
      purpose: "generated_outfit",
    });

    logAiUsage(user.id, "visualize_outfit", generated.provider);

    return NextResponse.json({
      mediaId: media.id,
      imageUrl: `/api/media/${media.id}`,
      provider: generated.provider,
      model: generated.model,
    });
  } catch (err) {
    if (err instanceof AiNotConfiguredError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: 503 });
    }
    if (err instanceof AiRequestError) {
      return NextResponse.json({ error: err.message, code: "AI_ERROR" }, { status: err.status });
    }
    return NextResponse.json({ error: "Unable to visualize outfit right now." }, { status: 500 });
  }
}
