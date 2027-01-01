-- PKAyman: missing dependencies of adventure_v1 and adventure_v2.
-- Existing class links, quiz data, student wallets and collections stay intact.
begin;
alter table public.profiles add column if not exists teacher_credits integer default 0;
do $migration$
begin
 if to_regclass('public.class_teachers') is null then
   create table public.class_teachers(
     class_id uuid not null references public.classes(id) on delete cascade,
     teacher_id uuid not null references public.profiles(id) on delete cascade,
     created_at timestamptz not null default now(),
     primary key(class_id,teacher_id)
   );
   create index assignment_teacher_classes on public.class_teachers(teacher_id,class_id);
   alter table public.class_teachers enable row level security;
   revoke all on public.class_teachers from public,anon,authenticated;
   grant select,insert,delete on public.class_teachers to authenticated;
   grant all on public.class_teachers to service_role;
   create policy assignment_membership_read on public.class_teachers for select to authenticated
     using (teacher_id=auth.uid());
   create policy assignment_membership_admin on public.class_teachers for all to authenticated
     using (exists(select 1 from public.user_roles where user_id=auth.uid() and role::text='admin'))
     with check (exists(select 1 from public.user_roles where user_id=auth.uid() and role::text='admin'));
   -- Only seed relational owners, never infer access from a display name.
   insert into public.class_teachers(class_id,teacher_id)
     select c.id,p.id from public.classes c join public.profiles p on p.id=c.teacher_id;
 end if;
 if to_regclass('public.teacher_credits') is null then
   create table public.teacher_credits(
     id uuid primary key default gen_random_uuid(),
     teacher_id uuid not null references public.profiles(id) on delete cascade,
     amount integer not null default 0, reason text, awarded_at timestamptz not null default now()
   );
   alter table public.teacher_credits enable row level security;
   revoke all on public.teacher_credits from public,anon,authenticated;
   grant all on public.teacher_credits to service_role;
 end if;
end $migration$;
do $check$
begin
 perform p.teacher_credits,p.display_name,ct.class_id,tc.amount,tc.reason
   from public.profiles p join public.class_teachers ct on ct.teacher_id=p.id
   left join public.teacher_credits tc on tc.teacher_id=p.id where false;
end $check$;
notify pgrst,'reload schema';
commit;
