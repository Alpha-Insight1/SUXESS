-- Extra fields for private lesson contracts (parent address, schedule, contract due)
alter table public.private_lessons
  add column if not exists parent_address text,
  add column if not exists contract_due_date date;

comment on column public.private_lessons.parent_address is 'Parent residential / contact address for contracts';
comment on column public.private_lessons.contract_due_date is 'Date by which the teacher contract should be signed / lesson engagement ends';
comment on column public.private_lessons.teachers is
  'Array of {name, amount, phone?, address?, teach_day?, teach_hours?}';
