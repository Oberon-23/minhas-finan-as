-- =====================================================================
-- Casal Finanças: schema do Supabase
-- Cole TUDO no SQL Editor do Supabase e execute uma vez.
-- ANTES: troque os dois e-mails da seção "1. Quem pode entrar".
-- =====================================================================

-- 1. Quem pode entrar --------------------------------------------------
create table if not exists public.allowed_emails (
  email text primary key
);
alter table public.allowed_emails enable row level security; -- sem policies = ninguém lê pela API

insert into public.allowed_emails (email) values
  ('EMAIL_DO_BRENO@exemplo.com'),
  ('EMAIL_DA_ERICKA@exemplo.com')
on conflict do nothing;

-- 2. Tabelas -------------------------------------------------------------
create table if not exists public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Nossa casa',
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  kind text not null check (kind in ('expense', 'income')),
  amount numeric(12, 2) not null check (amount > 0),
  category text not null,
  description text not null default '',
  date date not null default current_date,
  paid_by uuid references public.profiles (id) on delete set null,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists transactions_household_date_idx
  on public.transactions (household_id, date desc);

create table if not exists public.bills (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  name text not null,
  amount numeric(12, 2) not null default 0 check (amount >= 0),
  due_day int not null check (due_day between 1 and 31),
  cadence text not null default 'monthly' check (cadence in ('monthly', 'annual')),
  annual_month int check (annual_month between 1 and 12),
  category text not null default 'Casa',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.bill_payments (
  id uuid primary key default gen_random_uuid(),
  bill_id uuid not null references public.bills (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  month text not null check (month ~ '^\d{4}-\d{2}$'),
  transaction_id uuid references public.transactions (id) on delete set null,
  paid_at timestamptz not null default now(),
  unique (bill_id, month)
);

create table if not exists public.budgets (
  household_id uuid not null references public.households (id) on delete cascade,
  category text not null,
  monthly_limit numeric(12, 2) not null check (monthly_limit > 0),
  primary key (household_id, category)
);

-- 3. Cadastro restrito -----------------------------------------------------
-- Qualquer tentativa de criar conta com e-mail fora da lista é bloqueada
-- aqui no banco, mesmo que o cadastro público esteja aberto.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  hh uuid;
begin
  if not exists (
    select 1 from public.allowed_emails where lower(email) = lower(new.email)
  ) then
    raise exception 'Este e-mail não tem acesso ao app.';
  end if;

  select id into hh from public.households order by created_at limit 1;
  if hh is null then
    insert into public.households default values returning id into hh;
  end if;

  insert into public.profiles (id, household_id, name)
  values (
    new.id,
    hh,
    coalesce(nullif(new.raw_user_meta_data ->> 'name', ''), split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  before insert on auth.users
  for each row execute function public.handle_new_user();

-- 4. Segurança por linha (RLS) ---------------------------------------------
create or replace function public.my_household()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select household_id from public.profiles where id = auth.uid()
$$;

alter table public.households enable row level security;
alter table public.profiles enable row level security;
alter table public.transactions enable row level security;
alter table public.bills enable row level security;
alter table public.bill_payments enable row level security;
alter table public.budgets enable row level security;

create policy "households: ver a minha" on public.households
  for select using (id = public.my_household());

create policy "profiles: ver os da casa" on public.profiles
  for select using (household_id = public.my_household());
create policy "profiles: editar o meu" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

create policy "transactions: tudo da casa" on public.transactions
  for all using (household_id = public.my_household())
  with check (household_id = public.my_household());

create policy "bills: tudo da casa" on public.bills
  for all using (household_id = public.my_household())
  with check (household_id = public.my_household());

create policy "bill_payments: tudo da casa" on public.bill_payments
  for all using (household_id = public.my_household())
  with check (household_id = public.my_household());

create policy "budgets: tudo da casa" on public.budgets
  for all using (household_id = public.my_household())
  with check (household_id = public.my_household());
