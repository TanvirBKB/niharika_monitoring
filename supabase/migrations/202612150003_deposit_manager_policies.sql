drop policy if exists "Administrators can view member deposits" on public.member_deposits;
drop policy if exists "Members can view own deposits" on public.member_deposits;
drop policy if exists "Administrators can create member deposits" on public.member_deposits;
drop policy if exists "Manager can approve or reject member deposits" on public.member_deposits;

create policy "Administrators can view member deposits"
on public.member_deposits for select
to authenticated
using (
  public.is_manager(project_id)
  or public.is_treasurer(project_id)
  or public.is_project_administrator(project_id)
  or member_id = auth.uid()
);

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

grant select, insert, update on public.member_deposits to authenticated;
