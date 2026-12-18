"use client";

import { useEffect, useState } from "react";
import { Sidebar } from "@/components/layout/sidebar";
import { GlobalStudentSearch } from "@/components/students/global-student-search";
import { cn } from "@/lib/utils";

const COLLAPSED_KEY = "suxess-sidebar-collapsed";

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
  const [collapsed, setCollapsed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(COLLAPSED_KEY) === "1");
    } catch {
      /* ignore */
    }
    setReady(true);
  }, []);

  const onCollapsedChange = (v: boolean) => {
    setCollapsed(v);
    try {
      localStorage.setItem(COLLAPSED_KEY, v ? "1" : "0");
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar
        roleLabel={roleLabel}
        campusLabel={campusLabel}
        isAdminUser={isAdminUser}
        isMainCampus={isMainCampus}
        isTutorialCampus={isTutorialCampus}
        collapsed={collapsed}
        onCollapsedChange={onCollapsedChange}
      />

      {/* Main column — margin follows sidebar width on desktop */}
      <div
        className={cn(
          "min-h-screen transition-[margin] duration-200 ease-out",
          "pt-14 lg:pt-0",
          // Avoid layout jump before localStorage is read
          ready
            ? collapsed
              ? "lg:ml-[4.5rem]"
              : "lg:ml-64"
            : "lg:ml-64"
        )}
      >
        {/* Sticky top bar with global student search */}
        <div className="sticky top-0 z-30 border-b border-gray-200/80 bg-gray-50/95 backdrop-blur supports-[backdrop-filter]:bg-gray-50/80">
          <div className="px-4 sm:px-6 lg:px-8 py-3 flex items-center gap-3">
            <GlobalStudentSearch
              lockedCampusId={lockedCampusId}
              className="flex-1"
            />
          </div>
        </div>

        <div className="p-4 sm:p-6 lg:p-8 max-w-[100vw] overflow-x-hidden">
          {children}
        </div>
      </div>
    </div>
  );
}
