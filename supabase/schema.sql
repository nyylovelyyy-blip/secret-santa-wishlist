-- Бұл файлды толық көшіріп, Supabase -> SQL Editor ішінде Run басыңыз.
-- Барлығы тізімдерді көре алады (public read), ал өзгерту тек құпия токен арқылы.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.participants (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  token_hash text not null,
  items jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.participants enable row level security;

drop policy if exists "Anyone can view participants" on public.participants;
create policy "Anyone can view participants"
on public.participants for select
to anon, authenticated
using (true);

-- Тікелей жазуға болмайды: тек төмендегі екі функция арқылы.
-- token_hash бағанын жасырамыз, тек қажетті бағандарды көрсетеміз.
revoke all on public.participants from anon, authenticated;
grant select (id, name, items, created_at) on public.participants to anon, authenticated;

create or replace function public.create_participant(p_name text, p_token_hash text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  new_row public.participants;
begin
  if p_name is null or length(trim(p_name)) < 1 or length(trim(p_name)) > 60 then
    raise exception 'Invalid name';
  end if;
  if p_token_hash is null or length(p_token_hash) <> 64 then
    raise exception 'Invalid token';
  end if;
  if exists (select 1 from public.participants where lower(name) = lower(trim(p_name))) then
    raise exception 'Duplicate participant';
  end if;

  insert into public.participants(name, token_hash)
  values (trim(p_name), p_token_hash)
  returning * into new_row;

  return jsonb_build_object(
    'id', new_row.id,
    'name', new_row.name,
    'items', new_row.items,
    'created_at', new_row.created_at
  );
end;
$$;

create or replace function public.save_wishlist(
  p_participant_id uuid,
  p_token text,
  p_items jsonb
)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  expected_hash text;
begin
  -- Токен бос болса, бірден тоқтатамыз (null салыстыру қауіпсіздік қатесін тудырмауы үшін)
  if p_token is null or length(p_token) = 0 then
    raise exception 'Not authorized';
  end if;

  select token_hash into expected_hash
  from public.participants
  where id = p_participant_id;

  if expected_hash is null
     or encode(digest(p_token, 'sha256'), 'hex') is distinct from expected_hash then
    raise exception 'Not authorized';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) > 40 then
    raise exception 'Invalid wishlist';
  end if;

  if octet_length(p_items::text) > 8000000 then
    raise exception 'Wishlist too large';
  end if;

  update public.participants
  set items = p_items
  where id = p_participant_id;

  return true;
end;
$$;

revoke all on function public.create_participant(text, text) from public;
revoke all on function public.save_wishlist(uuid, text, jsonb) from public;
grant execute on function public.create_participant(text, text) to anon, authenticated;
grant execute on function public.save_wishlist(uuid, text, jsonb) to anon, authenticated;
