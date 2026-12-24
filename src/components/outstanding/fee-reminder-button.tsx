"use client";

import { useState } from "react";
import { MessageSquare, Loader2, Check } from "lucide-react";

type Props = {
  studentName: string;
  parentPhone?: string | null;
  balance: number;
};

export function FeeReminderButton({
  studentName,
  parentPhone,
  balance,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<"idle" | "ok" | "err">("idle");
  const [error, setError] = useState<string | null>(null);

  const phone = String(parentPhone || "").trim();
  const canSend = !!phone && balance > 0;

  async function send() {
    if (!canSend) return;
    setError(null);
    setStatus("idle");
    if (
      !confirm(
        `Send fee reminder SMS to parent of ${studentName}?\n\nBalance: ₦${Math.round(balance).toLocaleString("en-NG")}\nPhone: ${phone}`
      )
    ) {
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/send-fee-reminder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone,
          studentName,
          balance,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatus("err");
        setError(data.error || "Failed to send");
      } else {
        setStatus("ok");
        setTimeout(() => setStatus("idle"), 4000);
      }
    } catch {
      setStatus("err");
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }

  if (!canSend) {
    return (
      <span
        className="text-xs text-gray-400"
        title={!phone ? "No parent phone on file" : "No balance"}
      >
        No SMS
      </span>
    );
  }

  return (
    <div className="flex flex-col items-start gap-0.5">
      <button
        type="button"
        onClick={send}
        disabled={loading}
        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100 disabled:opacity-60"
        title="Send approved Termii fee reminder to parent"
      >
        {loading ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : status === "ok" ? (
          <Check className="w-3.5 h-3.5 text-green-700" />
        ) : (
          <MessageSquare className="w-3.5 h-3.5" />
        )}
        {loading ? "Sending…" : status === "ok" ? "Sent" : "SMS reminder"}
      </button>
      {status === "err" && error && (
        <span className="text-[10px] text-red-600 max-w-[8rem] leading-tight">
          {error}
        </span>
      )}
    </div>
  );
}
