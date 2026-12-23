import type { SupabaseClient } from "@supabase/supabase-js";
import { hashToken } from "@/lib/tokens";

// True when the request comes from the album's host: either the signed-in owner,
// or someone holding the host link token. The token never goes into a URL query.
export async function isAlbumHost(supabase: SupabaseClient, albumId: string, hostToken?: string | null) {
  if (hostToken) {
    const { data } = await supabase
      .from("albums").select("id").eq("id", albumId).eq("host_token_hash", hashToken(hostToken)).maybeSingle();
    return !!data;
  }
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;
  const { data } = await supabase
    .from("albums").select("id").eq("id", albumId).eq("user_id", user.id).maybeSingle();
  return !!data;
}
