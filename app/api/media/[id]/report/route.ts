import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { reason } = await req.json().catch(() => ({}));

  const supabase = await createClient();
  const { data: changed, error } = await supabase.rpc("report_media", {
    p_media_id: id, p_reason: typeof reason === "string" ? reason : "inappropriate",
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!changed) return NextResponse.json({ error: "Photo not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
