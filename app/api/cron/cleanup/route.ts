import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { deletePrefix } from "@/lib/r2";

// Runs daily (see vercel.json). Vercel sends "Authorization: Bearer $CRON_SECRET".
const BATCH = 25;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = createAdminClient();
  const { data: albums, error } = await db
    .from("albums")
    .select("id")
    .or(`expires_at.lt.${new Date().toISOString()},deleted_at.not.is.null`)
    .limit(BATCH);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const results: { id: string; files: number }[] = [];
  const failed: { id: string; error: string }[] = [];

  for (const { id } of albums ?? []) {
    try {
      // Files first: if this throws, the rows stay and tomorrow's run retries.
      const files = await deletePrefix(`${id}/`);
      await db.from("events").delete().eq("album_id", id);
      // Cascades to guests, media and reports.
      const { error: delErr } = await db.from("albums").delete().eq("id", id);
      if (delErr) throw new Error(delErr.message);
      results.push({ id, files });
    } catch (e: any) {
      failed.push({ id, error: e.message ?? "failed" });
    }
  }

  return NextResponse.json({ deleted: results.length, failed, results });
}
