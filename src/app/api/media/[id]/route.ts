import fs from "fs";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDb, getProtectedMediaPath } from "@/lib/db";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const db = getDb();
  const row = db
    .prepare(`SELECT stored_name, mime_type, user_id FROM media_files WHERE id = ?`)
    .get(id) as { stored_name: string; mime_type: string; user_id: string } | undefined;

  // Enforce strict ownership so user-uploaded photos remain private
  if (!row || row.user_id !== user.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const filePath = getProtectedMediaPath(row.stored_name);
  if (!fs.existsSync(filePath)) {
    return NextResponse.json({ error: "File missing" }, { status: 404 });
  }

  const data = fs.readFileSync(filePath);
  return new NextResponse(data, {
    status: 200,
    headers: {
      "Content-Type": row.mime_type,
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
