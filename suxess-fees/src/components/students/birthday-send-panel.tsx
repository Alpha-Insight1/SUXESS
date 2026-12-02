"use client";

import { useMemo, useState } from "react";

type Student = {
  id: string;
  full_name: string;
  parent_phone?: string | null;
  parent_name?: string | null;
};

export function BirthdaySendPanel({ students }: { students: Student[] }) {
  const defaultMessage =
    "Happy Birthday from Suxess Schools! We wish you joy, success, and a wonderful year ahead. 🎂";

  const [message, setMessage] = useState(defaultMessage);
  const [selected, setSelected] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    for (const s of students) {
      if (s.parent_phone) init[s.id] = true;
    }
    return init;
  });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  const phones = useMemo(() => {
    return students
      .filter((s) => selected[s.id] && s.parent_phone)
      .map((s) => s.parent_phone!)
      .filter(Boolean);
  }, [students, selected]);

  const toggle = (id: string) => {
    setSelected((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const send = async () => {
    setResult(null);
    if (!message.trim()) {
      setResult("Write a message first.");
      return;
    }
    if (!phones.length) {
      setResult("Select at least one student with a parent phone number.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/send-bulk-sms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: message.trim(),
          phones,
          purpose: "birthday",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setResult(data.error || "Failed to send SMS");
      } else {
        setResult(
          data.message ||
            `SMS queued for ${phones.length} recipient${phones.length === 1 ? "" : "s"}.`
        );
      }
    } catch (e: any) {
      setResult(e?.message || "Network error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-3">
      <p className="text-sm font-medium text-gray-800">Send birthday message</p>
      <div className="flex flex-wrap gap-2">
        {students.map((s) => (
          <label
            key={s.id}
            className={`inline-flex items-center gap-2 text-xs px-2.5 py-1.5 rounded-full border cursor-pointer ${
              selected[s.id]
                ? "bg-brand-green/10 border-brand-green text-brand-green"
                : "bg-white border-gray-200 text-gray-500"
            } ${!s.parent_phone ? "opacity-50 cursor-not-allowed" : ""}`}
          >
            <input
              type="checkbox"
              className="sr-only"
              checked={!!selected[s.id]}
              disabled={!s.parent_phone}
              onChange={() => toggle(s.id)}
            />
            {s.full_name}
            {!s.parent_phone && " (no phone)"}
          </label>
        ))}
      </div>
      <textarea
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        rows={3}
        className="w-full border rounded-lg px-3 py-2 text-sm"
        maxLength={480}
      />
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={send}
          disabled={loading || phones.length === 0}
          className="px-4 py-2 bg-brand-green text-white text-sm font-medium rounded-lg hover:bg-brand-dark disabled:opacity-50"
        >
          {loading
            ? "Sending…"
            : `Send SMS (${phones.length} phone${phones.length === 1 ? "" : "s"})`}
        </button>
        {result && (
          <p className="text-sm text-gray-600">{result}</p>
        )}
      </div>
    </div>
  );
}
