# Supabase setup — Phase 2

You do not need to share passwords or secret keys.

## 1. Create the Supabase project

1. Open https://supabase.com/dashboard.
2. Select **New project**.
3. Choose an organization.
4. Enter a project name, for example `Niharika Housing`.
5. Create and record a database password for backup and CLI use.
6. Choose a region close to Bangladesh.
7. Wait until the project status is ready.

Do not send the database password or service-role key in chat.

## Private member-account key

Member account creation requires a server-only secret.

1. Open **Project Settings → API Keys**.
2. Copy the **Secret key** or legacy `service_role` key.
3. Open `.env.local` in the project root.
4. Add this line:

```text
SUPABASE_SERVICE_ROLE_KEY=THE_KEY_YOU_COPIED_LOCALLY
```

Replace the text only in `.env.local`. Never commit this file or paste the key into chat.

## 2. Get only the public connection values

1. In Supabase, open **Project Settings**.
2. Open **API**.
3. Copy the **Project URL**.
4. Copy the **Publishable key**.

Never copy or place a `service_role` key in this Next.js project.

Create `.env.local` in the project root with:

```text
NEXT_PUBLIC_SUPABASE_URL=YOUR_PROJECT_URL
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
```

This file is ignored by Git.

## 3. Apply the database migration

The safe migration file is:

```text
supabase/migrations/202612130001_phase2_security.sql
```

In Supabase Dashboard:

1. Open **SQL Editor**.
2. Open **New query**.
3. Paste the complete migration file.
4. Review it.
5. Select **Run**.

This migration creates the base profiles, membership, role, project, audit, and storage-bucket structures. It does not create real members or financial data.

## 4. Create the first administrator

1. Open **Authentication → Users**.
2. Select **Add user**.
3. Create the first manager using the correct email and an initial temporary password.
4. Copy the new user's UUID.
5. Open **SQL Editor** and create a project plus assign the manager.

Example, replace the UUID:

```sql
insert into public.projects (name_en, name_bn)
values ('Green Valley Housing', 'গ্রিন ভ্যালি হাউজিং')
returning id;
```

Then, using the returned project UUID and user UUID:

```sql
insert into public.project_members (project_id, user_id, member_number)
values ('PROJECT_UUID', 'MANAGER_USER_UUID', 'ADM-001');

insert into public.user_roles (project_id, user_id, role)
values ('PROJECT_UUID', 'MANAGER_USER_UUID', 'manager');
```

The migration also creates an authenticated user's profile automatically.
