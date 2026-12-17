create table if not exists public.membership_requests (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete restrict,
  email text not null,
  full_name text not null,
  phone text,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  requested_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references public.profiles(id) on delete set null,
  rejection_reason text,
  user_id uuid references public.profiles(id) on delete set null
);

create index if not exists membership_requests_project_status_idx
  on public.membership_requests(project_id, status, requested_at desc);

alter table public.membership_requests enable row level security;

drop policy if exists "Managers can view membership requests" on public.membership_requests;
drop policy if exists "Managers can review membership requests" on public.membership_requests;

create policy "Managers can view membership requests"
on public.membership_requests for select
to authenticated
using (public.is_manager(project_id));

create policy "Managers can review membership requests"
on public.membership_requests for update
to authenticated
using (public.is_manager(project_id))
with check (public.is_manager(project_id));

grant select, insert, update on public.membership_requests to authenticated;

create or replace function public.request_project_access(
  p_email text,
  p_full_name text,
  p_phone text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_project_id uuid;
  v_request_id uuid;
begin
  if length(trim(coalesce(p_email, ''))) < 3
     or position('@' in p_email) = 0
     or length(trim(coalesce(p_full_name, ''))) < 2 then
    raise exception 'Invalid access request';
  end if;

  select id
  into v_project_id
  from public.projects
  where status = 'active'
  order by created_at
  limit 1;

  if v_project_id is null then
    raise exception 'No active project';
  end if;

  select id
  into v_request_id
  from public.membership_requests
  where project_id = v_project_id
    and lower(email) = lower(trim(p_email))
    and status = 'pending'
  limit 1;

  if v_request_id is not null then
    return v_request_id;
  end if;

  insert into public.membership_requests (
    project_id,
    email,
    full_name,
    phone
  )
  values (
    v_project_id,
    lower(trim(p_email)),
    trim(p_full_name),
    nullif(trim(coalesce(p_phone, '')), '')
  )
  returning id into v_request_id;

  return v_request_id;
end;
$$;

revoke all on function public.request_project_access(text, text, text) from public;
grant execute on function public.request_project_access(text, text, text) to anon, authenticated;

notify pgrst, 'reload schema';
