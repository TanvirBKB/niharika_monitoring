drop policy if exists "Managers can view roles" on public.user_roles;
drop policy if exists "Users can view own roles" on public.user_roles;
drop policy if exists "Managers can view project roles" on public.user_roles;

create policy "Users can view own roles"
on public.user_roles for select
to authenticated
using (user_id = auth.uid());

create policy "Managers can view project roles"
on public.user_roles for select
to authenticated
using (public.is_manager(project_id));

grant select on public.user_roles to authenticated;
