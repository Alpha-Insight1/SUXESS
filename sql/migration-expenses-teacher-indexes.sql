-- Speed up branch filters on expenses, students, teacher payments
create index if not exists idx_expenses_campus_date
  on public.expenses (campus_id, expense_date desc);
create index if not exists idx_expenses_date
  on public.expenses (expense_date desc);
create index if not exists idx_students_campus_status_created
  on public.students (campus_id, status, created_at desc);
create index if not exists idx_students_campus_class
  on public.students (campus_id, class_name);
create index if not exists idx_teacher_payments_campus_date
  on public.teacher_payments (campus_id, payment_date desc);
