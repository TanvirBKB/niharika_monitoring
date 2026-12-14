create table public.contribution_purposes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete restrict,
  name_en text not null,
  name_bn text not null,
  description_en text,
  description_bn text,
  required_amount numeric(14,2) not null default 0 check (required_amount >= 0),
  deadline date,
  status text not null default 'active' check (status in ('active', 'completed', 'cancelled')),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.member_deposits (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete restrict,
  member_id uuid not null references public.profiles(id) on delete restrict,
  purpose_id uuid references public.contribution_purposes(id) on delete restrict,
  amount numeric(14,2) not null check (amount >= 0),
  deposit_date date not null,
  payment_method text not null,
  bank_reference text,
  description text,
  entered_by uuid not null references public.profiles(id) on delete restrict,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  approved_by uuid references public.profiles(id) on delete set null,
  approved_at timestamptz,
  rejection_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index member_deposits_project_status_idx
  on public.member_deposits(project_id, status, deposit_date desc);
create index member_deposits_member_idx
  on public.member_deposits(member_id, deposit_date desc);
create index contribution_purposes_project_idx
  on public.contribution_purposes(project_id);

create trigger contribution_purposes_updated_at before update on public.contribution_purposes
for each row execute function public.set_updated_at();

create trigger member_deposits_updated_at before update on public.member_deposits
for each row execute function public.set_updated_at();

alter table public.contribution_purposes enable row level security;
alter table public.member_deposits enable row level security;

create policy "Project users can view contribution purposes"
on public.contribution_purposes for select
to authenticated
using (
  public.is_project_member(project_id)
  or public.is_manager(project_id)
  or public.is_treasurer(project_id)
  or public.is_project_administrator(project_id)
);

create policy "Administrators can manage contribution purposes"
on public.contribution_purposes for all
to authenticated
using (
  public.is_manager(project_id)
  or public.is_project_administrator(project_id)
)
with check (
  public.is_manager(project_id)
  or public.is_project_administrator(project_id)
);

create policy "Administrators can view member deposits"
on public.member_deposits for select
to authenticated
using (
  public.is_manager(project_id)
  or public.is_treasurer(project_id)
  or public.is_project_administrator(project_id)
);

create policy "Members can view own deposits"
on public.member_deposits for select
to authenticated
using (member_id = auth.uid());

create policy "Administrators can create member deposits"
on public.member_deposits for insert
to authenticated
with check (
  (
    public.is_manager(project_id)
    or public.is_treasurer(project_id)
    or public.is_project_administrator(project_id)
  )
  and entered_by = auth.uid()
);

create policy "Manager can approve or reject member deposits"
on public.member_deposits for update
to authenticated
using (public.is_manager(project_id))
with check (public.is_manager(project_id));
