-- PKAyman | Daily Adventure. Run once as postgres in the Supabase SQL Editor.
-- No changes to existing students, coins, ownership, or class records.
begin;

create schema if not exists adventure_private;
revoke all on schema adventure_private from public, anon, authenticated;

create table if not exists adventure_private.settings (
  class_id uuid primary key references public.classes(id) on delete cascade,
  active boolean not null default true,
  reward int not null default 0 check (reward between 0 and 2),
  goal int not null default 3 check (goal in (1,3,5)),
  word_group int not null default -1 check (word_group between -1 and 9999),
  revision int not null default 0
);
create table if not exists adventure_private.days (
  class_id uuid not null references public.classes(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  school_day date not null,
  scores int[] not null default '{}',
  claimed boolean not null default false,
  primary key(class_id,student_id,school_day),
  check (cardinality(scores) <= 3)
);
create table if not exists adventure_private.rewards (
  student_id uuid not null references public.students(id) on delete cascade,
  class_id uuid not null references public.classes(id) on delete cascade,
  reward int not null check(reward between 0 and 2),
  pieces int not null check(pieces between 0 and 5),
  unlocked boolean not null default false,
  primary key(student_id,class_id,reward)
);
create table if not exists adventure_private.access (
  fingerprint text primary key,
  student_id uuid not null references public.students(id) on delete cascade,
  class_id uuid not null references public.classes(id) on delete cascade,
  expires timestamptz not null
);
create index if not exists adventure_expiry on adventure_private.access(expires);
create table if not exists adventure_private.attempts (
  student_id uuid primary key references public.students(id) on delete cascade,
  until_at timestamptz not null, failures int not null default 0
);
revoke all on all tables in schema adventure_private from public, anon, authenticated;
alter table adventure_private.settings enable row level security;
alter table adventure_private.days enable row level security;
alter table adventure_private.rewards enable row level security;
alter table adventure_private.access enable row level security;
alter table adventure_private.attempts enable row level security;

-- Only the Worker may call this function. Staff UUID comes from Supabase Auth.
-- The fingerprint is a hash of an opaque, short-lived student session.
create or replace function public.adventure_v1(
 p_class uuid, p_role int, p_actor uuid, p_fingerprint text, p_pin text, p_input jsonb
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
 t timestamptz := statement_timestamp();
 day_key date := (t at time zone 'Asia/Taipei')::date;
 op text := p_input->>'action';
 cfg adventure_private.settings%rowtype;
 valid boolean := false;
 result jsonb;
 failures_count int;
 first_try int;
begin
 if p_class is null or p_actor is null or p_role is null or p_role not in (0,1,2)
    or op is null or op not in ('read','words','settings','step','claim') then
   return '{"denied":true}'::jsonb;
 end if;
 if p_role = 2 then
   if p_fingerprint is null or p_fingerprint !~ '^[a-f0-9]{64}$'
      or not exists(select 1 from public.class_students where class_id=p_class and student_id=p_actor)
   then return '{"denied":true}'::jsonb; end if;
   if p_pin is not null and op='read' then
     insert into adventure_private.attempts as a(student_id,until_at,failures)
       values(p_actor,t+interval '10 minutes',1)
       on conflict(student_id) do update set
       failures=case when a.until_at<=t then 1 else a.failures+1 end,
       until_at=case when a.until_at<=t then excluded.until_at else a.until_at end
       returning failures into failures_count;
     if failures_count>5 or p_pin !~ '^[0-9]{4,6}$' or not exists(
       select 1 from public.students where id=p_actor and pin::text=p_pin
     ) then return '{"denied":true}'::jsonb; end if;
     delete from adventure_private.attempts where student_id=p_actor;
     delete from adventure_private.access where expires<=t;
     insert into adventure_private.access values(p_fingerprint,p_actor,p_class,t+interval '45 minutes');
   elsif not exists(select 1 from adventure_private.access where fingerprint=p_fingerprint and
         class_id=p_class and student_id=p_actor and expires>t) then
     return '{"denied":true}'::jsonb;
   end if;
   if op not in ('read','step','claim') then return '{"denied":true}'::jsonb; end if;
 else
   if not exists(select 1 from public.user_roles where user_id=p_actor and role::text='admin')
      and not (p_role=1 and exists(select 1 from public.class_teachers where class_id=p_class and teacher_id=p_actor))
   then return '{"denied":true}'::jsonb; end if;
   if op not in ('read','words','settings') or (op='settings' and p_role<>0)
   then return '{"denied":true}'::jsonb; end if;
 end if;

 insert into adventure_private.settings(class_id) values(p_class) on conflict do nothing;
 select * into cfg from adventure_private.settings where class_id=p_class for update;
 if op='read' then valid:=true;
 elsif p_input->>'date'=day_key::text and (p_input->>'revision')::int=cfg.revision then
   if op='settings' then
     update adventure_private.settings set active=(p_input->>'active')::boolean,
       goal=(p_input->>'goal')::int,reward=(p_input->>'reward')::int,revision=revision+1
       where class_id=p_class returning * into cfg;
     valid:=true;
   elsif op='words' then
     update adventure_private.settings set word_group=(p_input->>'group')::int,revision=revision+1
       where class_id=p_class returning * into cfg;
     valid:=true;
   elsif cfg.active and op='step' and jsonb_array_length(p_input->'attempts')=3 and
     not exists(select 1 from jsonb_array_elements_text(p_input->'attempts') n where n is null or n !~ '^[1-9][0-9]{0,4}$') then
     select count(*) into first_try from jsonb_array_elements_text(p_input->'attempts') n where n='1';
     insert into adventure_private.days(class_id,student_id,school_day) values(p_class,p_actor,day_key) on conflict do nothing;
     update adventure_private.days set scores=array_append(scores,first_try)
       where class_id=p_class and student_id=p_actor and school_day=day_key and not claimed
       and cardinality(scores)=(p_input->>'stage')::int and cardinality(scores)<3;
     valid:=found;
   elsif cfg.active and op='claim' then
     update adventure_private.days set claimed=true
       where class_id=p_class and student_id=p_actor and school_day=day_key and not claimed and cardinality(scores)=3;
     valid:=found;
     if valid then
       insert into adventure_private.rewards as r values(p_actor,p_class,cfg.reward,1,cfg.goal=1)
       on conflict(student_id,class_id,reward) do update set
         pieces=least(cfg.goal,r.pieces+1),unlocked=r.pieces+1>=cfg.goal where not r.unlocked;
     end if;
   end if;
 end if;

 select coalesce(jsonb_object_agg(m.student_id::text, jsonb_build_object(
    'date',day_key,'caught',coalesce(d.claimed,false),'scores',coalesce(d.scores,'{}'::int[]),
    'today',array(select generate_series(0,cardinality(d.scores)-1)),
    'pieces',array(select coalesce(r.pieces,0) from generate_series(0,2) i
       left join adventure_private.rewards r on r.student_id=m.student_id and r.class_id=p_class and r.reward=i order by i),
    'unlocked',array(select r.reward from adventure_private.rewards r
       where r.student_id=m.student_id and r.class_id=p_class and r.unlocked order by r.reward)
  )), '{}'::jsonb) into result
 from public.class_students m left join adventure_private.days d on d.class_id=m.class_id and d.student_id=m.student_id and d.school_day=day_key
 where m.class_id=p_class and (p_role<>2 or m.student_id=p_actor);
 return jsonb_build_object('ok',valid,'students',result,'date',day_key,'ordinal',day_key-date '1970-01-01',
   'now',floor(extract(epoch from t)*1000),'resetAt',extract(epoch from ((day_key+1)::timestamp at time zone 'Asia/Taipei'))*1000,
   'revision',cfg.revision,'active',cfg.active,'reward',cfg.reward,'goal',cfg.goal,'group',cfg.word_group);
end $$;
revoke all on function public.adventure_v1(uuid,int,uuid,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.adventure_v1(uuid,int,uuid,text,text,jsonb) to service_role;
notify pgrst, 'reload schema';
commit;
