"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  formatINR,
  formatTimestampLabel,
  INITIAL_APP_STATE,
  makeCode,
  STANDARD_DELIVERY_FEE,
  STREAK_BONUS_TARGET,
  STREAK_FREE_DELIVERY_TARGET,
} from "@/lib/demo-data";
import {
  createSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/lib/supabase/client";
import type {
  AppState,
  ContributionRequest,
  NotificationItem,
  PaymentMode,
  PhaseTag,
  PrivacySettings,
  SwiggyMcpStatus,
  TransactionRecord,
} from "@/types/flexpay";

const STORAGE_KEY = "family_flexpay_state_v1";
const CHANNEL_NAME = "family_flexpay_realtime_v1";

export interface ToastItem {
  id: string;
  message: string;
  tone: "success" | "info" | "error";
}

function makeNotif(
  input: Omit<NotificationItem, "id" | "timestamp" | "read">
): NotificationItem {
  return {
    ...input,
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: formatTimestampLabel(),
    read: false,
  };
}

function normalizeState(raw: Partial<AppState>, fallback: AppState): AppState {
  const rawNotifs = Array.isArray(raw.notifications)
    ? raw.notifications
    : fallback.notifications;
  const notifications: NotificationItem[] = rawNotifs.map((n) => ({
    ...n,
    audience: n.audience ?? n.targetRole ?? "both",
  }));
  return {
    ...fallback,
    ...raw,
    streak: raw.streak ?? fallback.streak,
    notifications,
    notificationCount: notifications.filter((n) => !n.read).length,
  };
}

export function useFlexPayStore() {
  const [state, setState] = useState<AppState>(INITIAL_APP_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [realtimeStatus, setRealtimeStatus] = useState<"live" | "local-sync">(
    "local-sync"
  );
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [mcpStatus, setMcpStatus] = useState<SwiggyMcpStatus>({
    connected: false,
    endpoint: "https://mcp.swiggy.com/food",
    configuredClientId: false,
    mode: "demo_fallback",
  });

  const channelRef = useRef<BroadcastChannel | null>(null);
  const suppressBroadcastRef = useRef(false);

  const pushToast = useCallback(
    (message: string, tone: ToastItem["tone"] = "success") => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const loadRemoteState = useCallback(async () => {
    try {
      const stateRes = await fetch("/api/state", { cache: "no-store" });
      if (!stateRes.ok) return;
      const remote = (await stateRes.json()) as AppState;
      if (remote.persistenceMode === "supabase") {
        suppressBroadcastRef.current = true;
        setState((prev) =>
          normalizeState(
            { ...remote, notifications: prev.notifications },
            INITIAL_APP_STATE
          )
        );
      }
    } catch {
      // keep current state
    }
  }, []);

  // Hydrate initial state + MCP status
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [stateRes, mcpRes] = await Promise.all([
          fetch("/api/state", { cache: "no-store" }),
          fetch("/api/swiggy-auth/status", { cache: "no-store" }),
        ]);

        if (mcpRes.ok && active) {
          const mcp = (await mcpRes.json()) as SwiggyMcpStatus;
          setMcpStatus(mcp);
        }

        if (stateRes.ok && active) {
          const remote = (await stateRes.json()) as AppState;
          if (remote.persistenceMode === "supabase") {
            setState(normalizeState(remote, INITIAL_APP_STATE));
          } else {
            const saved = window.localStorage.getItem(STORAGE_KEY);
            if (saved) {
              try {
                const parsed = JSON.parse(saved) as Partial<AppState>;
                setState({
                  ...normalizeState(parsed, remote),
                  persistenceMode: "demo-local",
                });
              } catch {
                setState(normalizeState(remote, INITIAL_APP_STATE));
              }
            } else {
              setState(normalizeState(remote, INITIAL_APP_STATE));
            }
          }
        }
      } catch {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (saved && active) {
          try {
            const parsed = JSON.parse(saved) as Partial<AppState>;
            setState(normalizeState(parsed, INITIAL_APP_STATE));
          } catch {
            // keep initial
          }
        }
      } finally {
        if (active) setHydrated(true);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  // Real-time cross-tab BroadcastChannel + localStorage sync
  useEffect(() => {
    if (typeof window === "undefined") return;

    if ("BroadcastChannel" in window) {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      channelRef.current = ch;
      ch.onmessage = (event: MessageEvent<{ state?: AppState }>) => {
        if (event.data?.state) {
          suppressBroadcastRef.current = true;
          setState(normalizeState(event.data.state, INITIAL_APP_STATE));
        }
      };
    }

    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          suppressBroadcastRef.current = true;
          setState(
            normalizeState(
              JSON.parse(e.newValue) as Partial<AppState>,
              INITIAL_APP_STATE
            )
          );
        } catch {
          // ignore malformed storage updates
        }
      }
    };
    window.addEventListener("storage", onStorage);

    return () => {
      window.removeEventListener("storage", onStorage);
      channelRef.current?.close();
      channelRef.current = null;
    };
  }, []);

  // Real-time Supabase postgres_changes subscription
  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    const channel = supabase
      .channel("flexpay-live-db")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "family_budgets" },
        () => void loadRemoteState()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "contribution_requests" },
        () => void loadRemoteState()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "flexpay_transactions" },
        () => void loadRemoteState()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "privacy_settings" },
        () => void loadRemoteState()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "family_streaks" },
        () => void loadRemoteState()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "family_links" },
        () => void loadRemoteState()
      )
      .subscribe((status: string) => {
        if (status === "SUBSCRIBED") {
          setRealtimeStatus("live");
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [loadRemoteState]);

  // Persist demo-local state & broadcast to other open tabs instantly
  useEffect(() => {
    if (!hydrated) return;
    if (state.persistenceMode !== "supabase") {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        // ignore quota errors
      }
    }
    if (suppressBroadcastRef.current) {
      suppressBroadcastRef.current = false;
      return;
    }
    channelRef.current?.postMessage({ state });
  }, [state, hydrated]);

  const syncMutation = useCallback(
    async (payload: Record<string, unknown>): Promise<boolean> => {
      try {
        const res = await fetch("/api/flexpay", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          const errJson = (await res.json().catch(() => ({}))) as {
            error?: string;
          };
          if (errJson.error) {
            pushToast(errJson.error, "error");
          }
          void loadRemoteState();
          return false;
        }
        return true;
      } catch {
        // optimistic UI already applied locally
        return false;
      }
    },
    [loadRemoteState, pushToast]
  );

  const markNotificationRead = useCallback((id: string) => {
    setState((prev) => {
      const notifications = prev.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n
      );
      return {
        ...prev,
        notifications,
        notificationCount: notifications.filter((n) => !n.read).length,
      };
    });
  }, []);

  const markAllNotificationsRead = useCallback(
    (role?: "student" | "parent") => {
      setState((prev) => {
        const notifications = prev.notifications.map((n) =>
          !role || n.audience === "both" || n.audience === role
            ? { ...n, read: true }
            : n
        );
        return {
          ...prev,
          notifications,
          notificationCount: notifications.filter((n) => !n.read).length,
        };
      });
      pushToast("All notifications marked as read.", "info");
    },
    [pushToast]
  );

  const clearNotifications = useCallback((role?: "student" | "parent") => {
    setState((prev) => {
      const notifications = role
        ? prev.notifications.filter(
            (n) => n.audience !== "both" && n.audience !== role
          )
        : [];
      return {
        ...prev,
        notifications,
        notificationCount: notifications.filter((n) => !n.read).length,
      };
    });
  }, []);

  const appendNotification = (
    list: NotificationItem[],
    item: Omit<NotificationItem, "id" | "timestamp" | "read">
  ): { notifications: NotificationItem[]; notificationCount: number } => {
    const notifications = [makeNotif(item), ...list].slice(0, 25);
    return {
      notifications,
      notificationCount: notifications.filter((n) => !n.read).length,
    };
  };

  const requestFunds = useCallback(
    (
      amount: number,
      requestType: "top_up" | "order_payment" = "top_up",
      orderSummary?: ContributionRequest["orderSummary"]
    ): boolean => {
      const safeAmount = Math.round(amount);
      if (!Number.isFinite(safeAmount) || safeAmount < 10 || safeAmount > 10000) {
        pushToast("Enter a valid request amount between ₹10 and ₹10,000.", "error");
        return false;
      }
      if (state.familyLink.status !== "connected") {
        pushToast(
          "Family link is paused. Resume connection before requesting funds.",
          "error"
        );
        return false;
      }
      if (state.budget.allowancePaused) {
        pushToast(
          "Allowance is currently paused by your parent.",
          "error"
        );
        return false;
      }
      // Block duplicate pending top-up requests
      if (
        requestType === "top_up" &&
        state.pendingRequests.some(
          (r) => r.status === "pending" && r.requestType === "top_up"
        )
      ) {
        pushToast(
          "You already have a pending top-up request awaiting parent review.",
          "error"
        );
        return false;
      }
      // Block duplicate pending identical order-payment request
      if (
        requestType === "order_payment" &&
        state.pendingRequests.some(
          (r) =>
            r.status === "pending" &&
            r.requestType === "order_payment" &&
            r.amount === safeAmount &&
            r.orderSummary?.itemSummary === orderSummary?.itemSummary
        )
      ) {
        pushToast(
          "This order payment request is already pending parent approval.",
          "error"
        );
        return false;
      }
      // Validate order payment requests against per-order limit
      if (
        requestType === "top_up" &&
        safeAmount > state.budget.monthlyLimit
      ) {
        pushToast(
          `Request cannot exceed the monthly family limit (${formatINR(state.budget.monthlyLimit)}).`,
          "error"
        );
        return false;
      }

      const refCode = makeCode("REQ");
      // Store privacy-safe neutral note so restaurant/items never leak into Parent cards
      const safeNote =
        requestType === "order_payment"
          ? "Order payment approval request"
          : "One-time food budget support";

      const newReq: ContributionRequest = {
        id: `req-${Date.now()}`,
        refCode,
        requestType,
        amount: safeAmount,
        note: safeNote,
        status: "pending",
        createdAt: new Date().toISOString(),
        orderSummary,
      };

      setState((prev) => {
        // STRICTLY notify ONLY the Parent, NEVER leaking private restaurant/item details!
        const notifPatch = appendNotification(prev.notifications, {
          category: "request",
          audience: "parent",
          title:
            requestType === "order_payment"
              ? `Order payment request (${formatINR(safeAmount)})`
              : `Contribution request (${formatINR(safeAmount)})`,
          message: `${prev.familyLink.student.fullName.split(" ")[0]} requested ${formatINR(safeAmount)} from you. Tap to review and approve or decline.`,
          targetScreen: "overview",
          targetRole: "parent",
        });
        return {
          ...prev,
          pendingRequests: [newReq, ...prev.pendingRequests],
          lastApprovedBanner: null,
          ...notifPatch,
        };
      });

      void syncMutation({
        action: "request_funds",
        refCode,
        amount: safeAmount,
        requestType,
        note: safeNote,
        orderSummary,
      }).then((ok) => {
        if (ok) void loadRemoteState();
      });

      pushToast(
        requestType === "order_payment"
          ? `${formatINR(safeAmount)} order payment request sent to ${state.familyLink.parent.fullName.split(" ")[0]}.`
          : `${formatINR(safeAmount)} contribution request sent to ${state.familyLink.parent.fullName.split(" ")[0]}.`,
        "success"
      );
      return true;
    },
    [
      loadRemoteState,
      pushToast,
      state.budget.allowancePaused,
      state.budget.monthlyLimit,
      state.familyLink.parent.fullName,
      state.familyLink.status,
      state.pendingRequests,
      syncMutation,
    ]
  );

  const resolveRequest = useCallback(
    (req: ContributionRequest, decision: "approved" | "declined") => {
      const displayDate = formatTimestampLabel();

      setState((prev) => {
        const remaining = prev.pendingRequests.filter((r) => r.id !== req.id);
        const isApproved = decision === "approved";

        // Distinct txType & accurate sign/status for declined vs parent-paid vs approved top-up
        const txType: TransactionRecord["txType"] = !isApproved
          ? "request_declined"
          : req.requestType === "order_payment"
            ? "parent_paid_order"
            : "request_approved";

        const direction: TransactionRecord["direction"] = !isApproved
          ? "neutral"
          : req.requestType === "order_payment"
            ? "debit"
            : "credit";

        const status: TransactionRecord["status"] = !isApproved
          ? "Declined"
          : req.requestType === "order_payment"
            ? "Completed"
            : "Added";

        const newTx: TransactionRecord = {
          id: `tx-${Date.now()}`,
          txCode: req.refCode,
          txType,
          title: isApproved
            ? req.requestType === "order_payment"
              ? "Parent-paid order"
              : "Approved contribution"
            : "Request declined",
          restaurantName: req.orderSummary?.restaurantName ?? null,
          itemSummary:
            req.orderSummary?.itemSummary ??
            (isApproved
              ? "One-time food budget support"
              : "Contribution request declined"),
          foodCategory: null,
          orderTotal: req.orderSummary?.orderTotal ?? null,
          familyAmount: req.amount,
          studentUpiAmount: 0,
          studentCashAmount: 0,
          direction,
          status,
          refundable: isApproved && req.requestType === "order_payment",
          displayDate,
          createdAt: new Date().toISOString(),
        };

        // STRICTLY notify ONLY the Student about Parent's decision
        const notifPatch = appendNotification(prev.notifications, {
          category: "payment",
          audience: "student",
          title: isApproved
            ? `Request approved (${formatINR(req.amount)})`
            : `Request declined (${formatINR(req.amount)})`,
          message: isApproved
            ? req.requestType === "order_payment"
              ? `${prev.familyLink.parent.fullName.split(" ")[0]} approved your ${formatINR(req.amount)} order payment.`
              : `${prev.familyLink.parent.fullName.split(" ")[0]} approved ${formatINR(req.amount)} for your food budget.`
            : `${prev.familyLink.parent.fullName.split(" ")[0]} declined your ${formatINR(req.amount)} request. No funds were added.`,
          targetScreen: "overview",
          targetRole: "student",
        });

        return {
          ...prev,
          pendingRequests: remaining,
          budget:
            isApproved && req.requestType === "top_up"
              ? {
                  ...prev.budget,
                  availableBalance: prev.budget.availableBalance + req.amount,
                  totalContributed: prev.budget.totalContributed + req.amount,
                }
              : isApproved && req.requestType === "order_payment"
                ? {
                    ...prev.budget,
                    monthlySpent: prev.budget.monthlySpent + req.amount,
                    weeklySpent: prev.budget.weeklySpent + req.amount,
                  }
                : prev.budget,
          transactions: [newTx, ...prev.transactions],
          lastApprovedBanner: isApproved
            ? {
                amount: req.amount,
                requestType: req.requestType,
                refCode: req.refCode,
              }
            : prev.lastApprovedBanner,
          ...notifPatch,
        };
      });

      void syncMutation({
        action: "resolve_request",
        requestId: req.id,
        refCode: req.refCode,
        decision,
        amount: req.amount,
        requestType: req.requestType,
      }).then((ok) => {
        if (ok) void loadRemoteState();
      });

      pushToast(
        decision === "approved"
          ? `Approved ${formatINR(req.amount)}. ${
              req.requestType === "order_payment"
                ? "Recorded as Parent-paid order"
                : "Added to the family balance"
            }.`
          : `Request for ${formatINR(req.amount)} declined. No funds were added.`,
        decision === "approved" ? "success" : "info"
      );
    },
    [loadRemoteState, pushToast, syncMutation]
  );

  const addFunds = useCallback(
    (amount: number) => {
      const safeAmount = Math.round(amount);
      if (!Number.isFinite(safeAmount) || safeAmount < 10 || safeAmount > 50000) {
        pushToast("Enter a valid contribution between ₹10 and ₹50,000.", "error");
        return;
      }
      const newTx: TransactionRecord = {
        id: `tx-${Date.now()}`,
        txCode: makeCode("ADD"),
        txType: "parent_contribution",
        title: "Parent contribution",
        restaurantName: null,
        itemSummary: "Parent contribution",
        foodCategory: null,
        orderTotal: null,
        familyAmount: safeAmount,
        studentUpiAmount: 0,
        studentCashAmount: 0,
        direction: "credit",
        status: "Added",
        refundable: false,
        displayDate: formatTimestampLabel(),
        createdAt: new Date().toISOString(),
      };

      setState((prev) => {
        // STRICTLY notify ONLY the Student when Parent adds funds
        const notifPatch = appendNotification(prev.notifications, {
          category: "payment",
          audience: "student",
          title: `Funds received (+${formatINR(safeAmount)})`,
          message: `${prev.familyLink.parent.fullName.split(" ")[0]} added ${formatINR(safeAmount)} to your family FlexPay balance.`,
          targetScreen: "transactions",
          targetRole: "student",
        });
        return {
          ...prev,
          budget: {
            ...prev.budget,
            availableBalance: prev.budget.availableBalance + safeAmount,
            totalContributed: prev.budget.totalContributed + safeAmount,
          },
          transactions: [newTx, ...prev.transactions],
          ...notifPatch,
        };
      });

      void syncMutation({ action: "add_funds", amount: safeAmount });
      pushToast(`Added ${formatINR(safeAmount)} to the family demo balance.`);
    },
    [loadRemoteState, pushToast, syncMutation]
  );

  const updateLimits = useCallback(
    (patch: Partial<AppState["budget"]>) => {
      setState((prev) => {
        const nextBudget = { ...prev.budget, ...patch };
        if (
          nextBudget.monthlyLimit < 100 ||
          nextBudget.weeklyLimit < 50 ||
          nextBudget.perOrderLimit < 50
        ) {
          pushToast("Limits must be at least ₹100 monthly and ₹50 weekly/per-order.", "error");
          return prev;
        }
        if (nextBudget.weeklyLimit > nextBudget.monthlyLimit) {
          pushToast("Weekly limit cannot exceed the monthly limit.", "error");
          return prev;
        }
        if (nextBudget.perOrderLimit > nextBudget.weeklyLimit) {
          pushToast("Per-order limit cannot exceed the weekly limit.", "error");
          return prev;
        }
        void syncMutation({
          action: "update_limits",
          monthlyLimit: nextBudget.monthlyLimit,
          weeklyLimit: nextBudget.weeklyLimit,
          perOrderLimit: nextBudget.perOrderLimit,
          requirePerOrderApproval: nextBudget.requirePerOrderApproval,
          allowancePaused: nextBudget.allowancePaused,
        });
        // STRICTLY notify the Student when Parent updates spending rules
        const notifPatch = appendNotification(prev.notifications, {
          category: "family",
          audience: "student",
          title: "Spending limits updated",
          message: `Monthly ${formatINR(nextBudget.monthlyLimit)} · Weekly ${formatINR(nextBudget.weeklyLimit)} · Per-order ${formatINR(nextBudget.perOrderLimit)}${
            nextBudget.allowancePaused ? " (Paused)" : ""
          }${nextBudget.requirePerOrderApproval ? " · Per-order approval ON" : ""}.`,
          targetScreen: "overview",
          targetRole: "student",
        });
        pushToast("Family spending controls updated.");
        return { ...prev, budget: nextBudget, ...notifPatch };
      });
    },
    [loadRemoteState, pushToast, syncMutation]
  );

  const updatePrivacy = useCallback(
    (patch: Partial<PrivacySettings>) => {
      setState((prev) => {
        const next: PrivacySettings = {
          ...prev.privacy,
          ...patch,
          parentAcknowledged: false,
          updatedByStudentAt: new Date().toISOString(),
        };
        void syncMutation({
          action: "update_privacy",
          shareRestaurantName: next.shareRestaurantName,
          shareFoodItems: next.shareFoodItems,
          shareFoodCategory: next.shareFoodCategory,
          shareOrderTotal: next.shareOrderTotal,
        });
        // STRICTLY notify ONLY the Parent to acknowledge updated privacy
        const notifPatch = appendNotification(prev.notifications, {
          category: "privacy",
          audience: "parent",
          title: "Privacy agreement updated",
          message:
            "Student updated optional food-detail sharing. Review & acknowledge in Family link.",
          targetScreen: "family",
          targetRole: "parent",
        });
        return { ...prev, privacy: next, ...notifPatch };
      });
      pushToast(
        "Privacy updated. Parent acknowledgement pending before optional details show.",
        "info"
      );
    },
    [loadRemoteState, pushToast, syncMutation]
  );

  const acknowledgePrivacy = useCallback(() => {
    setState((prev) => {
      // STRICTLY notify ONLY the Student once Parent acknowledges
      const notifPatch = appendNotification(prev.notifications, {
        category: "privacy",
        audience: "student",
        title: "Privacy settings acknowledged",
        message: `${prev.familyLink.parent.fullName.split(" ")[0]} acknowledged your current sharing preferences.`,
        targetScreen: "privacy",
        targetRole: "student",
      });
      return {
        ...prev,
        privacy: {
          ...prev.privacy,
          parentAcknowledged: true,
          parentAcknowledgedAt: new Date().toISOString(),
        },
        ...notifPatch,
      };
    });
    void syncMutation({ action: "acknowledge_privacy" });
    pushToast("Current student privacy permissions acknowledged.");
  }, [pushToast, syncMutation]);

  const toggleFamilyLinkStatus = useCallback(() => {
    setState((prev) => {
      const nextStatus =
        prev.familyLink.status === "connected" ? "paused" : "connected";
      void syncMutation({ action: "update_family_link", status: nextStatus });
      const notifPatch = appendNotification(prev.notifications, {
        category: "family",
        audience: "both",
        title:
          nextStatus === "paused"
            ? "Family link paused"
            : "Family link resumed",
        message:
          nextStatus === "paused"
            ? "Family contributions are paused. Personal UPI & COD remain active."
            : "Family contributions are active again.",
        targetScreen: "family",
      });
      pushToast(
        nextStatus === "paused"
          ? "Family connection paused. Student can still pay personally."
          : "Family connection resumed.",
        "info"
      );
      return {
        ...prev,
        familyLink: { ...prev.familyLink, status: nextStatus },
        ...notifPatch,
      };
    });
  }, [pushToast, syncMutation]);

  const resendInvite = useCallback(
    (emailOverride?: string) => {
      const nextEmail = (emailOverride ?? state.familyLink.student.email).trim();
      const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail);
      if (!emailOk) {
        pushToast("Please enter a valid student email address.", "error");
        return;
      }
      setState((prev) => {
        const notifPatch = appendNotification(prev.notifications, {
          category: "family",
          audience: "student",
          title: "Family invitation sent",
          message: `Verification invite sent to ${nextEmail}.`,
          targetScreen: "family",
          targetRole: "student",
        });
        return {
          ...prev,
          familyLink: {
            ...prev.familyLink,
            invitedAt: new Date().toISOString(),
            student: { ...prev.familyLink.student, email: nextEmail },
          },
          ...notifPatch,
        };
      });
      pushToast(`Invitation sent to ${nextEmail}.`);
    },
    [pushToast, state.familyLink.student.email]
  );

  const placeDemoOrder = useCallback(
    (payload: {
      restaurantName: string;
      itemSummary: string;
      foodCategory: "Vegetarian" | "Non-vegetarian" | "Mixed";
      orderTotal: number;
      paymentMode: PaymentMode;
      phaseTag: PhaseTag;
      familyAmount: number;
      studentUpiAmount: number;
      studentCashAmount: number;
      usedFreeDelivery?: boolean;
      items: { id: string; name: string; quantity: number; price: number }[];
    }) => {
      const orderCode = makeCode("FLEX");
      const newTx: TransactionRecord = {
        id: `tx-${Date.now()}`,
        txCode: orderCode,
        txType: "food_order",
        title: "Food order",
        restaurantName: payload.restaurantName,
        itemSummary: payload.itemSummary,
        foodCategory: payload.foodCategory,
        orderTotal: payload.orderTotal,
        familyAmount: payload.familyAmount,
        studentUpiAmount: payload.studentUpiAmount,
        studentCashAmount: payload.studentCashAmount,
        direction: "debit",
        status: "Completed",
        refundable: payload.familyAmount > 0,
        displayDate: formatTimestampLabel(),
        createdAt: new Date().toISOString(),
        paymentMode: payload.paymentMode,
        phaseTag: payload.phaseTag,
      };

      const nextOrders = state.streak.currentOrders + 1;
      const unlockedFreeDelivery =
        nextOrders > 0 && nextOrders % STREAK_FREE_DELIVERY_TARGET === 0;
      const unlockedBonus =
        !state.streak.bonusUnlocked && nextOrders >= STREAK_BONUS_TARGET;

      setState((prev) => {
        const current = prev.streak ?? INITIAL_APP_STATE.streak;
        const consumedCredit =
          payload.usedFreeDelivery && current.freeDeliveryCredits > 0 ? 1 : 0;
        const updatedOrders = current.currentOrders + 1;
        const earnedCredit =
          updatedOrders % STREAK_FREE_DELIVERY_TARGET === 0 ? 1 : 0;
        const newlyEarnedBonus =
          !current.bonusUnlocked && updatedOrders >= STREAK_BONUS_TARGET;

        let notifications = [
          makeNotif({
            category: "order",
            audience: "student",
            title: `Order fulfilled (${orderCode})`,
            message: `${payload.itemSummary} · Total ${formatINR(payload.orderTotal)}${
              payload.studentCashAmount > 0
                ? ` · Cash due ${formatINR(payload.studentCashAmount)}`
                : ""
            }.`,
            targetScreen: "transactions",
            targetRole: "student",
          }),
          ...prev.notifications,
        ];

        // Privacy-safe parent notification ONLY when family funds were used
        if (payload.familyAmount > 0) {
          notifications = [
            makeNotif({
              category: "payment",
              audience: "parent",
              title: `Family contribution used (${formatINR(payload.familyAmount)})`,
              message: `Order ${orderCode} completed using ${formatINR(payload.familyAmount)} of family funds.`,
              targetScreen: "transactions",
              targetRole: "parent",
            }),
            ...notifications,
          ];
        }

        if (newlyEarnedBonus) {
          notifications = [
            makeNotif({
              category: "streak",
              audience: "both",
              title: "5-order streak bonus (+₹50)",
              message:
                "₹50 streak cashback unlocked and credited to your FlexPay balance.",
              targetScreen: "overview",
            }),
            ...notifications,
          ];
        } else if (earnedCredit) {
          notifications = [
            makeNotif({
              category: "streak",
              audience: "both",
              title: `${updatedOrders}-order streak! Free Delivery unlocked`,
              message: `Apply Free Delivery (−${formatINR(STANDARD_DELIVERY_FEE)}) on your next order with UPI, COD, or FlexPay.`,
              targetScreen: "order",
            }),
            ...notifications,
          ];
        }

        notifications = notifications.slice(0, 25);

        return {
          ...prev,
          budget: {
            ...prev.budget,
            availableBalance: Math.max(
              0,
              prev.budget.availableBalance -
                payload.familyAmount +
                (newlyEarnedBonus ? 50 : 0)
            ),
            monthlySpent: prev.budget.monthlySpent + payload.familyAmount,
            weeklySpent: prev.budget.weeklySpent + payload.familyAmount,
          },
          streak: {
            currentOrders: updatedOrders,
            freeDeliveryCredits: Math.max(
              0,
              current.freeDeliveryCredits - consumedCredit + earnedCredit
            ),
            totalDeliverySaved:
              current.totalDeliverySaved +
              (consumedCredit ? STANDARD_DELIVERY_FEE : 0),
            bonusUnlocked: current.bonusUnlocked || newlyEarnedBonus,
            lastRewardLabel: newlyEarnedBonus
              ? "₹50 Streak Bonus credited to FlexPay balance"
              : earnedCredit
                ? "Free Delivery unlocked on your next order"
                : current.lastRewardLabel,
          },
          transactions: [newTx, ...prev.transactions],
          notifications,
          notificationCount: notifications.filter((n) => !n.read).length,
        };
      });

      void syncMutation({
        action: "place_order",
        orderCode,
        ...payload,
      });

      if (unlockedBonus) {
        pushToast(
          "5-order streak reached! ₹50 FlexPay bonus credit unlocked (demo).",
          "success"
        );
      } else if (unlockedFreeDelivery) {
        pushToast(
          `${nextOrders}-order streak! Free Delivery (₹${STANDARD_DELIVERY_FEE} off) unlocked for your next order.`,
          "success"
        );
      } else if (
        payload.usedFreeDelivery &&
        state.streak.freeDeliveryCredits > 0
      ) {
        pushToast(
          `Order fulfilled! Saved ₹${STANDARD_DELIVERY_FEE} with your Free Delivery reward.`
        );
      } else {
        pushToast("Order fulfilled! Order Streak updated.");
      }
      return newTx;
    },
    [pushToast, state.streak, syncMutation]
  );

  const simulateRefund = useCallback(
    (tx: TransactionRecord) => {
      if (!tx.refundable || tx.status === "Refunded") return;
      setState((prev) => {
        const notifPatch = appendNotification(prev.notifications, {
          category: "payment",
          audience: "both",
          title: `Refund credited (${formatINR(tx.familyAmount)})`,
          message: `Simulated refund for ${tx.txCode} returned to family balance.`,
          targetScreen: "transactions",
        });
        return {
          ...prev,
          budget: {
            ...prev.budget,
            availableBalance: prev.budget.availableBalance + tx.familyAmount,
            monthlySpent: Math.max(
              0,
              prev.budget.monthlySpent - tx.familyAmount
            ),
            weeklySpent: Math.max(0, prev.budget.weeklySpent - tx.familyAmount),
          },
          transactions: prev.transactions.map((item) =>
            item.id === tx.id
              ? { ...item, status: "Refunded", refundable: false }
              : item
          ),
          ...notifPatch,
        };
      });
      void syncMutation({
        action: "simulate_refund",
        txCode: tx.txCode,
        familyAmount: tx.familyAmount,
      });
      pushToast(
        `Simulated refund: ${formatINR(tx.familyAmount)} returned to family balance.`
      );
    },
    [loadRemoteState, pushToast, syncMutation]
  );

  const disconnectSwiggyMcp = useCallback(async () => {
    await fetch("/api/swiggy-auth/status", { method: "POST" });
    setMcpStatus((prev) => ({
      ...prev,
      connected: false,
      mode: "demo_fallback",
    }));
    pushToast("Disconnected Swiggy MCP session.", "info");
  }, [pushToast]);

  const resetDemoData = useCallback(() => {
    window.localStorage.removeItem(STORAGE_KEY);
    if (state.persistenceMode === "supabase") {
      void loadRemoteState();
      pushToast(
        "Local view refreshed from shared Supabase database. Shared database records were not deleted.",
        "info"
      );
      return;
    }
    setState(normalizeState(INITIAL_APP_STATE, INITIAL_APP_STATE));
    pushToast("Local demo data reset to the initial snapshot.", "info");
  }, [loadRemoteState, pushToast, state.persistenceMode]);

  return {
    state,
    hydrated,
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
  };
}
