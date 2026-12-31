#!/bin/sh
# Tries to get at things it shouldn't in the accounts database: other people's rows, emails, a better role. Runs on a throwaway Postgres here, never the real one.
# sh dev/accounts-db.sh
set -e
D=$(mktemp -d); B=$(ls -d /usr/lib/postgresql/*/bin | tail -1); H=$(cd "$(dirname "$0")/.." && pwd); cp "$H/tools/accounts.sql" "$D/a.sql"; mkdir "$D/s"
R=""; [ "$(id -u)" = 0 ] && { chown -R postgres "$D"; R="runuser -u postgres --"; }
$R "$B/initdb" -D "$D/d" -A trust -U postgres >/dev/null; $R "$B/pg_ctl" -D "$D/d" -o "-k $D/s -h ''" -l "$D/log" -w start >/dev/null
trap '$R "$B/pg_ctl" -D "$D/d" -m immediate stop >/dev/null; rm -rf "$D"' EXIT
q(){ $R psql -X -q -t -A -h "$D/s" -U postgres "$@" 2>&1; }
# the parts of Supabase this leans on
q -v ON_ERROR_STOP=1 -c "create role anon; create role authenticated; create schema auth; grant usage on schema auth to anon,authenticated; grant usage on schema public to anon,authenticated;
create table auth.users(id uuid primary key default gen_random_uuid(),email text,raw_user_meta_data jsonb);
create function auth.uid() returns uuid language sql stable as \$\$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid \$\$;
alter default privileges in schema public grant all on tables to anon,authenticated; alter default privileges in schema public grant all on functions to anon,authenticated;"
q -v ON_ERROR_STOP=1 -f "$D/a.sql" | grep -v NOTICE || true; q -v ON_ERROR_STOP=1 -f "$D/a.sql" | grep -v NOTICE || true
A=00000000-0000-0000-0000-00000000000a; P=00000000-0000-0000-0000-00000000000b; O=00000000-0000-0000-0000-00000000000c
u(){ q -c "insert into auth.users values('$1','$2@x.test','$3')"; }
u $A boss '{"name":"Boss"}'; u $P pat '{"name":"Pat_1","role":"admin"}'; u $O ola '{"name":"Ola"}'; q -c "update public.profiles set role='admin' where name='Boss'"
bad=0
as(){ w=$1; r=authenticated; [ "$w" = none ] && { r=anon; w=; }; q -c "begin; set local role $r; select set_config('request.jwt.claim.sub','$w',true) where false; set local request.jwt.claim.sub='$w'; $2; commit" | tr '\n' ' ' | sed 's/ *$//'; }
t(){ case "$3" in $2) echo "  ok   $1";; *) bad=1; echo " FAIL  $1: got '$3'";; esac; }
t "a new account is a player, even if it asked to be an admin" player "$(q -c "select role from public.profiles where id='$P'")"
t "a player sees only their own row" "Pat_1" "$(as $P 'select name from public.profiles')"
t "a player can't change their role in the table" "*permission denied*" "$(as $P "update public.profiles set role='admin'")"
t "or through the function" "*not allowed*" "$(as $P "select public.set_role('$P','admin')")"
t "or anybody else's" "*not allowed*" "$(as $P "select public.set_role('$O','developer')")"
t "or add a row, or take one out" "*permission denied*permission denied*" "$(as $P "insert into public.profiles values('$P','x99')")$(as $P 'delete from public.profiles')"
t "or make up a role" "*permission denied*" "$(as $P "insert into public.role_kinds values('god','God',9)")"
t "or read the emails" "*permission denied*" "$(as $P 'select email from auth.users')"
t "an admin can't read the emails from the game either" "*permission denied*" "$(as $A 'select email from auth.users')"
t "or the log of changes" "*permission denied*" "$(as $P 'select * from private.role_log')"
t "nobody signed in sees nothing" "*permission denied*" "$(as none 'select * from public.profiles')"
t "and can't call the other functions" "*permission denied*permission denied*" "$(as none "select public.set_role('$P','admin')")$(as none 'select public.delete_me()')"
t "nobody but the database can make a row by hand" "*permission denied*" "$(as $P 'select private.new_player()')"
t "a taken name is taken in any case, and a rude shape isn't a name" "f f f f t" "$(as none "select public.name_free('pat_1'),public.name_free('<b>hi'),public.name_free('Admin'),public.name_free('ab'),public.name_free('Fresh')" | tr '|' ' ')"
t "the same name can't be had twice" "*profiles_name*" "$(u 00000000-0000-0000-0000-00000000000d z '{"name":"PAT_1"}')"
t "or a bad one" "*violates check*" "$(u 00000000-0000-0000-0000-00000000000d z '{"name":"<img>"}')"
t "an admin sees everybody" "Boss Ola Pat_1" "$(as $A 'select name from public.profiles order by name')"
t "and can make a playtester" "playtester" "$(as $A "select public.set_role('$P','playtester')" >/dev/null; q -c "select role from public.profiles where id='$P'")"
t "which gets written down" "player|playtester" "$(q -c 'select was,now_ from private.role_log')"
t "but not of a role that isn't one" "*no such role*" "$(as $A "select public.set_role('$P','king')")"
t "and can't change their own, or delete themselves" "*own role*hand that over*" "$(as $A "select public.set_role('$A','player')")$(as $A 'select public.delete_me()')"
t "a playtester still can't hand out roles" "*not allowed*" "$(as $P "select public.set_role('$O','admin')")"
t "a device with the dev password makes a player a playtester" playtester "$(as $O 'select public.join_playtest()')"
t "but not again after an admin puts them back" player "$(as $A "select public.set_role('$O','player')" >/dev/null; as $O 'select public.join_playtest()')"
t "and an admin stays an admin" admin "$(as $A 'select public.join_playtest()')"
t "nobody signed in can't" "*permission denied*" "$(as none 'select public.join_playtest()')"
t "the first device's save goes in, and a second first one doesn't" "1 0" "$(as $P "select public.put_save(0,'one')") $(as $P "select public.put_save(0,'two')")"
t "saving on top works once from the same number" "2 0" "$(as $P "select public.put_save(1,'three')") $(as $P "select public.put_save(1,'four')")"
t "you can read your own save" "2|three" "$(as $P 'select rev,data from public.saves')"
t "nobody else can, not even an admin" "" "$(as $A 'select data from public.saves')$(as $O 'select data from public.saves')"
t "or without signing in" "*permission denied*permission denied*" "$(as none 'select * from public.saves')$(as none "select public.put_save(0,'x')")"
t "or write to the table directly" "*permission denied*" "$(as $P "update public.saves set data='x'")"
t "and there's a limit on how big" "*violates check*" "$(as $P "select public.put_save(2,repeat('x',4000001))")"
t "deleting your account takes everything, and only yours" "Boss Ola" "$(as $P 'select public.delete_me()' >/dev/null; q -c 'select p.name from auth.users u join public.profiles p using(id) order by 1' | tr '\n' ' ' | sed 's/ $//')"
t "the save goes too" 0 "$(q -c 'select count(*) from public.saves')"
t "and their part of the log" 0 "$(q -c "select count(*) from private.role_log where who='$P'")"
exit $bad
