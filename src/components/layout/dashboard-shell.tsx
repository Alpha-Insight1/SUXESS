"use client";

import { useState } from "react";
import { Sidebar, TopBar } from "@/components/layout/sidebar";
import { GlobalStudentSearch } from "@/components/students/global-student-search";
import { UnreadProvider } from "@/components/messages/unread-provider";

export function DashboardShell({
  children,
  roleLabel,
  campusLabel,
  isAdminUser,
  isMainCampus,
  isTutorialCampus,
  lockedCampusId,
}: {
  children: React.ReactNode;
  roleLabel?: string;
  campusLabel?: string;
  isAdminUser?: boolean;
  isMainCampus?: boolean;
  isTutorialCampus?: boolean;
  lockedCampusId?: string | null;
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <UnreadProvider>
      <div className="min-h-screen bg-gray-50">
        <Sidebar
          roleLabel={roleLabel}
          campusLabel={campusLabel}
          isAdminUser={isAdminUser}
          isMainCampus={isMainCampus}
          isTutorialCampus={isTutorialCampus}
          open={menuOpen}
          onOpenChange={setMenuOpen}
        />

        <TopBar
          roleLabel={roleLabel}
          campusLabel={campusLabel}
          isAdminUser={isAdminUser}
          onMenuClick={() => setMenuOpen(true)}
        />

        <div className="min-h-[calc(100vh-3.5rem)]">
          <div className="sticky top-14 z-20 border-b border-gray-200/80 bg-gray-50/95 backdrop-blur supports-[backdrop-filter]:bg-gray-50/80">
            <div className="px-4 sm:px-6 lg:px-8 py-3 flex items-center gap-3">
              <GlobalStudentSearch
                lockedCampusId={lockedCampusId}
                className="flex-1 max-w-xl"
              />
            </div>
          </div>

          <div className="p-4 sm:p-6 lg:p-8 max-w-[100vw] overflow-x-hidden">
            {children}
          </div>
        </div>
      </div>
    </UnreadProvider>
  );
}
