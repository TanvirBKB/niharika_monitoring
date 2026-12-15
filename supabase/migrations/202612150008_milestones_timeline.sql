create table public.milestones (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete restrict,
  title_en text not null,
  title_bn text not null,
  description_en text,
  description_bn text,
  start_date date,
  expected_completion_date date,
  actual_completion_date date,
  progress_percentage numeric(5,2) not null default 0
    check (progress_percentage between 0 and 100),
  weight numeric(8,4) not null default 1 check (weight >= 0),
  status text not null default 'not_started'
    check (status in ('not_started', 'in_progress', 'completed', 'on_hold', 'delayed')),
  is_published boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.milestone_updates (
  id uuid primary key default gen_random_uuid(),
  milestone_id uuid not null references public.milestones(id) on delete cascade,
  progress_percentage numeric(5,2) not null
    check (progress_percentage between 0 and 100),
  title_en text,
  title_bn text,
  note_en text,
  note_bn text,
  status text not null
    check (status in ('not_started', 'in_progress', 'completed', 'on_hold', 'delayed')),
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now()
);

create index milestones_project_idx
  on public.milestones(project_id, is_published, expected_completion_date);
create index milestone_updates_milestone_idx
  on public.milestone_updates(milestone_id, created_at desc);

create trigger milestones_updated_at before update on public.milestones
for each row execute function public.set_updated_at();

alter table public.milestones enable row level security;
alter table public.milestone_updates enable row level security;

create policy "Members can view published milestones"
on public.milestones for select
to authenticated
using (
  (
    is_published = true
    and public.is_project_member(project_id)
  )
  or public.is_manager(project_id)
  or public.is_treasurer(project_id)
  or public.is_project_administrator(project_id)
);

create policy "Administrators can manage milestones"
on public.milestones for all
to authenticated
using (
  public.is_manager(project_id)
  or public.is_project_administrator(project_id)
)
with check (
  public.is_manager(project_id)
  or public.is_project_administrator(project_id)
);

create policy "Members can view published milestone updates"
on public.milestone_updates for select
to authenticated
using (
  exists (
    select 1
    from public.milestones m
    where m.id = milestone_updates.milestone_id
      and m.is_published = true
      and public.is_project_member(m.project_id)
  )
  or exists (
    select 1
    from public.milestones m
    where m.id = milestone_updates.milestone_id
      and (
        public.is_manager(m.project_id)
        or public.is_treasurer(m.project_id)
        or public.is_project_administrator(m.project_id)
      )
  )
);

create policy "Administrators can create milestone updates"
on public.milestone_updates for insert
to authenticated
with check (
  created_by = auth.uid()
  and exists (
    select 1
    from public.milestones m
    where m.id = milestone_updates.milestone_id
      and (
        public.is_manager(m.project_id)
        or public.is_project_administrator(m.project_id)
      )
  )
);

grant select, insert, update on public.milestones to authenticated;
grant select, insert on public.milestone_updates to authenticated;
