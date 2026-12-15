create table public.financial_heads (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete restrict,
  name_en text not null,
  name_bn text not null,
  type text not null check (type in ('income', 'expense')),
  is_active boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, name_en)
);

create table public.financial_transactions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete restrict,
  head_id uuid not null references public.financial_heads(id) on delete restrict,
  member_id uuid references public.profiles(id) on delete restrict,
  transaction_type text not null check (transaction_type in ('income', 'expense', 'refund', 'adjustment')),
  amount numeric(14,2) not null check (amount >= 0),
  transaction_date date not null,
  payment_method text not null,
  reference_number text,
  description text,
  entered_by uuid not null references public.profiles(id) on delete restrict,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  approved_by uuid references public.profiles(id) on delete set null,
  approved_at timestamptz,
  rejection_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index financial_heads_project_idx on public.financial_heads(project_id, type);
create index financial_transactions_project_status_idx
  on public.financial_transactions(project_id, status, transaction_date desc);

create trigger financial_heads_updated_at before update on public.financial_heads
for each row execute function public.set_updated_at();
create trigger financial_transactions_updated_at before update on public.financial_transactions
for each row execute function public.set_updated_at();

alter table public.financial_heads enable row level security;
alter table public.financial_transactions enable row level security;

create policy "Administrators can view financial heads"
on public.financial_heads for select
to authenticated
using (
  public.is_manager(project_id)
  or public.is_treasurer(project_id)
  or public.is_project_administrator(project_id)
);

create policy "Managers and treasurers can manage financial heads"
on public.financial_heads for all
to authenticated
using (
  public.is_manager(project_id)
  or public.is_treasurer(project_id)
)
with check (
  public.is_manager(project_id)
  or public.is_treasurer(project_id)
);

create policy "Administrators can view financial transactions"
on public.financial_transactions for select
to authenticated
using (
  public.is_manager(project_id)
  or public.is_treasurer(project_id)
  or public.is_project_administrator(project_id)
);

create policy "Administrators can create financial transactions"
on public.financial_transactions for insert
to authenticated
with check (
  (
    public.is_manager(project_id)
    or public.is_treasurer(project_id)
    or public.is_project_administrator(project_id)
  )
  and entered_by = auth.uid()
);

create policy "Manager can approve financial transactions"
on public.financial_transactions for update
to authenticated
using (public.is_manager(project_id))
with check (public.is_manager(project_id));

grant select, insert, update on public.financial_heads to authenticated;
grant select, insert, update on public.financial_transactions to authenticated;

insert into public.financial_heads (project_id, name_en, name_bn, type)
select
  p.id,
  values.name_en,
  values.name_bn,
  values.type
from public.projects p
cross join (
  values
    ('Member deposits', 'সদস্য জমা', 'income'),
    ('Bank interest', 'ব্যাংক মুনাফা', 'income'),
    ('Additional contributions', 'অতিরিক্ত চাঁদা', 'income'),
    ('Refunds', 'ফেরত', 'income'),
    ('Other income', 'অন্যান্য আয়', 'income'),
    ('Land purchase', 'জমি ক্রয়', 'expense'),
    ('Land registration', 'জমির নিবন্ধন', 'expense'),
    ('Legal expenses', 'আইনি ব্যয়', 'expense'),
    ('Meeting refreshments', 'মিটিং পানাহার', 'expense'),
    ('Transportation', 'পরিবহন', 'expense'),
    ('Construction materials', 'নির্মাণ সামগ্রী', 'expense'),
    ('Labour costs', 'শ্রমিক খরচ', 'expense'),
    ('Utilities', 'ইউটিলিটি', 'expense'),
    ('Administrative expenses', 'প্রশাসনিক ব্যয়', 'expense'),
    ('Other expenses', 'অন্যান্য ব্যয়', 'expense')
) as values(name_en, name_bn, type)
where p.status = 'active'
on conflict (project_id, name_en) do nothing;
