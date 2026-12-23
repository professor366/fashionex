import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { deleteProtectedMedia, getDb } from "@/lib/db";

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const { id } = await context.params;
  const db = getDb();
  const row = db
    .prepare(`SELECT media_id FROM wardrobe_items WHERE id = ? AND user_id = ?`)
    .get(id, user.id) as { media_id: string | null } | undefined;

  if (row) {
    db.prepare(`DELETE FROM wardrobe_items WHERE id = ? AND user_id = ?`).run(id, user.id);
    if (row.media_id) deleteProtectedMedia(user.id, row.media_id);
  }
  return NextResponse.json({ ok: true });
}
