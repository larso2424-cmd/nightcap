import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("albums")
    .select("id, name, expires_at, user_id, guests(count)")
    .eq("id", id)
    .is("deleted_at", null)
    .single();

  if (error || !data) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const { guests, ...album } = data as typeof data & { guests: { count: number }[] };
  return NextResponse.json({ ...album, guest_count: guests?.[0]?.count ?? 0 });
}
