import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { mapUser, setSessionCookie, verifyPassword } from "@/lib/auth";

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Please enter a valid email and password." }, { status: 400 });
    }

    const db = getDb();
    const row = db
      .prepare(`SELECT * FROM users WHERE email = ?`)
      .get(parsed.data.email.toLowerCase()) as (Parameters<typeof mapUser>[0] & { password_hash: string }) | undefined;

    if (!row || !(await verifyPassword(parsed.data.password, row.password_hash))) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    await setSessionCookie(row.id);
    return NextResponse.json({ user: mapUser(row) });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Unable to sign in right now." }, { status: 500 });
  }
}
