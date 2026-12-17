alter table public.milestones
  add column if not exists deleted_at timestamptz,
  add column if not exists deleted_by uuid references public.profiles(id) on delete set null,
  add column if not exists reset_reason text;

create index if not exists milestones_deleted_idx
  on public.milestones(project_id, deleted_at);
