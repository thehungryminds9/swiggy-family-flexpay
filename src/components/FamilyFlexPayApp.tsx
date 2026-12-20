"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { NotificationDrawer } from "@/components/NotificationDrawer";
import { OverviewView } from "@/components/OverviewView";
import {
  hasSeenSplash,
  SplashOverlay,
  WelcomeGate,
} from "@/components/SplashGate";
import { useAuthSession } from "@/lib/useAuthSession";
import { useFlexPayStore } from "@/lib/useFlexPayStore";
import type { NotificationItem, ScreenId, UserRole } from "@/types/flexpay";

const ViewLoader = () => (
  <div className="flexpay-card animate-pulse p-8">
    <div className="h-5 w-44 rounded-lg bg-[#FFE4D5]" />
    <div className="mt-3 h-4 w-72 rounded-lg bg-[#FFF2EA]" />
    <div className="mt-6 h-36 rounded-2xl bg-[#FFF7F2]" />
  </div>
);

// Code-split secondary views for ultra-fast initial load
const OrderFoodView = dynamic(
  () => import("@/components/OrderFoodView").then((m) => m.OrderFoodView),
  { loading: ViewLoader }
);
const TransactionsView = dynamic(
  () => import("@/components/TransactionsView").then((m) => m.TransactionsView),
  { loading: ViewLoader }
);
const FamilyLinkView = dynamic(
  () => import("@/components/FamilyLinkView").then((m) => m.FamilyLinkView),
  { loading: ViewLoader }
);
const PrivacyAccessView = dynamic(
  () =>
    import("@/components/PrivacyAccessView").then((m) => m.PrivacyAccessView),
  { loading: ViewLoader }
);
const PilotInsightsView = dynamic(
  () =>
    import("@/components/PilotInsightsView").then((m) => m.PilotInsightsView),
  { loading: ViewLoader }
);

export function FamilyFlexPayApp() {
  const [role, setRole] = useState<UserRole>("student");
  const [activeScreen, setActiveScreen] = useState<ScreenId>("overview");
  const [notifOpen, setNotifOpen] = useState(false);
  const [showSplash, setShowSplash] = useState(true);

  const { session, authReady, quickDemoLogin, logout } = useAuthSession();

  useEffect(() => {
    if (hasSeenSplash()) {
      setShowSplash(false);
    }
  }, []);

  const {
    state,
    realtimeStatus,
    toasts,
    mcpStatus,
    pushToast,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotifications,
    requestFunds,
    resolveRequest,
    addFunds,
    updateLimits,
    updatePrivacy,
    acknowledgePrivacy,
    toggleFamilyLinkStatus,
    resendInvite,
    placeDemoOrder,
    simulateRefund,
    disconnectSwiggyMcp,
    resetDemoData,
  } = useFlexPayStore();

  // Sync default role with signed-in user once on login
  useEffect(() => {
    if (session?.role) {
      setRole(session.role);
    }
  }, [session?.userId, session?.role]);

  // Register PWA service worker for Android & iOS installability
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // ignore registration errors in dev
      });
    }
  }, []);

  // Surface OAuth callback status message if redirected back from Swiggy MCP
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("mcp_connected") === "1") {
      pushToast("Swiggy Food MCP connected via OAuth 2.1!", "success");
      setActiveScreen("pilot");
    } else if (params.get("mcp_error")) {
      pushToast(
        "Swiggy MCP connection did not complete. Staying in demo mode.",
        "info"
      );
    }
  }, [pushToast]);

  const effectiveState = session
    ? {
        ...state,
        familyLink: {
          ...state.familyLink,
          student:
            session.role === "student"
              ? {
                  ...state.familyLink.student,
                  fullName: session.fullName,
                  initials: session.initials,
                  email: session.email,
                  campus: session.campus,
                }
              : state.familyLink.student,
          parent:
            session.role === "parent"
              ? {
                  ...state.familyLink.parent,
                  fullName: session.fullName,
                  initials: session.initials,
                  email: session.email,
                  campus: session.campus,
                }
              : state.familyLink.parent,
        },
      }
    : state;

  const user =
    role === "student"
      ? effectiveState.familyLink.student
      : effectiveState.familyLink.parent;
  const userName = user.fullName;
  const userInitials = user.initials;
  const userEmail = user.email;

  const visibleNotifications = state.notifications.filter(
    (n) => n.audience === "both" || n.audience === role
  );
  const unreadNotifications = visibleNotifications.filter((n) => !n.read).length;

  const handleSelectNotification = (item: NotificationItem) => {
    if (item.targetRole) setRole(item.targetRole);
    if (item.targetScreen) setActiveScreen(item.targetScreen);
    setNotifOpen(false);
  };

  const handleSignOut = async () => {
    await logout();
    pushToast("Signed out successfully.", "info");
  };

  const handleQuickDemo = (demoRole: UserRole) => {
    const demoSession = quickDemoLogin(demoRole);
    setRole(demoSession.role);
    setActiveScreen("overview");
    pushToast(
      `Entered ${demoRole === "student" ? "Student" : "Parent"} demo mode.`,
      "info"
    );
  };

  // Show Sign in / Sign up Welcome screen (with animated logo splash on first visit)
  // instead of jumping straight into the demo account.
  if (!authReady || !session) {
    return (
      <>
        {showSplash && <SplashOverlay onDone={() => setShowSplash(false)} />}
        <WelcomeGate onQuickDemo={handleQuickDemo} />
      </>
    );
  }

  return (
    <>
      {showSplash && <SplashOverlay onDone={() => setShowSplash(false)} />}
      <AppShell
        role={role}
        onRoleChange={setRole}
        activeScreen={activeScreen}
        onSelectScreen={setActiveScreen}
        userName={userName}
        userInitials={userInitials}
        userEmail={userEmail}
        authSession={session}
        pendingCount={state.pendingRequests.length}
        unreadNotifications={unreadNotifications}
        persistenceMode={state.persistenceMode}
        realtimeStatus={realtimeStatus}
        mcpConnected={mcpStatus.connected}
        onNotificationClick={() => setNotifOpen(true)}
        onResetDemo={resetDemoData}
        onSignOut={() => void handleSignOut()}
      >
        {activeScreen === "overview" && (
          <OverviewView
            role={role}
            state={effectiveState}
            onNavigate={setActiveScreen}
            onSwitchRole={setRole}
            onRequestFunds={(amt) => requestFunds(amt, "top_up")}
            onResolveRequest={resolveRequest}
            onAddFunds={addFunds}
            onUpdateLimits={updateLimits}
          />
        )}

        {activeScreen === "order" && (
          <OrderFoodView
            state={effectiveState}
            mcpStatus={mcpStatus}
            onRequestFunds={requestFunds}
            onPlaceDemoOrder={placeDemoOrder}
            onNavigate={setActiveScreen}
            onToast={pushToast}
          />
        )}

        {activeScreen === "transactions" && (
          <TransactionsView
            role={role}
            state={effectiveState}
            onSimulateRefund={simulateRefund}
          />
        )}

        {activeScreen === "family" && (
          <FamilyLinkView
            role={role}
            state={effectiveState}
            onResendInvite={resendInvite}
            onTogglePause={toggleFamilyLinkStatus}
            onAcknowledgePrivacy={acknowledgePrivacy}
            onToast={pushToast}
          />
        )}

        {activeScreen === "privacy" && (
          <PrivacyAccessView
            role={role}
            state={effectiveState}
            onUpdatePrivacy={updatePrivacy}
            onAcknowledgePrivacy={acknowledgePrivacy}
          />
        )}

        {activeScreen === "pilot" && (
          <PilotInsightsView
            mcpStatus={mcpStatus}
            onDisconnectMcp={() => void disconnectSwiggyMcp()}
            onResetDemo={resetDemoData}
          />
        )}
      </AppShell>

      {/* Interactive Live Notification Center (strictly filtered by active role!) */}
      <NotificationDrawer
        open={notifOpen}
        notifications={visibleNotifications}
        onClose={() => setNotifOpen(false)}
        onMarkRead={markNotificationRead}
        onMarkAllRead={() => markAllNotificationsRead(role)}
        onClearAll={() => clearNotifications(role)}
        onSelect={handleSelectNotification}
      />

      {/* Floating Toast Notifications */}
      <div className="pointer-events-none fixed bottom-24 right-4 z-50 flex flex-col gap-2 lg:bottom-5 lg:right-5">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="pointer-events-auto flex max-w-sm items-center gap-2.5 rounded-2xl bg-slate-900 px-4 py-3 text-xs font-medium text-white shadow-xl ring-1 ring-white/10"
          >
            {toast.tone === "success" && (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            )}
            {toast.tone === "info" && (
              <Info className="h-4 w-4 shrink-0 text-amber-400" />
            )}
            {toast.tone === "error" && (
              <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
            )}
            <span>{toast.message}</span>
          </div>
        ))}
      </div>
    </>
  );
}
