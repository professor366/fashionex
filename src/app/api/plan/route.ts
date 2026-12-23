import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser, getUserById } from "@/lib/auth";
import { getDb } from "@/lib/db";

const planSchema = z.object({
  plan: z.enum(["free", "premium"]),
});

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const body = await req.json();
  const parsed = planSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid plan selection." }, { status: 400 });
  }

  // Note: Connect Stripe/LemonSqueezy webhook verification here before live billing.
  const db = getDb();
  db.prepare(`UPDATE users SET plan = ? WHERE id = ?`).run(parsed.data.plan, user.id);

  return NextResponse.json({
    user: getUserById(user.id),
    message:
      parsed.data.plan === "premium"
        ? "Premium preview tier activated for your account. Connect Stripe before production billing."
        : "Switched to Free plan.",
  });
}
