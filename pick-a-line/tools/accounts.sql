-- Player accounts: who has one, what it's called, and its role. This is the whole database, and it can be run again safely.
-- It goes on top of Supabase, which looks after emails and passwords itself in a part of the database the game can't reach.
-- Being able to read this file doesn't help anybody. What keeps people out is the rules in it.
--
--   a player can   read their own row, and delete their own account
--   an admin can   read every name and role (never an email), and change anybody's role but their own
--   nobody can     write to a table from the game. Every change goes through a function below that checks who's asking
--
-- The first admin is made by hand, once, from Supabase:  update public.profiles set role='admin' where name='...';

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists public.role_kinds(id text primary key check (id ~ '^[a-z][a-z-]{1,23}$'), label text not null, sort int not null default 0);
insert into public.role_kinds values ('player','Player',0),('playtester','Playtester',1),('developer','Developer',2),('admin','Admin',3) on conflict (id) do nothing;

create table if not exists public.profiles(
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null check (name ~ '^[A-Za-z0-9][A-Za-z0-9_-]{2,19}$'),
  role text not null default 'player' references public.role_kinds(id),
  made timestamptz not null default now());
create unique index if not exists profiles_name on public.profiles(lower(name));

-- who changed whose role, and when. Only readable from Supabase
create table if not exists private.role_log(id bigint generated always as identity primary key, at timestamptz not null default now(),
  who uuid references auth.users(id) on delete cascade, by_ uuid references auth.users(id) on delete set null, was text not null, now_ text not null);

alter table public.profiles enable row level security;
alter table public.role_kinds enable row level security;
alter table private.role_log enable row level security;
-- Supabase hands out rights to new tables by itself. Take them all back, then give out the two that are needed
revoke all on public.profiles, public.role_kinds, private.role_log from public, anon, authenticated;
grant select on public.profiles, public.role_kinds to authenticated;

create or replace function private.is_admin() returns boolean language sql stable security definer set search_path = '' as
$$ select exists(select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin') $$;
revoke all on function private.is_admin() from public, anon, authenticated;
grant usage on schema private to authenticated;
grant execute on function private.is_admin() to authenticated;

drop policy if exists "your own, or all of them for an admin" on public.profiles;
create policy "your own, or all of them for an admin" on public.profiles for select to authenticated using (id = (select auth.uid()) or (select private.is_admin()));
drop policy if exists "anybody signed in" on public.role_kinds;
create policy "anybody signed in" on public.role_kinds for select to authenticated using (true);

-- a new account gets its row here. The name's the only thing taken from what the player sent, so sending a role does nothing
create or replace function private.new_player() returns trigger language plpgsql security definer set search_path = '' as $$
declare n text := new.raw_user_meta_data->>'name';
begin
  if n is null then n := 'driver-' || substr(replace(new.id::text,'-',''),1,12); 
  elsif private.reserved(n) then raise exception 'name not allowed'; end if;
  insert into public.profiles(id,name) values (new.id,n);
  return new;
end $$;
create or replace function private.reserved(n text) returns boolean language sql immutable set search_path = '' as
$$ select lower(n) = any(array['admin','administrator','developer','moderator','support','system','pickaline','pick-a-line','pick_a_line']) or lower(n) like 'driver-%' $$;
revoke all on function private.new_player(), private.reserved(text) from public, anon, authenticated;
drop trigger if exists new_player on auth.users;
create trigger new_player after insert on auth.users for each row execute function private.new_player();

-- is this name free? The one thing somebody without an account can ask. It answers yes or no
create or replace function public.name_free(want text) returns boolean language sql stable security definer set search_path = '' as
$$ select want ~ '^[A-Za-z0-9][A-Za-z0-9_-]{2,19}$' and not private.reserved(want) and not exists(select 1 from public.profiles p where lower(p.name) = lower(want)) $$;

create or replace function public.set_role(who uuid, to_role text) returns void language plpgsql security definer set search_path = '' as $$
declare old text;
begin
  if not private.is_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
  -- so there's always at least one admin left
  if who = auth.uid() then raise exception 'you can''t change your own role' using errcode = '42501'; end if;
  if not exists(select 1 from public.role_kinds k where k.id = to_role) then raise exception 'no such role' using errcode = '22023'; end if;
  select p.role into old from public.profiles p where p.id = who for update;
  if old is null then raise exception 'no such player' using errcode = '22023'; end if;
  if old = to_role then return; end if;
  update public.profiles set role = to_role where id = who;
  insert into private.role_log(who,by_,was,now_) values (who,auth.uid(),old,to_role);
end $$;

-- the playtesters from before there were accounts all have the dev password, so a device that has it asks for this when somebody signs in.
-- Anybody could ask, and that's fine: it only turns a plain player into a playtester, and never somebody whose role has been changed before
create or replace function public.join_playtest() returns text language plpgsql security definer set search_path = '' as $$
declare r text;
begin
  if auth.uid() is null then raise exception 'not allowed' using errcode = '42501'; end if;
  select p.role into r from public.profiles p where p.id = auth.uid() for update;
  if r = 'player' and not exists(select 1 from private.role_log l where l.who = auth.uid()) then
    update public.profiles set role = 'playtester' where id = auth.uid();
    insert into private.role_log(who,by_,was,now_) values (auth.uid(),auth.uid(),'player','playtester');
    r := 'playtester';
  end if;
  return r;
end $$;
revoke all on function public.join_playtest() from public, anon, authenticated;
grant execute on function public.join_playtest() to authenticated;

-- takes the email, the password, the name and the role with it
create or replace function public.delete_me() returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not allowed' using errcode = '42501'; end if;
  if private.is_admin() then raise exception 'an admin has to hand that over first' using errcode = '42501'; end if;
  delete from auth.users where id = auth.uid();
end $$;

revoke all on function public.name_free(text), public.set_role(uuid,text), public.delete_me() from public, anon, authenticated;
grant execute on function public.name_free(text) to anon, authenticated;
grant execute on function public.set_role(uuid,text), public.delete_me() to authenticated;

-- ---------- saves that follow the account ----------
-- One row each: the whole save, squeezed, and a number that goes up by one every time. Only the player it belongs to can read it, not even an admin.
create table if not exists public.saves(id uuid primary key references auth.users(id) on delete cascade, rev bigint not null default 1, at timestamptz not null default now(), data text not null check (length(data) between 1 and 4000000));
alter table public.saves enable row level security;
revoke all on public.saves from public, anon, authenticated;
grant select on public.saves to authenticated;
drop policy if exists "your own save" on public.saves;
create policy "your own save" on public.saves for select to authenticated using (id = (select auth.uid()));

-- base is the number this device last saw. If another device has saved since, nothing's written and the answer is 0
create or replace function public.put_save(base bigint, save text) returns bigint language plpgsql security definer set search_path = '' as $$
declare n bigint;
begin
  if auth.uid() is null then raise exception 'not allowed' using errcode = '42501'; end if;
  if base = 0 then insert into public.saves(id,data) values (auth.uid(),save) on conflict (id) do nothing returning rev into n;
  else update public.saves set data = save, rev = rev + 1, at = now() where id = auth.uid() and rev = base returning rev into n; end if;
  return coalesce(n,0);
end $$;
revoke all on function public.put_save(bigint,text) from public, anon, authenticated;
grant execute on function public.put_save(bigint,text) to authenticated;
