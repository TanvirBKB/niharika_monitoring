alter table public.milestones
  add column if not exists budget numeric(14,2) not null default 0
  check (budget >= 0);

create table public.milestone_tasks (
  id uuid primary key default gen_random_uuid(),
  milestone_id uuid not null references public.milestones(id) on delete cascade,
  title_en text not null,
  title_bn text not null,
  description_en text,
  description_bn text,
  budget numeric(14,2) not null default 0 check (budget >= 0),
  progress_percentage numeric(5,2) not null default 0
    check (progress_percentage between 0 and 100),
  status text not null default 'not_started'
    check (status in ('not_started', 'in_progress', 'completed', 'on_hold', 'delayed')),
  sort_order integer not null default 0,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.milestone_member_allocations (
  id uuid primary key default gen_random_uuid(),
  milestone_id uuid not null references public.milestones(id) on delete cascade,
  member_id uuid not null references public.profiles(id) on delete restrict,
  amount numeric(14,2) not null check (amount >= 0),
  calculation_method text not null default 'equal_share'
    check (calculation_method in ('equal_share', 'individual_requirement', 'custom')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (milestone_id, member_id)
);

create index milestone_tasks_milestone_idx
  on public.milestone_tasks(milestone_id, sort_order);
create index milestone_member_allocations_milestone_idx
  on public.milestone_member_allocations(milestone_id);

create trigger milestone_tasks_updated_at before update on public.milestone_tasks
for each row execute function public.set_updated_at();

create trigger milestone_member_allocations_updated_at before update on public.milestone_member_allocations
for each row execute function public.set_updated_at();

alter table public.milestone_tasks enable row level security;
alter table public.milestone_member_allocations enable row level security;

create policy "Members can view published milestone tasks"
on public.milestone_tasks for select
to authenticated
using (
  exists (
    select 1
    from public.milestones m
    where m.id = milestone_tasks.milestone_id
      and m.is_published = true
      and public.is_project_member(m.project_id)
  )
  or exists (
    select 1
    from public.milestones m
    where m.id = milestone_tasks.milestone_id
      and (
        public.is_manager(m.project_id)
        or public.is_treasurer(m.project_id)
        or public.is_project_administrator(m.project_id)
      )
  )
);

create policy "Administrators can manage milestone tasks"
on public.milestone_tasks for all
to authenticated
using (
  exists (
    select 1
    from public.milestones m
    where m.id = milestone_tasks.milestone_id
      and (
        public.is_manager(m.project_id)
        or public.is_project_administrator(m.project_id)
      )
  )
)
with check (
  exists (
    select 1
    from public.milestones m
    where m.id = milestone_tasks.milestone_id
      and (
        public.is_manager(m.project_id)
        or public.is_project_administrator(m.project_id)
      )
  )
);

create policy "Members can view own milestone allocation"
on public.milestone_member_allocations for select
to authenticated
using (
  member_id = auth.uid()
  or exists (
    select 1
    from public.milestones m
    where m.id = milestone_member_allocations.milestone_id
      and (
        public.is_manager(m.project_id)
        or public.is_treasurer(m.project_id)
        or public.is_project_administrator(m.project_id)
      )
  )
);

create policy "Managers can manage milestone allocations"
on public.milestone_member_allocations for all
to authenticated
using (
  exists (
    select 1
    from public.milestones m
    where m.id = milestone_member_allocations.milestone_id
      and public.is_manager(m.project_id)
  )
)
with check (
  exists (
    select 1
    from public.milestones m
    where m.id = milestone_member_allocations.milestone_id
      and public.is_manager(m.project_id)
  )
);

grant select, insert, update on public.milestone_tasks to authenticated;
grant select, insert, update, delete on public.milestone_member_allocations to authenticated;
