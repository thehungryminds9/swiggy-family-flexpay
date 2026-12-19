"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  Bell,
  ChevronDown,
  FileText,
  Home,
  LogIn,
  LogOut,
  Menu,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  UserPlus,
  Users,
  Wallet,
  X,
} from "lucide-react";
import type { AuthSession, ScreenId, UserRole } from "@/types/flexpay";

interface NavItem {
  id: ScreenId;
  label: string;
  shortLabel: string;
  badge?: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: "overview", label: "Overview", shortLabel: "Home", icon: Home },
  {
    id: "order",
    label: "Order food",
    shortLabel: "Order",
    badge: "Demo",
    icon: ShoppingBag,
  },
  {
    id: "transactions",
    label: "Transactions",
    shortLabel: "Activity",
    icon: FileText,
  },
  { id: "family", label: "Family link", shortLabel: "Family", icon: Users },
  {
    id: "privacy",
    label: "Privacy & access",
    shortLabel: "Privacy",
    icon: ShieldCheck,
  },
  {
    id: "pilot",
    label: "Pilot insights",
    shortLabel: "Pilot",
    icon: BarChart3,
  },
];

const SCREEN_TITLES: Record<ScreenId, Record<UserRole, string>> = {
  overview: {
    student: "Your food budget, at a glance",
    parent: "Family account overview",
  },
  order: {
    student: "Order with Family FlexPay",
    parent: "Order with Family FlexPay",
  },
  transactions: {
    student: "Transaction history",
    parent: "Family contribution activity",
  },
  family: {
    student: "Your family connection",
    parent: "Your family connection",
  },
  privacy: {
    student: "Privacy & access",
    parent: "Privacy & access",
  },
  pilot: {
    student: "Pilot performance",
    parent: "Pilot performance",
  },
};

interface AppShellProps {
  role: UserRole;
  onRoleChange: (role: UserRole) => void;
  activeScreen: ScreenId;
  onSelectScreen: (screen: ScreenId) => void;
  userName: string;
  userInitials: string;
  userEmail: string;
  authSession: AuthSession | null;
  pendingCount: number;
  unreadNotifications: number;
  persistenceMode: "supabase" | "demo-local";
  realtimeStatus: "live" | "local-sync";
  mcpConnected: boolean;
  onNotificationClick: () => void;
  onResetDemo: () => void;
  onSignOut: () => void;
  children: React.ReactNode;
}

export function AppShell({
  role,
  onRoleChange,
  activeScreen,
  onSelectScreen,
  userName,
  userInitials,
  userEmail,
  authSession,
  pendingCount,
  unreadNotifications,
  persistenceMode,
  realtimeStatus,
  mcpConnected,
  onNotificationClick,
  onResetDemo,
  onSignOut,
  children,
}: AppShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!profileMenuOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setProfileMenuOpen(false);
    };
    window.addEventListener("mousedown", onOutside);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onOutside);
      window.removeEventListener("keydown", onKey);
    };
  }, [profileMenuOpen]);

  const handleNavigate = (screen: ScreenId) => {
    onSelectScreen(screen);
    setDrawerOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#FFFDFC] px-4 py-5">
      <div>
        {/* Brand */}
        <div className="mb-7 flex items-center justify-between px-1">
          <button
            type="button"
            onClick={() => handleNavigate("overview")}
            className="flex items-center gap-3 text-left"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#FF5200] text-white shadow-sm shadow-[#FF5200]/30">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <div className="text-[15px] font-bold leading-tight tracking-tight text-slate-900">
                Family FlexPay
              </div>
              <div className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#FF5200]">
                Swiggy Student Concept
              </div>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close menu"
            className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-[#FFF2EA] lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Workspace Nav */}
        <div className="px-2 pb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
          Workspace
        </div>
        <nav className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeScreen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`group flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                  active
                    ? "bg-[#FFF2EA] text-[#FF5200] shadow-[inset_0_0_0_1px_#F2D8C9]"
                    : "text-slate-600 hover:bg-[#FFF7F2] hover:text-slate-900"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-[18px] w-[18px] ${
                      active
                        ? "text-[#FF5200]"
                        : "text-slate-400 group-hover:text-slate-600"
                    }`}
                  />
                  <span>{item.label}</span>
                </span>
                {item.badge && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      active
                        ? "bg-[#FF5200] text-white"
                        : "bg-[#FFEDE3] text-[#D94700]"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Pilot Preview Card */}
      <div className="mt-6 space-y-3">
        <div className="rounded-2xl border border-[#F2D8C9] bg-[#FFF7F2] p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#D94700]">
            <Sparkles className="h-3.5 w-3.5" />
            Pilot preview
          </div>
          <p className="mt-1.5 text-[12px] leading-relaxed text-slate-600">
            A proposed family payment experience within Swiggy&apos;s food
            ecosystem.
          </p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[10px] font-semibold text-slate-600 shadow-xs ring-1 ring-[#F2E6E0]">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  persistenceMode === "supabase" ? "bg-emerald-500" : "bg-amber-500"
                }`}
              />
              {persistenceMode === "supabase"
                ? "Supabase DB live"
                : "Demo · Cross-tab live"}
            </div>
            <div className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
              {realtimeStatus === "live" ? "Realtime" : "Synced"}
            </div>
          </div>
          {mcpConnected && (
            <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 ring-1 ring-emerald-200">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Swiggy MCP connected
            </div>
          )}
        </div>
        <p className="px-1 text-[11px] leading-snug text-slate-400">
          Independent student competition concept. Not an official Swiggy
          product.
        </p>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-[100dvh] w-full bg-[#FFF8F5]">
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:sticky lg:top-0 lg:block lg:h-[100dvh] lg:w-[252px] lg:shrink-0 lg:border-r lg:border-[#F2E6E0]">
        {sidebarContent}
      </aside>

      {/* Tablet & Mobile Slide-out Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px]"
            aria-label="Close navigation overlay"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 z-10 w-[280px] max-w-[85vw] border-r border-[#F2E6E0] shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Swiggy Accent Strip */}
        <div className="h-1 w-full bg-[#FF5200]" />

        {/* Sticky Top Header */}
        <header className="pt-safe sticky top-0 z-30 border-b border-[#F2E6E0] bg-[#FFFDFC]/95 backdrop-blur-md">
          <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open navigation"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#F2E6E0] bg-white text-slate-700 hover:bg-[#FFF2EA] lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <div className="truncate text-[11px] font-medium text-slate-400">
                  Swiggy ecosystem concept{" "}
                  <span className="mx-1 text-slate-300">/</span>{" "}
                  {role === "student" ? "Student space" : "Parent space"}
                </div>
                <div className="truncate text-sm font-bold text-slate-900 sm:text-[15px]">
                  {SCREEN_TITLES[activeScreen][role]}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              {/* Desktop/Tablet Inline Role Switcher */}
              <div className="hidden items-center rounded-full border border-[#F2E6E0] bg-[#FFF8F5] p-1 sm:flex">
                <button
                  type="button"
                  onClick={() => onRoleChange("student")}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                    role === "student"
                      ? "bg-[#FF5200] text-white shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Student
                </button>
                <button
                  type="button"
                  onClick={() => onRoleChange("parent")}
                  className={`relative rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                    role === "parent"
                      ? "bg-[#FF5200] text-white shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Parent
                  {pendingCount > 0 && role !== "parent" && (
                    <span className="ml-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#FF5200] px-1 text-[10px] font-bold text-white">
                      {pendingCount}
                    </span>
                  )}
                </button>
              </div>

              {/* Notifications */}
              <button
                type="button"
                onClick={onNotificationClick}
                aria-label="Notifications"
                className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[#F2E6E0] bg-white text-slate-600 transition hover:bg-[#FFF2EA] hover:text-[#FF5200]"
              >
                <Bell className="h-[18px] w-[18px]" />
                {unreadNotifications > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FF5200] px-1 text-[10px] font-bold text-white ring-2 ring-white">
                    {unreadNotifications > 9 ? "9+" : unreadNotifications}
                  </span>
                )}
              </button>

              {/* Profile Menu Dropdown */}
              <div ref={profileRef} className="relative">
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen((v) => !v)}
                  aria-expanded={profileMenuOpen}
                  aria-label="Account menu"
                  className="flex items-center gap-2 rounded-full p-1 pr-2 transition hover:bg-[#FFF2EA]"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FFEDE3] text-xs font-bold text-[#D94700] ring-1 ring-[#F2D8C9]">
                    {userInitials}
                  </div>
                  <div className="hidden text-left md:block">
                    <div className="text-xs font-semibold text-slate-900">
                      {userName}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {authSession ? "Signed in" : role === "student" ? "Student demo" : "Parent demo"}
                    </div>
                  </div>
                  <ChevronDown className="hidden h-3.5 w-3.5 text-slate-400 md:block" />
                </button>

                {profileMenuOpen && (
                  <div className="absolute right-0 top-12 z-50 w-64 overflow-hidden rounded-2xl border border-[#F2E6E0] bg-[#FFFDFC] shadow-xl">
                    <div className="border-b border-[#F2E6E0] bg-[#FFF7F2] px-4 py-3">
                      <div className="text-sm font-bold text-slate-900">
                        {userName}
                      </div>
                      <div className="truncate text-[11px] text-slate-500">
                        {userEmail}
                      </div>
                      <div className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#D94700] ring-1 ring-[#F2D8C9]">
                        {authSession ? `${authSession.provider.toUpperCase()} account` : "Quick demo mode"}
                      </div>
                    </div>

                    <div className="space-y-0.5 p-1.5 text-xs font-semibold text-slate-700">
                      <Link
                        href="/login"
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 transition hover:bg-[#FFF7F2] hover:text-[#FF5200]"
                      >
                        <LogIn className="h-4 w-4 text-slate-400" />
                        Log in / Switch account
                      </Link>
                      <Link
                        href="/signup"
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 transition hover:bg-[#FFF7F2] hover:text-[#FF5200]"
                      >
                        <UserPlus className="h-4 w-4 text-slate-400" />
                        Create new account
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          onNotificationClick();
                        }}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition hover:bg-[#FFF7F2] hover:text-[#FF5200]"
                      >
                        <span className="flex items-center gap-2.5">
                          <Bell className="h-4 w-4 text-slate-400" />
                          Notifications
                        </span>
                        {unreadNotifications > 0 && (
                          <span className="rounded-full bg-[#FF5200] px-1.5 py-0.5 text-[10px] font-bold text-white">
                            {unreadNotifications}
                          </span>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          onResetDemo();
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left transition hover:bg-[#FFF7F2]"
                      >
                        <RotateCcw className="h-4 w-4 text-slate-400" />
                        Reset demo data
                      </button>
                      {authSession && (
                        <button
                          type="button"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            onSignOut();
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-red-600 transition hover:bg-red-50"
                        >
                          <LogOut className="h-4 w-4" />
                          Sign out
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Mobile Full-width Role Switcher Row */}
          <div className="border-t border-[#F2E6E0]/70 px-4 py-2 sm:hidden">
            <div className="grid grid-cols-2 rounded-full border border-[#F2E6E0] bg-[#FFF8F5] p-1">
              <button
                type="button"
                onClick={() => onRoleChange("student")}
                className={`rounded-full py-2 text-xs font-semibold transition-all ${
                  role === "student"
                    ? "bg-[#FF5200] text-white shadow-sm"
                    : "text-slate-600"
                }`}
              >
                Student view
              </button>
              <button
                type="button"
                onClick={() => onRoleChange("parent")}
                className={`flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold transition-all ${
                  role === "parent"
                    ? "bg-[#FF5200] text-white shadow-sm"
                    : "text-slate-600"
                }`}
              >
                Parent view
                {pendingCount > 0 && role !== "parent" && (
                  <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#FF5200] px-1 text-[10px] font-bold text-white">
                    {pendingCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Main Scrollable Content */}
        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 pb-28 pt-5 sm:px-6 sm:pt-6 lg:px-8 lg:pb-10">
          {children}

          {/* Persistent Footer */}
          <footer className="mt-10 border-t border-[#F2E6E0] pt-5 text-center text-[11px] leading-relaxed text-slate-400">
            <div className="font-semibold text-slate-500">
              © 2026 Thehungryminds. All rights reserved.
            </div>
            <div className="mt-1">
              Family FlexPay · Swiggy-inspired concept prototype v1.0 ·
              Illustrative data · No real payments ·{" "}
              {mcpConnected ? "Live Swiggy MCP linked" : "Demo catalog active"}{" "}
              · Not an official Swiggy product
            </div>
          </footer>
        </main>
      </div>

      {/* Mobile Native-like Bottom Tab Bar (Android & iOS) */}
      <nav
        aria-label="Primary mobile navigation"
        className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-[#F2E6E0] bg-[#FFFDFC]/95 backdrop-blur-md lg:hidden"
      >
        <div className="grid grid-cols-5 px-1 pt-1.5 pb-1">
          {NAV_ITEMS.filter((i) => i.id !== "pilot").map((item) => {
            const Icon = item.icon;
            const active = activeScreen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold transition ${
                  active ? "text-[#FF5200]" : "text-slate-400"
                }`}
              >
                <Icon
                  className={`h-5 w-5 ${active ? "text-[#FF5200]" : "text-slate-400"}`}
                />
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
