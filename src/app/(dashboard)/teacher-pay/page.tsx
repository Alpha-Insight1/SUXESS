import { createClient } from "@/lib/supabase/server";
import { formatCurrency } from "@/lib/utils";
import { getCurrentProfile, campusFilter, isAdmin } from "@/lib/auth";
import { TeacherPayForm } from "@/components/teacher-pay/teacher-pay-form";
import { TeacherPayActions } from "@/components/teacher-pay/teacher-pay-actions";
import { CollapsibleSection } from "@/components/ui/collapsible-section";

function campusLabel(p: any) {
  const c = Array.isArray(p.campuses) ? p.campuses[0] : p.campuses;
  return `${c?.short_name || ""} ${c?.name || ""}`.trim().toLowerCase();
}

function isArepo(p: any) {
  return campusLabel(p).includes("arepo");
}

function isOfada(p: any) {
  const L = campusLabel(p);
  return L.includes("ofada") || L.includes("mowe");
}

function sum(list: any[]) {
  return list.reduce((s, p) => s + Number(p.amount || 0), 0);
}

function monthKey(dateStr: string | null | undefined) {
  if (!dateStr) return "Unknown";
  return String(dateStr).slice(0, 7);
}

function monthLabel(key: string) {
  if (!key || key === "Unknown") return "Unknown date";
  const [y, m] = key.split("-");
  const d = new Date(Number(y), Number(m) - 1, 1);
  return d.toLocaleDateString("en-NG", { month: "long", year: "numeric" });
}

function PayTable({
  items,
  showCampus,
}: {
  items: any[];
  showCampus?: boolean;
}) {
  if (items.length === 0) {
    return (
      <p className="text-sm text-gray-400 px-2 py-6 text-center">
        No payments in this list.
      </p>
    );
  }
  return (
    <div className="overflow-auto max-h-[24rem]">
      <table className="w-full text-sm">
        <thead className="sticky top-0 bg-gray-50 text-gray-600 z-10">
          <tr>
            <th className="text-left px-4 py-2 font-medium">Date</th>
            <th className="text-left px-4 py-2 font-medium">Teacher</th>
            <th className="text-left px-4 py-2 font-medium">Period taught</th>
            <th className="text-left px-4 py-2 font-medium">Amount</th>
            <th className="text-left px-4 py-2 font-medium">Method</th>
            {showCampus && (
              <th className="text-left px-4 py-2 font-medium">Campus</th>
            )}
            <th className="text-left px-4 py-2 font-medium">Notes</th>
            <th className="text-left px-4 py-2 font-medium">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {items.map((p: any) => {
            const c = Array.isArray(p.campuses) ? p.campuses[0] : p.campuses;
            return (
              <tr key={p.id} className="hover:bg-gray-50">
                <td className="px-4 py-2 whitespace-nowrap">{p.payment_date}</td>
                <td className="px-4 py-2 font-medium">{p.teacher_name}</td>
                <td className="px-4 py-2">{p.period_taught}</td>
                <td className="px-4 py-2 font-semibold">
                  {formatCurrency(Number(p.amount || 0))}
                </td>
                <td className="px-4 py-2 capitalize">
                  {p.payment_method || "cash"}
                </td>
                {showCampus && (
                  <td className="px-4 py-2 text-xs">
                    {c?.short_name || c?.name || "—"}
                  </td>
                )}
                <td className="px-4 py-2 text-xs text-gray-500 max-w-[8rem] truncate">
                  {p.notes || "—"}
                </td>
                <td className="px-4 py-2">
                  <TeacherPayActions
                    payment={{
                      id: p.id,
                      teacher_name: p.teacher_name,
                      period_taught: p.period_taught,
                      amount: Number(p.amount || 0),
                      payment_method: p.payment_method || "cash",
                      payment_date: p.payment_date,
                      notes: p.notes,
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

function MonthlyGroups({
  items,
  showCampus,
  openFirst = true,
}: {
  items: any[];
  showCampus?: boolean;
  openFirst?: boolean;
}) {
  const byMonth = new Map<string, any[]>();
  for (const p of items) {
    const k = monthKey(p.payment_date);
    if (!byMonth.has(k)) byMonth.set(k, []);
    byMonth.get(k)!.push(p);
  }
  const months = Array.from(byMonth.keys()).sort((a, b) => b.localeCompare(a));

  if (months.length === 0) {
    return (
      <p className="text-sm text-gray-400 px-2 py-6 text-center">
        No payments recorded.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {months.map((m, idx) => {
        const rows = byMonth.get(m)!;
        const mTotal = sum(rows);
        return (
          <CollapsibleSection
            key={m}
            title={monthLabel(m)}
            subtitle={`${rows.length} payment${rows.length === 1 ? "" : "s"} · ${formatCurrency(mTotal)}`}
            count={rows.length}
            defaultOpen={openFirst && idx === 0}
          >
            <div className="px-4 py-2 bg-gray-50 border-b text-sm flex justify-between">
              <span className="text-gray-600">Month total</span>
              <span className="font-bold">{formatCurrency(mTotal)}</span>
            </div>
            <PayTable items={rows} showCampus={showCampus} />
          </CollapsibleSection>
        );
      })}
    </div>
  );
}

function BranchCard({
  name,
  todayItems,
  allItems,
}: {
  name: string;
  todayItems: any[];
  allItems: any[];
}) {
  const todayTotal = sum(todayItems);
  const allTotal = sum(allItems);
  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
      <div className="px-5 py-4 bg-brand-green text-white flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">{name}</h2>
          <p className="text-sm text-green-100">Teacher daily pay · by month</p>
        </div>
        <div className="flex gap-3 text-center">
          <div className="bg-white/15 rounded-lg px-3 py-1.5 min-w-[5.5rem]">
            <p className="text-[10px] uppercase text-green-100">Today</p>
            <p className="text-lg font-bold leading-tight">
              {formatCurrency(todayTotal)}
            </p>
            <p className="text-[10px] text-green-100">
              {todayItems.length} pay{todayItems.length === 1 ? "" : "s"}
            </p>
          </div>
          <div className="bg-white/15 rounded-lg px-3 py-1.5 min-w-[5.5rem]">
            <p className="text-[10px] uppercase text-green-100">Listed</p>
            <p className="text-lg font-bold leading-tight">
              {formatCurrency(allTotal)}
            </p>
            <p className="text-[10px] text-green-100">
              {allItems.length} record{allItems.length === 1 ? "" : "s"}
            </p>
          </div>
        </div>
      </div>
      <div className="p-4 space-y-4">
        {todayItems.length > 0 && (
          <div>
            <h3 className="text-sm font-semibold text-gray-800 mb-2">
              Paid today ({todayItems.length}) · {formatCurrency(todayTotal)}
            </h3>
            <PayTable items={todayItems} />
          </div>
        )}
        <div>
          <h3 className="text-sm font-semibold text-gray-800 mb-2">
            By month
          </h3>
          <MonthlyGroups items={allItems} />
        </div>
      </div>
    </div>
  );
}

export default async function TeacherPayPage() {
  const supabase = await createClient();
  const profile = await getCurrentProfile();
  const lockedCampus = campusFilter(profile);
  const admin = isAdmin(profile);

  let campusesQuery = supabase
    .from("campuses")
    .select("id, name, short_name")
    .eq("is_active", true);
  if (lockedCampus) campusesQuery = campusesQuery.eq("id", lockedCampus);

  let payQuery = supabase
    .from("teacher_payments")
    .select(
      "id, teacher_name, period_taught, amount, payment_method, payment_date, notes, campus_id, campuses(short_name, name)"
    )
    .order("payment_date", { ascending: false })
    .limit(lockedCampus ? 250 : 300);
  if (lockedCampus) payQuery = payQuery.eq("campus_id", lockedCampus);

  const [{ data: campuses }, payRes] = await Promise.all([
    campusesQuery,
    payQuery,
  ]);

  const list = payRes.data || [];
  const today = new Date().toISOString().slice(0, 10);

  const todayAll = list.filter((p: any) => p.payment_date === today);
  const todayTotal = sum(todayAll);

  const arepoAll = list.filter(isArepo);
  const ofadaAll = list.filter(isOfada);
  const otherAll = list.filter((p: any) => !isArepo(p) && !isOfada(p));

  const arepoToday = arepoAll.filter((p: any) => p.payment_date === today);
  const ofadaToday = ofadaAll.filter((p: any) => p.payment_date === today);
  const otherToday = otherAll.filter((p: any) => p.payment_date === today);

  // Monthly overview across all (admin)
  const allByMonth = new Map<string, { total: number; count: number; arepo: number; ofada: number }>();
  for (const p of list) {
    const k = monthKey(p.payment_date);
    const prev = allByMonth.get(k) || { total: 0, count: 0, arepo: 0, ofada: 0 };
    const amt = Number(p.amount || 0);
    prev.total += amt;
    prev.count += 1;
    if (isArepo(p)) prev.arepo += amt;
    else if (isOfada(p)) prev.ofada += amt;
    allByMonth.set(k, prev);
  }
  const monthOverview = Array.from(allByMonth.entries()).sort((a, b) =>
    b[0].localeCompare(a[0])
  );

  return (
    <div>
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Teacher daily pay
          </h1>
          <p className="text-gray-500 mt-1">
            {admin
              ? "By branch and by month · track daily totals"
              : `Record payments · ${
                  profile?.campuses?.short_name || "your campus"
                } · grouped by month`}
          </p>
        </div>
        <TeacherPayForm
          campuses={campuses || []}
          lockedCampusId={lockedCampus}
        />
      </div>

      {payRes.error && (
        <div className="mb-4 bg-red-50 border border-red-200 text-red-800 text-sm rounded-lg p-3">
          {payRes.error.message}. Run{" "}
          <code className="text-xs">migration-teacher-daily-pay.sql</code> in
          Supabase if the table is missing.
        </div>
      )}

      {admin && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
            <p className="text-sm text-gray-500">Total paid today</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">
              {formatCurrency(todayTotal)}
            </p>
            <p className="text-xs text-gray-400 mt-1">
              All branches · {todayAll.length} payment
              {todayAll.length === 1 ? "" : "s"}
            </p>
          </div>
          <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
            <p className="text-sm text-gray-500">Arepo today</p>
            <p className="text-2xl font-bold text-brand-green mt-1">
              {formatCurrency(sum(arepoToday))}
            </p>
          </div>
          <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
            <p className="text-sm text-gray-500">Ofada today</p>
            <p className="text-2xl font-bold text-brand-green mt-1">
              {formatCurrency(sum(ofadaToday))}
            </p>
          </div>
        </div>
      )}

      {!admin && (
        <div className="mb-6 bg-white border rounded-xl p-4 shadow-sm inline-block">
          <p className="text-sm text-gray-500">Paid to teachers today</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">
            {formatCurrency(todayTotal)}
          </p>
        </div>
      )}

      {/* Month overview table (admin) */}
      {admin && monthOverview.length > 0 && (
        <div className="mb-6">
          <CollapsibleSection
            title="Monthly overview (all branches)"
            subtitle="Totals per month across Arepo, Ofada and others"
            count={monthOverview.length}
            defaultOpen
          >
            <div className="overflow-auto max-h-[20rem]">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-gray-50 text-gray-600">
                  <tr>
                    <th className="text-left px-4 py-2 font-medium">Month</th>
                    <th className="text-right px-4 py-2 font-medium">Arepo</th>
                    <th className="text-right px-4 py-2 font-medium">Ofada</th>
                    <th className="text-right px-4 py-2 font-medium">Total</th>
                    <th className="text-right px-4 py-2 font-medium">Pays</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {monthOverview.map(([m, v]) => (
                    <tr key={m} className="hover:bg-gray-50">
                      <td className="px-4 py-2 font-medium">{monthLabel(m)}</td>
                      <td className="px-4 py-2 text-right">
                        {formatCurrency(v.arepo)}
                      </td>
                      <td className="px-4 py-2 text-right">
                        {formatCurrency(v.ofada)}
                      </td>
                      <td className="px-4 py-2 text-right font-bold">
                        {formatCurrency(v.total)}
                      </td>
                      <td className="px-4 py-2 text-right text-gray-500">
                        {v.count}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CollapsibleSection>
        </div>
      )}

      <div className="space-y-6">
        {admin ? (
          <>
            <BranchCard
              name="Arepo"
              todayItems={arepoToday}
              allItems={arepoAll}
            />
            <BranchCard
              name="Ofada / Mowe"
              todayItems={ofadaToday}
              allItems={ofadaAll}
            />
            {otherAll.length > 0 && (
              <BranchCard
                name="Other campuses"
                todayItems={otherToday}
                allItems={otherAll}
              />
            )}
          </>
        ) : (
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4">
            <h2 className="text-lg font-bold text-gray-900 mb-3">
              Payments by month
            </h2>
            {todayAll.length > 0 && (
              <div className="mb-4">
                <h3 className="text-sm font-semibold text-gray-800 mb-2">
                  Today · {formatCurrency(todayTotal)}
                </h3>
                <PayTable items={todayAll} />
              </div>
            )}
            <MonthlyGroups items={list} />
          </div>
        )}
      </div>
    </div>
  );
}
