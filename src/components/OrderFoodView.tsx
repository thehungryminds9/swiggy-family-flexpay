"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Banknote,
  CheckCircle2,
  CreditCard,
  Flame,
  Info,
  Minus,
  Plus,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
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

export function OrderFoodView({
  state,
  mcpStatus,
  onRequestFunds,
  onPlaceDemoOrder,
  onNavigate,
  onToast,
}: OrderFoodViewProps) {
  const { budget, familyLink } = state;

  const [catalog, setCatalog] = useState<MenuItem[]>(DEMO_MENU_ITEMS);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<
    "all" | "Vegetarian" | "Non-vegetarian"
  >("all");
  const [searchingMcp, setSearchingMcp] = useState(false);
  const [trackingStep, setTrackingStep] = useState(0);

  // Default cart matches MagicPath & PDF central ₹350 example
  const [cart, setCart] = useState<CartItem[]>([
    { ...DEMO_MENU_ITEMS[0], quantity: 1 },
  ]);

  const [paymentMode, setPaymentMode] = useState<PaymentMode>("flexpay_upi");
  const [familyContrib, setFamilyContrib] = useState(150);
  const [studentUpiShare, setStudentUpiShare] = useState(100);
  const [requestTopUpAmount, setRequestTopUpAmount] = useState(150);

  const [failureBanner, setFailureBanner] = useState(false);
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

  const canUseFreeDelivery =
    state.streak.freeDeliveryCredits > 0 && applyFreeDelivery;
  const ordersUntilFreeDelivery =
    STREAK_FREE_DELIVERY_TARGET -
    (state.streak.currentOrders % STREAK_FREE_DELIVERY_TARGET);

  const orderTotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );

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

  // Keep split amounts bounded when order total or limits change (never mutate completed receipt view)
  useEffect(() => {
    if (completedTx) return;
    setFamilyContrib((prev) => Math.min(prev, maxAllowedFamily));
  }, [maxAllowedFamily, completedTx]);

  // Live auto-advancing order fulfillment tracking timeline once confirmed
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
        message?: string;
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
    setCart((prev) =>
      prev
        .map((item) =>
          item.id === id ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  // Compute live split leg allocation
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

  // Quick PDF Example Presets (only applied when cart is ₹350 or scaled)
  const applyPreset = (
    mode: PaymentMode,
    desiredParent: number,
    desiredUpi = 0
  ) => {
    setCompletedTx(null);
    setFailureBanner(false);
    // Ensure ₹350 flagship Paneer Tikka Rice Bowl if cart is empty
    if (cart.length === 0) {
      setCart([{ ...DEMO_MENU_ITEMS[0], quantity: 1 }]);
    }
    setPaymentMode(mode);
    setFamilyContrib(Math.min(desiredParent, maxAllowedFamily));
    setStudentUpiShare(desiredUpi);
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
    if (cart.length === 0) {
      onToast("Add at least one dish to place a demo order.", "info");
      return;
    }
    setFailureBanner(false);

    if (paymentMode === "parent_pay_order") {
      onRequestFunds(orderTotal, "order_payment", {
        restaurantName: primaryRestaurant,
        itemSummary,
        orderTotal,
      });
      return;
    }

    // Enforce parent's "Require per-order approval" control when using family funds
    if (budget.requirePerOrderApproval && split.parentLeg > 0) {
      onRequestFunds(split.parentLeg, "order_payment", {
        restaurantName: primaryRestaurant,
        itemSummary,
        orderTotal,
      });
      onToast(
        "Parent requires per-order approval for family contributions. Approval request sent!",
        "info"
      );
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

    if (paymentMode === "flexpay_full" && split.unpaid > 0) {
      setFailureBanner(true);
      onToast(
        `Family limits cover ${formatINR(split.parentLeg)}. Choose a split option for the remaining ${formatINR(split.unpaid)}.`,
        "error"
      );
      return;
    }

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
  };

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
      ? Math.round((Math.min(displayedSplit.parentLeg, maxAllowedFamily) / maxAllowedFamily) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFEDE3] px-3 py-1 text-[11px] font-bold text-[#D94700]">
            <Sparkles className="h-3 w-3" />
            Simulated checkout · Multi-source Family FlexPay
          </div>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[30px]">
            Order with Family FlexPay
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Browse campus picks, choose how much family support to apply, and
            split the balance between UPI and cash.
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
            className={`inline-flex w-fit items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold ring-1 ${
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
            {mcpStatus.connected
              ? "Live Swiggy Food MCP"
              : "Demo menu · MCP ready"}
          </div>
        </div>
      </div>

      {/* Top Row: Featured Pick + FlexPay Balance Card */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Restaurant & Menu Picker */}
        <div className="flexpay-card p-5 lg:col-span-8">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Today&apos;s campus picks
              </h2>
              <p className="text-xs text-slate-500">
                Featured demo order:{" "}
                <strong className="text-slate-700">
                  Paneer Tikka Rice Bowl (₹350)
                </strong>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative flex-1 sm:w-52">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search dishes..."
                  className="w-full rounded-full border border-[#F2E6E0] bg-[#FFF8F5] py-2 pl-9 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#FF5200] focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => void handleMcpSearch()}
                disabled={searchingMcp}
                className="shrink-0 rounded-full border border-[#F2D8C9] bg-[#FFF7F2] px-3.5 py-2 text-xs font-semibold text-[#D94700] hover:bg-[#FFEDE3] disabled:opacity-60"
              >
                {searchingMcp ? "Searching..." : "MCP"}
              </button>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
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
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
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
                className="text-[11px] font-semibold text-slate-500 hover:text-red-600"
              >
                Clear cart ({cart.reduce((s, c) => s + c.quantity, 0)})
              </button>
            )}
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {filteredCatalog.map((item) => {
              const inCart = cart.find((c) => c.id === item.id);
              return (
                <div
                  key={item.id}
                  className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                    item.featured
                      ? "border-[#F2D8C9] bg-[#FFF7F2]"
                      : "border-[#F2E6E0] bg-white"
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

                  <div className="mt-3 flex items-center justify-between pt-2">
                    <div>
                      <div className="text-base font-extrabold text-slate-900">
                        {formatINR(item.price)}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        Illustrative subtotal
                      </div>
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
                ? "Live Swiggy Food MCP connected. Click MCP to refresh discovery from mcp.swiggy.com/food."
                : "Live restaurant/menu data is not connected. Swiggy Food MCP OAuth access enables production-like discovery."}
            </span>
          </div>
        </div>

        {/* Live FlexPay Balance Sidebar Card */}
        <div className="flexpay-card flex flex-col justify-between p-5 lg:col-span-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#D94700]">
              <Wallet className="h-4 w-4" />
              Your FlexPay balance
            </div>
            <div className="mt-2 text-4xl font-extrabold tracking-tight text-slate-900">
              {formatINR(budget.availableBalance)}
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Monthly budget remaining:{" "}
              <strong className="text-slate-800">
                {formatINR(monthlyRemaining)}
              </strong>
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
            </div>
          </div>

          <div className="mt-5 border-t border-[#F2E6E0] pt-4">
            <div className="text-xs font-bold text-slate-900">
              Need more support?
            </div>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Request a top-up from {familyLink.parent.fullName.split(" ")[0]}.
            </p>
            <div className="mt-3 flex gap-2">
              <input
                type="number"
                min={50}
                step={50}
                value={requestTopUpAmount}
                onChange={(e) => setRequestTopUpAmount(Number(e.target.value))}
                aria-label="Contribution request amount"
                className="w-28 rounded-xl border border-[#F2D8C9] bg-white px-3 py-2 text-sm font-bold text-slate-900 focus:border-[#FF5200] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => onRequestFunds(requestTopUpAmount || 150)}
                className="flex-1 rounded-full bg-[#FFEDE3] px-4 py-2 text-xs font-bold text-[#D94700] transition hover:bg-[#FF5200] hover:text-white"
              >
                Request
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Checkout Card */}
      <div className="flexpay-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Checkout · Choose how to pay
            </h2>
            <p className="text-xs text-slate-500">
              Illustrative payment flow with explicit demo settlement.
            </p>
          </div>
          <span className="rounded-full bg-[#FFEDE3] px-3 py-1 text-[11px] font-bold text-[#D94700]">
            Simulated checkout
          </span>
        </div>

        {/* Quick Combinations from PDF Page 2 */}
        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-[#F2D8C9] bg-[#FFF7F2] p-3">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#D94700]">
            Quick split demos:
          </span>
          <button
            type="button"
            onClick={() => applyPreset("flexpay_upi_cash", 150, 100)}
            className="rounded-full border border-[#F2D8C9] bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-800 shadow-2xs transition hover:border-[#FF5200] hover:text-[#FF5200]"
          >
            3-way: Parent ₹150 + UPI ₹100 + Cash ₹100
          </button>
          <button
            type="button"
            onClick={() => applyPreset("flexpay_upi", 200)}
            className="rounded-full border border-[#F2D8C9] bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-800 shadow-2xs transition hover:border-[#FF5200] hover:text-[#FF5200]"
          >
            Parent ₹200 + UPI ₹150
          </button>
          <button
            type="button"
            onClick={() => applyPreset("flexpay_cod", 200)}
            className="rounded-full border border-[#F2D8C9] bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-800 shadow-2xs transition hover:border-[#FF5200] hover:text-[#FF5200]"
          >
            Parent ₹200 + Cash ₹150
          </button>
        </div>

        {/* Two-Column Checkout Body */}
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          {/* Left: Order Summary + Interactive Split Allocator */}
          <div className="space-y-5 lg:col-span-6">
            {/* Cart Items */}
            <div className="rounded-2xl border border-[#F2E6E0] bg-white p-4">
              {cart.length === 0 ? (
                <p className="py-4 text-center text-xs text-slate-400">
                  Your cart is empty. Add a dish above to simulate checkout.
                </p>
              ) : (
                <div className="space-y-3">
                  {cart.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start justify-between gap-3"
                    >
                      <div>
                        <div className="text-sm font-bold text-slate-900">
                          {item.name}
                        </div>
                        <div className="text-xs text-slate-500">
                          {item.restaurantName} · {item.quantity}{" "}
                          {item.quantity === 1 ? "item" : "items"}
                        </div>
                      </div>
                      <div className="text-sm font-bold text-slate-900">
                        {formatINR(item.price * item.quantity)}
                      </div>
                    </div>
                  ))}
                  <div className="flex items-center justify-between border-t border-[#F2E6E0] pt-3 text-xs text-slate-500">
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
                      <span>
                        {formatINR(STANDARD_DELIVERY_FEE)} (not added to split)
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between border-t border-[#F2E6E0] pt-3 text-sm font-extrabold text-slate-900">
                    <span>Illustrative order subtotal</span>
                    <span>{formatINR(orderTotal)}</span>
                  </div>

                  {/* FlexStreak Free Delivery Perk Banner */}
                  <div
                    className={`mt-2 flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-[11px] ${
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
                      <div>
                        {state.streak.freeDeliveryCredits > 0 ? (
                          <span>
                            <strong>Free Delivery reward ready!</strong>{" "}
                            {state.streak.freeDeliveryCredits} available · works
                            on UPI, COD & FlexPay (−
                            {formatINR(STANDARD_DELIVERY_FEE)})
                          </span>
                        ) : (
                          <span>
                            <strong>
                              Order Streak ({state.streak.currentOrders} fulfilled):
                            </strong>{" "}
                            {ordersUntilFreeDelivery} more{" "}
                            {ordersUntilFreeDelivery === 1 ? "order" : "orders"}{" "}
                            with any payment method unlocks{" "}
                            <strong className="text-[#D94700]">
                              Free Delivery
                            </strong>
                            !
                          </span>
                        )}
                      </div>
                    </div>
                    {state.streak.freeDeliveryCredits > 0 && (
                      <button
                        type="button"
                        onClick={() => setApplyFreeDelivery((v) => !v)}
                        className={`shrink-0 rounded-full px-3 py-1 text-[10px] font-bold transition ${
                          applyFreeDelivery
                            ? "bg-emerald-700 text-white"
                            : "border border-emerald-300 bg-white text-emerald-800"
                        }`}
                      >
                        {applyFreeDelivery ? "Applied ✓" : "Apply"}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Family Contribution Limits Info Box */}
            <div className="rounded-2xl border border-[#F2D8C9] bg-[#FFF7F2] p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                <ShieldCheck className="h-4 w-4 text-[#FF5200]" />
                Family contribution limits
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
                Balance {formatINR(budget.availableBalance)} · Per order{" "}
                {formatINR(budget.perOrderLimit)} · Weekly remaining{" "}
                {formatINR(weeklyRemaining)} · Monthly remaining{" "}
                {formatINR(monthlyRemaining)}
              </p>

              {(paymentMode === "flexpay_upi" ||
                paymentMode === "flexpay_cod" ||
                paymentMode === "flexpay_upi_cash") && (
                <div className="mt-4 space-y-4 border-t border-[#F2D8C9] pt-4">
                  {/* Parent Contribution Slider */}
                  <div>
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-slate-700">
                        Parent contribution (authorised)
                      </span>
                      <span className="text-sm font-extrabold text-[#FF5200]">
                        {formatINR(displayedSplit.parentLeg)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={Math.max(maxAllowedFamily, displayedSplit.parentLeg)}
                      step={10}
                      value={displayedSplit.parentLeg}
                      disabled={Boolean(completedTx)}
                      onChange={(e) => setFamilyContrib(Number(e.target.value))}
                      className="flexpay-slider mt-2 w-full disabled:opacity-60"
                      style={{
                        background: `linear-gradient(to right, #FF5200 ${sliderPct}%, #FFE4D5 ${sliderPct}%)`,
                      }}
                    />
                    <div className="mt-1 flex justify-between text-[10px] text-slate-400">
                      <span>₹0</span>
                      <span>Max {formatINR(maxAllowedFamily)}</span>
                    </div>
                  </div>

                  {/* Student UPI Slider for 3-Way Mode */}
                  {paymentMode === "flexpay_upi_cash" && (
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
                        max={Math.max(0, orderTotal - displayedSplit.parentLeg)}
                        step={10}
                        value={displayedSplit.upiLeg}
                        disabled={Boolean(completedTx)}
                        onChange={(e) =>
                          setStudentUpiShare(Number(e.target.value))
                        }
                        className="flexpay-slider mt-2 w-full disabled:opacity-60"
                        style={{
                          background: `linear-gradient(to right, #4f46e5 ${
                            Math.max(0, orderTotal - displayedSplit.parentLeg) > 0
                              ? Math.round(
                                  (displayedSplit.upiLeg /
                                    Math.max(1, orderTotal - displayedSplit.parentLeg)) *
                                    100
                                )
                              : 0
                          }%, #e0e7ff ${
                            Math.max(0, orderTotal - displayedSplit.parentLeg) > 0
                              ? Math.round(
                                  (displayedSplit.upiLeg /
                                    Math.max(1, orderTotal - displayedSplit.parentLeg)) *
                                    100
                                )
                              : 0
                          }%)`,
                        }}
                      />
                      <div className="mt-1 flex justify-between text-[10px] text-slate-500">
                        <span>Cash at delivery adjusts automatically</span>
                        <span className="font-bold text-amber-800">
                          Cash due: {formatINR(displayedSplit.cashLeg)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {paymentMode === "parent_pay_order" && (
                <p className="mt-2 text-xs text-slate-600">
                  Send a request for the parent to pay the full order using
                  their own supported payment method. Parent approval is
                  required.
                </p>
              )}
            </div>

            {/* Visual Split Bar */}
            {orderTotal > 0 && (
              <div className="rounded-2xl border border-[#F2E6E0] bg-white p-4">
                <div className="mb-2 flex items-center justify-between text-[11px] font-bold text-slate-600">
                  <span>
                    {completedTx ? "Confirmed payment split" : "Live payment split"}
                  </span>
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
                <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
                  {displayedSplit.parentLeg > 0 && (
                    <div
                      className="bg-[#FF5200] transition-all"
                      style={{
                        width: `${(displayedSplit.parentLeg / orderTotal) * 100}%`,
                      }}
                    />
                  )}
                  {displayedSplit.parentRequestLeg > 0 && (
                    <div
                      className="bg-amber-400 transition-all"
                      style={{
                        width: `${(displayedSplit.parentRequestLeg / orderTotal) * 100}%`,
                      }}
                    />
                  )}
                  {displayedSplit.upiLeg > 0 && (
                    <div
                      className="bg-indigo-600 transition-all"
                      style={{
                        width: `${(displayedSplit.upiLeg / orderTotal) * 100}%`,
                      }}
                    />
                  )}
                  {displayedSplit.cashLeg > 0 && (
                    <div
                      className="bg-emerald-600 transition-all"
                      style={{
                        width: `${(displayedSplit.cashLeg / orderTotal) * 100}%`,
                      }}
                    />
                  )}
                </div>
                <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#FF5200]" />
                    Parent {formatINR(displayedSplit.parentLeg)}
                  </span>
                  {displayedSplit.parentRequestLeg > 0 && (
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-amber-400" />
                      Parent request {formatINR(displayedSplit.parentRequestLeg)}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-indigo-600" />
                    Student UPI {formatINR(displayedSplit.upiLeg)}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-emerald-600" />
                    Student cash {formatINR(displayedSplit.cashLeg)}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Right: Payment Method Radio Cards + Breakdown + CTAs */}
          <div className="space-y-4 lg:col-span-6">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Payment method
            </div>
            <div className="space-y-2.5">
              {PAYMENT_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = paymentMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setPaymentMode(opt.id);
                      setCompletedTx(null);
                      setFailureBanner(false);
                    }}
                    className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition ${
                      active
                        ? "border-[#FF5200] bg-[#FFF7F2] ring-1 ring-[#FF5200]/25"
                        : "border-[#F2E6E0] bg-white hover:border-[#F2D8C9]"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                          active
                            ? "border-[#FF5200]"
                            : "border-slate-300"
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
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {opt.desc}
                        </p>
                      </div>
                    </div>
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        active ? "text-[#FF5200]" : "text-slate-400"
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            {/* Numeric Breakdown */}
            <div className="space-y-2 rounded-2xl border border-[#F2E6E0] bg-[#FFFDFC] p-4 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Family contribution</span>
                <span className="font-semibold text-slate-900">
                  {formatINR(displayedSplit.parentLeg)}
                </span>
              </div>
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
                  <span>Cash due to delivery partner</span>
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

            {/* Failure State Alert */}
            {failureBanner && (
              <div className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <p>
                  <strong>Payment failed.</strong> The family balance and
                  spending limits were not changed. The student can retry or
                  choose another method.
                </p>
              </div>
            )}

            {/* Confirmation State (Screen 5 from PDF) */}
            {completedTx && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                <div className="flex items-center gap-2 text-sm font-bold text-emerald-950">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  Demo order completed ({completedTx.txCode})
                </div>
                <p className="mt-1 text-xs leading-relaxed text-emerald-800">
                  Order fulfilled in demo simulation.{" "}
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
                      <strong>
                        Cash due to delivery partner:{" "}
                        {formatINR(completedTx.studentCashAmount)}.
                      </strong>
                    </>
                  )}
                </p>
                <div className="mt-3 grid grid-cols-4 gap-1.5 rounded-xl bg-white/80 p-2.5 text-center text-[10px]">
                  {[
                    { step: 1, label: "Placed" },
                    { step: 2, label: "Preparing" },
                    { step: 3, label: "On the way" },
                    { step: 4, label: "Delivered" },
                  ].map((s) => {
                    const active = trackingStep >= s.step;
                    return (
                      <div key={s.step} className="flex flex-col items-center gap-1">
                        <span
                          className={`h-2.5 w-2.5 rounded-full transition-colors ${
                            active ? "bg-emerald-600" : "bg-emerald-200"
                          }`}
                        />
                        <span
                          className={`font-semibold ${
                            active ? "text-emerald-900" : "text-emerald-600/60"
                          }`}
                        >
                          {s.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate("transactions")}
                    className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                  >
                    View transaction history
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCompletedTx(null);
                      setFailureBanner(false);
                    }}
                    className="rounded-full border border-emerald-300 bg-white px-4 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                  >
                    Start new order
                  </button>
                </div>
              </div>
            )}

            {/* Primary & Secondary Action Buttons */}
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handleConfirm}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#FF5200] px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-[#FF5200]/25 transition hover:bg-[#E64A00] active:scale-[0.99]"
              >
                {paymentMode === "parent_pay_order"
                  ? "Request parent payment"
                  : "Confirm demo order"}
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setCompletedTx(null);
                  setFailureBanner(true);
                }}
                className="w-full rounded-full border border-[#F2E6E0] bg-white px-5 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-red-50 hover:text-red-700"
              >
                Test payment-failure state
              </button>
            </div>

            <p className="text-[11px] leading-relaxed text-slate-400">
              Simulation only. No real funds are collected. Multi-leg
              Parent + UPI + Cash settlement is a Phase 3 concept subject to
              payment-partner and delivery-system approval — Swiggy&apos;s
              public MCP currently documents single-method UPI, Swiggy Money and
              COD selections.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
