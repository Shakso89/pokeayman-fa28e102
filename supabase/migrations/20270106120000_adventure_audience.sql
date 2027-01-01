begin;
-- NULL keeps existing races open to all classes. School membership is captured at launch.
alter table adventure_private.races add column if not exists rooms uuid[];
create or replace function adventure_private.wallet(who uuid, delta int)
returns int language plpgsql set search_path='' as $$
declare n int; legacy int; legacy_id text;
begin
 if exists(select from public.user_roles where user_id=who and role::text='admin') then return -1; end if;
 select coalesce(teacher_credits,0) into strict n from public.profiles where id=who for update;
 for legacy_id,legacy in select id::text,(data->>'teacher_credits')::int from public.app_records
 where data->>'type'='teacher' and coalesce(data->>'archived','false')<>'true'
 and coalesce(nullif(data->>'cloud_user_id',''),id::text)=who::text order by id for update
 loop
   if (select count(*) from public.app_records where data->>'type'='teacher' and coalesce(data->>'archived','false')<>'true'
     and coalesce(nullif(data->>'cloud_user_id',''),id::text)=who::text)>1 then raise exception 'Ambiguous teacher wallet'; end if;
 end loop;
 if legacy is not null then n:=legacy; end if;
 if n=-1 then return -1; end if;
 if delta<>0 then
  n:=n+delta;
  if n<0 then raise exception 'Insufficient balance'; end if;
  update public.profiles set teacher_credits=n where id=who;
  update public.app_records set data=jsonb_set(data,'{teacher_credits}',to_jsonb(n)),updated_at=now()
    where id::text=legacy_id and data->>'type'='teacher';
 end if;
 return n;
end $$;
create or replace function public.adventure_v2(p_class uuid,p_role int,p_actor uuid,p_fingerprint text,p_pin text,p_input jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 op text:=p_input->>'action'; d jsonb; w jsonb; today date; who uuid; kid uuid; req uuid;
 j adventure_private.jobs%rowtype; r adventure_private.runs%rowtype;
 credits int:=0; cap int:=0; lim int:=0; used int:=0; held int:=0; cost int:=0; amt int;
 q jsonb; opts jsonb; i int; val text; correct boolean; firsts int; detail jsonb; answer_info jsonb;
 targets uuid[]; teachers jsonb; records jsonb; jobs jsonb; logs jsonb;
begin
 if op in ('read','settings','words','step','claim') then
   d:=public.adventure_v1(p_class,p_role,p_actor,p_fingerprint,p_pin,p_input);
 else
   if p_pin is not null then return '{"denied":true}'; end if;
   d:=public.adventure_v1(p_class,p_role,p_actor,p_fingerprint,null,'{"action":"read"}');
 end if;
 if d->>'ok' is distinct from 'true' then return d; end if;
 today:=(d->>'date')::date;
 if op='words' then
  update adventure_private.settings set listening_lists=coalesce(p_input->'listIds','[]'::jsonb) where class_id=p_class;
 end if;
 if p_role=2 then
   update adventure_private.access set expires=statement_timestamp()+interval '45 minutes' where fingerprint=p_fingerprint and student_id=p_actor and class_id=p_class;
   kid:=p_actor;
   if op not in ('read','step','claim','answer','buddy') then return '{"denied":true}'; end if;
 else
   if op not in ('read','settings','words','allocate','limit','assign','award','close') then return '{"denied":true}'; end if;
   if (op='allocate' and p_role<>0) or (op in ('limit','assign','award','close') and p_role<>1)
      then return '{"denied":true}'; end if;
   select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'name',coalesce(p.display_name,'Teacher')) order by p.id),'[]')
   into teachers from public.class_teachers ct join public.profiles p on p.id=ct.teacher_id
    where ct.class_id=p_class and (p_role=0 or p.id=p_actor);
   who:=case when p_role=1 then p_actor else coalesce((p_input->>'teacher')::uuid,(teachers->0->>'id')::uuid) end;
   if p_role=0 and who is not null and not exists(select from public.class_teachers where class_id=p_class and teacher_id=who)
     then return '{"denied":true}'; end if;
 end if;
 if op in ('assign','limit','award','allocate','close','answer','buddy') then
  if (p_input->>'date')::date is distinct from today or (p_input->>'revision')::int is distinct from (d->>'revision')::int
     then return '{"denied":true}'; end if;
  req:=(p_input->>'requestId')::uuid;
  if req is null then return '{"denied":true}'; end if;
 end if;
 if who is not null then
  credits:=adventure_private.wallet(who,0);
  -- Expired holds are released once, including other classes of the same teacher.
  for j in update adventure_private.jobs set closed=true where teacher=who and not closed
     and (due<today or (op='close' and room=p_class and id=(p_input->>'job')::uuid)) returning *
  loop
    select count(*)*j.pay into amt from adventure_private.runs where job=j.id and not finished;
    credits:=adventure_private.wallet(who,amt);
    insert into adventure_private.journal(room,teacher,day,kind,label,amount) values(j.room,who,today,'Released',j.title,amt);
  end loop;
  select coalesce((select maximum from adventure_private.caps where teacher=who),0),
    coalesce((select amount from adventure_private.budgets where teacher=who and room=p_class),0)
    into cap,lim;
  -- An admin working in their own classroom can set a class limit directly.
  -- All other teachers remain subject to the assigned maximum, including zero.
  if p_role=1 and exists(select from public.user_roles where user_id=p_actor and role::text='admin') then
    cap:=5000;
  end if;
  select coalesce(sum(amount),0) into used from adventure_private.journal where room=p_class and teacher=who
    and kind='Paid' and day>=date_trunc('month',today::timestamp)::date;
  select coalesce(sum(x.pay),0) into held from adventure_private.jobs x join adventure_private.runs y on x.id=y.job
    where x.room=p_class and x.teacher=who and not x.closed and not y.finished;
 elsif op in ('allocate','award','assign','limit','close') then return '{"denied":true}'; end if;

 if op='allocate' then
  cap:=(p_input->>'ceiling')::int; amt:=(p_input->>'amount')::int;
  if amt is null or amt not between 0 and 5000 or exists(select from adventure_private.budgets where teacher=who and amount>cap)
    then return '{"denied":true}'; end if;
  insert into adventure_private.caps values(who,cap) on conflict(teacher) do update set maximum=excluded.maximum;
  credits:=adventure_private.wallet(who,amt);
  if amt>0 then insert into public.teacher_credits(teacher_id,amount,reason) values(who,amt,'Assignment credits'); end if;
  insert into adventure_private.journal(room,teacher,day,kind,label,amount,request_id)
    values(p_class,who,today,'Allocated','Teacher credits',amt,req);
 elsif op='limit' then
  lim:=(p_input->>'amount')::int;
  if lim is null or lim not between held+used and cap then return '{"denied":true}'; end if;
  insert into adventure_private.budgets values(who,p_class,lim) on conflict(teacher,room) do update set amount=excluded.amount;
  insert into adventure_private.journal(room,teacher,day,kind,label,amount,request_id)
    values(p_class,who,today,'Limit','Class budget',lim,req);
 elsif op in ('assign','award') then
  select array_agg(distinct x::uuid) into targets from jsonb_array_elements_text(p_input->'targets') x;
  amt:=(p_input->>'amount')::int; cost:=amt*cardinality(targets);
  if cost is null or amt not between 0 and 5000 or (credits<>-1 and cost>credits) or (cost>0 and cost>lim-held-used and not exists(select from public.user_roles where user_id=who and role::text='admin'))
   or exists(select from unnest(targets) t where not exists(select from public.class_students where class_id=p_class and student_id=t))
   then return '{"denied":true}'; end if;
  if op='award' then
    if cardinality(targets)<>1 or amt<1 then return '{"denied":true}'; end if;
    update public.students set coins=coalesce(coins,0)+amt where id=targets[1];
    insert into adventure_private.journal(room,teacher,kid,day,kind,label,amount,request_id)
     values(p_class,who,targets[1],today,'Paid','Class participation',amt,req);
    used:=used+amt;
  else
    if coalesce(jsonb_array_length(p_input->'questions'),0) not between 1 and 300
      or ((p_input->>'type')::int<>0 and jsonb_array_length(p_input->'questions')<>3) or (p_input->>'days')::int not in (0,1)
      or length(trim(p_input->>'title')) not between 1 and 46 then return '{"denied":true}'; end if;
    for q in select value from jsonb_array_elements(p_input->'questions') loop
     if coalesce(jsonb_array_length(q->2),0) not between 2 and 3 or (select count(distinct x) from jsonb_array_elements_text(q->2) x where length(trim(x))>0)<>jsonb_array_length(q->2)
       or coalesce(length(q->>1),0)=0 then return '{"denied":true}'; end if;
    end loop;
    insert into adventure_private.jobs(id,room,teacher,title,kind,questions,pay,pass,tries,due)
      values(req,p_class,who,p_input->>'title',(p_input->>'type')::int,p_input->'questions',amt,
      (p_input->>'pass')::int,(p_input->>'limit')::int,today+(p_input->>'days')::int);
    insert into adventure_private.runs(job,kid,attempts)
      select req,t,(select jsonb_agg('[]'::jsonb) from jsonb_array_elements(p_input->'questions')) from unnest(targets) t;
    insert into adventure_private.journal(room,teacher,day,kind,label,amount,request_id)
      values(p_class,who,today,'Reserved',p_input->>'title',cost,req);
    held:=held+cost;
  end if;
  credits:=adventure_private.wallet(who,-cost);
 elsif op='buddy' then
  insert into adventure_private.buddies values(kid,(p_input->>'buddy')::int)
   on conflict(kid) do update set buddy=excluded.buddy;
 elsif op='answer' then
  select * into j from adventure_private.jobs where id=(p_input->>'job')::uuid and room=p_class and not closed and due>=today for update;
  if not found then return '{"denied":true}'; end if;
  select * into r from adventure_private.runs where job=j.id and runs.kid=p_actor and not finished for update;
  if not found or r.tries is distinct from (p_input->>'run')::int then return '{"denied":true}'; end if;
  i:=(p_input->>'index')::int; val:=p_input->>'value';
  if i is null or i not between 0 and jsonb_array_length(j.questions)-1 or val is null or not ((j.questions->i->2) ? val)
    or (r.attempts->i->>-1)=(j.questions->i->2->>0)
    or (i>0 and (r.attempts->(i-1)->>-1) is distinct from (j.questions->(i-1)->2->>0))
    or jsonb_array_length(r.attempts->i) is distinct from (p_input->>'offset')::int then return '{"denied":true}'; end if;
  correct:=val=j.questions->i->2->>0;
  r.attempts:=jsonb_set(r.attempts,array[i::text],(r.attempts->i)||jsonb_build_array(val));
  answer_info:=jsonb_build_object('correct',correct);
  if correct and i=jsonb_array_length(j.questions)-1 then
    select count(*) into firsts from generate_series(0,jsonb_array_length(j.questions)-1) k where r.attempts->k->>0=j.questions->k->2->>0;
    r.score:=round(firsts*100.0/jsonb_array_length(j.questions)); r.tries:=r.tries+1; r.passed:=r.score>=j.pass;
    r.finished:=r.passed or r.tries>=j.tries;
    amt:=case when r.passed then j.pay else 0 end;
    if r.passed and amt>0 then update public.students set coins=coalesce(coins,0)+amt where id=p_actor; end if;
    if r.finished and not r.passed then perform adventure_private.wallet(j.teacher,j.pay); end if;
    detail:=jsonb_build_object('day',today-date '1970-01-01','name',p_actor,'job',j.id,'title',j.title,'t',j.kind,
      'prompts',(select jsonb_agg(x->1) from jsonb_array_elements(j.questions) x),'attempts',r.attempts,'score',r.score,'tries',r.tries,
      'status',case when r.passed then 'Passed' when r.finished then 'Review' else 'Try again' end,'paid',amt);
    insert into adventure_private.journal(room,teacher,kid,day,kind,label,amount,detail,request_id)
     values(p_class,j.teacher,p_actor,today,case when r.passed then 'Paid' when r.finished then 'Released' else 'Retry' end,
       j.title,case when r.finished then j.pay else 0 end,detail,req);
    select jsonb_agg('[]'::jsonb) into r.attempts from jsonb_array_elements(j.questions);
  end if;
  update adventure_private.runs set attempts=r.attempts,score=r.score,tries=r.tries,passed=r.passed,finished=r.finished
    where job=j.id and runs.kid=p_actor;
 end if;

 select coalesce(jsonb_agg(jsonb_build_object('id',x.id,'title',x.title,'type',x.kind,'pay',x.pay,'pass',x.pass,
    'limit',x.tries,'end',x.due-date '1970-01-01','closed',x.closed or x.due<today,
    'questions',(select jsonb_agg(jsonb_build_array('',a->1,
       (select jsonb_agg(z order by z) from jsonb_array_elements_text(a->2) z),'',a->4) order by ord)
       from jsonb_array_elements(x.questions) with ordinality as items(a,ord)),
    'names',y.names,'results',y.results) order by x.created desc),'[]') into jobs
 from adventure_private.jobs x cross join lateral (
  select jsonb_agg(u.kid) as names,jsonb_object_agg(u.kid::text,jsonb_build_object('tries',u.tries,'score',u.score,
   'passed',u.passed,'finished',u.finished,'attempts',u.attempts,
   'next',(select count(*) from generate_series(0,jsonb_array_length(x.questions)-1) k where u.attempts->k->>-1=x.questions->k->2->>0))) as results
  from adventure_private.runs u where u.job=x.id and (p_role<>2 or u.kid=p_actor)
 ) y where x.room=p_class and y.names is not null and (p_role=2 or x.teacher=who);
 select coalesce(jsonb_agg(e.detail order by e.seq desc) filter(where e.detail is not null),'[]'),
   coalesce(jsonb_agg(jsonb_build_object('day',e.day-date '1970-01-01','label',e.label,'kind',e.kind,
    'amount',e.amount,'name',coalesce(e.kid::text,'')) order by e.seq desc),'[]')
   into records,logs from adventure_private.journal e where e.room=p_class
    and ((p_role=2 and e.kid=p_actor) or (p_role<>2 and e.teacher=who));
 w:=jsonb_build_object('work',jobs,'history',records,'events',logs,'teachers',teachers,'teacher',who,
   'listIds',(select listening_lists from adventure_private.settings where class_id=p_class),
   'unlimited',exists(select from public.user_roles where user_id=who and role::text='admin'),'credits',credits,'ceiling',cap,'limit',lim,'spent',used,'reserved',held,'answer',answer_info,
   'coins',(select coins from public.students where id=kid and p_role=2),
   'buddy',coalesce((select b.buddy from adventure_private.buddies b where b.kid=p_actor),0));
 return d||jsonb_build_object('workspace',w);
end $$;
revoke all on function public.adventure_v2(uuid,int,uuid,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.adventure_v2(uuid,int,uuid,text,text,jsonb) to service_role;
create or replace function adventure_private.settle() returns void
language plpgsql security definer set search_path='' as $$
declare loser record; r adventure_private.races; champion uuid; dest bigint; owner_name text;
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
   for loser in select kid,amount,reached from adventure_private.pieces
     where race=r.seq and kid<>champion and amount>=2 loop
   select seq into dest from adventure_private.races where winner is null and (rooms is null or exists(select from public.class_students where student_id=loser.kid and class_id=any(rooms))) order by (seq>r.seq) desc,seq limit 1;
   if dest is null then
     insert into adventure_private.carry as c select kid,amount/2,reached from adventure_private.pieces
      where race=r.seq and kid=loser.kid
      on conflict(kid) do update set amount=c.amount+excluded.amount,reached=excluded.reached;
   else
     insert into adventure_private.pieces as p select dest,kid,amount/2,reached from adventure_private.pieces
      where race=r.seq and kid=loser.kid
      on conflict(race,kid) do update set amount=p.amount+excluded.amount,reached=greatest(p.reached,excluded.reached);
   end if;
   end loop;
   -- Closed entries are immutable history and never count toward another draw.
 end loop;
end $$;
revoke all on function adventure_private.settle() from public,anon,authenticated;

create or replace function public.adventure_v3(p_class uuid,p_role int,p_actor uuid,p_fingerprint text,p_pin text,p_input jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare op text:=p_input->>'action'; snapshot jsonb; item jsonb; sid int; goal_n int; target bigint;
 audience text:=coalesce(p_input->>'audience','all'); selected_rooms uuid[]; today date; prize jsonb; running jsonb; history jsonb; taken jsonb;
begin
 if op='step' and p_role=2 and exists(select from adventure_private.days where student_id=p_actor
   and school_day=(now() at time zone 'Asia/Taipei')::date and claimed) then return '{"denied":true}';end if;
 if op in ('launch','claim') and (p_pin is not null or (op='launch' and p_role<>0) or (op='claim' and p_role<>2))
 then return '{"denied":true}';end if;
 snapshot:=public.adventure_v2(p_class,p_role,p_actor,p_fingerprint,p_pin,
   case when op in ('launch','claim') then '{"action":"read"}'::jsonb else p_input end);
 if snapshot->>'ok' is distinct from 'true' then return snapshot;end if;
 if p_role=0 then
   if audience='class' then selected_rooms:=array[p_class];
   elsif audience='school' then
     select array_agg(id order by id) into selected_rooms from public.classes
       where school_name=(select school_name from public.classes where id=p_class and trim(school_name)<>'');
     if selected_rooms is null then raise exception 'School unavailable';end if;
   elsif audience<>'all' then raise exception 'Unknown audience';end if;
   if op='settings' and audience<>'class' and p_input ? 'audience' then
     insert into adventure_private.settings as cfg(class_id,active)
       select id,(p_input->>'active')::boolean from public.classes where id<>p_class and (selected_rooms is null or id=any(selected_rooms)) order by id
       on conflict(class_id) do update set active=excluded.active,revision=cfg.revision+1 where cfg.active<>excluded.active;
   end if;
 end if;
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
     insert into adventure_private.races(species,item,goal,rooms) values(sid,item,goal_n,selected_rooms) returning seq into target;
     with moved as (delete from adventure_private.carry c where selected_rooms is null or exists(
       select from public.class_students where student_id=c.kid and class_id=any(selected_rooms)) returning *)
     insert into adventure_private.pieces select target,kid,amount,reached from moved;
   else
     select seq into target from adventure_private.races where winner is null and (rooms is null or p_class=any(rooms)) order by random() limit 1;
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
   'roomCount',cardinality(a.rooms),'players',case when p_role=0 then (select count(*) from adventure_private.pieces where race=seq) end,
   'lead',case when p_role=0 then (select max(amount) from adventure_private.pieces where race=seq) end)
   order by seq),'[]') into running from adventure_private.races a left join adventure_private.pieces p
   on a.seq=p.race and p.kid=p_actor where a.winner is null and (p_role=0 or a.rooms is null or p_class=any(a.rooms));
 select coalesce(jsonb_agg(h.obj order by h.seq desc),'[]') into history from
   (select seq,races.item||jsonb_build_object('goal',goal,'winner',case when p_role=0 then winner end,'finished',finished,'owned',exists(select from public.app_records ar where ar.data->>'type'='pokemon' and ar.data->>'race'=seq::text and ar.data->>'student_id'=winner::text)) obj
     from adventure_private.races where winner is not null and (p_role=0 or winner=p_actor) order by seq desc limit 30) h;
 if p_role=0 then
  select coalesce(jsonb_agg(data->>'pokemon_id'),'[]') into taken from public.app_records where data->>'type'='pokemon'
    or (data->>'type'='purchase_transaction' and data->>'purchase_status'='paid');
 end if;
 return snapshot||jsonb_build_object('audienceStats', case when p_role=0 then (
   select jsonb_build_object('total',count(*),'active',count(*) filter(where coalesce(cfg.active,true)))
   from public.classes c left join adventure_private.settings cfg on cfg.class_id=c.id
   where selected_rooms is null or c.id=any(selected_rooms)) end,'races',running,'history',history,'draw',prize,'taken',taken,
   'carry',coalesce((select amount from adventure_private.carry where kid=p_actor),0));
end $$;
revoke all on function public.adventure_v3(uuid,int,uuid,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.adventure_v3(uuid,int,uuid,text,text,jsonb) to service_role;
-- The broader admin delete policy must not override Word Bank or Grammar Bank ownership.
create or replace function adventure_private.check_list_delete()
returns trigger language plpgsql security invoker set search_path='' as $$
declare actor uuid := auth.uid(); author text;
begin
 if current_user not in ('anon','authenticated') then return old; end if;
 if actor is null then raise insufficient_privilege; end if;
 if old.owner_id is not null then
   if old.owner_id=actor then return old; end if;
   raise insufficient_privilege;
 end if;
 author:=coalesce(nullif(old.data->>'teacher_id',''),nullif(old.data->>'ai_creator_id',''),
    nullif(old.data->>'created_by_id',''),nullif(old.data->>'user_id',''),nullif(old.data->>'created_by',''));
 if author=actor::text or exists(select from public.app_records t where t.data->>'type'='teacher'
     and t.id::text=author and t.data->>'cloud_user_id'=actor::text) then return old; end if;
 if lower(coalesce(author,nullif(old.data->>'teacher_name',''),old.data->>'owner'))='ayman'
    and exists(select from public.user_roles where user_id=actor and role::text='admin') then return old; end if;
 raise insufficient_privilege using message='Cannot verify list ownership';
end $$;
create or replace trigger word_bank_owner_delete before delete on public.app_records
 for each row when (old.data->>'type' in ('vocab_list','vocabulary_list','grammar_deck','grammar_list'))
 execute function adventure_private.check_list_delete();
notify pgrst,'reload schema';
commit;
