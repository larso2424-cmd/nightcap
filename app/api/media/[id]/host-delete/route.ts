import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { albumId, hostToken, useOwnerAuth } = await req.json();
  if (!albumId || (!useOwnerAuth && !hostToken)) return NextResponse.json({ error: "Missing fields" }, { status: 400 });

  const supabase = await createClient();
  // A null token makes the database check the signed-in owner instead.
  const { data: changed, error } = await supabase.rpc("delete_media_as_host", {
    p_media_id: id, p_album_id: albumId, p_host_token: useOwnerAuth ? null : hostToken,
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!changed) return NextResponse.json({ error: "Photo not found, already removed, or no host access" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
