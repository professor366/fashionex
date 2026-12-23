import { NextResponse } from "next/server";
import { getSessionUser, getUserById } from "@/lib/auth";
import { deleteProtectedMedia, getDb, saveProtectedMedia } from "@/lib/db";

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Please select an image file." }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const media = saveProtectedMedia({
      userId: user.id,
      buffer,
      originalName: file.name,
      purpose: "avatar",
    });

    const db = getDb();
    const prev = db
      .prepare(`SELECT avatar_media_id FROM users WHERE id = ?`)
      .get(user.id) as { avatar_media_id: string | null } | undefined;

    db.prepare(`UPDATE users SET avatar_media_id = ? WHERE id = ?`).run(media.id, user.id);

    if (prev?.avatar_media_id) {
      deleteProtectedMedia(user.id, prev.avatar_media_id);
    }

    return NextResponse.json({ user: getUserById(user.id) });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not upload profile photo." },
      { status: 400 }
    );
  }
}
