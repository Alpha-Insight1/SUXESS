"use client";

import { useMemo, useState } from "react";
import { MessageSquare, Send, Loader2, Info } from "lucide-react";

export type ParentPhoneRow = {
  parent_name: string;
  phone: string;
  campus: string;
  campus_id: string;
  students: string;
};

/** Alias used by parents page */
export type ParentRow = ParentPhoneRow;

/**
 * Approved Termii templates under sender "OE Alert" (transactional).
 * Fee-balance reminders are sent from Outstanding (per student).
 * These event templates are for bulk parent SMS.
 */
const EVENT_TEMPLATES = [
  {
    id: "concert",
    label: "End-of-Year Concert",
    body:
      "Dear Parent, you are invited to End-of-Year Concert on 20 Dec 2026 at 10:00am. Venue: School Hall. We look forward to seeing you. – Suxess Schools",
  },
  {
    id: "pta",
    label: "PTA meeting",
    body:
      "Dear Parent, you are invited to the PTA meeting on 20 Dec 2026 at 10:00am. Venue: School Hall. Your attendance is important. – Suxess Schools",
  },
  {
    id: "custom",
    label: "Custom (use carefully)",
    body: "",
  },
] as const;

export function BulkSmsPanel({
  parents,
  campuses: _campuses,
  isAdmin,
}: {
  parents: ParentPhoneRow[];
  campuses?: { id: string; name: string; short_name?: string | null }[];
  isAdmin: boolean;
}) {
  const [selectedPhones, setSelectedPhones] = useState<Set<string>>(new Set());
  const [templateId, setTemplateId] = useState<string>("concert");
  const [message, setMessage] = useState<string>(EVENT_TEMPLATES[0].body);
  const [campusFilter, setCampusFilter] = useState("all");
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  const campusList = useMemo(() => {
    const set = new Set(parents.map((p) => p.campus).filter(Boolean));
    return Array.from(set).sort();
  }, [parents]);

  const filtered = useMemo(() => {
    if (campusFilter === "all") return parents;
    return parents.filter((p) => p.campus === campusFilter);
  }, [parents, campusFilter]);

  const smsCount = [...selectedPhones].filter((ph) =>
    filtered.some((p) => p.phone === ph)
  ).length;

  function applyTemplate(id: string) {
    setTemplateId(id);
    const t = EVENT_TEMPLATES.find((x) => x.id === id);
    if (t && t.id !== "custom") setMessage(t.body);
  }

  function togglePhone(phone: string) {
    if (!phone) return;
    setSelectedPhones((prev) => {
      const next = new Set(prev);
      if (next.has(phone)) next.delete(phone);
      else next.add(phone);
      return next;
    });
  }

  function selectAllVisible() {
    setSelectedPhones((prev) => {
      const next = new Set(prev);
      for (const p of filtered) {
        if (p.phone) next.add(p.phone);
      }
      return next;
    });
  }

  function clearSelection() {
    setSelectedPhones(new Set());
  }

  async function sendSms() {
    setResult(null);
    if (!isAdmin) {
      setResult("Only admin can send bulk SMS.");
      return;
    }
    const phones = [...selectedPhones].filter((ph) =>
      filtered.some((p) => p.phone === ph)
    );
    if (!phones.length) {
      setResult("Select at least one parent with a phone number.");
      return;
    }
    const msg = message.trim();
    if (!msg) {
      setResult("Choose a template or type a message.");
      return;
    }
    if (
      !confirm(
        `Send SMS to ${phones.length} parent(s) via Termii (OE Alert)? This uses Termii credits.`
      )
    ) {
      return;
    }

    setSending(true);
    try {
      const res = await fetch("/api/send-bulk-sms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phones, message: msg }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setResult(data.error || "Failed to send SMS.");
      } else {
        setResult(
          `Sent successfully to ${data.sent ?? phones.length} number(s).`
        );
        clearSelection();
      }
    } catch {
      setResult("Network error. Try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Template guide — visible to everyone so secretaries know what is available */}
      <div className="bg-gradient-to-br from-green-50 to-white border border-green-100 rounded-2xl p-5 shadow-sm">
        <div className="flex items-start gap-3 mb-4">
          <div className="p-2 rounded-xl bg-white border border-green-100 text-brand-green">
            <Info className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-gray-900">
              Approved SMS templates (Termii · OE Alert)
            </h2>
            <p className="text-sm text-gray-500 mt-0.5">
              Only use wording Termii has approved. Fee balance reminders are
              sent from the <strong>Outstanding</strong> page (one click per
              student).
            </p>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div className="bg-white rounded-xl border border-amber-100 p-3">
            <p className="text-xs font-bold uppercase tracking-wide text-amber-700 mb-1">
              Fees balance · Outstanding page
            </p>
            <p className="text-xs text-gray-600 leading-relaxed">
              Dear Parent, this is a reminder that School Fees for{" "}
              <em>[Student]</em> has a balance of <em>N[Amount]</em>. Kindly
              complete payment. – Suxess Schools
            </p>
            <p className="text-[11px] text-amber-800 mt-2 font-medium">
              → Open Outstanding → click “SMS reminder” on each row
            </p>
          </div>
          {EVENT_TEMPLATES.filter((t) => t.id !== "custom").map((t) => (
            <div
              key={t.id}
              className="bg-white rounded-xl border border-gray-100 p-3"
            >
              <p className="text-xs font-bold uppercase tracking-wide text-brand-green mb-1">
                {t.label}
              </p>
              <p className="text-xs text-gray-600 leading-relaxed">{t.body}</p>
            </div>
          ))}
        </div>
      </div>

      {isAdmin && (
        <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-green-50 text-brand-green">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-semibold text-gray-900">
                Send bulk SMS (events)
              </h2>
              <p className="text-sm text-gray-500 mt-0.5">
                Concert / PTA invites to selected parents. For unpaid fees, use
                Outstanding → SMS reminder instead.
              </p>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Template
            </label>
            <div className="flex flex-wrap gap-2">
              {EVENT_TEMPLATES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => applyTemplate(t.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border transition ${
                    templateId === t.id
                      ? "bg-brand-green text-white border-brand-green"
                      : "bg-white text-gray-700 border-gray-300 hover:border-brand-green"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Message
            </label>
            <textarea
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                setTemplateId("custom");
              }}
              rows={4}
              maxLength={480}
              className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-green/30 focus:border-brand-green"
            />
            <p className="text-xs text-gray-400 mt-1">
              {message.length}/480 characters
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={sendSms}
              disabled={sending || smsCount === 0}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-green text-white text-sm font-semibold hover:bg-brand-dark disabled:opacity-50"
            >
              {sending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              {sending ? "Sending…" : `Send to ${smsCount} selected`}
            </button>
            <button
              type="button"
              onClick={selectAllVisible}
              className="px-3 py-2 text-sm border rounded-lg hover:bg-gray-50"
            >
              Select all on this list
            </button>
            <button
              type="button"
              onClick={clearSelection}
              className="px-3 py-2 text-sm border rounded-lg hover:bg-gray-50"
            >
              Clear selection
            </button>
          </div>

          {result && (
            <p
              className={`text-sm rounded-lg px-3 py-2 ${
                result.toLowerCase().includes("success")
                  ? "bg-green-50 text-green-800"
                  : "bg-amber-50 text-amber-900"
              }`}
            >
              {result}
            </p>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-2 items-center">
        <span className="text-sm text-gray-500">Campus:</span>
        <button
          type="button"
          onClick={() => setCampusFilter("all")}
          className={`px-3 py-1 rounded-full text-xs font-medium border ${
            campusFilter === "all"
              ? "bg-gray-900 text-white border-gray-900"
              : "bg-white text-gray-600 border-gray-300"
          }`}
        >
          All
        </button>
        {campusList.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCampusFilter(c)}
            className={`px-3 py-1 rounded-full text-xs font-medium border ${
              campusFilter === c
                ? "bg-brand-green text-white border-brand-green"
                : "bg-white text-gray-600 border-gray-300"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="bg-white border rounded-xl overflow-hidden">
        <div className="overflow-auto max-h-[32rem]">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-600 sticky top-0">
              <tr>
                {isAdmin && (
                  <th className="px-4 py-3 text-left font-medium w-10">SMS</th>
                )}
                <th className="px-4 py-3 text-left font-medium">Parent</th>
                <th className="px-4 py-3 text-left font-medium">Phone</th>
                <th className="px-4 py-3 text-left font-medium">Campus</th>
                <th className="px-4 py-3 text-left font-medium">Students</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.length > 0 ? (
                filtered.map((p) => {
                  const key =
                    p.phone + "|" + p.campus_id + "|" + p.parent_name;
                  return (
                    <tr key={key} className="hover:bg-gray-50">
                      {isAdmin && (
                        <td className="px-4 py-3">
                          {p.phone ? (
                            <input
                              type="checkbox"
                              checked={selectedPhones.has(p.phone)}
                              onChange={() => togglePhone(p.phone)}
                            />
                          ) : (
                            <span className="text-gray-300">—</span>
                          )}
                        </td>
                      )}
                      <td className="px-4 py-3 font-medium text-gray-900">
                        {p.parent_name || "—"}
                      </td>
                      <td className="px-4 py-3 font-mono text-gray-800">
                        {p.phone || (
                          <span className="text-gray-400">No phone</span>
                        )}
                      </td>
                      <td className="px-4 py-3">{p.campus}</td>
                      <td className="px-4 py-3 text-gray-600">{p.students}</td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td
                    colSpan={isAdmin ? 5 : 4}
                    className="px-6 py-12 text-center text-gray-400"
                  >
                    No parent phones found. Add parent phone when registering
                    students.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
