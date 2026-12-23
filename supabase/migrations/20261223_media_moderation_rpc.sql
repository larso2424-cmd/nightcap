-- media has SELECT and INSERT policies only. With RLS on and no UPDATE policy, every
-- "update media set deleted_at / report_count" from the API silently changed 0 rows.
-- Instead of opening a broad UPDATE policy to the anon role, these functions check the
-- caller's token inside the database and return how many rows they changed.
-- Tokens are hashed here (sha256 hex, same as lib/tokens.ts), so a hash read from the
-- publicly selectable guests/albums tables is not enough to call them.

create or replace function public.delete_guest_media(p_media_id uuid, p_guest_id uuid, p_guest_token text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare n integer;
begin
  update public.media m
     set deleted_at = now()
   where m.id = p_media_id
     and m.guest_id = p_guest_id
     and m.deleted_at is null
     and exists (
       select 1 from public.guests g
        where g.id = p_guest_id
          and g.guest_token_hash = encode(extensions.digest(convert_to(p_guest_token, 'utf8'), 'sha256'), 'hex')
     );
  get diagnostics n = row_count;
  return n;
end;
$$;

-- p_host_token not null: host-link auth. p_host_token null: signed-in album owner (auth.uid()).
create or replace function public.delete_media_as_host(p_media_id uuid, p_album_id text, p_host_token text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare n integer;
begin
  update public.media m
     set deleted_at = now()
   where m.id = p_media_id
     and m.album_id = p_album_id
     and m.deleted_at is null
     and exists (
       select 1 from public.albums a
        where a.id = p_album_id
          and (
            (p_host_token is not null
              and a.host_token_hash = encode(extensions.digest(convert_to(p_host_token, 'utf8'), 'sha256'), 'hex'))
            or (p_host_token is null and a.user_id is not null and a.user_id = auth.uid())
          )
     );
  get diagnostics n = row_count;
  return n;
end;
$$;

-- Inserts the report and bumps the counter in one statement, so concurrent reports are not lost.
create or replace function public.report_media(p_media_id uuid, p_reason text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare n integer;
begin
  update public.media m
     set report_count = coalesce(m.report_count, 0) + 1
   where m.id = p_media_id
     and m.deleted_at is null;
  get diagnostics n = row_count;
  if n > 0 then
    insert into public.reports (media_id, reason) values (p_media_id, left(p_reason, 200));
  end if;
  return n;
end;
$$;

revoke all on function public.delete_guest_media(uuid, uuid, text) from public;
revoke all on function public.delete_media_as_host(uuid, text, text) from public;
revoke all on function public.report_media(uuid, text) from public;
grant execute on function public.delete_guest_media(uuid, uuid, text) to anon, authenticated;
grant execute on function public.delete_media_as_host(uuid, text, text) to anon, authenticated;
grant execute on function public.report_media(uuid, text) to anon, authenticated;
