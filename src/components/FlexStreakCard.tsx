"use client";

import { ArrowRight, Check, Flame, Gift, Truck } from "lucide-react";
import {
  formatINR,
  STANDARD_DELIVERY_FEE,
  STREAK_BONUS_TARGET,
  STREAK_FREE_DELIVERY_TARGET,
} from "@/lib/demo-data";
import type { ScreenId, StreakState } from "@/types/flexpay";

interface FlexStreakCardProps {
  streak: StreakState;
  onNavigate?: (screen: ScreenId) => void;
  viewerLabel?: string;
}

export function FlexStreakCard({
  streak,
  onNavigate,
  viewerLabel = "All Swiggy users",
}: FlexStreakCardProps) {
  const cycleCount = streak.currentOrders % STREAK_FREE_DELIVERY_TARGET;
  const ordersUntilFreeDelivery =
    streak.freeDeliveryCredits > 0
      ? 0
      : STREAK_FREE_DELIVERY_TARGET - cycleCount;

  const progressToward5 = Math.min(streak.currentOrders, STREAK_BONUS_TARGET);

  const milestones = [
    { order: 1, label: "Order 1", perk: null },
    { order: 2, label: "Order 2", perk: null },
    { order: 3, label: "Order 3", perk: "Free del." },
    { order: 4, label: "Order 4", perk: null },
    { order: 5, label: "Order 5", perk: "₹50 bonus" },
  ];

  return (
    <div className="flexpay-card relative overflow-hidden border-[#F2D8C9] bg-gradient-to-br from-[#FFFDFC] via-[#FFF9F5] to-[#FFF2EA] p-5">
      <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-[#FF5200]/8" />

      <div className="relative flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        {/* Left: Streak Title & Copy */}
        <div className="flex items-start gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FF5200] text-white shadow-md shadow-[#FF5200]/25">
            <Flame className="h-6 w-6 fill-white/20" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-extrabold text-slate-900">
                Swiggy Order Streak
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-slate-600 ring-1 ring-[#F2D8C9]">
                {viewerLabel}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FFEDE3] px-2.5 py-0.5 text-[11px] font-bold text-[#D94700]">
                <Flame className="h-3 w-3" />
                {streak.currentOrders}-order streak
              </span>
              {streak.freeDeliveryCredits > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                  <Truck className="h-3 w-3" />
                  {streak.freeDeliveryCredits} Free Delivery ready
                </span>
              )}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              {streak.freeDeliveryCredits > 0 ? (
                <>
                  Awesome!{" "}
                  <strong className="text-emerald-700">
                    Free Delivery (−{formatINR(STANDARD_DELIVERY_FEE)})
                  </strong>{" "}
                  is unlocked on your next fulfilled order — works with{" "}
                  <strong>UPI, COD, or Family FlexPay</strong>.
                </>
              ) : (
                <>
                  Fulfill{" "}
                  <strong className="text-[#FF5200]">
                    {ordersUntilFreeDelivery} more{" "}
                    {ordersUntilFreeDelivery === 1 ? "order" : "orders"}
                  </strong>{" "}
                  (any payment method: <strong>UPI, COD, or FlexPay</strong>) to
                  unlock{" "}
                  <strong className="text-slate-900">
                    Free Delivery (save {formatINR(STANDARD_DELIVERY_FEE)})
                  </strong>
                  . Hit 5 orders for{" "}
                  <strong className="text-slate-900">₹50 bonus cashback</strong>.
                </>
              )}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
              <span>
                Total delivery saved:{" "}
                <strong className="text-slate-800">
                  {formatINR(streak.totalDeliverySaved)}
                </strong>
              </span>
              <span>·</span>
              <span>Every fulfilled order counts · Demo preview</span>
            </div>
          </div>
        </div>

        {/* Right: Action Button */}
        {onNavigate && (
          <button
            type="button"
            onClick={() => onNavigate("order")}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#FF5200] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#E64A00]"
          >
            {streak.freeDeliveryCredits > 0
              ? "Use Free Delivery"
              : `Unlock in ${ordersUntilFreeDelivery} order${ordersUntilFreeDelivery === 1 ? "" : "s"}`}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* 5-Order Milestone Stepper */}
      <div className="relative mt-5 grid grid-cols-5 gap-2">
        {milestones.map((m) => {
          const done = progressToward5 >= m.order;
          const isReward = m.order === 3 || m.order === 5;
          const isNext =
            !done && progressToward5 + 1 === m.order;
          return (
            <div key={m.order} className="flex flex-col items-center text-center">
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-extrabold transition-all sm:h-10 sm:w-10 ${
                  done
                    ? m.order === 3
                      ? "bg-emerald-600 text-white shadow-sm ring-4 ring-emerald-100"
                      : m.order === 5
                        ? "bg-amber-500 text-white shadow-sm ring-4 ring-amber-100"
                        : "bg-[#FF5200] text-white"
                    : isNext
                      ? "border-2 border-dashed border-[#FF5200] bg-white text-[#FF5200]"
                      : "border border-[#F2D8C9] bg-white text-slate-400"
                }`}
              >
                {done ? (
                  m.order === 3 ? (
                    <Truck className="h-4 w-4" />
                  ) : m.order === 5 ? (
                    <Gift className="h-4 w-4" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )
                ) : m.order === 3 ? (
                  <Truck className="h-4 w-4" />
                ) : m.order === 5 ? (
                  <Gift className="h-4 w-4" />
                ) : (
                  m.order
                )}
              </div>
              <div
                className={`mt-1.5 text-[10px] font-bold sm:text-[11px] ${
                  done
                    ? "text-slate-900"
                    : isNext
                      ? "text-[#FF5200]"
                      : "text-slate-400"
                }`}
              >
                {m.label}
              </div>
              {isReward && (
                <div
                  className={`mt-0.5 rounded-full px-1.5 py-0.5 text-[9px] font-bold leading-none sm:text-[10px] ${
                    done
                      ? m.order === 3
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-800"
                      : "bg-[#FFEDE3] text-[#D94700]"
                  }`}
                >
                  {m.perk}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
