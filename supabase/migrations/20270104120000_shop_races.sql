-- Local migration. Apply with the matching Worker release only.
begin;
create table if not exists adventure_private.races(
 seq bigint generated always as identity primary key,
 species integer not null check(species between 1 and 10000),
 item jsonb not null, goal int not null check(goal between 1 and 1000),
 opened timestamptz not null default now(), winner uuid, finished timestamptz
);
create unique index if not exists one_live_species on adventure_private.races(species) where winner is null;
create table if not exists adventure_private.pieces(
 race bigint references adventure_private.races, kid uuid not null, amount integer not null,
 reached timestamptz not null default clock_timestamp(), primary key(race,kid));
create table if not exists adventure_private.carry(kid uuid primary key, amount integer not null, reached timestamptz not null);
create table if not exists adventure_private.draws(
 kid uuid, day date, race bigint references adventure_private.races, primary key(kid,day));
revoke all on all tables in schema adventure_private from anon,authenticated,public;

-- A transaction lock also covers writes made by the existing shop and awards.
create or replace function adventure_private.ownership_guard() returns trigger
language plpgsql security definer set search_path='' as $$
declare species_id numeric;
begin
 if coalesce(new.data->>'type','') not in ('pokemon','purchase_transaction') then return new; end if;
 if new.data->>'type' is distinct from 'pokemon' and
   not (new.data->>'type'='purchase_transaction' and coalesce(new.data->>'purchase_status','')='paid') then return new; end if;
 if tg_op='UPDATE' and (old.data->>'pokemon_id')=(new.data->>'pokemon_id')
    and old.data->>'type'=new.data->>'type' and old.data->>'purchase_status' is not distinct from new.data->>'purchase_status' and old.data->>'student_id' is not distinct from new.data->>'student_id' then return new; end if;
 species_id:=(new.data->>'pokemon_id')::numeric;
 if species_id is null or species_id<1 or species_id<>trunc(species_id) then raise exception 'Invalid shop species'; end if;
 perform pg_advisory_xact_lock(51703,1);
 if exists(select from adventure_private.races where species=species_id and winner is null)
 or exists(select from public.app_records a where a.id<>new.id and
    (a.data->>'type'='pokemon' or (a.data->>'type'='purchase_transaction' and a.data->>'purchase_status'='paid'
     and (new.data->>'type'<>'pokemon' or a.data->>'student_id' is distinct from new.data->>'student_id'
       or a.data->>'purchase_id' is distinct from new.data->>'purchase_id')))
    and case when trim(a.data->>'pokemon_id') ~ '^[0-9]+([.]0+)?$' then (a.data->>'pokemon_id')::numeric end=species_id)
 then raise exception 'Shop species unavailable' using errcode='23505'; end if;
 return new;
end $$;
drop trigger if exists adventure_shop_guard on public.app_records;
create trigger adventure_shop_guard before insert or update of data on public.app_records
 for each row execute function adventure_private.ownership_guard();

create or replace function public.adventure_reserved() returns setof int
 language sql security definer set search_path='' as $$
 select species from adventure_private.races where winner is null
$$;
revoke all on function public.adventure_reserved() from public;
grant execute on function public.adventure_reserved() to anon,authenticated,service_role;

-- Finish all newly eligible races. Ties on a conversion go to the earliest contribution.
create or replace function adventure_private.settle() returns void
language plpgsql security definer set search_path='' as $$
declare r adventure_private.races; champion uuid; dest bigint; owner_name text;
begin
 loop
   select a.* into r from adventure_private.races a where winner is null and exists(
     select from adventure_private.pieces p where p.race=a.seq and p.amount>=a.goal) order by seq limit 1;
   exit when not found;
   select kid into champion from adventure_private.pieces where race=r.seq and amount>=r.goal order by reached,kid limit 1;
   update adventure_private.races set winner=champion,finished=clock_timestamp() where seq=r.seq;
   select coalesce(to_jsonb(s)->>'student_name',to_jsonb(s)->>'name',
     (select data->>'student_name' from public.app_records where data->>'type'='student' and
       (id::text=champion::text or data->>'student_id'=champion::text) limit 1),'Student')
     into owner_name from public.students s where id=champion;
   insert into public.app_records(id,data,updated_at) values(gen_random_uuid(),jsonb_build_object(
     'type','pokemon','source','adventure','race',r.seq,'student_id',champion,'owner_id',champion,
     'owner',owner_name,'student_name',owner_name,'pokemon_id',r.species,'pokemon_name',r.item->>'name',
     'pokemon_rarity',r.item->>'rarity','pokemon_price',r.item->'price','pokemon_power',r.item->'power',
     'current_hp',r.item->'hp','created_at',now(),'last_battle_time',''),now());
   select seq into dest from adventure_private.races where winner is null order by (seq>r.seq) desc,seq limit 1;
   if dest is null then
     insert into adventure_private.carry as c select kid,amount/2,reached from adventure_private.pieces
      where race=r.seq and kid<>champion and amount>=2
      on conflict(kid) do update set amount=c.amount+excluded.amount,reached=excluded.reached;
   else
     insert into adventure_private.pieces as p select dest,kid,amount/2,reached from adventure_private.pieces
      where race=r.seq and kid<>champion and amount>=2
      on conflict(race,kid) do update set amount=p.amount+excluded.amount,reached=greatest(p.reached,excluded.reached);
   end if;
   -- Closed entries are immutable history and never count toward another draw.
 end loop;
end $$;
revoke all on function adventure_private.settle() from public,anon,authenticated;

create or replace function public.adventure_v3(p_class uuid,p_role int,p_actor uuid,p_fingerprint text,p_pin text,p_input jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare op text:=p_input->>'action'; snapshot jsonb; item jsonb; sid int; goal_n int; target bigint;
 today date; prize jsonb; running jsonb; history jsonb; taken jsonb;
begin
 if op='step' and p_role=2 and exists(select from adventure_private.days where student_id=p_actor
   and school_day=(now() at time zone 'Asia/Taipei')::date and claimed) then return '{"denied":true}';end if;
 if op in ('launch','claim') and (p_pin is not null or (op='launch' and p_role<>0) or (op='claim' and p_role<>2))
 then return '{"denied":true}';end if;
 snapshot:=public.adventure_v2(p_class,p_role,p_actor,p_fingerprint,p_pin,
   case when op in ('launch','claim') then '{"action":"read"}'::jsonb else p_input end);
 if snapshot->>'ok' is distinct from 'true' then return snapshot;end if;
 today:=(snapshot->>'date')::date;
 if op in ('launch','claim') then
   if p_input->>'date' is distinct from today::text or (p_input->>'revision')::int is distinct from (snapshot->>'revision')::int
    then return '{"denied":true}';end if;
   perform pg_advisory_xact_lock(51703,1);
   if op='launch' then
     item:=p_input->'item';sid:=(item->>'id')::int;goal_n:=(p_input->>'goal')::int;
     if sid is null or sid not between 1 and 420 or goal_n is null or goal_n not between 1 and 1000
       or coalesce(length(trim(item->>'name')),0) not between 1 and 90
       or item->>'name' ~ '[<>[:cntrl:]]'
       or coalesce(item->>'rarity','') not in ('common','uncommon','rare','legendary')
       or coalesce(item->>'hp','') !~ '^[0-9]{1,6}$'
       or coalesce(item->>'price','') !~ '^[0-9]{1,9}$'
       or coalesce(item->>'power','') !~ '^[0-9]{1,6}$'
       or exists(select from adventure_private.races where species=sid and winner is null)
       or exists(select from public.app_records a where (data->>'type'='pokemon' or
         (data->>'type'='purchase_transaction' and data->>'purchase_status'='paid'))
         and case when trim(data->>'pokemon_id') ~ '^[0-9]+([.]0+)?$' then (data->>'pokemon_id')::numeric end=sid)
       then return '{"denied":true}';end if;
     item:=jsonb_build_object('id',sid,'name',trim(item->>'name'),'rarity',item->>'rarity',
       'price',(item->>'price')::int,'power',(item->>'power')::int,'hp',(item->>'hp')::int);
     insert into adventure_private.races(species,item,goal) values(sid,item,goal_n) returning seq into target;
     insert into adventure_private.pieces select target,kid,amount,reached from adventure_private.carry;
     delete from adventure_private.carry;
   else
     select seq into target from adventure_private.races where winner is null order by random() limit 1;
     if target is null or exists(select from adventure_private.days where student_id=p_actor and school_day=today and claimed) or snapshot->>'active' is distinct from 'true' then return '{"denied":true}';end if;
     insert into adventure_private.draws values(p_actor,today,target) on conflict do nothing;
     if not found then return '{"denied":true}';end if;
     update adventure_private.days set claimed=true where class_id=p_class and student_id=p_actor
       and school_day=today and cardinality(scores)=3 and not claimed;
     if not found then
       delete from adventure_private.draws where kid=p_actor and day=today;
       return '{"denied":true}';
     end if;
     insert into adventure_private.pieces as p values(target,p_actor,1,clock_timestamp())
       on conflict(race,kid) do update set amount=p.amount+1,reached=excluded.reached;
   end if;
   perform adventure_private.settle();
   if op='claim' then
    select a.item||jsonb_build_object('won',a.winner is not distinct from p_actor,'pieces',p.amount,'goal',a.goal)
     into prize from adventure_private.races a join adventure_private.pieces p on p.race=a.seq
     where a.seq=target and p.kid=p_actor;
   end if;
 end if;
 if p_role=2 and exists(select from adventure_private.days where student_id=p_actor and school_day=today and claimed) then
   snapshot:=jsonb_set(snapshot,array['students',p_actor::text,'caught'],'true');
 end if;
 select coalesce(jsonb_agg(a.item||jsonb_build_object('seq',seq,'goal',goal,'pieces',coalesce(p.amount,0),
   'players',case when p_role=0 then (select count(*) from adventure_private.pieces where race=seq) end,
   'lead',case when p_role=0 then (select max(amount) from adventure_private.pieces where race=seq) end)
   order by seq),'[]') into running from adventure_private.races a left join adventure_private.pieces p
   on a.seq=p.race and p.kid=p_actor where a.winner is null;
 select coalesce(jsonb_agg(h.obj order by h.seq desc),'[]') into history from
   (select seq,races.item||jsonb_build_object('goal',goal,'winner',case when p_role=0 then winner end,'finished',finished,'owned',exists(select from public.app_records ar where ar.data->>'type'='pokemon' and ar.data->>'race'=seq::text and ar.data->>'student_id'=winner::text)) obj
     from adventure_private.races where winner is not null and (p_role=0 or winner=p_actor) order by seq desc limit 30) h;
 if p_role=0 then
  select coalesce(jsonb_agg(data->>'pokemon_id'),'[]') into taken from public.app_records where data->>'type'='pokemon'
    or (data->>'type'='purchase_transaction' and data->>'purchase_status'='paid');
 end if;
 return snapshot||jsonb_build_object('races',running,'history',history,'draw',prize,'taken',taken,
   'carry',coalesce((select amount from adventure_private.carry where kid=p_actor),0));
end $$;
revoke all on function public.adventure_v3(uuid,int,uuid,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.adventure_v3(uuid,int,uuid,text,text,jsonb) to service_role;
notify pgrst,'reload schema';
commit;
