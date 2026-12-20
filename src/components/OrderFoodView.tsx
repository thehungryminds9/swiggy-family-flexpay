"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Banknote,
  Check,
  CheckCircle2,
  CreditCard,
  Flame,
  Info,
  Minus,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Star,
  Trash2,
  Truck,
  Users,
  Wallet,
} from "lucide-react";
import {
  DEMO_MENU_ITEMS,
  formatINR,
  STANDARD_DELIVERY_FEE,
  STREAK_FREE_DELIVERY_TARGET,
} from "@/lib/demo-data";
import type {
  AppState,
  CartItem,
  MenuItem,
  PaymentMode,
  PhaseTag,
  ScreenId,
  SwiggyMcpStatus,
  TransactionRecord,
} from "@/types/flexpay";

interface OrderFoodViewProps {
  state: AppState;
  mcpStatus: SwiggyMcpStatus;
  onRequestFunds: (
    amount: number,
    requestType?: "top_up" | "order_payment",
    orderSummary?: {
      restaurantName: string;
      itemSummary: string;
      orderTotal: number;
    }
  ) => void;
  onPlaceDemoOrder: (payload: {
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
  }) => TransactionRecord;
  onNavigate: (screen: ScreenId) => void;
  onToast: (message: string, tone?: "success" | "info" | "error") => void;
}

type CheckoutStep = 1 | 2 | 3;

const PAYMENT_OPTIONS: {
  id: PaymentMode;
  label: string;
  desc: string;
  phase?: PhaseTag;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: "flexpay_full",
    label: "Family FlexPay balance",
    desc: "Pay the full order from parent-funded balance.",
    phase: "MVP",
    icon: Wallet,
  },
  {
    id: "flexpay_upi",
    label: "Family FlexPay + personal UPI",
    desc: "Use a family contribution and pay the remainder yourself via UPI.",
    phase: "MVP",
    icon: Smartphone,
  },
  {
    id: "flexpay_cod",
    label: "Family FlexPay + cash at delivery",
    desc: "Combine family contribution with cash paid to the delivery partner.",
    phase: "Phase 2",
    icon: Banknote,
  },
  {
    id: "upi_cash",
    label: "Personal UPI + Cash (no parent needed)",
    desc: "Default student split: combine your own UPI and cash — family support stays optional.",
    phase: "Phase 2",
    icon: Smartphone,
  },
  {
    id: "flexpay_upi_cash",
    label: "Family FlexPay + UPI + cash (3-way)",
    desc: "Proposed signature flow: parent support + student UPI + pocket cash.",
    phase: "Phase 3",
    icon: Sparkles,
  },
  {
    id: "parent_pay_order",
    label: "Ask parent to pay this order",
    desc: "Parent receives a specific payment request and approves it.",
    icon: Users,
  },
  {
    id: "personal_upi",
    label: "Personal UPI",
    desc: "Pay the full amount from your own UPI.",
    phase: "Standard",
    icon: CreditCard,
  },
  {
    id: "cod",
    label: "Cash on delivery",
    desc: "Pay cash at delivery if the order is eligible.",
    phase: "Standard",
    icon: Banknote,
  },
];

const PHASE_BADGE_STYLE: Record<PhaseTag, string> = {
  MVP: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  "Phase 2": "bg-sky-50 text-sky-700 ring-sky-200",
  "Phase 3": "bg-amber-50 text-amber-800 ring-amber-200",
  Standard: "bg-slate-100 text-slate-600 ring-slate-200",
};

const PAYMENT_GROUPS = [
  {
    id: "split",
    title: "Split payment",
    subtitle: "UPI + Cash, or add Family",
    badge: "Popular",
    modes: ["upi_cash", "flexpay_upi", "flexpay_cod", "flexpay_upi_cash"] as PaymentMode[],
  },
  {
    id: "parent",
    title: "Ask parent",
    subtitle: "Send approval request",
    badge: "Request",
    modes: ["parent_pay_order"] as PaymentMode[],
  },
  {
    id: "single",
    title: "Single method",
    subtitle: "Balance, UPI, or Cash",
    badge: "Simple",
    modes: ["flexpay_full", "personal_upi", "cod"] as PaymentMode[],
  },
] as const;

type PaymentGroupId = (typeof PAYMENT_GROUPS)[number]["id"];

export function OrderFoodView({
  state,
  mcpStatus,
  onRequestFunds,
  onPlaceDemoOrder,
  onNavigate,
  onToast,
}: OrderFoodViewProps) {
  const { budget, familyLink } = state;

  // Guided 3-step checkout: 1 = Select food, 2 = Review cart, 3 = Pay & track
  const [step, setStep] = useState<CheckoutStep>(1);

  const [catalog, setCatalog] = useState<MenuItem[]>(DEMO_MENU_ITEMS);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<
    "all" | "Vegetarian" | "Non-vegetarian"
  >("all");
  const [searchingMcp, setSearchingMcp] = useState(false);
  const [trackingStep, setTrackingStep] = useState(0);

  // Default cart pre-loaded with flagship ₹350 dish for instant demo
  const [cart, setCart] = useState<CartItem[]>([
    { ...DEMO_MENU_ITEMS[0], quantity: 1 },
  ]);

  const [paymentGroup, setPaymentGroup] = useState<PaymentGroupId>("split");
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("upi_cash");
  const [familyContrib, setFamilyContrib] = useState(150);
  const [studentUpiShare, setStudentUpiShare] = useState(180);
  const [requestTopUpAmount, setRequestTopUpAmount] = useState(150);

  const [failureBanner, setFailureBanner] = useState(false);
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [completedTx, setCompletedTx] = useState<TransactionRecord | null>(null);
  const [applyFreeDelivery, setApplyFreeDelivery] = useState(
    state.streak.freeDeliveryCredits > 0
  );

  // Auto-enable Free Delivery toggle when a new streak credit is unlocked
  useEffect(() => {
    if (state.streak.freeDeliveryCredits > 0 && !completedTx) {
      setApplyFreeDelivery(true);
    }
  }, [state.streak.freeDeliveryCredits, completedTx]);

  // Live auto-advancing real-time order fulfillment tracking timeline
  useEffect(() => {
    if (!completedTx) {
      setTrackingStep(0);
      return;
    }
    setTrackingStep(1);
    const t1 = window.setTimeout(() => setTrackingStep(2), 3000);
    const t2 = window.setTimeout(() => setTrackingStep(3), 6500);
    const t3 = window.setTimeout(() => setTrackingStep(4), 10000);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [completedTx]);

  const totalItems = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const orderTotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );

  const canUseFreeDelivery =
    state.streak.freeDeliveryCredits > 0 && applyFreeDelivery;
  const ordersUntilFreeDelivery =
    STREAK_FREE_DELIVERY_TARGET -
    (state.streak.currentOrders % STREAK_FREE_DELIVERY_TARGET);

  const weeklyRemaining = Math.max(0, budget.weeklyLimit - budget.weeklySpent);
  const monthlyRemaining = Math.max(0, budget.monthlyLimit - budget.monthlySpent);

  const maxAllowedFamily = useMemo(() => {
    if (budget.allowancePaused || familyLink.status !== "connected") return 0;
    return Math.max(
      0,
      Math.min(
        orderTotal,
        budget.availableBalance,
        budget.perOrderLimit,
        weeklyRemaining,
        monthlyRemaining
      )
    );
  }, [
    budget.allowancePaused,
    budget.availableBalance,
    budget.perOrderLimit,
    familyLink.status,
    monthlyRemaining,
    orderTotal,
    weeklyRemaining,
  ]);

  useEffect(() => {
    if (completedTx) return;
    setFamilyContrib((prev) => Math.min(prev, maxAllowedFamily));
  }, [maxAllowedFamily, completedTx]);

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catalog.filter((item) => {
      if (categoryFilter !== "all" && item.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.restaurantName.toLowerCase().includes(q) ||
        item.cuisine.toLowerCase().includes(q)
      );
    });
  }, [catalog, searchQuery, categoryFilter]);

  const goToStep = (next: CheckoutStep) => {
    if (next >= 2 && cart.length === 0) {
      onToast("Add at least one dish to continue to checkout.", "info");
      return;
    }
    setStep(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleMcpSearch = async () => {
    setSearchingMcp(true);
    try {
      const res = await fetch("/api/swiggy-mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tool: "search_restaurants",
          arguments: { query: searchQuery || "bowl" },
        }),
      });
      const json = (await res.json()) as {
        mode: string;
        data?: MenuItem[];
      };
      if (json.mode === "demo_fallback" && Array.isArray(json.data)) {
        setCatalog(json.data);
        onToast(
          "Showing demo catalog. Link Swiggy MCP OAuth 2.1 for live restaurants.",
          "info"
        );
      } else if (json.mode === "live") {
        onToast("Fetched live results from Swiggy Food MCP!", "success");
      } else {
        onToast("Could not reach Swiggy MCP; using demo catalog.", "info");
      }
    } catch {
      onToast("Swiggy MCP request failed; staying on demo catalog.", "info");
    } finally {
      setSearchingMcp(false);
    }
  };

  const addToCart = (item: MenuItem) => {
    setCompletedTx(null);
    setFailureBanner(false);
    setCart((prev) => {
      const existing = prev.find((c) => c.id === item.id);
      if (existing) {
        return prev.map((c) =>
          c.id === item.id ? { ...c, quantity: c.quantity + 1 } : c
        );
      }
      return [...prev, { ...item, quantity: 1 }];
    });
    onToast(`Added ${item.name} to cart.`);
  };

  const updateQuantity = (id: string, delta: number) => {
    setCompletedTx(null);
    setFailureBanner(false);
    setCart((prev) => {
      const updated = prev
        .map((item) =>
          item.id === id ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0);
      if (updated.length === 0 && step !== 1) {
        setStep(1);
      }
      return updated;
    });
  };

  const split = useMemo(() => {
    let parentLeg = 0;
    let upiLeg = 0;
    let cashLeg = 0;
    let parentRequestLeg = 0;
    let phaseTag: PhaseTag = "MVP";

    switch (paymentMode) {
      case "flexpay_full":
        parentLeg = Math.min(orderTotal, maxAllowedFamily);
        phaseTag = "MVP";
        break;
      case "flexpay_upi":
        parentLeg = Math.min(familyContrib, maxAllowedFamily);
        upiLeg = Math.max(0, orderTotal - parentLeg);
        phaseTag = "MVP";
        break;
      case "flexpay_cod":
        parentLeg = Math.min(familyContrib, maxAllowedFamily);
        cashLeg = Math.max(0, orderTotal - parentLeg);
        phaseTag = "Phase 2";
        break;
      case "flexpay_upi_cash": {
        parentLeg = Math.min(familyContrib, maxAllowedFamily);
        const studentRemainder = Math.max(0, orderTotal - parentLeg);
        upiLeg = Math.min(studentUpiShare, studentRemainder);
        cashLeg = Math.max(0, studentRemainder - upiLeg);
        phaseTag = "Phase 3";
        break;
      }
      case "upi_cash": {
        upiLeg = Math.min(Math.max(0, studentUpiShare), orderTotal);
        cashLeg = Math.max(0, orderTotal - upiLeg);
        phaseTag = "Phase 2";
        break;
      }
      case "parent_pay_order":
        parentRequestLeg = orderTotal;
        phaseTag = "MVP";
        break;
      case "personal_upi":
        upiLeg = orderTotal;
        phaseTag = "Standard";
        break;
      case "cod":
        cashLeg = orderTotal;
        phaseTag = "Standard";
        break;
    }

    const allocated = parentLeg + upiLeg + cashLeg + parentRequestLeg;
    const unpaid = Math.max(0, orderTotal - allocated);

    return {
      parentLeg,
      upiLeg,
      cashLeg,
      parentRequestLeg,
      unpaid,
      phaseTag,
    };
  }, [familyContrib, maxAllowedFamily, orderTotal, paymentMode, studentUpiShare]);

  const displayedSplit = completedTx
    ? {
        parentLeg: completedTx.familyAmount,
        upiLeg: completedTx.studentUpiAmount,
        cashLeg: completedTx.studentCashAmount,
        parentRequestLeg: 0,
        unpaid: 0,
        phaseTag: completedTx.phaseTag ?? split.phaseTag,
      }
    : split;

  const sliderPct =
    maxAllowedFamily > 0
      ? Math.round(
          (Math.min(displayedSplit.parentLeg, maxAllowedFamily) /
            maxAllowedFamily) *
            100
        )
      : 0;

  const familyCapReason = useMemo(() => {
    if (familyLink.status !== "connected") return "Family link is paused.";
    if (budget.allowancePaused) return "Parent paused the family allowance.";
    if (weeklyRemaining <= 0)
      return `Weekly limit reached (${formatINR(budget.weeklySpent)} / ${formatINR(budget.weeklyLimit)} used).`;
    if (monthlyRemaining <= 0)
      return `Monthly limit reached (${formatINR(budget.monthlySpent)} / ${formatINR(budget.monthlyLimit)} used).`;
    if (budget.availableBalance <= 0)
      return "Family balance is ₹0. Request a top-up first.";
    if (maxAllowedFamily < orderTotal) {
      return `Capped at ${formatINR(maxAllowedFamily)} (Balance ${formatINR(budget.availableBalance)} · Per-order ${formatINR(budget.perOrderLimit)} · Weekly left ${formatINR(weeklyRemaining)} · Monthly left ${formatINR(monthlyRemaining)}).`;
    }
    return null;
  }, [
    budget.allowancePaused,
    budget.availableBalance,
    budget.monthlyLimit,
    budget.monthlySpent,
    budget.perOrderLimit,
    budget.weeklyLimit,
    budget.weeklySpent,
    familyLink.status,
    maxAllowedFamily,
    monthlyRemaining,
    orderTotal,
    weeklyRemaining,
  ]);

  const applyPreset = (
    mode: PaymentMode,
    desiredParent: number,
    desiredUpi = 0
  ) => {
    setCompletedTx(null);
    setFailureBanner(false);
    setPaymentGroup("split");
    setPaymentMode(mode);
    const cappedParent = Math.min(desiredParent, maxAllowedFamily);
    setFamilyContrib(cappedParent);
    if (mode === "flexpay_upi_cash") {
      const remainder = Math.max(0, orderTotal - cappedParent);
      setStudentUpiShare(
        desiredUpi > 0 ? Math.min(desiredUpi, remainder) : Math.round(remainder / 2 / 10) * 10
      );
    } else {
      setStudentUpiShare(desiredUpi);
    }
    if (desiredParent > 0 && cappedParent < desiredParent) {
      onToast(
        maxAllowedFamily === 0
          ? familyCapReason ?? "No family limit remaining — use UPI + Cash instead."
          : `Parent share capped at ${formatINR(cappedParent)} (your eligible limit).`,
        "info"
      );
    }
  };

  const selectPaymentGroup = (groupId: PaymentGroupId) => {
    setPaymentGroup(groupId);
    setFailureBanner(false);
    const group = PAYMENT_GROUPS.find((g) => g.id === groupId);
    if (group && !group.modes.includes(paymentMode)) {
      const nextMode = group.modes[0];
      setPaymentMode(nextMode);
      if (
        nextMode === "upi_cash" &&
        (studentUpiShare <= 0 || studentUpiShare >= orderTotal)
      ) {
        setStudentUpiShare(Math.round(orderTotal / 2 / 10) * 10);
      }
    }
  };

  const primaryRestaurant = cart[0]?.restaurantName ?? "Campus Bowl Co.";
  const itemSummary =
    cart.length === 1
      ? `${cart[0].name}${cart[0].quantity > 1 ? ` ×${cart[0].quantity}` : ""}`
      : `${cart[0]?.name ?? "Order"} + ${cart.length - 1} more`;
  const foodCategory: "Vegetarian" | "Non-vegetarian" | "Mixed" = cart.every(
    (c) => c.category === "Vegetarian"
  )
    ? "Vegetarian"
    : cart.every((c) => c.category === "Non-vegetarian")
      ? "Non-vegetarian"
      : "Mixed";

  const handleConfirm = () => {
    if (submittingOrder || completedTx) return;
    if (cart.length === 0) {
      onToast("Add at least one dish to place a demo order.", "info");
      setStep(1);
      return;
    }
    setFailureBanner(false);

    // Ensure payment allocations equal cart total exactly
    if (paymentMode !== "parent_pay_order" && split.unpaid !== 0) {
      setFailureBanner(true);
      onToast(
        `Allocated payment must equal cart total (${formatINR(orderTotal)}). Remaining unpaid: ${formatINR(split.unpaid)}.`,
        "error"
      );
      return;
    }

    if (paymentMode === "parent_pay_order") {
      setSubmittingOrder(true);
      try {
        onRequestFunds(orderTotal, "order_payment", {
          restaurantName: primaryRestaurant,
          itemSummary,
          orderTotal,
        });
      } finally {
        setSubmittingOrder(false);
      }
      return;
    }

    if (budget.requirePerOrderApproval && split.parentLeg > 0) {
      setSubmittingOrder(true);
      try {
        onRequestFunds(split.parentLeg, "order_payment", {
          restaurantName: primaryRestaurant,
          itemSummary,
          orderTotal,
        });
        onToast(
          "Parent requires per-order approval for family contributions. Approval request sent!",
          "info"
        );
      } finally {
        setSubmittingOrder(false);
      }
      return;
    }

    if (
      (budget.allowancePaused || familyLink.status !== "connected") &&
      split.parentLeg > 0
    ) {
      onToast(
        "Family allowance is paused. Choose Personal UPI or Cash on delivery.",
        "error"
      );
      return;
    }

    setSubmittingOrder(true);
    try {
      const tx = onPlaceDemoOrder({
        restaurantName: primaryRestaurant,
        itemSummary,
        foodCategory,
        orderTotal,
        paymentMode,
        phaseTag: split.phaseTag,
        familyAmount: split.parentLeg,
        studentUpiAmount: split.upiLeg,
        studentCashAmount: split.cashLeg,
        usedFreeDelivery: canUseFreeDelivery,
        items: cart.map((c) => ({
          id: c.id,
          name: c.name,
          quantity: c.quantity,
          price: c.price,
        })),
      });
      setCompletedTx(tx);
    } finally {
      setSubmittingOrder(false);
    }
  };

  const handleStartNewOrder = () => {
    setCompletedTx(null);
    setFailureBanner(false);
    setTrackingStep(0);
    setStep(1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const stepsMeta: { id: CheckoutStep; title: string; subtitle: string }[] = [
    { id: 1, title: "Select food", subtitle: `${totalItems} in cart` },
    { id: 2, title: "Review cart", subtitle: formatINR(orderTotal) },
    {
      id: 3,
      title: completedTx ? "Order tracking" : "Payment",
      subtitle: completedTx ? "Live status" : "Choose split",
    },
  ];

  return (
    <div className="space-y-5">
      {/* Compact Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[30px]">
            Order with Family FlexPay
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Simple 3-step checkout — pick dishes, review cart, then choose how
            to pay.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFEDE3] px-3 py-1.5 text-xs font-bold text-[#D94700] ring-1 ring-[#F2D8C9]">
            <Flame className="h-3.5 w-3.5" />
            {state.streak.currentOrders}-order streak
            {state.streak.freeDeliveryCredits > 0 && (
              <span className="ml-1 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] text-white">
                Free Delivery ✓
              </span>
            )}
          </div>
          <div
            className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ${
              mcpStatus.connected
                ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                : "bg-white text-slate-600 ring-[#F2E6E0]"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                mcpStatus.connected ? "bg-emerald-500" : "bg-amber-400"
              }`}
            />
            {mcpStatus.connected ? "Swiggy MCP live" : "Demo menu"}
          </div>
        </div>
      </div>

      {/* Clean 3-Step Clickable Progress Bar */}
      <div className="flexpay-card p-3 sm:p-4">
        <div className="grid grid-cols-3 gap-2">
          {stepsMeta.map((s) => {
            const active = step === s.id;
            const done = step > s.id || (s.id === 3 && Boolean(completedTx));
            const disabled = s.id > 1 && cart.length === 0;
            return (
              <button
                key={s.id}
                type="button"
                disabled={disabled}
                onClick={() => goToStep(s.id)}
                className={`flex flex-col items-center justify-center gap-1 rounded-2xl px-1.5 py-2 text-center transition sm:flex-row sm:justify-start sm:gap-2.5 sm:px-3.5 sm:text-left ${
                  active
                    ? "bg-[#FFF2EA] ring-1 ring-[#FF5200]/40"
                    : done
                      ? "bg-emerald-50/70 hover:bg-emerald-50"
                      : "hover:bg-[#FFF8F5] disabled:opacity-50"
                }`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                    done
                      ? "bg-emerald-600 text-white"
                      : active
                        ? "bg-[#FF5200] text-white"
                        : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {done ? <Check className="h-3.5 w-3.5" /> : s.id}
                </span>
                <div className="min-w-0 max-w-full">
                  <div
                    className={`truncate text-[11px] font-bold leading-tight sm:text-sm ${
                      active ? "text-[#D94700]" : "text-slate-900"
                    }`}
                  >
                    {s.title}
                  </div>
                  <div className="hidden truncate text-[11px] text-slate-500 sm:block">
                    {s.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ================================================================= */}
      {/* STEP 1 — SELECT FOOD                                              */}
      {/* ================================================================= */}
      {step === 1 && (
        <div className="space-y-4">
          <div className="flexpay-card p-5">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Step 1 · Select your food
                </h2>
                <p className="text-xs text-slate-500">
                  Pick dishes from campus restaurants, then tap{" "}
                  <strong>Ready to checkout</strong>.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative flex-1 sm:w-56">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search dishes or restaurants..."
                    className="w-full rounded-full border border-[#F2E6E0] bg-[#FFF8F5] py-2 pl-9 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#FF5200] focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => void handleMcpSearch()}
                  disabled={searchingMcp}
                  className="shrink-0 rounded-full border border-[#F2D8C9] bg-[#FFF7F2] px-3.5 py-2 text-xs font-semibold text-[#D94700] hover:bg-[#FFEDE3] disabled:opacity-60"
                >
                  {searchingMcp ? "..." : "MCP"}
                </button>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ["all", "All"],
                    ["Vegetarian", "Pure Veg"],
                    ["Non-vegetarian", "Non-veg"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setCategoryFilter(key)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      categoryFilter === key
                        ? "bg-[#FF5200] text-white"
                        : "border border-[#F2E6E0] bg-white text-slate-600 hover:bg-[#FFF7F2]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setCart([]);
                    setCompletedTx(null);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear cart ({totalItems})
                </button>
              )}
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filteredCatalog.map((item) => {
                const inCart = cart.find((c) => c.id === item.id);
                return (
                  <div
                    key={item.id}
                    className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                      inCart
                        ? "border-[#FF5200]/50 bg-[#FFF7F2] ring-1 ring-[#FF5200]/15"
                        : "border-[#F2E6E0] bg-white hover:border-[#F2D8C9]"
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-2xl shadow-xs ring-1 ring-[#F2E6E0]">
                          {item.emoji}
                        </div>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ${
                            item.category === "Vegetarian"
                              ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                              : "bg-rose-50 text-rose-700 ring-rose-200"
                          }`}
                        >
                          {item.category}
                        </span>
                      </div>
                      <div className="mt-3 flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                        <span className="truncate">{item.restaurantName}</span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-0.5 font-semibold text-emerald-700">
                          {item.restaurantRating}
                          <Star className="h-3 w-3 fill-emerald-600 text-emerald-600" />
                        </span>
                        <span>·</span>
                        <span>{item.deliveryTime}</span>
                      </div>
                      <div className="mt-1 text-sm font-bold text-slate-900">
                        {item.name}
                      </div>
                      <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-500">
                        {item.description}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-[#F2E6E0]/70 pt-3">
                      <div className="text-base font-extrabold text-slate-900">
                        {formatINR(item.price)}
                      </div>

                      {inCart ? (
                        <div className="flex items-center gap-1.5 rounded-full bg-[#FF5200] px-1.5 py-1 text-white shadow-xs">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.id, -1)}
                            aria-label={`Remove one ${item.name}`}
                            className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-white/20"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="min-w-4 text-center text-xs font-bold">
                            {inCart.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.id, 1)}
                            aria-label={`Add one ${item.name}`}
                            className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-white/20"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => addToCart(item)}
                          className="rounded-full border border-[#F2D8C9] bg-white px-4 py-1.5 text-xs font-bold text-[#FF5200] transition hover:bg-[#FF5200] hover:text-white"
                        >
                          Add +
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#F2E6E0] bg-[#FFF8F5] px-3.5 py-2.5 text-[11px] text-slate-500">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FF5200]" />
              <span>
                {mcpStatus.connected
                  ? "Live Swiggy Food catalogue connected."
                  : "Sample demo menu — live Swiggy catalogue integration is proposed, not connected."}
              </span>
            </div>
          </div>

          {/* Sticky Bottom Cart CTA Bar (Swiggy-style!) */}
          {cart.length > 0 && (
            <div className="sticky bottom-20 z-20 lg:bottom-5">
              <div className="flex flex-col items-stretch justify-between gap-3 rounded-2xl bg-slate-900 p-4 text-white shadow-2xl ring-1 ring-white/10 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FF5200]">
                    <ShoppingBag className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold">
                      {totalItems} {totalItems === 1 ? "item" : "items"} ·{" "}
                      {formatINR(orderTotal)}
                    </div>
                    <div className="text-[11px] text-slate-300">
                      {primaryRestaurant}
                      {state.streak.freeDeliveryCredits > 0
                        ? " · Free Delivery unlocked!"
                        : ` · ${ordersUntilFreeDelivery} more order for Free Delivery`}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => goToStep(2)}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#FF5200] px-6 py-3 text-center text-sm font-bold leading-none text-white shadow-md transition hover:bg-[#E64A00] sm:w-auto"
                >
                  Ready to checkout
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* STEP 2 — REVIEW CART & CHECKOUT SUMMARY                           */}
      {/* ================================================================= */}
      {step === 2 && (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="flexpay-card space-y-5 p-5 sm:p-6 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  Step 2 · Review your order
                </h2>
                <p className="text-xs text-slate-500">
                  Adjust quantities or apply your Free Delivery streak reward
                  before paying.
                </p>
              </div>
              <button
                type="button"
                onClick={() => goToStep(1)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#F2D8C9] bg-[#FFF7F2] px-3.5 py-1.5 text-xs font-semibold text-[#D94700] hover:bg-[#FFEDE3]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Add more items
              </button>
            </div>

            <div className="divide-y divide-[#F2E6E0] rounded-2xl border border-[#F2E6E0] bg-white px-4">
              {cart.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFF7F2] text-xl ring-1 ring-[#F2E6E0]">
                      {item.emoji}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900">
                        {item.name}
                      </div>
                      <div className="text-xs text-slate-500">
                        {item.restaurantName} · {formatINR(item.price)} each
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-1.5 rounded-full border border-[#F2D8C9] bg-[#FFF7F2] px-1.5 py-1">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, -1)}
                        aria-label={`Decrease ${item.name}`}
                        className="flex h-6 w-6 items-center justify-center rounded-full text-[#D94700] hover:bg-white"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-4 text-center text-xs font-bold text-slate-900">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, 1)}
                        aria-label={`Increase ${item.name}`}
                        className="flex h-6 w-6 items-center justify-center rounded-full text-[#D94700] hover:bg-white"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="w-16 text-right text-sm font-extrabold text-slate-900">
                      {formatINR(item.price * item.quantity)}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Delivery Fee & Universal Order Streak Reward */}
            <div className="space-y-3 rounded-2xl border border-[#F2E6E0] bg-[#FFFDFC] p-4 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>
                  Item subtotal ({totalItems}{" "}
                  {totalItems === 1 ? "item" : "items"})
                </span>
                <span className="font-bold text-slate-900">
                  {formatINR(orderTotal)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <Truck className="h-3.5 w-3.5 text-[#FF5200]" />
                  Delivery fee (illustrative)
                </span>
                {canUseFreeDelivery ? (
                  <span className="inline-flex items-center gap-1.5 font-bold text-emerald-700">
                    <span className="font-normal text-slate-400 line-through">
                      {formatINR(STANDARD_DELIVERY_FEE)}
                    </span>
                    FREE
                  </span>
                ) : (
                  <span>{formatINR(STANDARD_DELIVERY_FEE)} (not added to split)</span>
                )}
              </div>

              <div
                className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-[11px] ${
                  state.streak.freeDeliveryCredits > 0
                    ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                    : "border-[#F2D8C9] bg-[#FFF7F2] text-slate-700"
                }`}
              >
                <div className="flex items-center gap-2">
                  {state.streak.freeDeliveryCredits > 0 ? (
                    <Truck className="h-4 w-4 shrink-0 text-emerald-600" />
                  ) : (
                    <Flame className="h-4 w-4 shrink-0 text-[#FF5200]" />
                  )}
                  <span>
                    {state.streak.freeDeliveryCredits > 0 ? (
                      <>
                        <strong>Free Delivery reward ready!</strong> Works on
                        UPI, COD & FlexPay (−{formatINR(STANDARD_DELIVERY_FEE)})
                      </>
                    ) : (
                      <>
                        <strong>
                          Order Streak ({state.streak.currentOrders} fulfilled):
                        </strong>{" "}
                        {ordersUntilFreeDelivery} more{" "}
                        {ordersUntilFreeDelivery === 1 ? "order" : "orders"}{" "}
                        unlocks <strong>Free Delivery</strong>!
                      </>
                    )}
                  </span>
                </div>
                {state.streak.freeDeliveryCredits > 0 && (
                  <button
                    type="button"
                    onClick={() => setApplyFreeDelivery((v) => !v)}
                    className={`rounded-full px-3 py-1 text-[10px] font-bold ${
                      applyFreeDelivery
                        ? "bg-emerald-700 text-white"
                        : "border border-emerald-300 bg-white text-emerald-800"
                    }`}
                  >
                    {applyFreeDelivery ? "Applied ✓" : "Apply"}
                  </button>
                )}
              </div>

              <div className="flex justify-between border-t border-[#F2E6E0] pt-3 text-base font-extrabold text-slate-900">
                <span>To pay</span>
                <span>{formatINR(orderTotal)}</span>
              </div>
            </div>

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
              <button
                type="button"
                onClick={() => goToStep(1)}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-[#F2E6E0] bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-[#FFF7F2]"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to menu
              </button>
              <button
                type="button"
                onClick={() => goToStep(3)}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#FF5200] px-7 py-3 text-sm font-bold text-white shadow-md shadow-[#FF5200]/25 transition hover:bg-[#E64A00]"
              >
                Choose payment option
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Right Sidebar: FlexPay Balance Snapshot */}
          <div className="flexpay-card flex flex-col justify-between p-5 lg:col-span-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#D94700]">
                <Wallet className="h-4 w-4" />
                Available FlexPay balance
              </div>
              <div className="mt-2 text-4xl font-extrabold tracking-tight text-slate-900">
                {formatINR(budget.availableBalance)}
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Up to{" "}
                <strong className="text-slate-900">
                  {formatINR(maxAllowedFamily)}
                </strong>{" "}
                eligible for this order.
              </p>

              <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-2xl border border-[#F2E6E0] bg-[#FFF7F2] p-3 text-xs">
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Per-order cap
                  </div>
                  <div className="mt-0.5 font-bold text-slate-900">
                    {formatINR(budget.perOrderLimit)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Weekly left
                  </div>
                  <div className="mt-0.5 font-bold text-slate-900">
                    {formatINR(weeklyRemaining)}
                  </div>
                </div>
                <div className="col-span-2 border-t border-[#F2E6E0] pt-2">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Monthly left
                  </div>
                  <div className="mt-0.5 font-bold text-slate-900">
                    {formatINR(monthlyRemaining)}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-5 border-t border-[#F2E6E0] pt-4">
              <div className="text-xs font-bold text-slate-900">
                Need extra family support?
              </div>
              <div className="mt-2 flex gap-2">
                <input
                  type="number"
                  min={10}
                  max={10000}
                  step={50}
                  value={requestTopUpAmount}
                  onChange={(e) => setRequestTopUpAmount(Number(e.target.value))}
                  aria-label="Contribution request amount"
                  className="w-28 rounded-xl border border-[#F2D8C9] bg-white px-3 py-2 text-sm font-bold text-slate-900"
                />
                <button
                  type="button"
                  onClick={() => onRequestFunds(requestTopUpAmount || 150)}
                  className="flex-1 rounded-full bg-[#FFEDE3] px-4 py-2 text-xs font-bold text-[#D94700] hover:bg-[#FF5200] hover:text-white"
                >
                  Request
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* STEP 3 — PAYMENT OPTIONS & REAL-TIME TRACKING                     */}
      {/* ================================================================= */}
      {step === 3 && (
        <div className="space-y-5">
          {completedTx ? (
            /* Clean Focused Live Confirmation & Tracking Screen */
            <div className="flexpay-card mx-auto max-w-2xl border-emerald-200 bg-gradient-to-b from-emerald-50/70 to-white p-6 sm:p-8">
              <div className="flex items-start gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-md">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <div>
                  <div className="font-mono text-xs font-bold text-emerald-700">
                    {completedTx.txCode} · Real-time demo tracking
                  </div>
                  <h2 className="mt-0.5 text-xl font-extrabold text-slate-900">
                    Order placed & fulfilled!
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    <strong>
                      Order Streak updated to {state.streak.currentOrders}{" "}
                      {state.streak.currentOrders === 1 ? "order" : "orders"}
                    </strong>
                    {state.streak.freeDeliveryCredits > 0 && (
                      <> · Free Delivery ready for your next order!</>
                    )}
                    {completedTx.studentCashAmount > 0 && (
                      <>
                        {" "}
                        ·{" "}
                        <strong className="text-amber-800">
                          Cash due to delivery partner:{" "}
                          {formatINR(completedTx.studentCashAmount)}
                        </strong>
                      </>
                    )}
                  </p>
                </div>
              </div>

              {/* Clean Live ETA Header + Progress Bar */}
              <div className="mt-5 rounded-2xl border border-emerald-200 bg-white p-4">
                <div className="mb-3 flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-bold text-emerald-700">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                    {trackingStep >= 4
                      ? "Delivered!"
                      : trackingStep === 3
                        ? "Rider is on the way"
                        : trackingStep === 2
                          ? "Restaurant is preparing your order"
                          : "Order confirmed"}
                  </span>
                  <span className="font-semibold text-slate-500">
                    {trackingStep >= 4
                      ? "Completed"
                      : trackingStep === 3
                        ? "ETA ~6 mins"
                        : trackingStep === 2
                          ? "ETA ~16 mins"
                          : "ETA ~24 mins"}
                  </span>
                </div>
                <div className="mb-3 h-2 w-full overflow-hidden rounded-full bg-emerald-100">
                  <div
                    className="h-full rounded-full bg-emerald-600 transition-all duration-700"
                    style={{ width: `${Math.min(100, trackingStep * 25)}%` }}
                  />
                </div>
                <div className="grid grid-cols-4 gap-2 text-center text-xs">
                  {[
                    { id: 1, label: "Placed" },
                    { id: 2, label: "Preparing" },
                    { id: 3, label: "On the way" },
                    { id: 4, label: "Delivered" },
                  ].map((s) => {
                    const active = trackingStep >= s.id;
                    return (
                      <div
                        key={s.id}
                        className="flex flex-col items-center gap-1.5"
                      >
                        <span
                          className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold transition-all ${
                            active
                              ? "bg-emerald-600 text-white ring-4 ring-emerald-100"
                              : "bg-slate-100 text-slate-400"
                          }`}
                        >
                          {active ? <Check className="h-3.5 w-3.5" /> : s.id}
                        </span>
                        <span
                          className={`font-semibold ${
                            active ? "text-emerald-900" : "text-slate-400"
                          }`}
                        >
                          {s.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Confirmed Payment Split Receipt */}
              <div className="mt-5 space-y-2 rounded-2xl border border-[#F2E6E0] bg-[#FFF7F2] p-4 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Family contribution</span>
                  <span className="font-bold text-slate-900">
                    {formatINR(displayedSplit.parentLeg)}
                  </span>
                </div>
                {displayedSplit.upiLeg > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>Student UPI</span>
                    <span className="font-bold text-indigo-700">
                      {formatINR(displayedSplit.upiLeg)}
                    </span>
                  </div>
                )}
                {displayedSplit.cashLeg > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>Cash due to delivery partner</span>
                    <span className="font-bold text-emerald-700">
                      {formatINR(displayedSplit.cashLeg)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-t border-[#F2D8C9] pt-2 text-sm font-extrabold text-slate-900">
                  <span>Total paid</span>
                  <span>{formatINR(orderTotal)}</span>
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  onClick={() => onNavigate("transactions")}
                  className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#FF5200] px-5 py-3 text-sm font-bold text-white hover:bg-[#E64A00]"
                >
                  View transaction history
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleStartNewOrder}
                  className="flex-1 rounded-full border border-[#F2D8C9] bg-white px-5 py-3 text-sm font-bold text-slate-700 hover:bg-[#FFF7F2]"
                >
                  Start new order
                </button>
              </div>
            </div>
          ) : (
            /* Clean Payment Selection Screen */
            <div className="flexpay-card p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">
                    Step 3 · Choose payment option
                  </h2>
                  <p className="text-xs text-slate-500">
                    {itemSummary} ·{" "}
                    <strong className="text-slate-900">
                      {formatINR(orderTotal)}
                    </strong>
                    {canUseFreeDelivery && " · Free Delivery applied"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => goToStep(2)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#F2E6E0] bg-white px-4 py-1.5 text-xs font-semibold text-slate-600 hover:bg-[#FFF7F2]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to cart
                </button>
              </div>

              {/* Step 3a: Clean 3-Category Payment Selector (Zero Clutter!) */}
              <div className="mt-5 grid gap-2.5 sm:grid-cols-3">
                {PAYMENT_GROUPS.map((g) => {
                  const active = paymentGroup === g.id;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => selectPaymentGroup(g.id)}
                      className={`rounded-2xl border p-4 text-left transition ${
                        active
                          ? "border-[#FF5200] bg-[#FFF2EA] shadow-sm ring-1 ring-[#FF5200]/25"
                          : "border-[#F2E6E0] bg-white hover:border-[#F2D8C9]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-sm font-extrabold ${
                            active ? "text-[#D94700]" : "text-slate-900"
                          }`}
                        >
                          {g.title}
                        </span>
                        <span
                          className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-bold leading-none ${
                            active
                              ? "bg-[#FF5200] text-white"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {g.badge}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">{g.subtitle}</p>
                    </button>
                  );
                })}
              </div>

              <div className="mt-6 grid gap-6 lg:grid-cols-12">
                {/* Step 3b: Show ONLY options for the selected payment group */}
                <div className="space-y-4 lg:col-span-7">
                  <div className="space-y-2.5">
                    {PAYMENT_OPTIONS.filter((opt) => {
                      const activeGroup = PAYMENT_GROUPS.find(
                        (g) => g.id === paymentGroup
                      );
                      return activeGroup
                        ? activeGroup.modes.includes(opt.id)
                        : true;
                    }).map((opt) => {
                      const Icon = opt.icon;
                      const active = paymentMode === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setPaymentMode(opt.id);
                            setFailureBanner(false);
                            if (
                              opt.id === "upi_cash" &&
                              (studentUpiShare <= 0 || studentUpiShare >= orderTotal)
                            ) {
                              setStudentUpiShare(
                                Math.round(orderTotal / 2 / 10) * 10
                              );
                            }
                            if (
                              (opt.id === "flexpay_upi" ||
                                opt.id === "flexpay_cod" ||
                                opt.id === "flexpay_upi_cash") &&
                              familyContrib <= 0 &&
                              maxAllowedFamily > 0
                            ) {
                              const nextParent = Math.min(150, maxAllowedFamily);
                              setFamilyContrib(nextParent);
                              if (opt.id === "flexpay_upi_cash") {
                                const rem = Math.max(0, orderTotal - nextParent);
                                setStudentUpiShare(Math.round(rem / 2 / 10) * 10);
                              }
                            }
                          }}
                          className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left transition ${
                            active
                              ? "border-[#FF5200] bg-[#FFF7F2] ring-1 ring-[#FF5200]/25"
                              : "border-[#F2E6E0] bg-white hover:border-[#F2D8C9]"
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <span
                              className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                                active ? "border-[#FF5200]" : "border-slate-300"
                              }`}
                            >
                              {active && (
                                <span className="h-2 w-2 rounded-full bg-[#FF5200]" />
                              )}
                            </span>
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-bold text-slate-900">
                                  {opt.label}
                                </span>
                                {opt.phase && (
                                  <span
                                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ${PHASE_BADGE_STYLE[opt.phase]}`}
                                  >
                                    {opt.phase}
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 text-xs text-slate-500">
                                {opt.desc}
                              </p>
                            </div>
                          </div>
                          <Icon
                            className={`h-5 w-5 shrink-0 ${
                              active ? "text-[#FF5200]" : "text-slate-400"
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>

                  {/* Quick Split Presets shown ONLY inside Split Payment group */}
                  {paymentGroup === "split" && (
                    <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#F2D8C9] bg-[#FFF7F2] p-3">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#D94700]">
                        Quick splits:
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          applyPreset(
                            "upi_cash",
                            0,
                            Math.round(orderTotal / 2 / 10) * 10
                          )
                        }
                        className="rounded-full border border-indigo-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-indigo-700 hover:border-indigo-500 hover:bg-indigo-50"
                      >
                        UPI + Cash (no parent)
                      </button>
                      <button
                        type="button"
                        onClick={() => applyPreset("flexpay_upi_cash", 150, 100)}
                        className="rounded-full border border-[#F2D8C9] bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-800 hover:border-[#FF5200] hover:text-[#FF5200]"
                      >
                        3-way: ₹150 + ₹100 + ₹100
                      </button>
                      <button
                        type="button"
                        onClick={() => applyPreset("flexpay_upi", 200)}
                        className="rounded-full border border-[#F2D8C9] bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-800 hover:border-[#FF5200] hover:text-[#FF5200]"
                      >
                        Parent ₹200 + UPI
                      </button>
                      <button
                        type="button"
                        onClick={() => applyPreset("flexpay_cod", 200)}
                        className="rounded-full border border-[#F2D8C9] bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-800 hover:border-[#FF5200] hover:text-[#FF5200]"
                      >
                        Parent ₹200 + Cash
                      </button>
                    </div>
                  )}

                  {paymentGroup === "parent" && (
                    <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs text-emerald-900">
                      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>
                        Your privacy settings are enforced: restaurant and item
                        details remain hidden from the Parent approval card
                        unless you choose to share them.
                      </span>
                    </div>
                  )}
                </div>

                {/* Live Split Sliders, Breakdown & Confirm CTA */}
                <div className="space-y-4 lg:col-span-5">
                  <div className="rounded-2xl border border-[#F2D8C9] bg-[#FFF7F2] p-4">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                      <ShieldCheck className="h-4 w-4 text-[#FF5200]" />
                      Payment split
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">
                      {paymentMode === "upi_cash" ||
                      paymentMode === "personal_upi" ||
                      paymentMode === "cod" ? (
                        <span className="font-semibold text-emerald-700">
                          No parent contribution · Paid only by you
                        </span>
                      ) : (
                        <>
                          Eligible family limit:{" "}
                          <strong className="text-slate-800">
                            {formatINR(maxAllowedFamily)}
                          </strong>
                        </>
                      )}
                    </p>

                    {(paymentMode === "flexpay_full" ||
                      paymentMode === "flexpay_upi" ||
                      paymentMode === "flexpay_cod" ||
                      paymentMode === "flexpay_upi_cash") &&
                      familyCapReason && (
                        <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-[11px] leading-snug text-amber-900">
                          <div>{familyCapReason}</div>
                          {paymentMode === "flexpay_full" &&
                            maxAllowedFamily > 0 && (
                              <button
                                type="button"
                                onClick={() =>
                                  applyPreset("flexpay_upi", maxAllowedFamily)
                                }
                                className="mt-2 inline-flex items-center gap-1 rounded-full bg-amber-600 px-3 py-1 text-[10px] font-bold text-white hover:bg-amber-700"
                              >
                                Switch to Family ({formatINR(maxAllowedFamily)})
                                + UPI
                              </button>
                            )}
                          {maxAllowedFamily === 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                applyPreset(
                                  "upi_cash",
                                  0,
                                  Math.round(orderTotal / 2 / 10) * 10
                                )
                              }
                              className="mt-2 inline-flex items-center gap-1 rounded-full bg-indigo-600 px-3 py-1 text-[10px] font-bold text-white hover:bg-indigo-700"
                            >
                              Switch to UPI + Cash (no parent)
                            </button>
                          )}
                        </div>
                      )}

                    {(paymentMode === "upi_cash" ||
                      paymentMode === "flexpay_upi" ||
                      paymentMode === "flexpay_cod" ||
                      paymentMode === "flexpay_upi_cash") && (
                      <div className="mt-4 space-y-4 border-t border-[#F2D8C9] pt-4">
                        {paymentMode !== "upi_cash" && (
                          <div>
                            <div className="flex items-center justify-between text-xs font-semibold">
                              <span className="text-slate-700">
                                Parent contribution
                              </span>
                              <span className="text-sm font-extrabold text-[#FF5200]">
                                {formatINR(displayedSplit.parentLeg)}
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={maxAllowedFamily}
                              step={maxAllowedFamily % 10 === 0 ? 10 : 1}
                              disabled={maxAllowedFamily <= 0}
                              value={displayedSplit.parentLeg}
                              onChange={(e) =>
                                setFamilyContrib(Number(e.target.value))
                              }
                              className="flexpay-slider mt-2 w-full disabled:cursor-not-allowed disabled:opacity-50"
                              style={{
                                background: `linear-gradient(to right, #FF5200 ${sliderPct}%, #FFE4D5 ${sliderPct}%)`,
                              }}
                            />
                          </div>
                        )}

                        {(paymentMode === "upi_cash" ||
                          paymentMode === "flexpay_upi_cash") && (
                          <div>
                            <div className="flex items-center justify-between text-xs font-semibold">
                              <span className="text-slate-700">
                                Student UPI share
                              </span>
                              <span className="text-sm font-extrabold text-indigo-700">
                                {formatINR(displayedSplit.upiLeg)}
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={Math.max(
                                0,
                                orderTotal - displayedSplit.parentLeg
                              )}
                              step={
                                Math.max(
                                  0,
                                  orderTotal - displayedSplit.parentLeg
                                ) %
                                  10 ===
                                0
                                  ? 10
                                  : 1
                              }
                              value={displayedSplit.upiLeg}
                              onChange={(e) =>
                                setStudentUpiShare(Number(e.target.value))
                              }
                              className="flexpay-slider mt-2 w-full"
                              style={{
                                background: `linear-gradient(to right, #4f46e5 ${
                                  Math.max(
                                    0,
                                    orderTotal - displayedSplit.parentLeg
                                  ) > 0
                                    ? Math.round(
                                        (displayedSplit.upiLeg /
                                          Math.max(
                                            1,
                                            orderTotal - displayedSplit.parentLeg
                                          )) *
                                          100
                                      )
                                    : 0
                                }%, #e0e7ff ${
                                  Math.max(
                                    0,
                                    orderTotal - displayedSplit.parentLeg
                                  ) > 0
                                    ? Math.round(
                                        (displayedSplit.upiLeg /
                                          Math.max(
                                            1,
                                            orderTotal - displayedSplit.parentLeg
                                          )) *
                                          100
                                      )
                                    : 0
                                }%)`,
                              }}
                            />
                            {paymentMode === "upi_cash" && (
                              <div className="mt-2 flex items-center justify-between text-[11px] font-semibold text-emerald-700">
                                <span>Cash due to rider</span>
                                <span>{formatINR(displayedSplit.cashLeg)}</span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Live Split Bar */}
                    {orderTotal > 0 && (
                      <div className="mt-4">
                        <div className="mb-1.5 flex justify-between text-[11px] font-bold">
                          <span className="text-slate-600">Allocated</span>
                          <span
                            className={
                              displayedSplit.unpaid === 0
                                ? "text-emerald-600"
                                : "text-red-600"
                            }
                          >
                            Unpaid: {formatINR(displayedSplit.unpaid)}
                          </span>
                        </div>
                        <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-white">
                          {displayedSplit.parentLeg > 0 && (
                            <div
                              className="bg-[#FF5200]"
                              style={{
                                width: `${(displayedSplit.parentLeg / orderTotal) * 100}%`,
                              }}
                            />
                          )}
                          {displayedSplit.parentRequestLeg > 0 && (
                            <div
                              className="bg-amber-400"
                              style={{
                                width: `${(displayedSplit.parentRequestLeg / orderTotal) * 100}%`,
                              }}
                            />
                          )}
                          {displayedSplit.upiLeg > 0 && (
                            <div
                              className="bg-indigo-600"
                              style={{
                                width: `${(displayedSplit.upiLeg / orderTotal) * 100}%`,
                              }}
                            />
                          )}
                          {displayedSplit.cashLeg > 0 && (
                            <div
                              className="bg-emerald-600"
                              style={{
                                width: `${(displayedSplit.cashLeg / orderTotal) * 100}%`,
                              }}
                            />
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Numeric Breakdown */}
                  <div className="space-y-2 rounded-2xl border border-[#F2E6E0] bg-white p-4 text-xs">
                    {!(
                      displayedSplit.parentLeg === 0 &&
                      (paymentMode === "upi_cash" ||
                        paymentMode === "personal_upi" ||
                        paymentMode === "cod")
                    ) && (
                      <div className="flex justify-between text-slate-600">
                        <span>Family contribution</span>
                        <span className="font-semibold text-slate-900">
                          {formatINR(displayedSplit.parentLeg)}
                        </span>
                      </div>
                    )}
                    {displayedSplit.parentRequestLeg > 0 && (
                      <div className="flex justify-between text-slate-600">
                        <span>Parent payment request</span>
                        <span className="font-semibold text-amber-800">
                          {formatINR(displayedSplit.parentRequestLeg)}
                        </span>
                      </div>
                    )}
                    {displayedSplit.upiLeg > 0 && (
                      <div className="flex justify-between text-slate-600">
                        <span>Student UPI</span>
                        <span className="font-semibold text-indigo-700">
                          {formatINR(displayedSplit.upiLeg)}
                        </span>
                      </div>
                    )}
                    {displayedSplit.cashLeg > 0 && (
                      <div className="flex justify-between text-slate-600">
                        <span>Cash due to rider</span>
                        <span className="font-semibold text-emerald-700">
                          {formatINR(displayedSplit.cashLeg)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between border-t border-[#F2E6E0] pt-2 text-sm font-extrabold text-slate-900">
                      <span>Total</span>
                      <span>{formatINR(orderTotal)}</span>
                    </div>
                  </div>

                  {failureBanner && (
                    <div className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                      <p>
                        <strong>Payment failed.</strong> Family balance and
                        limits were not changed. Please retry or choose another
                        option.
                      </p>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={submittingOrder || Boolean(completedTx)}
                    onClick={handleConfirm}
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-[#FF5200] px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-[#FF5200]/25 transition hover:bg-[#E64A00] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submittingOrder
                      ? "Processing..."
                      : paymentMode === "parent_pay_order"
                        ? "Request parent payment"
                        : `Pay ${formatINR(orderTotal)} (demo)`}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setFailureBanner(true)}
                    className="w-full rounded-full border border-[#F2E6E0] bg-white px-4 py-2 text-xs font-semibold text-slate-500 hover:bg-red-50 hover:text-red-700"
                  >
                    Test payment-failure state
                  </button>
                  <p className="text-center text-[10px] leading-relaxed text-slate-400">
                    Demo simulation only: UPI payments, refunds, and cash/COD
                    settlement are not connected to a live payment gateway or
                    partner.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
