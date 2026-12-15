drop policy if exists "Project members can view own membership" on public.project_members;
drop policy if exists "Managers can view memberships" on public.project_members;

create policy "Users can view own project membership"
on public.project_members for select
to authenticated
using (user_id = auth.uid());

create policy "Managers can view project memberships"
on public.project_members for select
to authenticated
using (public.is_manager(project_id));

grant select on public.project_members to authenticated;
