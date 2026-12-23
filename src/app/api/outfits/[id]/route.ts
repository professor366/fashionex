import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const { id } = await context.params;
  const db = getDb();
  db.prepare(`DELETE FROM saved_outfits WHERE id = ? AND user_id = ?`).run(id, user.id);
  return NextResponse.json({ ok: true });
}
