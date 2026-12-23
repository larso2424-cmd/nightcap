import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { generateToken, hashToken } from "@/lib/tokens";

// Signed-in owner only. Issues a fresh host token (the old host link stops working),
// so the link can be copied to another device and opened without signing in.
export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const hostToken = generateToken(20);
  const { data, error } = await supabase
    .from("albums")
    .update({ host_token_hash: hashToken(hostToken) })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id");

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data?.length) return NextResponse.json({ error: "Album not found or not yours" }, { status: 404 });
  return NextResponse.json({ hostToken });
}
