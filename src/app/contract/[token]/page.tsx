import { createClient } from "@/lib/supabase/server";
import { ContractSignForm } from "@/components/private-lessons/contract-sign-form";
import { formatCurrency, formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ token: string }> };

function Field({
  label,
  value,
}: {
  label: string;
  value?: string | null;
}) {
  const display = (value && String(value).trim()) || "—";
  const empty = display === "—";
  return (
    <div>
      <p className="text-[11px] uppercase tracking-wide text-gray-400 mb-1">
        {label}
      </p>
      <p
        className={
          empty
            ? "font-medium text-gray-400 italic"
            : "font-medium text-gray-900"
        }
      >
        {display}
      </p>
    </div>
  );
}

export default async function ContractPage({ params }: Props) {
  const { token } = await params;
  const supabase = await createClient();

  const { data: contract, error } = await supabase
    .from("private_lesson_contracts")
    .select(
      `
      id,
      teacher_name,
      teacher_amount,
      teacher_phone,
      teacher_address,
      teach_days,
      teach_hours,
      parent_name,
      parent_phone,
      parent_address,
      student_name,
      lesson_date,
      contract_due_date,
      campus_label,
      notes,
      status,
      signed_at,
      signed_name,
      signature_data,
      expires_at,
      used_at,
      contract_token,
      private_lessons (
        id,
        parent_name,
        parent_phone,
        parent_address,
        student_name,
        lesson_date,
        due_date,
        contract_due_date,
        notes,
        amount_paid,
        teachers,
        campuses ( name, short_name )
      )
    `
    )
    .eq("contract_token", token)
    .maybeSingle();

  if (error || !contract) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6">
        <div className="max-w-md text-center bg-white rounded-2xl shadow-sm border p-8">
          <h1 className="text-xl font-bold text-gray-900 mb-2">
            Contract not found
          </h1>
          <p className="text-gray-500 text-sm">
            This link is invalid or has been removed. Please contact the school
            office.
          </p>
        </div>
      </div>
    );
  }

  const lesson = contract.private_lessons as any;
  const teachers: any[] = Array.isArray(lesson?.teachers) ? lesson.teachers : [];
  const teacherExtra =
    teachers.find(
      (t) =>
        (t.name || "").trim().toLowerCase() ===
        (contract.teacher_name || "").trim().toLowerCase()
    ) ||
    teachers[0] ||
    {};

  // Prefer snapshot columns on the contract (public-safe). Fall back to lesson join if staff is logged in.
  const parentName =
    contract.parent_name || lesson?.parent_name || null;
  const parentPhone =
    contract.parent_phone || lesson?.parent_phone || null;
  const parentAddress =
    contract.parent_address || lesson?.parent_address || null;
  const studentName =
    contract.student_name || lesson?.student_name || null;
  const lessonDate =
    contract.lesson_date || lesson?.lesson_date || null;
  const contractDue =
    contract.contract_due_date ||
    lesson?.contract_due_date ||
    lesson?.due_date ||
    null;
  const campusLabel =
    contract.campus_label ||
    lesson?.campuses?.short_name ||
    lesson?.campuses?.name ||
    null;
  const notes = contract.notes || lesson?.notes || null;

  const teachDays =
    contract.teach_days ||
    (Array.isArray(teacherExtra.teach_days) && teacherExtra.teach_days.length
      ? teacherExtra.teach_days.join(", ")
      : teacherExtra.teach_day) ||
    null;
  const teachHours =
    contract.teach_hours || teacherExtra.teach_hours || null;
  const teacherAddress =
    contract.teacher_address || teacherExtra.address || null;

  const expired =
    contract.status === "pending" &&
    contract.expires_at &&
    new Date(contract.expires_at) < new Date();

  const status = expired ? "expired" : contract.status;
  const alreadyUsed =
    status === "approved" ||
    status === "rejected" ||
    !!contract.used_at ||
    expired;

  // ——— One-time link: after sign / expire, do not show the full contract again ———
  if (alreadyUsed) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-sm border p-8 text-center">
          <div className="mx-auto w-14 h-14 rounded-full bg-gray-100 flex items-center justify-center mb-4">
            <span className="text-2xl" aria-hidden>
              {status === "approved" ? "✓" : "✕"}
            </span>
          </div>
          <h1 className="text-xl font-bold text-gray-900 mb-2">
            {status === "approved"
              ? "This contract was already signed"
              : status === "expired"
                ? "This link has expired"
                : "This link is no longer available"}
          </h1>
          <p className="text-gray-500 text-sm leading-relaxed">
            {status === "approved" ? (
              <>
                Thank you
                {contract.signed_name ? (
                  <>
                    , <strong>{contract.signed_name}</strong>
                  </>
                ) : null}
                . Your approval was recorded
                {contract.signed_at
                  ? ` on ${new Date(contract.signed_at).toLocaleString("en-NG")}`
                  : ""}
                . This link was for one-time use only and cannot be opened again.
              </>
            ) : status === "expired" ? (
              <>
                The signing period for this agreement has ended. Please contact
                the school office for a new link if needed.
              </>
            ) : (
              <>
                This contract link can no longer be used. Please contact the
                school office if you need help.
              </>
            )}
          </p>
          <p className="mt-6 text-xs text-gray-400">
            Suxess High School · Private Lesson Contract
          </p>
        </div>
      </div>
    );
  }

  // ——— Pending: show full contract for signing ———
  return (
    <div className="min-h-screen bg-gray-100 py-6 px-3 sm:px-6">
      <div className="max-w-3xl mx-auto">
        <div className="bg-white shadow-lg rounded-sm overflow-hidden print:shadow-none">
          <div className="h-2 bg-gradient-to-r from-green-800 via-green-700 to-orange-500" />

          <div className="px-6 sm:px-10 pt-6 pb-4 border-b border-gray-100">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/logo.png"
                  alt="Suxess"
                  className="w-14 h-14 object-contain"
                />
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold text-green-800 leading-tight">
                    Suxess High School
                  </h1>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Private Lesson Teaching Agreement
                  </p>
                </div>
              </div>
              <div className="text-right text-xs sm:text-sm text-green-800 leading-relaxed shrink-0">
                <p>14 Association Avenue,</p>
                <p>Alhaji Agba, Magboro</p>
                <p className="font-semibold mt-1">0906 000 8667</p>
              </div>
            </div>
          </div>

          <div className="px-6 sm:px-10 py-6 sm:py-8 text-sm text-gray-800 leading-relaxed">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
              <p className="text-xs text-gray-500">
                Ref: PLC-{String(contract.id).slice(0, 8).toUpperCase()}
              </p>
              <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                Awaiting signature · one-time link
              </span>
            </div>

            <p className="mb-4">
              This agreement is made between <strong>Suxess High School</strong>{" "}
              (the School) and the Teacher named below for the provision of
              private lesson services.
            </p>

            <div className="grid sm:grid-cols-2 gap-4 mb-6 bg-gray-50 rounded-xl p-4 border border-gray-100">
              <Field label="Teacher" value={contract.teacher_name} />
              <div>
                <p className="text-[11px] uppercase tracking-wide text-gray-400 mb-1">
                  Agreed payment
                </p>
                <p className="font-semibold text-base text-green-800">
                  {formatCurrency(Number(contract.teacher_amount || 0))}
                </p>
              </div>
              <Field label="Teacher address" value={teacherAddress} />
              <Field label="Teacher phone" value={contract.teacher_phone} />
              <Field label="Parent" value={parentName} />
              <Field label="Student" value={studentName} />
              <Field label="Parent phone" value={parentPhone} />
              <Field label="Parent address" value={parentAddress} />
              <Field label="Teaching day(s) each week" value={teachDays} />
              <Field label="Teaching hours" value={teachHours} />
              <Field
                label="Lesson date"
                value={lessonDate ? formatDate(String(lessonDate)) : null}
              />
              <Field
                label="Contract due"
                value={contractDue ? formatDate(String(contractDue)) : null}
              />
              <div className="sm:col-span-2">
                <Field label="Campus" value={campusLabel} />
              </div>
            </div>

            <h2 className="font-semibold text-green-800 mb-2">Terms</h2>
            <ol className="list-decimal list-inside space-y-2 mb-6 text-gray-700">
              <li>
                The Teacher agrees to deliver the private lesson(s)
                professionally on the agreed day(s) and hours each week.
              </li>
              <li>
                Payment of{" "}
                <strong>
                  {formatCurrency(Number(contract.teacher_amount || 0))}
                </strong>{" "}
                will be made by the School according to its normal payment
                schedule after the lesson has been delivered.
              </li>
              <li>
                The Teacher shall maintain appropriate conduct and
                confidentiality regarding student information.
              </li>
              <li>
                This agreement covers only the private lesson engagement
                described above and does not constitute permanent employment.
              </li>
              <li>
                By signing below, the Teacher confirms they have read and accept
                these terms. This link can be used only once.
              </li>
            </ol>

            {notes && (
              <div className="mb-6 p-3 bg-amber-50 border border-amber-100 rounded-lg text-sm">
                <p className="text-[11px] uppercase tracking-wide text-amber-700 mb-1">
                  Notes
                </p>
                <p>{notes}</p>
              </div>
            )}

            <ContractSignForm
              token={contract.contract_token}
              teacherName={contract.teacher_name}
            />
          </div>

          <div className="relative h-16 mt-4">
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(to top right, #166534 0%, #166534 40%, transparent 40%)",
              }}
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(to top left, #ea580c 0%, #ea580c 25%, transparent 25%)",
              }}
            />
          </div>
        </div>

        <p className="text-center text-xs text-gray-400 mt-4 print:hidden">
          Suxess High School · Private Lesson Contract · One-time link
        </p>
      </div>
    </div>
  );
}
