"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BrandLogo } from "@/components/brand-logo";
import {
  IconBookOpen,
  IconBuilding,
  IconCalendar,
  IconCertificate,
  IconChartBar,
  IconClipboard,
  IconDashboard,
  IconPortfolio,
  IconSettings,
  IconShield,
  IconSparkles,
  IconVideo,
} from "@/components/icons";
import { useAuth } from "@/contexts/auth-context";
import { getInitials } from "@/lib/auth";

type NavItem = {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
};

const studentNavItems: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: IconDashboard },
  { label: "Assessments", href: "/dashboard/assessment", icon: IconClipboard },
  { label: "Analytics", href: "/dashboard/analytics", icon: IconChartBar },
  { label: "Certificates", href: "/dashboard/certificates", icon: IconCertificate },
  { label: "Portfolio", href: "/dashboard/portfolio", icon: IconPortfolio },
  { label: "Adaptive", href: "/dashboard/adaptive", icon: IconSparkles },
  { label: "Remediation", href: "/dashboard/remediation", icon: IconBookOpen },
  { label: "Tutors", href: "/dashboard/tutors", icon: IconCalendar },
  { label: "Video Recordings", href: "/dashboard/recordings", icon: IconVideo },
  { label: "Settings", href: "/dashboard/settings", icon: IconSettings },
];

const adminNavItems: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: IconDashboard },
  { label: "Admin Panel", href: "/dashboard/admin", icon: IconShield },
  { label: "Question Papers", href: "/dashboard/admin/exam-criteria", icon: IconClipboard },
  { label: "Assessments", href: "/dashboard/assessment", icon: IconClipboard },
  { label: "Analytics", href: "/dashboard/analytics", icon: IconChartBar },
  { label: "Certificates", href: "/dashboard/certificates", icon: IconCertificate },
  { label: "Proctoring", href: "/dashboard/proctoring", icon: IconShield },
  { label: "Settings", href: "/dashboard/settings", icon: IconSettings },
];

const employerNavItems: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: IconDashboard },
  { label: "Verify Candidates", href: "/dashboard/employer", icon: IconBuilding },
  { label: "Settings", href: "/dashboard/settings", icon: IconSettings },
];

const tutorNavItems: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: IconDashboard },
  { label: "My Sessions", href: "/dashboard/tutors", icon: IconCalendar },
  { label: "Settings", href: "/dashboard/settings", icon: IconSettings },
];

const ROLE_BADGE: Record<string, { label: string; color: string }> = {
  student: { label: "Student", color: "bg-indigo-100 text-indigo-700" },
  tutor: { label: "Tutor", color: "bg-emerald-100 text-emerald-700" },
  employer: { label: "Employer", color: "bg-amber-100 text-amber-700" },
  university: { label: "University", color: "bg-violet-100 text-violet-700" },
  admin: { label: "Admin", color: "bg-slate-200 text-slate-700" },
};

function NavLinks({
  items,
  onNavigate,
}: {
  items: NavItem[];
  onNavigate?: () => void;
}) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-1 px-3" aria-label="Main navigation">
      {items.map((item) => {
        const isActive =
          item.href === "/dashboard"
            ? pathname === "/dashboard"
            : pathname.startsWith(item.href);
        const Icon = item.icon;

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
              isActive
                ? "bg-slate-900 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
            }`}
          >
            <Icon
              className={`h-5 w-5 shrink-0 ${isActive ? "text-white" : "text-slate-400"}`}
            />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function DashboardSidebar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useAuth();

  const initials = user ? getInitials(user.full_name) : "?";
  const firstName = user?.full_name.split(" ")[0] ?? "Student";
  const role = user?.role ?? "student";
  const roleBadge = ROLE_BADGE[role] ?? ROLE_BADGE.student;

  const navItems =
    role === "admin"
      ? adminNavItems
      : role === "employer"
        ? employerNavItems
        : role === "tutor"
          ? tutorNavItems
          : studentNavItems;

  return (
    <>
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
        <BrandLogo href="/dashboard" subtitle="Portal" />
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          aria-label="Open navigation menu"
        >
          Menu
        </button>
      </div>

      {mobileOpen && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm lg:hidden"
          aria-label="Close navigation menu"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:sticky lg:top-0 lg:z-auto lg:h-screen lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="hidden border-b border-slate-100 px-5 py-6 lg:block">
          <BrandLogo href="/dashboard" subtitle="Portal" />
        </div>

        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4 lg:hidden">
          <span className="text-sm font-semibold text-slate-900">Menu</span>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg px-2 py-1 text-sm text-slate-600 hover:bg-slate-100"
            aria-label="Close menu"
          >
            Close
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-5">
          <NavLinks items={navItems} onNavigate={() => setMobileOpen(false)} />
        </div>

        <div className="border-t border-slate-100 p-4">
          <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-2">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-sm font-semibold text-white">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-900">{firstName}</p>
              <span
                className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${roleBadge.color}`}
              >
                {roleBadge.label}
              </span>
            </div>
            <button
              type="button"
              onClick={logout}
              className="shrink-0 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              aria-label="Sign out"
            >
              Exit
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
