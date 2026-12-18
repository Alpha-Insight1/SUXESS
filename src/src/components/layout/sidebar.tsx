"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Users,
  CreditCard,
  AlertCircle,
  Receipt,
  Wallet,
  UserCog,
  Package,
  CalendarClock,
  Contact,
  BookOpen,
  ClipboardCheck,
  Banknote,
  GraduationCap,
  ListChecks,
  Award,
  Cake,
  LogOut,
  Menu,
  X,
  UserCheck,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  show?: "all" | "admin" | "main" | "tutorial";
};

const navItems: NavItem[] = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard, show: "all" },
  { href: "/attendance", label: "Daily Attendance", icon: UserCheck, show: "all" },
  { href: "/payments", label: "Record Payment", icon: CreditCard, show: "all" },
  { href: "/outstanding", label: "Outstanding", icon: AlertCircle, show: "main" },
  { href: "/fee-tracker", label: "Fees Tracker", icon: ListChecks, show: "main" },
  { href: "/scholarships", label: "Scholarships", icon: Award, show: "admin" },
  { href: "/students", label: "Students", icon: Users, show: "all" },
  { href: "/birthdays", label: "Birthdays", icon: Cake, show: "main" },
  { href: "/receipts", label: "Receipts", icon: Receipt, show: "all" },
  { href: "/renewals", label: "Card Renewals", icon: CalendarClock, show: "tutorial" },
  { href: "/exam-register", label: "Exam Register", icon: ClipboardCheck, show: "all" },
  { href: "/expenses", label: "Expenses", icon: Wallet, show: "all" },
  { href: "/teacher-pay", label: "Teacher Daily Pay", icon: BookOpen, show: "tutorial" },
  { href: "/private-lessons", label: "Private Lessons", icon: GraduationCap, show: "all" },
  { href: "/inventory", label: "Inventory", icon: Package, show: "main" },
  { href: "/parents", label: "Parents · SMS", icon: Contact, show: "admin" },
  { href: "/loans", label: "Teacher Loans", icon: Banknote, show: "admin" },
  { href: "/staff", label: "Staff & Salaries", icon: UserCog, show: "admin" },
];

const COLLAPSED_KEY = "suxess-sidebar-collapsed";

export function Sidebar({
  roleLabel,
  campusLabel,
  isAdminUser,
  isMainCampus,
  isTutorialCampus,
  collapsed = false,
  onCollapsedChange,
}: {
  roleLabel?: string;
  campusLabel?: string;
  isAdminUser?: boolean;
  isMainCampus?: boolean;
  isTutorialCampus?: boolean;
  collapsed?: boolean;
  onCollapsedChange?: (v: boolean) => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();
  const [open, setOpen] = useState(false);
  const [internalCollapsed, setInternalCollapsed] = useState(collapsed);

  // Prefer controlled prop; fall back to internal + localStorage
  const isCollapsed = onCollapsedChange ? collapsed : internalCollapsed;

  useEffect(() => {
    if (onCollapsedChange) return;
    try {
      const saved = localStorage.getItem(COLLAPSED_KEY);
      if (saved === "1") setInternalCollapsed(true);
    } catch {
      /* ignore */
    }
  }, [onCollapsedChange]);

  const setCollapsed = (v: boolean) => {
    if (onCollapsedChange) onCollapsedChange(v);
    else {
      setInternalCollapsed(v);
      try {
        localStorage.setItem(COLLAPSED_KEY, v ? "1" : "0");
      } catch {
        /* ignore */
      }
    }
  };

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (open) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  const visible = navItems.filter((item) => {
    const show = item.show || "all";
    if (show === "all") return true;
    if (isAdminUser) return true;
    if (show === "admin") return false;
    if (show === "main") return !!isMainCampus;
    if (show === "tutorial") return !!isTutorialCampus;
    return false;
  });

  const nav = (
    <>
      <div
        className={cn(
          "flex items-center border-b border-white/10",
          isCollapsed ? "flex-col gap-2 px-2 py-3" : "gap-3 px-4 sm:px-5 py-4"
        )}
      >
        <Image
          src="/logo.png"
          alt="Suxess Schools"
          width={isCollapsed ? 36 : 44}
          height={isCollapsed ? 36 : 44}
          className="rounded-full bg-white p-0.5 object-contain shrink-0"
          priority
        />
        {!isCollapsed && (
          <div className="min-w-0 flex-1">
            <p className="font-bold text-sm leading-tight truncate">Suxess Fees</p>
            <p className="text-xs text-green-200 truncate">
              {campusLabel
                ? campusLabel
                : isAdminUser
                  ? "All campuses"
                  : "Payment Tracker"}
            </p>
          </div>
        )}
        <button
          type="button"
          className="lg:hidden p-2 -mr-1 rounded-lg hover:bg-white/10"
          onClick={() => setOpen(false)}
          aria-label="Close menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {!isCollapsed && (roleLabel || campusLabel) && (
        <div className="px-4 py-2.5 border-b border-white/10">
          <p className="text-[10px] uppercase tracking-wide text-green-200">
            Signed in as
          </p>
          <p className="text-sm font-medium truncate">
            {roleLabel || "Staff"}
            {campusLabel ? ` · ${campusLabel}` : ""}
          </p>
        </div>
      )}

      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
        {visible.map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              title={isCollapsed ? item.label : undefined}
              className={cn(
                "flex items-center gap-3 rounded-lg text-sm font-medium transition",
                isCollapsed ? "justify-center px-2 py-2.5" : "px-3 py-2.5",
                active
                  ? "bg-white/20 text-white"
                  : "text-green-50 hover:bg-white/10"
              )}
            >
              <item.icon className="w-5 h-5 shrink-0" />
              {!isCollapsed && (
                <span className="truncate flex-1">{item.label}</span>
              )}
            </Link>
          );
        })}
      </nav>

      <div
        className={cn(
          "border-t border-white/10 safe-bottom space-y-2",
          isCollapsed ? "p-2" : "p-3"
        )}
      >
        {/* Desktop collapse toggle */}
        <button
          type="button"
          onClick={() => setCollapsed(!isCollapsed)}
          className={cn(
            "hidden lg:flex w-full items-center gap-3 rounded-lg text-sm font-medium text-green-50 hover:bg-white/10 transition",
            isCollapsed ? "justify-center px-2 py-2.5" : "px-3 py-2.5"
          )}
          title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {isCollapsed ? (
            <ChevronsRight className="w-5 h-5" />
          ) : (
            <>
              <ChevronsLeft className="w-5 h-5" />
              <span>Collapse</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleLogout}
          title={isCollapsed ? "Log out" : undefined}
          className={cn(
            "flex w-full items-center gap-3 rounded-lg text-sm font-medium text-green-50 hover:bg-white/10 transition",
            isCollapsed ? "justify-center px-2 py-2.5" : "px-3 py-2.5"
          )}
        >
          <LogOut className="w-5 h-5" />
          {!isCollapsed && "Log out"}
        </button>
        {!isCollapsed && (
          <p className="text-center text-[10px] text-green-200/90 leading-tight px-1">
            Built by{" "}
            <span className="font-semibold text-white">Alpha Insight</span>
          </p>
        )}
      </div>
    </>
  );

  return (
    <>
      {/* Mobile top bar */}
      <header className="lg:hidden fixed top-0 left-0 right-0 z-40 h-14 bg-brand-green text-white flex items-center gap-3 px-3 shadow-md">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="p-2 rounded-lg hover:bg-white/10 active:bg-white/20"
          aria-label="Open menu"
        >
          <Menu className="w-6 h-6" />
        </button>
        <Image
          src="/logo.png"
          alt=""
          width={32}
          height={32}
          className="rounded-full bg-white p-0.5 object-contain"
        />
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-sm truncate">Suxess Fees</p>
          <p className="text-[10px] text-green-100 truncate">
            {roleLabel || "Staff"}
            {campusLabel ? ` · ${campusLabel}` : isAdminUser ? " · All" : ""}
          </p>
        </div>
      </header>

      {open && (
        <button
          type="button"
          className="lg:hidden fixed inset-0 z-40 bg-black/50"
          aria-label="Close menu"
          onClick={() => setOpen(false)}
        />
      )}

      <aside
        className={cn(
          "fixed top-0 left-0 z-50 h-full bg-brand-green text-white flex flex-col shadow-xl transition-all duration-200 ease-out",
          // Mobile drawer
          "w-[min(18rem,85vw)] max-w-xs",
          open ? "translate-x-0" : "-translate-x-full",
          // Desktop fixed
          "lg:translate-x-0 lg:shadow-none lg:max-w-none",
          isCollapsed ? "lg:w-[4.5rem]" : "lg:w-64"
        )}
      >
        {nav}
      </aside>
    </>
  );
}
