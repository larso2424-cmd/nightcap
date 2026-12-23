import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { guestId, guestToken } = await req.json();
  if (!guestId || !guestToken) return NextResponse.json({ error: "Missing fields" }, { status: 400 });

  const supabase = await createClient();
  const { data: changed, error } = await supabase.rpc("delete_guest_media", {
    p_media_id: id, p_guest_id: guestId, p_guest_token: guestToken,
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!changed) return NextResponse.json({ error: "Photo not found, already removed, or not yours" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
