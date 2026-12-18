import { DashboardShell } from "@/components/layout/dashboard-shell";
import { PrivacyModeButton, PrivacyModeInit } from "@/components/layout/privacy-mode";
import { FloatingAssist } from "@/components/layout/floating-assist";
import { getCurrentProfile, isAdmin, campusFilter } from "@/lib/auth";
import { ActivityHeartbeat } from "@/components/layout/activity-heartbeat";

function campusKind(profile: Awaited<ReturnType<typeof getCurrentProfile>>) {
  const label = `${profile?.campuses?.short_name || ""} ${
    profile?.campuses?.name || ""
  }`.toLowerCase();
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
    (!isTutorial && profile?.role === "secretary" && !!profile?.campus_id);
  const forceTutorial =
    profile?.role === "secretary" &&
    !!profile?.campus_id &&
    !isMain;
  return {
    isTutorial: isTutorial || forceTutorial,
    isMain: isMain && !isTutorial,
    label,
  };
}

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await getCurrentProfile();
  const admin = isAdmin(profile);
  const { isTutorial, isMain } = campusKind(profile);
  const lockedCampusId = campusFilter(profile);

  const roleLabel = admin
    ? "Admin"
    : profile?.role === "secretary"
      ? "Secretary"
      : "Staff";
  const campusLabel =
    profile?.campuses?.short_name || profile?.campuses?.name || undefined;

  return (
    <DashboardShell
      roleLabel={roleLabel}
      campusLabel={campusLabel}
      isAdminUser={admin}
      isMainCampus={admin ? true : isMain}
      isTutorialCampus={admin ? true : isTutorial}
      lockedCampusId={lockedCampusId}
    >
      <ActivityHeartbeat />
      {admin && (
        <div className="flex justify-end mb-3">
          <PrivacyModeButton />
        </div>
      )}
      <PrivacyModeInit />
      {children}
      <p className="text-center text-[11px] text-gray-400 mt-10 pb-4">
        Suxess Fees · Built by{" "}
        <span className="font-medium text-gray-500">Alpha Insight</span>
      </p>
      <FloatingAssist isAdmin={admin} />
    </DashboardShell>
  );
}
