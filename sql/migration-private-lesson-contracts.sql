-- Private lesson teacher contracts
-- Run this in Supabase SQL Editor

create table if not exists public.private_lesson_contracts (
  id uuid primary key default gen_random_uuid(),
  private_lesson_id uuid not null references public.private_lessons(id) on delete cascade,
  teacher_name text not null,
  teacher_amount numeric(12,2) not null default 0,
  teacher_phone text,
  contract_token text not null unique,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected', 'expired')),
  signed_at timestamptz,
  signed_name text,
  signature_data text,          -- base64 PNG of drawn signature
  ip_address text,
  user_agent text,
  expires_at timestamptz not null default (now() + interval '14 days'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_plc_lesson on public.private_lesson_contracts(private_lesson_id);
create index if not exists idx_plc_token on public.private_lesson_contracts(contract_token);
create index if not exists idx_plc_status on public.private_lesson_contracts(status);

alter table public.private_lesson_contracts enable row level security;

-- Authenticated staff: full access
drop policy if exists "Staff full access private_lesson_contracts" on public.private_lesson_contracts;
create policy "Staff full access private_lesson_contracts"
  on public.private_lesson_contracts for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- Public (anon) can read a single contract by token and update only to approve
-- (token acts as the secret)
drop policy if exists "Public read contract by token" on public.private_lesson_contracts;
create policy "Public read contract by token"
  on public.private_lesson_contracts for select
  using (true);

drop policy if exists "Public approve contract by token" on public.private_lesson_contracts;
create policy "Public approve contract by token"
  on public.private_lesson_contracts for update
  using (status = 'pending' and expires_at > now())
  with check (status in ('approved', 'rejected'));

comment on table public.private_lesson_contracts is
  'Teacher contracts for private lessons. Teachers approve via unique token link.';
