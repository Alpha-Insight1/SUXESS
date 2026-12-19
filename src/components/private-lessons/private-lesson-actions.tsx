"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Pencil, Trash2, X, Plus } from "lucide-react";
import { ConfirmDialog, MessageDialog } from "@/components/ui/confirm-dialog";

const WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

export type PrivateLessonEdit = {
  id: string;
  parent_name: string;
  parent_phone?: string | null;
  parent_address?: string | null;
  student_name?: string | null;
  amount_paid: number;
  teacher_name?: string | null;
  teacher_amount?: number | null;
  teachers?: any[] | null;
  lesson_date: string;
  due_date?: string | null;
  contract_due_date?: string | null;
  notes?: string | null;
};

type TeacherRow = {
  name: string;
  amount: string;
  phone: string;
  address: string;
  teach_days: string[];
  teach_hours: string;
};

function normalizeTeachers(lesson: PrivateLessonEdit): TeacherRow[] {
  if (Array.isArray(lesson.teachers) && lesson.teachers.length > 0) {
    return lesson.teachers.map((t: any) => {
      let days: string[] = [];
      if (Array.isArray(t.teach_days)) days = t.teach_days.map(String);
      else if (t.teach_day) {
        days = String(t.teach_day)
          .split(",")
          .map((s: string) => s.trim())
          .filter(Boolean);
      }
      return {
        name: t.name || "",
        amount: t.amount != null ? String(t.amount) : "",
        phone: t.phone || "",
        address: t.address || "",
        teach_days: WEEKDAYS.filter((d) => days.includes(d)),
        teach_hours: t.teach_hours || "",
      };
    });
  }
  if (lesson.teacher_name) {
    return [
      {
        name: lesson.teacher_name,
        amount:
          lesson.teacher_amount != null ? String(lesson.teacher_amount) : "",
        phone: "",
        address: "",
        teach_days: [],
        teach_hours: "",
      },
    ];
  }
  return [
    {
      name: "",
      amount: "",
      phone: "",
      address: "",
      teach_days: [],
      teach_hours: "",
    },
  ];
}

export function PrivateLessonActions({ lesson }: { lesson: PrivateLessonEdit }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [form, setForm] = useState({
    parent_name: lesson.parent_name || "",
    parent_phone: lesson.parent_phone || "",
    parent_address: lesson.parent_address || "",
    student_name: lesson.student_name || "",
    amount_paid: String(lesson.amount_paid ?? ""),
    lesson_date: String(lesson.lesson_date || "").slice(0, 10),
    due_date: lesson.due_date ? String(lesson.due_date).slice(0, 10) : "",
    contract_due_date: lesson.contract_due_date
      ? String(lesson.contract_due_date).slice(0, 10)
      : "",
    notes: lesson.notes || "",
  });
  const [teachers, setTeachers] = useState<TeacherRow[]>(() =>
    normalizeTeachers(lesson)
  );

  const router = useRouter();
  const supabase = createClient();

  const openEdit = () => {
    setForm({
      parent_name: lesson.parent_name || "",
      parent_phone: lesson.parent_phone || "",
      parent_address: lesson.parent_address || "",
      student_name: lesson.student_name || "",
      amount_paid: String(lesson.amount_paid ?? ""),
      lesson_date: String(lesson.lesson_date || "").slice(0, 10),
      due_date: lesson.due_date ? String(lesson.due_date).slice(0, 10) : "",
      contract_due_date: lesson.contract_due_date
        ? String(lesson.contract_due_date).slice(0, 10)
        : "",
      notes: lesson.notes || "",
    });
    setTeachers(normalizeTeachers(lesson));
    setOpen(true);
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
        teach_days: [...t.teach_days],
        teach_day: t.teach_days.length ? t.teach_days.join(", ") : null,
        teach_hours: t.teach_hours.trim() || null,
      }))
      .filter((t) => t.name);

    if (cleanTeachers.length === 0) {
      alert("Add at least one teacher.");
      return;
    }

    const paid = Number(form.amount_paid) || 0;
    const teacherSum = cleanTeachers.reduce((s, t) => s + t.amount, 0);

    setLoading(true);
    const { error } = await supabase
      .from("private_lessons")
      .update({
        parent_name: form.parent_name.trim(),
        parent_phone: form.parent_phone.trim() || null,
        parent_address: form.parent_address.trim() || null,
        student_name: form.student_name.trim() || null,
        amount_paid: paid,
        teacher_name: cleanTeachers.map((t) => t.name).join(", "),
        teacher_amount: teacherSum,
        teachers: cleanTeachers,
        lesson_date: form.lesson_date,
        due_date: form.due_date || null,
        contract_due_date: form.contract_due_date || null,
        notes: form.notes.trim() || null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", lesson.id);

    setLoading(false);
    if (error) {
      alert(error.message);
      return;
    }
    setOpen(false);
    router.refresh();
  };

  const remove = async () => {
    setLoading(true);
    // Contracts cascade if FK is ON DELETE CASCADE; also try explicit delete for safety
    await supabase
      .from("private_lesson_contracts")
      .delete()
      .eq("private_lesson_id", lesson.id);

    const { error } = await supabase
      .from("private_lessons")
      .delete()
      .eq("id", lesson.id);

    setLoading(false);
    if (error) {
      setConfirmDelete(false);
      setErrorMsg(error.message);
      return;
    }
    setConfirmDelete(false);
    router.refresh();
  };

  return (
    <>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={openEdit}
          className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-brand-green"
          title="Edit private lesson"
        >
          <Pencil className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setConfirmDelete(true)}
          className="p-1.5 rounded-lg text-gray-500 hover:bg-red-50 hover:text-red-600"
          title="Delete private lesson"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-5 py-4 border-b sticky top-0 bg-white z-10">
              <h2 className="text-lg font-semibold">Edit private lesson</h2>
              <button type="button" onClick={() => setOpen(false)}>
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <form onSubmit={save} className="p-5 space-y-3">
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
                    Payment due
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
                    Contract due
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
                    onClick={() =>
                      setTeachers([
                        ...teachers,
                        {
                          name: "",
                          amount: "",
                          phone: "",
                          address: "",
                          teach_days: [],
                          teach_hours: "",
                        },
                      ])
                    }
                    className="text-xs text-brand-green font-medium inline-flex items-center gap-0.5"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                </div>
                <div className="space-y-2">
                  {teachers.map((t, i) => (
                    <div
                      key={i}
                      className="border rounded-lg p-2 space-y-1.5 bg-gray-50"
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
                        placeholder="Phone"
                        className="w-full border rounded-lg px-2 py-1.5 text-sm bg-white"
                      />
                      <div className="flex flex-wrap gap-1">
                        {WEEKDAYS.map((d) => {
                          const on = t.teach_days.includes(d);
                          return (
                            <button
                              key={d}
                              type="button"
                              onClick={() => {
                                const next = [...teachers];
                                const days = on
                                  ? next[i].teach_days.filter((x) => x !== d)
                                  : [...next[i].teach_days, d];
                                next[i] = {
                                  ...next[i],
                                  teach_days: WEEKDAYS.filter((w) =>
                                    days.includes(w)
                                  ),
                                };
                                setTeachers(next);
                              }}
                              className={
                                on
                                  ? "px-2 py-0.5 rounded-full text-[10px] font-semibold bg-brand-green text-white"
                                  : "px-2 py-0.5 rounded-full text-[10px] bg-white border text-gray-600"
                              }
                            >
                              {d.slice(0, 3)}
                            </button>
                          );
                        })}
                      </div>
                      <input
                        value={t.teach_hours}
                        onChange={(e) => {
                          const next = [...teachers];
                          next[i] = { ...next[i], teach_hours: e.target.value };
                          setTeachers(next);
                        }}
                        placeholder="Hours e.g. 4pm–6pm"
                        className="w-full border rounded-lg px-2 py-1.5 text-sm bg-white"
                      />
                    </div>
                  ))}
                </div>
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
                Editing does not change already-signed contracts. Delete and
                re-record only if you need a new contract link.
              </p>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-brand-green text-white py-2.5 rounded-lg text-sm font-medium disabled:opacity-60"
              >
                {loading ? "Saving…" : "Save changes"}
              </button>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this private lesson?"
        message="This removes the lesson and any related contract links. This cannot be undone."
        confirmLabel="Delete lesson"
        cancelLabel="Keep"
        variant="danger"
        loading={loading}
        onConfirm={remove}
        onCancel={() => setConfirmDelete(false)}
      />
      <MessageDialog
        open={!!errorMsg}
        title="Could not delete"
        message={errorMsg || ""}
        onClose={() => setErrorMsg(null)}
      />
    </>
  );
}
