-- The live database had "Anyone can update media" and "Anyone can update albums" (UPDATE, role public,
-- using (true)). With the public anon key, anyone could soft-delete any photo or overwrite any album's
-- host_token_hash / expires_at / user_id. Media changes now go through the token-checked functions in
-- 20261223_media_moderation_rpc.sql, so the open policies can go.

drop policy if exists "Anyone can update media" on public.media;
drop policy if exists "Anyone can update albums" on public.albums;

-- Signed-in owners can still update their own album (used by POST /api/albums/[id]/host-link).
drop policy if exists "Users can update own albums" on public.albums;
create policy "Users can update own albums" on public.albums
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
