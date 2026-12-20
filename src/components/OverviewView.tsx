"use client";

import { useState } from "react";
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  Clock,
  Flame,
  Lock,
  PauseCircle,
  PlayCircle,
  Plus,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Users,
  Wallet,
} from "lucide-react";
import { FlexStreakCard } from "@/components/FlexStreakCard";
import {
  formatINR,
  formatSignedINR,
  getParentVisibleRequestNote,
} from "@/lib/demo-data";
import type {
  AppState,
  ContributionRequest,
  ScreenId,
  UserRole,
} from "@/types/flexpay";

interface OverviewViewProps {
  role: UserRole;
  state: AppState;
  onNavigate: (screen: ScreenId) => void;
  onSwitchRole: (role: UserRole) => void;
  onRequestFunds: (amount: number) => void;
  onResolveRequest: (
    req: ContributionRequest,
    decision: "approved" | "declined"
  ) => void;
  onAddFunds: (amount: number) => void;
  onUpdateLimits: (patch: Partial<AppState["budget"]>) => void;
}

export function OverviewView({
  role,
  state,
  onNavigate,
  onSwitchRole,
  onRequestFunds,
  onResolveRequest,
  onAddFunds,
  onUpdateLimits,
}: OverviewViewProps) {
  const { budget, familyLink, pendingRequests, transactions, lastApprovedBanner } =
    state;

  const [requestAmount, setRequestAmount] = useState(150);
  const [contributionAmount, setContributionAmount] = useState(500);
  const [editingLimits, setEditingLimits] = useState(false);

  const [draftMonthly, setDraftMonthly] = useState(budget.monthlyLimit);
  const [draftWeekly, setDraftWeekly] = useState(budget.weeklyLimit);
  const [draftPerOrder, setDraftPerOrder] = useState(budget.perOrderLimit);

  const monthlyPct = Math.min(
    100,
    Math.round((budget.monthlySpent / Math.max(1, budget.monthlyLimit)) * 100)
  );
  const weeklyPct = Math.min(
    100,
    Math.round((budget.weeklySpent / Math.max(1, budget.weeklyLimit)) * 100)
  );
  const monthlyRemaining = Math.max(0, budget.monthlyLimit - budget.monthlySpent);
  const weeklyRemaining = Math.max(0, budget.weeklyLimit - budget.weeklySpent);
  const firstPending = pendingRequests[0];
  const hasPendingTopUp = pendingRequests.some(
    (r) => r.status === "pending" && r.requestType === "top_up"
  );

  const handleToggleEditLimits = () => {
    if (editingLimits) {
      onUpdateLimits({
        monthlyLimit: draftMonthly,
        weeklyLimit: draftWeekly,
        perOrderLimit: draftPerOrder,
      });
      if (
        draftMonthly >= 100 &&
        draftWeekly >= 50 &&
        draftPerOrder >= 50 &&
        draftWeekly <= draftMonthly &&
        draftPerOrder <= draftWeekly
      ) {
        setEditingLimits(false);
      }
    } else {
      setDraftMonthly(budget.monthlyLimit);
      setDraftWeekly(budget.weeklyLimit);
      setDraftPerOrder(budget.perOrderLimit);
      setEditingLimits(true);
    }
  };

  if (role === "student") {
    return (
      <div className="space-y-6">
        {/* Top Greeting & CTA */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-semibold text-[#FF5200]">
              Welcome back, {familyLink.student.fullName.split(" ")[0]}
            </p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[32px]">
              Your food budget, at a glance
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-500">
              Your family supports. You decide how to pay the rest — and keep
              control of your food-order privacy.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("order")}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#FF5200] px-5 py-3 text-sm font-semibold text-white shadow-md shadow-[#FF5200]/25 transition hover:bg-[#E64A00] active:scale-[0.99]"
          >
            <ShoppingBag className="h-4 w-4" />
            Try food checkout
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {/* Hero Row */}
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Orange Hero Balance Card */}
          <div className="flexpay-hero-gradient relative overflow-hidden rounded-3xl p-6 text-white lg:col-span-7 xl:col-span-8">
            <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/10" />
            <div className="pointer-events-none absolute -bottom-16 right-20 h-44 w-44 rounded-full bg-black/5" />

            <div className="relative">
              <div className="flex items-center gap-2 text-xs font-semibold text-white/90">
                <span className="h-2 w-2 rounded-full bg-white" />
                Family contribution balance
              </div>

              <div className="mt-3 text-4xl font-extrabold tracking-tight sm:text-5xl">
                {formatINR(budget.availableBalance)}
              </div>
              <p className="mt-1 text-sm text-white/85">
                {budget.allowancePaused
                  ? "Allowance paused by parent · You can still pay personally"
                  : "Available for eligible food orders"}
              </p>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium ring-1 ring-white/25 backdrop-blur-xs">
                    <Users className="h-3.5 w-3.5" />
                    Linked with {familyLink.parent.fullName.split(" ")[0]}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium ring-1 ring-white/25 backdrop-blur-xs">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Privacy controls active
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onRequestFunds(requestAmount)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-[#FF5200] shadow-sm transition hover:bg-[#FFF7F2]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Request funds
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate("transactions")}
                    className="rounded-full border border-white/40 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
                  >
                    History
                  </button>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-4 border-t border-white/20 pt-4">
                <div>
                  <div className="text-[11px] font-medium text-white/80">
                    Monthly family limit
                  </div>
                  <div className="mt-0.5 text-lg font-bold">
                    {formatINR(budget.monthlyLimit)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-medium text-white/80">
                    Budget remaining
                  </div>
                  <div className="mt-0.5 text-lg font-bold">
                    {formatINR(monthlyRemaining)}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Your Family Link Card */}
          <div className="flexpay-card flex flex-col justify-between p-5 lg:col-span-5 xl:col-span-4">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Your family link
                  </h2>
                  <p className="text-xs text-slate-500">
                    Contribution support and permissions
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                    familyLink.status === "connected"
                      ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                      : "bg-amber-50 text-amber-700 ring-1 ring-amber-200"
                  }`}
                >
                  {familyLink.status === "connected" ? "Connected" : "Paused"}
                </span>
              </div>

              <div className="mt-5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFEDE3] text-sm font-bold text-[#D94700]">
                    {familyLink.parent.initials}
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900">
                      {familyLink.parent.fullName}
                    </div>
                    <div className="text-xs text-slate-500">
                      Parent / Guardian
                    </div>
                  </div>
                </div>
                <ShieldCheck className="h-5 w-5 text-emerald-600" />
              </div>

              <div className="mt-5 rounded-2xl border border-[#F2E6E0] bg-[#FFF7F2] p-3.5">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="text-slate-600">Weekly family budget</span>
                  <span className="font-bold text-slate-900">
                    {formatINR(budget.weeklySpent)} /{" "}
                    {formatINR(budget.weeklyLimit)}
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#FFE4D5]">
                  <div
                    className="h-full rounded-full bg-[#FF5200] transition-all duration-300"
                    style={{ width: `${weeklyPct}%` }}
                  />
                </div>
                <div className="mt-1.5 text-[11px] font-medium text-slate-500">
                  {formatINR(weeklyRemaining)} remaining this week
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate("family")}
              className="mt-4 flex w-full items-center justify-between text-xs font-semibold text-[#FF5200] hover:text-[#D94700]"
            >
              <span>Manage family connection</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Dynamic Request / Approval Banner */}
        {firstPending && (
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div>
                <div className="text-sm font-bold text-amber-950">
                  Contribution request awaiting approval
                </div>
                <p className="text-xs text-amber-800">
                  You requested {formatINR(firstPending.amount)} from{" "}
                  {familyLink.parent.fullName.split(" ")[0]}. Switch to Parent
                  view to review it.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onSwitchRole("parent")}
              className="shrink-0 rounded-full border border-amber-300 bg-white px-4 py-2 text-xs font-semibold text-amber-900 shadow-xs transition hover:bg-amber-100"
            >
              Open parent view
            </button>
          </div>
        )}

        {lastApprovedBanner && !firstPending && (
          <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            <p className="text-sm font-semibold text-emerald-900">
              Your {formatINR(lastApprovedBanner.amount)}{" "}
              {lastApprovedBanner.requestType === "order_payment"
                ? "order payment request"
                : "contribution request"}{" "}
              was approved in this demo.
            </p>
          </div>
        )}

        {/* FlexStreak Order Streak & Free Delivery Rewards */}
        <FlexStreakCard streak={state.streak} onNavigate={onNavigate} />

        {/* Middle Row: Monthly Usage + Need a Top-Up */}
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="flexpay-card p-5 lg:col-span-8">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Monthly budget usage
                </h2>
                <p className="text-xs text-slate-500">
                  Family-funded spending this month
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("transactions")}
                className="text-xs font-semibold text-[#FF5200] hover:text-[#D94700]"
              >
                View activity
              </button>
            </div>

            <div className="mt-5 flex items-end justify-between gap-4">
              <div>
                <div className="text-3xl font-extrabold tracking-tight text-slate-900">
                  {formatINR(budget.monthlySpent)}
                </div>
                <div className="text-xs text-slate-500">
                  of {formatINR(budget.monthlyLimit)} used
                </div>
              </div>
              <div className="rounded-xl bg-[#FFF2EA] px-3 py-2 text-right">
                <div className="text-[11px] font-medium text-[#D94700]">
                  Budget used
                </div>
                <div className="text-base font-extrabold text-[#FF5200]">
                  {monthlyPct}%
                </div>
              </div>
            </div>

            <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-[#FFE4D5]">
              <div
                className="h-full rounded-full bg-[#FF5200] transition-all duration-300"
                style={{ width: `${monthlyPct}%` }}
              />
            </div>

            <div className="mt-4 grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl border border-[#F2E6E0] bg-[#FFF7F2] px-3 py-2.5">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Per-order cap
                </div>
                <div className="mt-0.5 text-sm font-bold text-slate-900">
                  {formatINR(budget.perOrderLimit)}
                </div>
              </div>
              <div className="rounded-xl border border-[#F2E6E0] bg-[#FFF7F2] px-3 py-2.5">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Weekly left
                </div>
                <div className="mt-0.5 text-sm font-bold text-slate-900">
                  {formatINR(weeklyRemaining)}
                </div>
              </div>
              <div className="rounded-xl border border-[#F2E6E0] bg-[#FFF7F2] px-3 py-2.5">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Monthly left
                </div>
                <div className="mt-0.5 text-sm font-bold text-slate-900">
                  {formatINR(monthlyRemaining)}
                </div>
              </div>
            </div>
          </div>

          <div className="flexpay-card flex flex-col justify-between p-5 lg:col-span-4">
            <div>
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FFF2EA] text-[#FF5200]">
                <Wallet className="h-5 w-5" />
              </div>
              <h2 className="mt-3 text-base font-bold text-slate-900">
                Need a top-up?
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Request a contribution when your family balance is running low.
                Your parent stays in control of approvals.
              </p>
              <label className="mt-4 block text-xs font-semibold text-slate-700">
                Requested contribution amount (₹)
                <input
                  type="number"
                  min={50}
                  max={5000}
                  step={50}
                  value={requestAmount}
                  onChange={(e) =>
                    setRequestAmount(Math.max(0, Number(e.target.value)))
                  }
                  className="mt-1.5 w-full rounded-xl border border-[#F2D8C9] bg-[#FFFDFC] px-3 py-2.5 text-sm font-semibold text-slate-900 focus:border-[#FF5200] focus:outline-none focus:ring-2 focus:ring-[#FF5200]/20"
                />
              </label>
            </div>
            <button
              type="button"
              disabled={hasPendingTopUp}
              onClick={() => onRequestFunds(requestAmount || 150)}
              className="mt-4 w-full rounded-full bg-[#FF5200] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#E64A00] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
            >
              {hasPendingTopUp
                ? "Top-up request pending"
                : `Request ${formatINR(requestAmount || 150)}`}
            </button>
          </div>
        </div>

        {/* Bottom Row: Recent Activity + Privacy Card */}
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="flexpay-card p-5 lg:col-span-7">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                Recent activity
              </h2>
              <button
                type="button"
                onClick={() => onNavigate("transactions")}
                className="text-xs font-semibold text-[#FF5200] hover:text-[#D94700]"
              >
                See all
              </button>
            </div>
            <div className="mt-4 divide-y divide-[#F2E6E0]">
              {transactions.slice(0, 4).map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        tx.direction === "credit"
                          ? "bg-emerald-50 text-emerald-600"
                          : "bg-[#FFF2EA] text-[#FF5200]"
                      }`}
                    >
                      {tx.direction === "credit" ? (
                        <ArrowDownLeft className="h-4 w-4" />
                      ) : (
                        <ArrowUpRight className="h-4 w-4" />
                      )}
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-slate-900">
                        {tx.title}
                      </div>
                      <div className="text-xs text-slate-500">
                        {tx.displayDate}
                        {tx.studentCashAmount > 0 && " · Includes cash leg"}
                      </div>
                    </div>
                  </div>
                  <div
                    className={`text-sm font-bold ${
                      tx.status === "Declined" || tx.direction === "neutral"
                        ? "text-slate-400"
                        : tx.direction === "credit"
                          ? "text-emerald-600"
                          : "text-slate-900"
                    }`}
                  >
                    {tx.familyAmount === 0 && tx.orderTotal ? (
                      <div className="text-right">
                        <div>{formatINR(tx.orderTotal)}</div>
                        <div className="text-[10px] font-medium text-slate-400">
                          Paid by you
                        </div>
                      </div>
                    ) : (
                      <>
                        {formatSignedINR(
                          tx.familyAmount,
                          tx.direction,
                          tx.status
                        )}
                        {tx.status === "Declined" && (
                          <span className="ml-1 text-[10px] font-semibold text-red-600">
                            (Declined)
                          </span>
                        )}
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flexpay-card flex flex-col justify-between bg-[#FFFDFC] p-5 lg:col-span-5">
            <div>
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                <Lock className="h-5 w-5" />
              </div>
              <h2 className="mt-3 text-base font-bold text-slate-900">
                Your privacy, your choice
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                Your parent always sees family-fund amounts and payment status.
                Restaurant, item, category and order-total details are shared
                only with your permission — avoiding unnecessary monitoring by
                default.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("privacy")}
              className="mt-5 inline-flex items-center justify-center gap-2 rounded-full border border-[#F2D8C9] bg-[#FFF7F2] px-4 py-2.5 text-xs font-semibold text-[#D94700] transition hover:bg-[#FFEDE3]"
            >
              Manage permissions
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // PARENT VIEW
  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold text-[#FF5200]">
            Good afternoon, {familyLink.parent.fullName.split(" ")[0]}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[32px]">
            Family account overview
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            Support {familyLink.student.fullName.split(" ")[0]}&apos;s food
            budget with clear limits, contributions and agreed privacy.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate("order")}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#FF5200] px-5 py-3 text-sm font-semibold text-white shadow-md shadow-[#FF5200]/25 transition hover:bg-[#E64A00]"
        >
          <ShoppingBag className="h-4 w-4" />
          Try food checkout
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flexpay-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Available family balance
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF2EA] text-[#FF5200]">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 text-2xl font-extrabold text-slate-900">
            {formatINR(budget.availableBalance)}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            Available for eligible orders
          </div>
        </div>

        <div className="flexpay-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Monthly contribution limit
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF2EA] text-[#FF5200]">
              <SlidersHorizontal className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 text-2xl font-extrabold text-slate-900">
            {formatINR(budget.monthlyLimit)}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            {formatINR(budget.monthlySpent)} used this month
          </div>
        </div>

        <div className="flexpay-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Total contributed
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF2EA] text-[#FF5200]">
              <ArrowDownLeft className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 text-2xl font-extrabold text-slate-900">
            {formatINR(budget.totalContributed)}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            Cumulative demo contributions
          </div>
        </div>

        <div className="flexpay-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Linked student
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF2EA] text-[#FF5200]">
              <Users className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 text-xl font-extrabold text-slate-900">
            {familyLink.student.fullName}
          </div>
          <div className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
            <Flame className="h-3.5 w-3.5 text-[#FF5200]" />
            {state.streak.currentOrders}-order streak · Saved{" "}
            {formatINR(state.streak.totalDeliverySaved)}
          </div>
        </div>
      </div>

        {/* Pending Contribution Review */}
      {pendingRequests.length > 0 && (
        <div className="flexpay-card border-[#F2D8C9] bg-[#FFF7F2] p-5">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Clock className="h-4 w-4 text-[#FF5200]" />
            Needs your review ({pendingRequests.length})
          </div>
          <div className="mt-3 space-y-3">
            {pendingRequests.map((req) => (
              <div
                key={req.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-[#F2E6E0] bg-white p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="text-sm font-bold text-slate-900">
                    {familyLink.student.fullName.split(" ")[0]} requested{" "}
                    {req.requestType === "order_payment"
                      ? "an order payment"
                      : "a contribution"}
                  </div>
                  <div className="text-xs text-slate-500">
                    {getParentVisibleRequestNote(req, state.privacy)} ·{" "}
                    <span className="font-bold text-slate-900">
                      {formatINR(req.amount)}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onResolveRequest(req, "declined")}
                    className="rounded-full border border-[#F2E6E0] bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Decline
                  </button>
                  <button
                    type="button"
                    onClick={() => onResolveRequest(req, "approved")}
                    className="rounded-full bg-[#FF5200] px-4 py-2 text-xs font-semibold text-white hover:bg-[#E64A00]"
                  >
                    Approve {formatINR(req.amount)}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Universal Swiggy Order Streak Card (visible for parents & all consumers too) */}
      <FlexStreakCard
        streak={state.streak}
        onNavigate={onNavigate}
        viewerLabel="All Swiggy users"
      />

      {/* Add Funds & Edit Limits */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="flexpay-card p-5 lg:col-span-6">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Add family contribution
              </h2>
              <p className="text-xs text-slate-500">
                Choose a funding amount for{" "}
                {familyLink.student.fullName.split(" ")[0]}&apos;s food budget.
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Wallet className="h-5 w-5" />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {[250, 500, 1000].map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => setContributionAmount(amt)}
                className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
                  contributionAmount === amt
                    ? "border-[#FF5200] bg-[#FFF2EA] text-[#FF5200]"
                    : "border-[#F2E6E0] bg-white text-slate-700 hover:bg-[#FFF7F2]"
                }`}
              >
                {formatINR(amt)}
              </button>
            ))}
          </div>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
            <label className="flex-1 text-xs font-semibold text-slate-600">
              Custom contribution (₹)
              <input
                type="number"
                min={50}
                max={25000}
                step={50}
                value={contributionAmount}
                onChange={(e) =>
                  setContributionAmount(Math.max(0, Number(e.target.value)))
                }
                className="mt-1.5 w-full rounded-xl border border-[#F2D8C9] bg-white px-3 py-2.5 text-sm font-bold text-slate-900 focus:border-[#FF5200] focus:outline-none focus:ring-2 focus:ring-[#FF5200]/20"
              />
            </label>
            <button
              type="button"
              onClick={() => onAddFunds(contributionAmount || 500)}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#FF5200] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#E64A00]"
            >
              <Plus className="h-4 w-4" />
              Add funds
            </button>
          </div>
          <p className="mt-3 text-[11px] text-slate-400">
            Contribution is simulated for this prototype. No bank, UPI or wallet
            transaction occurs.
          </p>
        </div>

        <div className="flexpay-card p-5 lg:col-span-6">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Family spending limits
              </h2>
              <p className="text-xs text-slate-500">
                Control how much family support can be used.
              </p>
            </div>
            <button
              type="button"
              onClick={handleToggleEditLimits}
              className="text-xs font-semibold text-[#FF5200] hover:text-[#D94700]"
            >
              {editingLimits ? "Done" : "Edit limits"}
            </button>
          </div>

          <div className="mt-4 space-y-4">
            <div>
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-slate-700">Monthly limit</span>
                {editingLimits ? (
                  <input
                    type="number"
                    min={100}
                    step={100}
                    value={draftMonthly}
                    onChange={(e) => setDraftMonthly(Number(e.target.value))}
                    className="w-24 rounded-lg border border-[#F2D8C9] px-2 py-1 text-right text-xs font-bold text-slate-900"
                  />
                ) : (
                  <span className="text-slate-900">
                    {formatINR(budget.monthlyLimit)}
                  </span>
                )}
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#FFE4D5]">
                <div
                  className="h-full rounded-full bg-[#FF5200]"
                  style={{ width: `${monthlyPct}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-slate-700">Weekly limit</span>
                {editingLimits ? (
                  <input
                    type="number"
                    min={50}
                    step={50}
                    value={draftWeekly}
                    onChange={(e) => setDraftWeekly(Number(e.target.value))}
                    className="w-24 rounded-lg border border-[#F2D8C9] px-2 py-1 text-right text-xs font-bold text-slate-900"
                  />
                ) : (
                  <span className="text-slate-900">
                    {formatINR(budget.weeklyLimit)}
                  </span>
                )}
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#FFE4D5]">
                <div
                  className="h-full rounded-full bg-[#FF5200]"
                  style={{ width: `${weeklyPct}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-slate-700">Per-order limit</span>
              {editingLimits ? (
                <input
                  type="number"
                  min={50}
                  step={50}
                  value={draftPerOrder}
                  onChange={(e) => setDraftPerOrder(Number(e.target.value))}
                  className="w-24 rounded-lg border border-[#F2D8C9] px-2 py-1 text-right text-xs font-bold text-slate-900"
                />
              ) : (
                <span className="text-slate-900">
                  {formatINR(budget.perOrderLimit)}
                </span>
              )}
            </div>

            {/* Extra controls directly from PDF Page 3 */}
            <div className="grid gap-2 border-t border-[#F2E6E0] pt-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() =>
                  onUpdateLimits({
                    requirePerOrderApproval: !budget.requirePerOrderApproval,
                  })
                }
                className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  budget.requirePerOrderApproval
                    ? "border-[#FF5200] bg-[#FFF2EA] text-[#D94700]"
                    : "border-[#F2E6E0] bg-white text-slate-600"
                }`}
              >
                <span>Per-order approval</span>
                <span>{budget.requirePerOrderApproval ? "On" : "Off"}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateLimits({ allowancePaused: !budget.allowancePaused })
                }
                className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  budget.allowancePaused
                    ? "border-amber-300 bg-amber-50 text-amber-800"
                    : "border-[#F2E6E0] bg-white text-slate-600"
                }`}
              >
                <span className="flex items-center gap-1.5">
                  {budget.allowancePaused ? (
                    <PlayCircle className="h-3.5 w-3.5" />
                  ) : (
                    <PauseCircle className="h-3.5 w-3.5" />
                  )}
                  Allowance
                </span>
                <span>{budget.allowancePaused ? "Paused" : "Active"}</span>
              </button>
            </div>
          </div>
          <p className="mt-3 text-[11px] text-slate-400">
            Prototype rules enforce these limits against family-funded and
            parent-paid orders. Personal UPI and COD are independent student
            payment methods.
          </p>
        </div>
      </div>

      {/* Bottom Links */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="flexpay-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              Recent family-funded activity
            </h2>
            <button
              type="button"
              onClick={() => onNavigate("transactions")}
              className="text-xs font-semibold text-[#FF5200]"
            >
              View all transactions
            </button>
          </div>
          <div className="mt-3 divide-y divide-[#F2E6E0]">
            {transactions
              .filter((tx) => tx.familyAmount > 0)
              .slice(0, 3)
              .map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between py-2.5 text-sm"
              >
                <div>
                  <div className="font-semibold text-slate-900">{tx.title}</div>
                  <div className="text-xs text-slate-500">{tx.displayDate}</div>
                </div>
                <div
                  className={`font-bold ${
                    tx.status === "Declined" || tx.direction === "neutral"
                      ? "text-slate-400"
                      : tx.direction === "credit"
                        ? "text-emerald-600"
                        : "text-slate-900"
                  }`}
                >
                  {formatSignedINR(tx.familyAmount, tx.direction, tx.status)}
                  {tx.status === "Declined" && (
                    <span className="ml-1 text-[10px] font-semibold text-red-600">
                      (Declined)
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flexpay-card flex flex-col justify-between p-5">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Student privacy agreement
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              {state.privacy.parentAcknowledged
                ? "You have acknowledged the current student-controlled sharing settings. Optional food details reflect the student's latest preferences."
                : "The student updated optional sharing settings. Your acknowledgement is pending; optional details remain hidden until acknowledged."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("family")}
            className="mt-4 inline-flex w-fit items-center gap-1.5 rounded-full border border-[#F2D8C9] bg-[#FFF7F2] px-4 py-2 text-xs font-semibold text-[#D94700] hover:bg-[#FFEDE3]"
          >
            Review current agreement
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
