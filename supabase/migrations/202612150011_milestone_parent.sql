alter table public.milestones
  add column if not exists parent_milestone_id uuid
  references public.milestones(id) on delete cascade;

create index if not exists milestones_parent_idx
  on public.milestones(parent_milestone_id);
