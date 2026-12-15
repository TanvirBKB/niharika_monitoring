drop policy if exists "Managers can modify projects" on public.projects;

create policy "Managers can modify projects"
on public.projects for update
to authenticated
using (public.is_manager(id))
with check (public.is_manager(id));

grant update on public.projects to authenticated;
