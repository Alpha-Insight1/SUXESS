import { createClient } from "@/lib/supabase/server";
import { ContractSignForm } from "@/components/private-lessons/contract-sign-form";
import { formatCurrency, formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ token: string }> };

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
      status,
      signed_at,
      signed_name,
      signature_data,
      expires_at,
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
    ) || teachers[0] || {};

  const teachDaysLabel = Array.isArray(teacherExtra.teach_days) && teacherExtra.teach_days.length
    ? teacherExtra.teach_days.join(", ")
    : teacherExtra.teach_day || "—";

  const expired =
    contract.status === "pending" &&
    contract.expires_at &&
    new Date(contract.expires_at) < new Date();

  const status = expired ? "expired" : contract.status;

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
              <StatusBadge status={status} />
            </div>

            <p className="mb-4">
              This agreement is made between <strong>Suxess High School</strong>{" "}
              (the School) and the Teacher named below for the provision of
              private lesson services.
            </p>

            <div className="grid sm:grid-cols-2 gap-4 mb-6 bg-gray-50 rounded-xl p-4 border border-gray-100">
              <div>
                <p className="text-[11px] uppercase tracking-wide text-gray-400 mb-1">
                  Teacher
                </p>
                <p className="font-semibold text-base">{contract.teacher_name}</p>
                {teacherExtra.address && (
                  <p className="text-xs text-gray-500 mt-0.5">
                    {teacherExtra.address}
                  </p>
                )}
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wide text-gray-400 mb-1">
                  Agreed payment
                </p>
                <p className="font-semibold text-base text-green-800">
                  {formatCurrency(Number(contract.teacher_amount || 0))}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wide text-gray-400 mb-1">
                  Parent
                </p>
                <p className="font-medium">{lesson?.parent_name || "—"}</p>
                {lesson?.parent_phone && (
                  <p className="text-xs text-gray-500">{lesson.parent_phone}</p>
                )}
                {lesson?.parent_address && (
                  <p className="text-xs text-gray-500 mt-0.5">
                    {lesson.parent_address}
                  </p>
                )}
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wide text-gray-400 mb-1">
                  Student
                </p>
                <p className="font-medium">{lesson?.student_name || "—"}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wide text-gray-400 mb-1">
                  Teaching day(s) each week
                </p>
                <p className="font-medium">{teachDaysLabel}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wide text-gray-400 mb-1">
                  Teaching hours
                </p>
                <p className="font-medium">{teacherExtra.teach_hours || "—"}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wide text-gray-400 mb-1">
                  Lesson date
                </p>
                <p className="font-medium">
                  {lesson?.lesson_date ? formatDate(lesson.lesson_date) : "—"}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wide text-gray-400 mb-1">
                  Contract due
                </p>
                <p className="font-medium">
                  {lesson?.contract_due_date
                    ? formatDate(lesson.contract_due_date)
                    : lesson?.due_date
                      ? formatDate(lesson.due_date)
                      : "—"}
                </p>
              </div>
              {lesson?.campuses && (
                <div className="sm:col-span-2">
                  <p className="text-[11px] uppercase tracking-wide text-gray-400 mb-1">
                    Campus
                  </p>
                  <p className="font-medium">
                    {lesson.campuses.short_name || lesson.campuses.name}
                  </p>
                </div>
              )}
            </div>

            <h2 className="font-semibold text-green-800 mb-2">Terms</h2>
            <ol className="list-decimal list-inside space-y-2 mb-6 text-gray-700">
              <li>
                The Teacher agrees to deliver the private lesson(s) professionally
                on the agreed day and hours each week.
              </li>
              <li>
                Payment of{" "}
                <strong>
                  {formatCurrency(Number(contract.teacher_amount || 0))}
                </strong>{" "}
                will be made by the School according to its normal payment schedule
                after the lesson has been delivered.
              </li>
              <li>
                The Teacher shall maintain appropriate conduct and confidentiality
                regarding student information.
              </li>
              <li>
                This agreement covers only the private lesson engagement described
                above and does not constitute permanent employment.
              </li>
              <li>
                By signing below, the Teacher confirms they have read and accept
                these terms.
              </li>
            </ol>

            {lesson?.notes && (
              <div className="mb-6 p-3 bg-amber-50 border border-amber-100 rounded-lg text-sm">
                <p className="text-[11px] uppercase tracking-wide text-amber-700 mb-1">
                  Notes
                </p>
                <p>{lesson.notes}</p>
              </div>
            )}

            {status === "approved" && (
              <div className="mt-6 border-t border-gray-200 pt-6">
                <div className="flex flex-col sm:flex-row sm:items-end gap-6">
                  <div className="flex-1">
                    <p className="text-[11px] uppercase tracking-wide text-gray-400 mb-2">
                      Teacher signature
                    </p>
                    {contract.signature_data ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={contract.signature_data}
                        alt="Signature"
                        className="max-h-20 object-contain border-b border-gray-300 pb-1"
                      />
                    ) : (
                      <p className="italic text-gray-600 text-lg font-serif">
                        {contract.signed_name}
                      </p>
                    )}
                    <p className="mt-2 font-medium">{contract.signed_name}</p>
                    <p className="text-xs text-gray-500">
                      Signed on{" "}
                      {contract.signed_at
                        ? new Date(contract.signed_at).toLocaleString("en-NG")
                        : "—"}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-green-100 text-green-800 text-sm font-semibold">
                      Approved
                    </span>
                  </div>
                </div>
              </div>
            )}

            {status === "pending" && (
              <ContractSignForm
                token={contract.contract_token}
                teacherName={contract.teacher_name}
              />
            )}

            {(status === "expired" || status === "rejected") && (
              <div className="mt-6 p-4 rounded-xl bg-red-50 border border-red-100 text-red-800 text-sm">
                {status === "expired"
                  ? "This contract link has expired. Please contact the school office for a new link."
                  : "This contract was declined. Please contact the school office."}
              </div>
            )}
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
          Suxess High School · Private Lesson Contract
        </p>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    pending: "bg-amber-100 text-amber-800",
    approved: "bg-green-100 text-green-800",
    rejected: "bg-red-100 text-red-800",
    expired: "bg-gray-100 text-gray-600",
  };
  const labels: Record<string, string> = {
    pending: "Awaiting signature",
    approved: "Signed & approved",
    rejected: "Declined",
    expired: "Expired",
  };
  return (
    <span
      className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${
        styles[status] || styles.pending
      }`}
    >
      {labels[status] || status}
    </span>
  );
}
