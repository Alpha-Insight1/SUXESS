import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile, campusFilter, isAdmin } from "@/lib/auth";
import { redirect } from "next/navigation";
import { BirthdaySendPanel } from "@/components/students/birthday-send-panel";
import { Cake } from "lucide-react";

function isMainSchoolSecretary(profile: Awaited<ReturnType<typeof getCurrentProfile>>) {
  if (!profile || profile.role !== "secretary") return false;
  const label = `${profile.campuses?.short_name || ""} ${profile.campuses?.name || ""}`.toLowerCase();
  const isTutorial =
    label.includes("arepo") ||
    label.includes("ofada") ||
    label.includes("mowe") ||
    label.includes("tutorial") ||
    label.includes("suxessof") ||
    label.includes("suxessar");
  const isMain =
    label.includes("main") ||
    label.includes("school") ||
    (!isTutorial && !!profile.campus_id);
  return isMain && !isTutorial;
}

function mmdd(iso: string) {
  // YYYY-MM-DD → MM-DD
  return (iso || "").slice(5, 10);
}

export default async function BirthdaysPage() {
  const profile = await getCurrentProfile();
  const admin = isAdmin(profile);
  const mainSec = isMainSchoolSecretary(profile);

  // Director + Suxess Schools secretary only
  if (!admin && !mainSec) {
    redirect("/");
  }

  const supabase = await createClient();
  const lockedCampus = campusFilter(profile);

  let q = supabase
    .from("students")
    .select(
      "id, full_name, admission_number, class_name, date_of_birth, parent_name, parent_phone, campus_id, campuses(short_name, name), status"
    )
    .eq("status", "active")
    .not("date_of_birth", "is", null)
    .order("full_name");
  if (lockedCampus) q = q.eq("campus_id", lockedCampus);

  const { data: students, error } = await q;

  const today = new Date();
  const todayMMDD = `${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

  const withDob = (students || []).filter((s) => s.date_of_birth);
  const todayList = withDob.filter((s) => mmdd(s.date_of_birth!) === todayMMDD);

  // Next 7 days (including today already listed separately)
  const upcoming: { student: any; inDays: number; nextDate: string }[] = [];
  for (let i = 1; i <= 7; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() + i);
    const key = `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    for (const s of withDob) {
      if (mmdd(s.date_of_birth!) === key) {
        upcoming.push({
          student: s,
          inDays: i,
          nextDate: d.toISOString().slice(0, 10),
        });
      }
    }
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Cake className="w-7 h-7 text-brand-green" />
          Student birthdays
        </h1>
        <p className="text-gray-500 mt-1">
          Director and Suxess Schools secretary · send birthday messages to
          students / parents
        </p>
      </div>

      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 text-red-800 text-sm rounded-lg p-3">
          {error.message}. If the column is missing, run{" "}
          <code className="text-xs">migration-student-dob.sql</code> in
          Supabase.
        </div>
      )}

      {/* Today */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden mb-6">
        <div className="px-5 py-4 bg-brand-green text-white flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold">Today&apos;s birthdays</h2>
            <p className="text-sm text-green-100">
              {today.toLocaleDateString("en-GB", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </p>
          </div>
          <p className="text-2xl font-bold">{todayList.length}</p>
        </div>
        {todayList.length === 0 ? (
          <p className="px-5 py-8 text-center text-gray-400 text-sm">
            No students with a birthday today (or date of birth not filled in
            yet).
          </p>
        ) : (
          <div className="divide-y">
            {todayList.map((s) => {
              const c = Array.isArray(s.campuses) ? s.campuses[0] : s.campuses;
              return (
                <div
                  key={s.id}
                  className="px-5 py-3 flex flex-wrap items-center justify-between gap-2"
                >
                  <div>
                    <p className="font-semibold text-gray-900">{s.full_name}</p>
                    <p className="text-sm text-gray-500">
                      {s.class_name}
                      {c?.short_name ? ` · ${c.short_name}` : ""}
                      {s.admission_number ? ` · ${s.admission_number}` : ""}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      Parent: {s.parent_name || "—"} · {s.parent_phone || "no phone"}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {todayList.length > 0 && (
          <div className="border-t p-4 bg-gray-50">
            <BirthdaySendPanel
              students={todayList.map((s) => ({
                id: s.id,
                full_name: s.full_name,
                parent_phone: s.parent_phone,
                parent_name: s.parent_name,
              }))}
            />
          </div>
        )}
      </div>

      {/* Upcoming 7 days */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden mb-6">
        <div className="px-5 py-4 border-b bg-gray-50">
          <h2 className="text-base font-bold text-gray-900">
            Upcoming (next 7 days)
          </h2>
        </div>
        {upcoming.length === 0 ? (
          <p className="px-5 py-8 text-center text-gray-400 text-sm">
            No upcoming birthdays in the next week.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="text-left px-4 py-2 font-medium">Date</th>
                  <th className="text-left px-4 py-2 font-medium">Student</th>
                  <th className="text-left px-4 py-2 font-medium">Class</th>
                  <th className="text-left px-4 py-2 font-medium">Parent phone</th>
                  <th className="text-left px-4 py-2 font-medium">In</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {upcoming.map(({ student: s, inDays, nextDate }) => {
                  const c = Array.isArray(s.campuses)
                    ? s.campuses[0]
                    : s.campuses;
                  return (
                    <tr key={`${s.id}-${nextDate}`} className="hover:bg-gray-50">
                      <td className="px-4 py-2">{nextDate}</td>
                      <td className="px-4 py-2 font-medium">
                        {s.full_name}
                        {c?.short_name ? (
                          <span className="text-gray-400 font-normal">
                            {" "}
                            · {c.short_name}
                          </span>
                        ) : null}
                      </td>
                      <td className="px-4 py-2">{s.class_name}</td>
                      <td className="px-4 py-2">{s.parent_phone || "—"}</td>
                      <td className="px-4 py-2 text-gray-500">
                        {inDays} day{inDays === 1 ? "" : "s"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="text-xs text-gray-400">
        Tip: add or edit each student&apos;s <strong>date of birth</strong> on
        their profile so they appear here. SMS uses the parent phone number.
      </p>
    </div>
  );
}
