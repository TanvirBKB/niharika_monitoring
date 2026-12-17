create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete restrict,
  title_en text not null,
  title_bn text not null,
  body_en text not null,
  body_bn text not null,
  type text not null default 'general'
    check (type in ('general', 'contribution_reminder', 'meeting', 'construction_update', 'important_notice')),
  is_published boolean not null default false,
  published_at timestamptz,
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.meetings (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete restrict,
  title_en text not null,
  title_bn text not null,
  meeting_date date not null,
  meeting_time time not null,
  venue_en text,
  venue_bn text,
  description_en text,
  description_bn text,
  agenda_en text,
  agenda_bn text,
  status text not null default 'scheduled'
    check (status in ('scheduled', 'completed', 'cancelled')),
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index announcements_project_published_idx
  on public.announcements(project_id, is_published, published_at desc);
create index meetings_project_date_idx
  on public.meetings(project_id, meeting_date, meeting_time);

create trigger announcements_updated_at before update on public.announcements
for each row execute function public.set_updated_at();
create trigger meetings_updated_at before update on public.meetings
for each row execute function public.set_updated_at();

alter table public.announcements enable row level security;
alter table public.meetings enable row level security;

create policy "Members can view published announcements"
on public.announcements for select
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

create policy "Administrators can manage announcements"
on public.announcements for all
to authenticated
using (
  public.is_manager(project_id)
  or public.is_project_administrator(project_id)
)
with check (
  public.is_manager(project_id)
  or public.is_project_administrator(project_id)
);

create policy "Members can view meetings"
on public.meetings for select
to authenticated
using (
  public.is_project_member(project_id)
  or public.is_manager(project_id)
  or public.is_treasurer(project_id)
  or public.is_project_administrator(project_id)
);

create policy "Administrators can manage meetings"
on public.meetings for all
to authenticated
using (
  public.is_manager(project_id)
  or public.is_project_administrator(project_id)
)
with check (
  public.is_manager(project_id)
  or public.is_project_administrator(project_id)
);

grant select, insert, update on public.announcements to authenticated;
grant select, insert, update on public.meetings to authenticated;
