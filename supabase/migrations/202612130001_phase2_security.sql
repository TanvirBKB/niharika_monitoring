create type public.app_role as enum ('manager', 'treasurer', 'project_administrator', 'member');

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  name_en text not null,
  name_bn text not null,
  description_en text,
  description_bn text,
  status text not null default 'active' check (status in ('active', 'completed', 'on_hold')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  preferred_language text not null default 'en' check (preferred_language in ('en', 'bn')),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.project_members (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete restrict,
  user_id uuid not null references public.profiles(id) on delete cascade,
  member_number text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, user_id)
);

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, project_id, role)
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects(id) on delete restrict,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  table_name text,
  record_id uuid,
  old_values jsonb,
  new_values jsonb,
  reason text,
  created_at timestamptz not null default now()
);

create index project_members_project_idx on public.project_members(project_id);
create index project_members_user_idx on public.project_members(user_id);
create index user_roles_project_idx on public.user_roles(project_id);
create index user_roles_user_idx on public.user_roles(user_id);
create index audit_logs_project_idx on public.audit_logs(project_id);
create index audit_logs_actor_idx on public.audit_logs(actor_id);
create index audit_logs_created_idx on public.audit_logs(created_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger projects_updated_at before update on public.projects
for each row execute function public.set_updated_at();

create trigger profiles_updated_at before update on public.profiles
for each row execute function public.set_updated_at();

create trigger project_members_updated_at before update on public.project_members
for each row execute function public.set_updated_at();

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', new.email))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_auth_user();

create or replace function public.has_project_role(p_project_id uuid, p_role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles ur
    where ur.project_id = p_project_id
      and ur.user_id = auth.uid()
      and ur.role = p_role
  );
$$;

create or replace function public.is_manager(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_project_role(p_project_id, 'manager');
$$;

create or replace function public.is_project_administrator(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_project_role(p_project_id, 'project_administrator');
$$;

create or replace function public.is_treasurer(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_project_role(p_project_id, 'treasurer');
$$;

create or replace function public.is_project_member(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.project_members pm
    where pm.project_id = p_project_id
      and pm.user_id = auth.uid()
      and pm.is_active = true
  );
$$;

alter table public.projects enable row level security;
alter table public.profiles enable row level security;
alter table public.project_members enable row level security;
alter table public.user_roles enable row level security;
alter table public.audit_logs enable row level security;

create policy "Members and administrators can view projects"
on public.projects for select
to authenticated
using (
  public.is_project_member(id)
  or public.is_manager(id)
  or public.is_project_administrator(id)
  or public.is_treasurer(id)
);

create policy "Managers can modify projects"
on public.projects for all
to authenticated
using (public.is_manager(id))
with check (public.is_manager(id));

create policy "Users can view own profile"
on public.profiles for select
to authenticated
using (
  id = auth.uid()
  or exists (
    select 1
    from public.project_members pm
    join public.user_roles ur on ur.project_id = pm.project_id
    where pm.user_id = profiles.id
      and ur.user_id = auth.uid()
      and ur.role = 'manager'
  )
);

create policy "Users can update own profile"
on public.profiles for update
to authenticated
using (id = auth.uid())
with check (id = auth.uid());

create policy "Project members can view own membership"
on public.project_members for select
to authenticated
using (
  user_id = auth.uid()
  or public.is_manager(project_id)
);

create policy "Managers can manage memberships"
on public.project_members for all
to authenticated
using (public.is_manager(project_id))
with check (public.is_manager(project_id));

create policy "Managers can view roles"
on public.user_roles for select
to authenticated
using (public.is_manager(project_id) or user_id = auth.uid());

create policy "Managers can manage roles"
on public.user_roles for all
to authenticated
using (public.is_manager(project_id))
with check (public.is_manager(project_id));

create policy "Administrators can view audit logs"
on public.audit_logs for select
to authenticated
using (
  public.is_manager(project_id)
  or public.is_project_administrator(project_id)
  or public.is_treasurer(project_id)
);

create policy "Administrators can insert audit logs"
on public.audit_logs for insert
to authenticated
with check (
  public.is_manager(project_id)
  or public.is_project_administrator(project_id)
  or public.is_treasurer(project_id)
);

insert into storage.buckets (id, name, public)
values
  ('project_photos', 'project_photos', true),
  ('project_documents', 'project_documents', true),
  ('member_avatars', 'member_avatars', true),
  ('financial_receipts', 'financial_receipts', false)
on conflict (id) do nothing;

create or replace function public.storage_project_id(p_name text)
returns uuid
language sql
immutable
set search_path = ''
as $$
  select case
    when split_part(p_name, '/', 1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    then split_part(p_name, '/', 1)::uuid
    else null
  end;
$$;

create policy "Project members can view published photographs"
on storage.objects for select
to authenticated
using (
  bucket_id = 'project_photos'
  and public.is_project_member(public.storage_project_id(name))
);

create policy "Administrators can upload project photographs"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'project_photos'
  and (
    public.is_manager(public.storage_project_id(name))
    or public.is_project_administrator(public.storage_project_id(name))
  )
);

create policy "Project members can view published documents"
on storage.objects for select
to authenticated
using (
  bucket_id = 'project_documents'
  and public.is_project_member(public.storage_project_id(name))
);

create policy "Administrators can upload project documents"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'project_documents'
  and (
    public.is_manager(public.storage_project_id(name))
    or public.is_project_administrator(public.storage_project_id(name))
  )
);

create policy "Users can view their own avatar"
on storage.objects for select
to authenticated
using (
  bucket_id = 'member_avatars'
  and split_part(name, '/', 1) = auth.uid()::text
);

create policy "Users can upload their own avatar"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'member_avatars'
  and split_part(name, '/', 1) = auth.uid()::text
);

create policy "Financial administrators can view receipts"
on storage.objects for select
to authenticated
using (
  bucket_id = 'financial_receipts'
  and (
    public.is_manager(public.storage_project_id(name))
    or public.is_treasurer(public.storage_project_id(name))
  )
);

create policy "Financial administrators can upload receipts"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'financial_receipts'
  and (
    public.is_manager(public.storage_project_id(name))
    or public.is_treasurer(public.storage_project_id(name))
  )
);
