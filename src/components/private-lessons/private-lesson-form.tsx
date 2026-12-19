"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Plus, X, Trash2, FileCheck } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { SendContractButton } from "./contract-actions";

type Campus = { id: string; name: string; short_name?: string | null };
type TeacherRow = {
  name: string;
  amount: string;
  phone: string;
  address: string;
  teach_days: string[];
  teach_hours: string;
};

const WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

function randomToken() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return (
      crypto.randomUUID().replace(/-/g, "") +
      crypto.randomUUID().replace(/-/g, "").slice(0, 8)
    );
  }
  return (
    Math.random().toString(36).slice(2) +
    Math.random().toString(36).slice(2) +
    Date.now().toString(36)
  );
}

const emptyTeacher = (): TeacherRow => ({
  name: "",
  amount: "",
  phone: "",
  address: "",
  teach_days: [],
  teach_hours: "",
});

export function PrivateLessonForm({
  campuses,
  lockedCampusId,
}: {
  campuses: Campus[];
  lockedCampusId?: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [teachers, setTeachers] = useState<TeacherRow[]>([emptyTeacher()]);
  const [form, setForm] = useState({
    parent_name: "",
    parent_phone: "",
    parent_address: "",
    student_name: "",
    amount_paid: "",
    lesson_date: new Date().toISOString().slice(0, 10),
    due_date: "",
    contract_due_date: "",
    notes: "",
    campus_id: lockedCampusId || campuses[0]?.id || "",
  });
  const [createdContracts, setCreatedContracts] = useState<
    { token: string; teacherName: string; teacherPhone: string | null }[] | null
  >(null);

  const router = useRouter();
  const supabase = createClient();

  const paid = Number(form.amount_paid || 0);
  const teacherTotal = teachers.reduce(
    (s, t) => s + (Number(t.amount) || 0),
    0
  );
  const profit = paid - teacherTotal;

  const resetForm = () => {
    setTeachers([emptyTeacher()]);
    setForm({
      parent_name: "",
      parent_phone: "",
      parent_address: "",
      student_name: "",
      amount_paid: "",
      lesson_date: new Date().toISOString().slice(0, 10),
      due_date: "",
      contract_due_date: "",
      notes: "",
      campus_id: lockedCampusId || campuses[0]?.id || "",
    });
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.parent_name.trim()) {
      alert("Parent name is required.");
      return;
    }
    const cleanTeachers = teachers
      .map((t) => ({
        name: t.name.trim(),
        amount: Number(t.amount) || 0,
        phone: t.phone.trim() || null,
        address: t.address.trim() || null,
        // Array of weekdays e.g. ["Monday", "Friday"] — also keep teach_day joined for older reads
        teach_days: [...t.teach_days],
        teach_day: t.teach_days.length ? t.teach_days.join(", ") : null,
        teach_hours: t.teach_hours.trim() || null,
      }))
      .filter((t) => t.name);
    if (cleanTeachers.length === 0) {
      alert("Add at least one teacher and their pay.");
      return;
    }
    if (paid < 0) {
      alert("Amount paid cannot be negative.");
      return;
    }
    setLoading(true);
    const { data: userData } = await supabase.auth.getUser();
    const teacherSum = cleanTeachers.reduce((s, t) => s + t.amount, 0);

    const { data: lesson, error } = await supabase
      .from("private_lessons")
      .insert({
        parent_name: form.parent_name.trim(),
        parent_phone: form.parent_phone || null,
        parent_address: form.parent_address.trim() || null,
        student_name: form.student_name || null,
        amount_paid: paid,
        teacher_name: cleanTeachers.map((t) => t.name).join(", "),
        teacher_amount: teacherSum,
        teachers: cleanTeachers,
        lesson_date: form.lesson_date,
        due_date: form.due_date || null,
        contract_due_date: form.contract_due_date || null,
        notes: form.notes || null,
        campus_id: form.campus_id || null,
        created_by: userData.user?.id || null,
      })
      .select("id")
      .single();

    if (error || !lesson) {
      setLoading(false);
      alert(error?.message || "Could not save lesson.");
      return;
    }

    // Snapshot all display fields onto the contract so the public teacher link
    // works without reading private_lessons (RLS blocks anon join).
    const campus = campuses.find((c) => c.id === form.campus_id);
    const campusLabel = campus
      ? campus.short_name || campus.name
      : null;

    const contractRows = cleanTeachers.map((t) => ({
      private_lesson_id: lesson.id,
      teacher_name: t.name,
      teacher_amount: t.amount,
      teacher_phone: t.phone,
      teacher_address: t.address,
      teach_days: Array.isArray(t.teach_days) && t.teach_days.length
        ? t.teach_days.join(", ")
        : t.teach_day || null,
      teach_hours: t.teach_hours,
      parent_name: form.parent_name.trim(),
      parent_phone: form.parent_phone.trim() || null,
      parent_address: form.parent_address.trim() || null,
      student_name: form.student_name.trim() || null,
      lesson_date: form.lesson_date,
      contract_due_date: form.contract_due_date || form.due_date || null,
      campus_label: campusLabel,
      notes: form.notes.trim() || null,
      contract_token: randomToken(),
      status: "pending" as const,
    }));

    const { data: contracts, error: cErr } = await supabase
      .from("private_lesson_contracts")
      .insert(contractRows)
      .select("contract_token, teacher_name, teacher_phone");

    setLoading(false);

    if (cErr) {
      console.error(cErr);
      alert(
        "Lesson saved, but contracts could not be created. You can still view the lesson."
      );
      setOpen(false);
      resetForm();
      router.refresh();
      return;
    }

    setCreatedContracts(
      (contracts || []).map((c) => ({
        token: c.contract_token,
        teacherName: c.teacher_name,
        teacherPhone: c.teacher_phone,
      }))
    );
    resetForm();
    router.refresh();
  };

  const closeAll = () => {
    setOpen(false);
    setCreatedContracts(null);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setCreatedContracts(null);
          setOpen(true);
        }}
        className="inline-flex items-center gap-2 px-4 py-2.5 bg-brand-green text-white text-sm font-medium rounded-lg hover:bg-brand-dark"
      >
        <Plus className="w-4 h-4" />
        Record private lesson
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-5 py-4 border-b sticky top-0 bg-white z-10">
              <h2 className="text-lg font-semibold">
                {createdContracts ? "Contracts ready" : "Private lesson"}
              </h2>
              <button type="button" onClick={closeAll}>
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            {createdContracts ? (
              <div className="p-5 space-y-4">
                <div className="flex items-start gap-3 bg-green-50 border border-green-100 rounded-xl p-3">
                  <FileCheck className="w-5 h-5 text-green-700 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-green-900">
                      Lesson saved successfully
                    </p>
                    <p className="text-xs text-green-700 mt-0.5">
                      Send each teacher their contract link so they can sign on
                      their phone.
                    </p>
                  </div>
                </div>
                {createdContracts.map((c, i) => (
                  <div key={c.token} className="border rounded-xl p-3 space-y-2">
                    <p className="text-sm font-medium text-gray-900">
                      {i + 1}. {c.teacherName}
                    </p>
                    <SendContractButton
                      token={c.token}
                      teacherName={c.teacherName}
                      teacherPhone={c.teacherPhone}
                    />
                  </div>
                ))}
                <button
                  type="button"
                  onClick={closeAll}
                  className="w-full py-2.5 text-sm font-medium text-gray-600 hover:text-gray-900"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={save} className="p-5 space-y-4">
                {!lockedCampusId && campuses.length > 1 && (
                  <div>
                    <label className="block text-sm font-medium mb-1">Campus</label>
                    <select
                      value={form.campus_id}
                      onChange={(e) =>
                        setForm({ ...form, campus_id: e.target.value })
                      }
                      className="w-full border rounded-lg px-3 py-2 text-sm"
                    >
                      {campuses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.short_name || c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      Parent name *
                    </label>
                    <input
                      required
                      value={form.parent_name}
                      onChange={(e) =>
                        setForm({ ...form, parent_name: e.target.value })
                      }
                      className="w-full border rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      Student name
                    </label>
                    <input
                      value={form.student_name}
                      onChange={(e) =>
                        setForm({ ...form, student_name: e.target.value })
                      }
                      className="w-full border rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">
                    Parent phone
                  </label>
                  <input
                    value={form.parent_phone}
                    onChange={(e) =>
                      setForm({ ...form, parent_phone: e.target.value })
                    }
                    placeholder="080..."
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">
                    Parent address
                  </label>
                  <input
                    value={form.parent_address}
                    onChange={(e) =>
                      setForm({ ...form, parent_address: e.target.value })
                    }
                    placeholder="House address for the contract"
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      Amount paid (₦)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={form.amount_paid}
                      onChange={(e) =>
                        setForm({ ...form, amount_paid: e.target.value })
                      }
                      className="w-full border rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      Lesson date
                    </label>
                    <input
                      type="date"
                      required
                      value={form.lesson_date}
                      onChange={(e) =>
                        setForm({ ...form, lesson_date: e.target.value })
                      }
                      className="w-full border rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      Payment due date
                    </label>
                    <input
                      type="date"
                      value={form.due_date}
                      onChange={(e) =>
                        setForm({ ...form, due_date: e.target.value })
                      }
                      className="w-full border rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      Contract due date
                    </label>
                    <input
                      type="date"
                      value={form.contract_due_date}
                      onChange={(e) =>
                        setForm({ ...form, contract_due_date: e.target.value })
                      }
                      className="w-full border rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-sm font-medium">Teachers *</label>
                    <button
                      type="button"
                      onClick={() => setTeachers([...teachers, emptyTeacher()])}
                      className="text-xs text-brand-green font-medium flex items-center gap-0.5"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add teacher
                    </button>
                  </div>
                  <div className="space-y-3">
                    {teachers.map((t, i) => (
                      <div
                        key={i}
                        className="border rounded-lg p-2.5 space-y-1.5 bg-gray-50"
                      >
                        <div className="flex gap-1.5">
                          <input
                            required
                            value={t.name}
                            onChange={(e) => {
                              const next = [...teachers];
                              next[i] = { ...next[i], name: e.target.value };
                              setTeachers(next);
                            }}
                            placeholder="Teacher name"
                            className="flex-1 border rounded-lg px-2 py-1.5 text-sm bg-white"
                          />
                          <input
                            type="number"
                            min="0"
                            required
                            value={t.amount}
                            onChange={(e) => {
                              const next = [...teachers];
                              next[i] = { ...next[i], amount: e.target.value };
                              setTeachers(next);
                            }}
                            placeholder="Pay ₦"
                            className="w-24 border rounded-lg px-2 py-1.5 text-sm bg-white"
                          />
                          {teachers.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setTeachers(teachers.filter((_, j) => j !== i))
                              }
                              className="p-1.5 text-red-600"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                        <input
                          value={t.phone}
                          onChange={(e) => {
                            const next = [...teachers];
                            next[i] = { ...next[i], phone: e.target.value };
                            setTeachers(next);
                          }}
                          placeholder="Teacher WhatsApp (optional)"
                          className="w-full border rounded-lg px-2 py-1.5 text-sm bg-white"
                        />
                        <input
                          value={t.address}
                          onChange={(e) => {
                            const next = [...teachers];
                            next[i] = { ...next[i], address: e.target.value };
                            setTeachers(next);
                          }}
                          placeholder="Teacher address"
                          className="w-full border rounded-lg px-2 py-1.5 text-sm bg-white"
                        />
                        <div className="space-y-1.5">
                          <p className="text-[11px] text-gray-500 font-medium">
                            Teaching days (tap all that apply)
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {WEEKDAYS.map((d) => {
                              const on = t.teach_days.includes(d);
                              return (
                                <button
                                  key={d}
                                  type="button"
                                  onClick={() => {
                                    const next = [...teachers];
                                    const days = next[i].teach_days.includes(d)
                                      ? next[i].teach_days.filter((x) => x !== d)
                                      : [...next[i].teach_days, d];
                                    // keep weekday order
                                    const ordered = WEEKDAYS.filter((w) => days.includes(w));
                                    next[i] = { ...next[i], teach_days: ordered };
                                    setTeachers(next);
                                  }}
                                  className={
                                    on
                                      ? "px-2.5 py-1 rounded-full text-xs font-semibold bg-brand-green text-white border border-brand-green"
                                      : "px-2.5 py-1 rounded-full text-xs font-medium bg-white text-gray-600 border border-gray-200 hover:border-brand-green/50"
                                  }
                                >
                                  {d.slice(0, 3)}
                                </button>
                              );
                            })}
                          </div>
                          {t.teach_days.length > 0 && (
                            <p className="text-[11px] text-gray-500">
                              Selected: {t.teach_days.join(", ")}
                            </p>
                          )}
                          <input
                            value={t.teach_hours}
                            onChange={(e) => {
                              const next = [...teachers];
                              next[i] = {
                                ...next[i],
                                teach_hours: e.target.value,
                              };
                              setTeachers(next);
                            }}
                            placeholder="Hours e.g. 4pm–6pm"
                            className="w-full border rounded-lg px-2 py-1.5 text-sm bg-white"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Total to teachers: {formatCurrency(teacherTotal)}
                  </p>
                </div>

                <div className="bg-green-50 border border-green-100 rounded-lg px-3 py-2 text-sm">
                  School profit:{" "}
                  <span className="font-bold text-green-800">
                    {formatCurrency(profit)}
                  </span>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Notes</label>
                  <input
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                  />
                </div>

                <p className="text-[11px] text-gray-400">
                  A contract is generated for each teacher with parent, student,
                  addresses, weekly day, hours, and due dates.
                </p>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-brand-green text-white py-2.5 rounded-lg text-sm font-medium disabled:opacity-60"
                >
                  {loading ? "Saving…" : "Save & create contracts"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
