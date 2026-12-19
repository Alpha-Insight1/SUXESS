import { createClient } from "@/lib/supabase/server";
import { formatCurrency, formatDate } from "@/lib/utils";
import { getCurrentProfile, campusFilter, isAdmin } from "@/lib/auth";
import { PrivateLessonForm } from "@/components/private-lessons/private-lesson-form";
import { ContractActions } from "@/components/private-lessons/contract-actions";
import { PrivateLessonActions } from "@/components/private-lessons/private-lesson-actions";
import { CollapsibleSection } from "@/components/ui/collapsible-section";

export default async function PrivateLessonsPage() {
  const supabase = await createClient();
  const profile = await getCurrentProfile();
  const lockedCampus = campusFilter(profile);
  const admin = isAdmin(profile);

  let campusesQuery = supabase
    .from("campuses")
    .select("id, name, short_name")
    .eq("is_active", true);
  if (lockedCampus) campusesQuery = campusesQuery.eq("id", lockedCampus);

  let lessonsQuery = supabase
    .from("private_lessons")
    .select(
      `id, parent_name, parent_phone, parent_address, student_name, amount_paid, teacher_name, teacher_amount, teachers, lesson_date, due_date, contract_due_date, notes,
       campuses(short_name, name),
       private_lesson_contracts (
         id, teacher_name, teacher_amount, teacher_phone, contract_token, status, signed_at, signed_name
       )`
    )
    .order("lesson_date", { ascending: false })
    .limit(300);
  if (lockedCampus) lessonsQuery = lessonsQuery.eq("campus_id", lockedCampus);

  const [{ data: campuses }, { data: lessons }] = await Promise.all([
    campusesQuery,
    lessonsQuery,
  ]);

  const today = new Date().toISOString().slice(0, 10);
  const monthStart = today.slice(0, 7) + "-01";

  const profitOf = (r: any) =>
    Number(r.amount_paid || 0) - Number(r.teacher_amount || 0);

  const isDue = (r: any) => {
    const d = r.due_date || r.contract_due_date;
    return !!d && d <= today;
  };

  const all = lessons || [];
  const activeList = all
    .filter((r) => !isDue(r))
    .sort((a: any, b: any) =>
      (b.lesson_date || "").localeCompare(a.lesson_date || "")
    );
  const dueList = all
    .filter((r) => isDue(r))
    .sort((a: any, b: any) =>
      (b.lesson_date || "").localeCompare(a.lesson_date || "")
    );

  const todayProfit = all
    .filter((r) => r.lesson_date === today)
    .reduce((s, r) => s + profitOf(r), 0);
  const monthProfit = all
    .filter((r) => r.lesson_date >= monthStart)
    .reduce((s, r) => s + profitOf(r), 0);
  const pendingContracts = all.reduce((n, r: any) => {
    const cs = r.private_lesson_contracts || [];
    return n + cs.filter((c: any) => c.status === "pending").length;
  }, 0);

  function LessonTable({
    rows,
    showDueBadge,
  }: {
    rows: any[];
    showDueBadge?: boolean;
  }) {
    if (rows.length === 0) {
      return (
        <p className="px-4 py-8 text-center text-sm text-gray-400">No records</p>
      );
    }
    return (
      <div className="overflow-x-auto max-h-[28rem] overflow-y-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-gray-50 z-10">
            <tr className="text-left text-xs uppercase tracking-wide text-gray-500">
              <th className="px-3 py-3 font-medium">Date</th>
              <th className="px-3 py-3 font-medium">Parent / Student</th>
              <th className="px-3 py-3 font-medium">Teachers &amp; contracts</th>
              <th className="px-3 py-3 font-medium text-right">Paid</th>
              <th className="px-3 py-3 font-medium text-right">Teacher</th>
              <th className="px-3 py-3 font-medium text-right">Profit</th>
              <th className="px-3 py-3 font-medium">Due</th>
              {admin && <th className="px-3 py-3 font-medium">Campus</th>}
              <th className="px-3 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((r: any) => {
              const profit = profitOf(r);
              const c = r.campuses as {
                short_name?: string;
                name?: string;
              } | null;
              const contracts = r.private_lesson_contracts || [];
              const dueLabel = r.due_date || r.contract_due_date;
              return (
                <tr
                  key={r.id}
                  className={`align-top ${
                    showDueBadge
                      ? "bg-amber-50/50 hover:bg-amber-50"
                      : "hover:bg-gray-50"
                  }`}
                >
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    {formatDate(r.lesson_date)}
                    {showDueBadge && (
                      <span className="mt-1 block w-fit text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-amber-200 text-amber-900">
                        Due
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="font-medium">{r.parent_name}</div>
                    {r.student_name && (
                      <div className="text-xs text-gray-500">
                        Student: {r.student_name}
                      </div>
                    )}
                    {r.parent_phone && (
                      <div className="text-xs text-brand-green font-medium">
                        <a href={`tel:${r.parent_phone}`}>{r.parent_phone}</a>
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-2.5 min-w-[200px]">
                    {contracts.length > 0 ? (
                      <ContractActions contracts={contracts} />
                    ) : Array.isArray(r.teachers) && r.teachers.length > 0 ? (
                      <ul className="text-xs space-y-0.5">
                        {r.teachers.map((t: any, i: number) => (
                          <li key={i}>
                            {t.name}: {formatCurrency(Number(t.amount || 0))}
                            {(Array.isArray(t.teach_days) && t.teach_days.length ? t.teach_days.join(", ") : t.teach_day) ? ` · ${Array.isArray(t.teach_days) && t.teach_days.length ? t.teach_days.join(", ") : t.teach_day}` : ""}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <span className="text-xs">{r.teacher_name}</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-right whitespace-nowrap">
                    {formatCurrency(Number(r.amount_paid || 0))}
                  </td>
                  <td className="px-3 py-2.5 text-right whitespace-nowrap">
                    {formatCurrency(Number(r.teacher_amount || 0))}
                  </td>
                  <td
                    className={`px-3 py-2.5 text-right font-bold whitespace-nowrap ${
                      profit >= 0 ? "text-green-700" : "text-red-700"
                    }`}
                  >
                    {formatCurrency(profit)}
                  </td>
                  <td className="px-3 py-2.5 text-xs whitespace-nowrap">
                    {dueLabel ? formatDate(dueLabel) : "—"}
                  </td>
                  {admin && (
                    <td className="px-3 py-2.5 text-xs">
                      {c?.short_name || c?.name || "—"}
                    </td>
                  )}
                  <td className="px-3 py-2.5">
                    <PrivateLessonActions
                      lesson={{
                        id: r.id,
                        parent_name: r.parent_name,
                        parent_phone: r.parent_phone,
                        parent_address: r.parent_address,
                        student_name: r.student_name,
                        amount_paid: Number(r.amount_paid || 0),
                        teacher_name: r.teacher_name,
                        teacher_amount: Number(r.teacher_amount || 0),
                        teachers: r.teachers,
                        lesson_date: r.lesson_date,
                        due_date: r.due_date,
                        contract_due_date: r.contract_due_date,
                        notes: r.notes,
                      }}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Private lessons</h1>
          <p className="text-gray-500 mt-1">
            Active lessons first · due lessons listed separately below
          </p>
        </div>
        <PrivateLessonForm
          campuses={campuses || []}
          lockedCampusId={lockedCampus}
        />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <div className="bg-white border rounded-xl p-4">
          <p className="text-xs text-gray-500 uppercase tracking-wide">
            Today&apos;s profit
          </p>
          <p className="text-xl font-bold text-green-800 mt-1">
            {formatCurrency(todayProfit)}
          </p>
        </div>
        <div className="bg-white border rounded-xl p-4">
          <p className="text-xs text-gray-500 uppercase tracking-wide">
            Month profit
          </p>
          <p className="text-xl font-bold text-green-800 mt-1">
            {formatCurrency(monthProfit)}
          </p>
        </div>
        <div className="bg-white border rounded-xl p-4">
          <p className="text-xs text-gray-500 uppercase tracking-wide">Due now</p>
          <p
            className={`text-xl font-bold mt-1 ${
              dueList.length > 0 ? "text-amber-600" : "text-gray-900"
            }`}
          >
            {dueList.length}
          </p>
        </div>
        <div className="bg-white border rounded-xl p-4">
          <p className="text-xs text-gray-500 uppercase tracking-wide">
            Pending signatures
          </p>
          <p
            className={`text-xl font-bold mt-1 ${
              pendingContracts > 0 ? "text-amber-600" : "text-gray-900"
            }`}
          >
            {pendingContracts}
          </p>
        </div>
      </div>

      <div className="space-y-4">
        <CollapsibleSection
          title="Active private lessons"
          subtitle="Not due — newest first"
          count={activeList.length}
          defaultOpen
        >
          <LessonTable rows={activeList} />
        </CollapsibleSection>

        <CollapsibleSection
          title="Due private lessons"
          subtitle="Payment or contract due on or before today"
          count={dueList.length}
          defaultOpen={dueList.length > 0}
        >
          <LessonTable rows={dueList} showDueBadge />
        </CollapsibleSection>
      </div>
    </div>
  );
}
