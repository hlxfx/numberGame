-- Run once in a CloudBase PostgreSQL environment.
begin;
create table public.numbergame_rooms_v1 (
  room_id text primary key,
  deadline timestamptz not null,
  votes jsonb not null default '{}'::jsonb,
  participants integer not null default 0 check (participants between 0 and 50)
);
create index numbergame_deadline on public.numbergame_rooms_v1 (deadline);
alter table public.numbergame_rooms_v1 enable row level security;
revoke all on public.numbergame_rooms_v1 from public,anon,authenticated;

create function public.numbergame_play_v1(input jsonb) returns jsonb
language plpgsql security definer set search_path = pg_catalog as $$
declare
  rid text := input->>'id';
  pid text := input->>'player';
  choice integer := (input->>'n')::integer;
  duration integer := (input->>'duration')::integer;
  r public.numbergame_rooms_v1%rowtype;
  remaining bigint;
  picks jsonb;
begin
  if rid is null or rid !~ '^[0-9a-f]{32}$' or pid is null or pid !~ '^[0-9a-f]{32}$'
    or choice is null or choice not between 0 and 12
    or duration is null or duration not in (0,60,300,600) or (duration<>0 and choice=0)
  then return jsonb_build_object('error','invalid'); end if;
  if duration<>0 then
    insert into public.numbergame_rooms_v1(room_id,deadline,votes,participants)
    values(rid,clock_timestamp()+duration*interval '1 second',jsonb_build_object(pid,choice),1)
    on conflict do nothing;
    -- Bounded cleanup on room creation. No background job required.
    delete from public.numbergame_rooms_v1 where room_id in
     (select room_id from public.numbergame_rooms_v1 where deadline<clock_timestamp()-interval '7 days'
      order by deadline limit 10 for update skip locked);
  end if;
  -- Serialize votes and final reads so the last accepted vote is reflected.
  select * into r from public.numbergame_rooms_v1 where room_id=rid for update;
  if not found or r.deadline<clock_timestamp()-interval '7 days' then
    return jsonb_build_object('error','missing');
  end if;
  if choice>0 and not (r.votes ? pid) and r.participants<50 and clock_timestamp()<r.deadline then
    update public.numbergame_rooms_v1 set votes=votes||jsonb_build_object(pid,choice),
      participants=participants+1 where room_id=rid returning * into r;
  end if;
  remaining:=greatest(0,ceil(extract(epoch from (r.deadline-clock_timestamp()))*1000)::bigint);
  if remaining=0 or r.participants=50 then
    remaining:=0;
    select jsonb_agg(value order by value) into picks from jsonb_each(r.votes);
  end if;
  return jsonb_build_object('remaining',remaining,'count',r.participants,'mine',r.votes->pid,'picks',picks);
end;
$$;
revoke all on function public.numbergame_play_v1(jsonb) from public;
grant execute on function public.numbergame_play_v1(jsonb) to anon,authenticated;
commit;
