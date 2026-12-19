import { createClient } from "@/lib/supabase/server";
import { formatCurrency, formatDate } from "@/lib/utils";
import { ExpenseForm } from "@/components/expenses/expense-form";
import Link from "next/link";
import { getCurrentProfile, campusFilter, isAdmin } from "@/lib/auth";
import { ExportExpenses } from "@/components/expenses/export-expenses";
import { ExpenseActions } from "@/components/expenses/expense-actions";
import { CollapsibleSection } from "@/components/ui/collapsible-section";

function monthKey(dateStr: string | null | undefined) {
  if (!dateStr) return "Unknown";
  return String(dateStr).slice(0, 7); // YYYY-MM
}

function monthLabel(key: string) {
  if (!key || key === "Unknown") return "Unknown date";
  const [y, m] = key.split("-");
  const d = new Date(Number(y), Number(m) - 1, 1);
  return d.toLocaleDateString("en-NG", { month: "long", year: "numeric" });
}

export default async function ExpensesPage({
  searchParams,
}: {
  searchParams: Promise<{ campus?: string; month?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  const profile = await getCurrentProfile();
  const lockedCampus = campusFilter(profile);
  const admin = isAdmin(profile);
  const activeCampus = lockedCampus || params.campus || undefined;

  let campusesQuery = supabase
    .from("campuses")
    .select("id, name, short_name")
    .eq("is_active", true)
    .order("name");
  if (lockedCampus) campusesQuery = campusesQuery.eq("id", lockedCampus);

  // Select only needed columns — faster than *
  let query = supabase
    .from("expenses")
    .select(
      "id, description, amount, category, expense_date, payment_method, notes, campus_id, created_at, campuses(short_name, name)"
    )
    .order("expense_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(activeCampus ? 250 : 150);

  if (activeCampus) query = query.eq("campus_id", activeCampus);

  const [{ data: campuses }, { data: expenses }] = await Promise.all([
    campusesQuery,
    query,
  ]);

  const list = expenses || [];
  const total = list.reduce((sum, e) => sum + Number(e.amount || 0), 0);

  // Branch totals (overall for listed rows)
  const byBranch = new Map<string, { name: string; total: number; count: number }>();
  for (const e of list) {
    const c = Array.isArray(e.campuses) ? e.campuses[0] : e.campuses;
    const name = (c as any)?.short_name || (c as any)?.name || "Unknown";
    const prev = byBranch.get(name) || { name, total: 0, count: 0 };
    prev.total += Number(e.amount || 0);
    prev.count += 1;
    byBranch.set(name, prev);
  }
  const branchTotals = Array.from(byBranch.values()).sort((a, b) =>
    a.name.localeCompare(b.name)
  );

  // Group by month (newest first)
  const byMonth = new Map<string, typeof list>();
  for (const e of list) {
    const k = monthKey(e.expense_date);
    if (!byMonth.has(k)) byMonth.set(k, []);
    byMonth.get(k)!.push(e);
  }
  const months = Array.from(byMonth.keys()).sort((a, b) => b.localeCompare(a));

  // Optional: focus one month via ?month=YYYY-MM
  const focusMonth = params.month && byMonth.has(params.month) ? params.month : null;

  function campusHref(campusId?: string) {
    const p = new URLSearchParams();
    if (campusId) p.set("campus", campusId);
    if (params.month) p.set("month", params.month);
    const qs = p.toString();
    return qs ? `/expenses?${qs}` : "/expenses";
  }

  return (
    <div>
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Branch Expenses</h1>
          <p className="text-gray-500 mt-1">
            {admin
              ? "Overall by branch · breakdown by month"
              : `Expenses for ${profile?.campuses?.short_name || "your campus"} · by month`}
          </p>
        </div>
        <ExportExpenses expenses={list} />
      </div>

      <div className="mb-8">
        <ExpenseForm
          campuses={campuses || []}
          lockedCampusId={lockedCampus || undefined}
        />
      </div>

      {admin && (
        <div className="flex flex-wrap gap-3 mb-4">
          <Link
            href={campusHref()}
            className={`px-4 py-2 rounded-lg text-sm font-medium border ${
              !params.campus
                ? "bg-brand-green text-white border-brand-green"
                : "bg-white text-gray-700 border-gray-300"
            }`}
          >
            All campuses
          </Link>
          {(campuses || []).map((c: any) => (
            <Link
              key={c.id}
              href={campusHref(c.id)}
              className={`px-4 py-2 rounded-lg text-sm font-medium border ${
                params.campus === c.id
                  ? "bg-brand-green text-white border-brand-green"
                  : "bg-white text-gray-700 border-gray-300"
              }`}
            >
              {c.short_name || c.name}
            </Link>
          ))}
        </div>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <div className="bg-white border rounded-xl p-4">
          <p className="text-xs text-gray-500 uppercase tracking-wide">
            Listed total
          </p>
          <p className="text-xl font-bold text-gray-900 mt-1">
            {formatCurrency(total)}
          </p>
          <p className="text-xs text-gray-400 mt-0.5">{list.length} records</p>
        </div>
        {branchTotals.slice(0, 3).map((b) => (
          <div key={b.name} className="bg-white border rounded-xl p-4">
            <p className="text-xs text-gray-500 uppercase tracking-wide truncate">
              {b.name}
            </p>
            <p className="text-xl font-bold text-brand-green mt-1">
              {formatCurrency(b.total)}
            </p>
            <p className="text-xs text-gray-400 mt-0.5">{b.count} expenses</p>
          </div>
        ))}
      </div>

      {/* Month chips */}
      {months.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-4">
          <Link
            href={campusHref(params.campus)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border ${
              !focusMonth
                ? "bg-gray-900 text-white border-gray-900"
                : "bg-white text-gray-600 border-gray-300"
            }`}
          >
            All months
          </Link>
          {months.map((m) => {
            const rows = byMonth.get(m)!;
            const mTotal = rows.reduce((s, e) => s + Number(e.amount || 0), 0);
            const p = new URLSearchParams();
            if (params.campus) p.set("campus", params.campus);
            p.set("month", m);
            return (
              <Link
                key={m}
                href={`/expenses?${p.toString()}`}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border ${
                  focusMonth === m
                    ? "bg-brand-green text-white border-brand-green"
                    : "bg-white text-gray-600 border-gray-300 hover:border-brand-green"
                }`}
              >
                {monthLabel(m)} · {formatCurrency(mTotal)}
              </Link>
            );
          })}
        </div>
      )}

      {/* Monthly collapsible sections */}
      <div className="space-y-3">
        {(focusMonth ? [focusMonth] : months).map((m, idx) => {
          const rows = byMonth.get(m) || [];
          const mTotal = rows.reduce((s, e) => s + Number(e.amount || 0), 0);

          // Per-branch totals inside this month
          const monthBranch = new Map<string, number>();
          for (const e of rows) {
            const c = Array.isArray(e.campuses) ? e.campuses[0] : e.campuses;
            const name = (c as any)?.short_name || (c as any)?.name || "—";
            monthBranch.set(name, (monthBranch.get(name) || 0) + Number(e.amount || 0));
          }
          const branchLine = Array.from(monthBranch.entries())
            .map(([n, t]) => `${n}: ${formatCurrency(t)}`)
            .join(" · ");

          return (
            <CollapsibleSection
              key={m}
              title={monthLabel(m)}
              subtitle={branchLine || undefined}
              count={rows.length}
              defaultOpen={idx === 0 || !!focusMonth}
            >
              <div className="px-4 py-2 bg-gray-50 border-b text-sm flex flex-wrap gap-3 justify-between">
                <span className="text-gray-600">
                  {rows.length} expense{rows.length === 1 ? "" : "s"}
                </span>
                <span className="font-bold text-gray-900">
                  Month total: {formatCurrency(mTotal)}
                </span>
              </div>
              <div className="overflow-auto max-h-[28rem]">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-white text-left text-xs uppercase tracking-wide text-gray-500 border-b">
                    <tr>
                      <th className="px-3 py-2.5 font-medium">Date</th>
                      <th className="px-3 py-2.5 font-medium">Description</th>
                      <th className="px-3 py-2.5 font-medium">Category</th>
                      {admin && !activeCampus && (
                        <th className="px-3 py-2.5 font-medium">Campus</th>
                      )}
                      <th className="px-3 py-2.5 font-medium text-right">Amount</th>
                      <th className="px-3 py-2.5 font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {rows.map((e: any) => {
                      const c = Array.isArray(e.campuses)
                        ? e.campuses[0]
                        : e.campuses;
                      return (
                        <tr key={e.id} className="hover:bg-gray-50">
                          <td className="px-3 py-2 whitespace-nowrap">
                            {formatDate(e.expense_date)}
                          </td>
                          <td className="px-3 py-2">
                            <div className="font-medium text-gray-900">
                              {e.description}
                            </div>
                            {e.notes && (
                              <div className="text-xs text-gray-400 truncate max-w-[16rem]">
                                {e.notes}
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-2 text-gray-600">
                            {e.category || "—"}
                          </td>
                          {admin && !activeCampus && (
                            <td className="px-3 py-2 text-xs">
                              {c?.short_name || c?.name || "—"}
                            </td>
                          )}
                          <td className="px-3 py-2 text-right font-semibold whitespace-nowrap">
                            {formatCurrency(Number(e.amount || 0))}
                          </td>
                          <td className="px-3 py-2">
                            <ExpenseActions expense={e} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CollapsibleSection>
          );
        })}

        {list.length === 0 && (
          <div className="bg-white border rounded-xl px-4 py-12 text-center text-gray-400 text-sm">
            No expenses recorded yet for this filter.
          </div>
        )}
      </div>
    </div>
  );
}
