-- Snapshot fields so the public teacher link does not need to join private_lessons (RLS)
-- Run in Supabase SQL Editor

alter table public.private_lesson_contracts
  add column if not exists parent_name text,
  add column if not exists parent_phone text,
  add column if not exists parent_address text,
  add column if not exists student_name text,
  add column if not exists teacher_address text,
  add column if not exists teach_days text,
  add column if not exists teach_hours text,
  add column if not exists lesson_date date,
  add column if not exists contract_due_date date,
  add column if not exists campus_label text,
  add column if not exists notes text,
  add column if not exists used_at timestamptz;

comment on column public.private_lesson_contracts.used_at is
  'Set when teacher completes signature — link becomes one-time and closed';

-- Public may only UPDATE while still pending (already enforced); after approve, used_at is set
