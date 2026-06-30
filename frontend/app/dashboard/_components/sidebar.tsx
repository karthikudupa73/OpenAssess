"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BrandLogo } from "@/components/brand-logo";
import {
  IconClipboard,
  IconDashboard,
  IconPortfolio,
} from "@/components/icons";
import { useAuth } from "@/contexts/auth-context";
import { getInitials } from "@/lib/auth";

const navItems = [
  { label: "Dashboard", href: "/dashboard", icon: IconDashboard },
  { label: "Assessments", href: "/dashboard/assessment", icon: IconClipboard },
  { label: "Portfolio", href: "/dashboard/portfolio", icon: IconPortfolio },
  { label: "Remediation", href: "/dashboard/remediation", icon: IconClipboard },
] as const;

const ROLE_BADGE: Record<string, { label: string; color: string }> = {
  student: { label: "Student", color: "bg-indigo-100 text-indigo-700" },
  tutor: { label: "Tutor", color: "bg-emerald-100 text-emerald-700" },
  employer: { label: "Employer", color: "bg-amber-100 text-amber-700" },
  university: { label: "University", color: "bg-violet-100 text-violet-700" },
  admin: { label: "Admin", color: "bg-slate-200 text-slate-700" },
};

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-1 px-3">
      {navItems.map((item) => {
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
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
              isActive
                ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/25"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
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

  return (
    <>
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
        <BrandLogo href="/dashboard" subtitle="Student Portal" />
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          aria-label="Open navigation menu"
        >
          Menu
        </button>
      </div>

      {mobileOpen ? (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm lg:hidden"
          aria-label="Close navigation menu"
          onClick={() => setMobileOpen(false)}
        />
      ) : null}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:static lg:z-auto lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="hidden border-b border-slate-100 px-5 py-6 lg:block">
          <BrandLogo href="/dashboard" subtitle="Student Portal" />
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

        <div className="flex-1 py-5">
          <NavLinks onNavigate={() => setMobileOpen(false)} />
        </div>

        <div className="border-t border-slate-100 p-4">
          <Link
            href="/dashboard/profile"
            className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 transition hover:bg-slate-100"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-sm font-bold text-white">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-900">
                {user?.full_name ?? firstName}
              </p>
              <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${roleBadge.color}`}>
                {roleBadge.label}
              </span>
            </div>
          </Link>
          <button
            type="button"
            onClick={logout}
            className="mt-3 block w-full rounded-lg px-3 py-2 text-center text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
          >
            Sign out
          </button>
        </div>
      </aside>
    </>
  );
}
