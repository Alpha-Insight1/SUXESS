"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

type DayRow = {
  date: string;
  arepo: number;
  ofada: number;
  other: number;
  total: number;
  count: number;
};

type Props = {
  monthLabel: string;
  days: DayRow[];
  monthTotals: {
    arepo: number;
    ofada: number;
    other: number;
    total: number;
    count: number;
  };
};

export function MonthlyDailyCollapse({ monthLabel, days, monthTotals }: Props) {
  const [open, setOpen] = useState(true);

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden mb-8">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full px-5 py-4 bg-slate-800 text-white flex flex-wrap items-center justify-between gap-3 text-left hover:bg-slate-700 transition"
      >
        <div className="flex items-center gap-3 min-w-0">
          {open ? (
            <ChevronDown className="w-5 h-5 shrink-0 text-slate-300" />
          ) : (
            <ChevronRight className="w-5 h-5 shrink-0 text-slate-300" />
          )}
          <div className="min-w-0">
            <h2 className="text-lg font-bold truncate">
              Daily teacher pay · {monthLabel}
            </h2>
            <p className="text-sm text-slate-300">
              Money spent on teachers each day · all branches · click to{" "}
              {open ? "collapse" : "expand"}
            </p>
          </div>
        </div>
        <div className="text-right shrink-0">
          <p className="text-xs uppercase text-slate-400">Month total</p>
          <p className="text-xl font-bold">{formatCurrency(monthTotals.total)}</p>
          <p className="text-xs text-slate-400">
            {monthTotals.count} payment{monthTotals.count === 1 ? "" : "s"}
          </p>
        </div>
      </button>

      {open && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-600 border-b">
              <tr>
                <th className="text-left px-4 py-3 font-medium">Date</th>
                <th className="text-right px-4 py-3 font-medium">Arepo</th>
                <th className="text-right px-4 py-3 font-medium">Ofada / Mowe</th>
                <th className="text-right px-4 py-3 font-medium">Other</th>
                <th className="text-right px-4 py-3 font-medium">Total</th>
                <th className="text-right px-4 py-3 font-medium">Pays</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {days.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-gray-400"
                  >
                    No teacher payments recorded this month yet.
                  </td>
                </tr>
              ) : (
                days.map((d) => (
                  <tr key={d.date} className="hover:bg-gray-50">
                    <td className="px-4 py-2.5 font-medium text-gray-900">
                      {d.date}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold text-brand-green">
                      {d.arepo > 0 ? formatCurrency(d.arepo) : "—"}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold text-brand-green">
                      {d.ofada > 0 ? formatCurrency(d.ofada) : "—"}
                    </td>
                    <td className="px-4 py-2.5 text-right text-gray-600">
                      {d.other > 0 ? formatCurrency(d.other) : "—"}
                    </td>
                    <td className="px-4 py-2.5 text-right font-bold text-gray-900">
                      {formatCurrency(d.total)}
                    </td>
                    <td className="px-4 py-2.5 text-right text-gray-500">
                      {d.count}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {days.length > 0 && (
              <tfoot className="bg-gray-50 border-t-2 border-gray-200">
                <tr>
                  <td className="px-4 py-3 font-bold text-gray-900">
                    {monthLabel} total
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-brand-green">
                    {formatCurrency(monthTotals.arepo)}
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-brand-green">
                    {formatCurrency(monthTotals.ofada)}
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-gray-700">
                    {monthTotals.other > 0
                      ? formatCurrency(monthTotals.other)
                      : "—"}
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-gray-900">
                    {formatCurrency(monthTotals.total)}
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-gray-600">
                    {monthTotals.count}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      )}
    </div>
  );
}
