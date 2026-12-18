import { createClient } from "@/lib/supabase/server";
import { formatCurrency, formatDate } from "@/lib/utils";
import { getCurrentProfile, campusFilter, isAdmin } from "@/lib/auth";
import { PrivateLessonForm } from "@/components/private-lessons/private-lesson-form";
import { ContractActions } from "@/components/private-lessons/contract-actions";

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

  // Not due first (top), then due (bottom). Within each group: newest lesson_date first.
  const list = [...(lessons || [])].sort((a: any, b: any) => {
    const aDue = isDue(a) ? 1 : 0;
    const bDue = isDue(b) ? 1 : 0;
    if (aDue !== bDue) return aDue - bDue;
    return (b.lesson_date || "").localeCompare(a.lesson_date || "");
  });

  const todayProfit = list
    .filter((r) => r.lesson_date === today)
    .reduce((s, r) => s + profitOf(r), 0);
  const monthProfit = list
    .filter((r) => r.lesson_date >= monthStart)
    .reduce((s, r) => s + profitOf(r), 0);
  const dueList = list.filter((r) => isDue(r));
  const monthPaid = list
    .filter((r) => r.lesson_date >= monthStart)
    .reduce((s, r) => s + Number(r.amount_paid || 0), 0);

  const pendingContracts = list.reduce((n, r: any) => {
    const cs = r.private_lesson_contracts || [];
    return n + cs.filter((c: any) => c.status === "pending").length;
  }, 0);

  return (
    <div>
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Private lessons</h1>
          <p className="text-gray-500 mt-1">
            Active lessons on top · due lessons marked and listed below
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

      {dueList.length > 0 && (
        <div className="mb-4 px-4 py-3 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-900">
          <strong>{dueList.length}</strong> private lesson
          {dueList.length > 1 ? "s are" : " is"} due — shown at the bottom of the
          list with a Due badge.
        </div>
      )}

      <div className="bg-white border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
                <th className="px-3 py-3 font-medium">Date</th>
                <th className="px-3 py-3 font-medium">Parent / Student</th>
                <th className="px-3 py-3 font-medium">Teachers &amp; contracts</th>
                <th className="px-3 py-3 font-medium text-right">Paid</th>
                <th className="px-3 py-3 font-medium text-right">Teacher</th>
                <th className="px-3 py-3 font-medium text-right">Profit</th>
                <th className="px-3 py-3 font-medium">Due</th>
                {admin && <th className="px-3 py-3 font-medium">Campus</th>}
              </tr>
            </thead>
            <tbody className="divide-y">
              {list.length === 0 ? (
                <tr>
                  <td
                    colSpan={admin ? 8 : 7}
                    className="px-3 py-10 text-center text-gray-400"
                  >
                    No private lessons yet. Record one to get started.
                  </td>
                </tr>
              ) : (
                list.map((r: any) => {
                  const profit = profitOf(r);
                  const c = r.campuses as {
                    short_name?: string;
                    name?: string;
                  } | null;
                  const contracts = r.private_lesson_contracts || [];
                  const due = isDue(r);
                  const dueLabel = r.due_date || r.contract_due_date;

                  return (
                    <tr
                      key={r.id}
                      className={`align-top ${
                        due ? "bg-amber-50/60 hover:bg-amber-50" : "hover:bg-gray-50"
                      }`}
                    >
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        {formatDate(r.lesson_date)}
                        {due && (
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
                        {r.parent_address && (
                          <div className="text-xs text-gray-400 truncate max-w-[180px]">
                            {r.parent_address}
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
                                {t.teach_day ? ` · ${t.teach_day}` : ""}
                                {t.teach_hours ? ` ${t.teach_hours}` : ""}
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
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
