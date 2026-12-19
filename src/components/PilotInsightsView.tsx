"use client";

import { useState } from "react";
import {
  Calculator,
  CheckCircle2,
  ExternalLink,
  Flame,
  Link2,
  PlugZap,
  ShieldAlert,
  TrendingUp,
} from "lucide-react";
import { formatINR } from "@/lib/demo-data";
import type { SwiggyMcpStatus } from "@/types/flexpay";

interface PilotInsightsViewProps {
  mcpStatus: SwiggyMcpStatus;
  onDisconnectMcp: () => void;
  onResetDemo: () => void;
}

export function PilotInsightsView({
  mcpStatus,
  onDisconnectMcp,
  onResetDemo,
}: PilotInsightsViewProps) {
  // Interactive Unit Economics Sensitivity Model (from PDF Page 5 + FlexStreak retention lever)
  const [linkedStudents, setLinkedStudents] = useState(1000);
  const [aov, setAov] = useState(300);
  const [extraOrdersPerMonth, setExtraOrdersPerMonth] = useState(0.5);
  const [contributionPerOrder, setContributionPerOrder] = useState(35);
  const [extraLegCostPerOrder, setExtraLegCostPerOrder] = useState(6);
  const [streakModeEnabled, setStreakModeEnabled] = useState(true);
  const [streakFrequencyLift, setStreakFrequencyLift] = useState(0.25);
  const [streakIncentiveCost, setStreakIncentiveCost] = useState(12);

  const baseOrders = Math.round(linkedStudents * extraOrdersPerMonth);
  const baseGov = baseOrders * aov;
  const baseNet = baseOrders * (contributionPerOrder - extraLegCostPerOrder);

  const effectiveExtraOrders =
    extraOrdersPerMonth + (streakModeEnabled ? streakFrequencyLift : 0);
  const incrementalOrders = Math.round(linkedStudents * effectiveExtraOrders);
  const incrementalGov = incrementalOrders * aov;
  const grossContribution = incrementalOrders * contributionPerOrder;
  const extraPaymentCost = incrementalOrders * extraLegCostPerOrder;
  const incentiveCost = streakModeEnabled
    ? incrementalOrders * streakIncentiveCost
    : 0;
  const netContribution = grossContribution - extraPaymentCost - incentiveCost;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold text-[#FF5200]">
            Swiggy pilot measurement plan
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[30px]">
            Pilot insights & business case
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Illustrative KPI framework, campus validation research, unit
            economics calculator, and Swiggy MCP feasibility status.
          </p>
        </div>
        <button
          type="button"
          onClick={onResetDemo}
          className="w-fit rounded-full border border-[#F2E6E0] bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-[#FFF7F2]"
        >
          Reset demo data
        </button>
      </div>

      {/* Swiggy MCP Live Status & OAuth Card */}
      <div className="flexpay-card p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FFF2EA] text-[#FF5200]">
              <PlugZap className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-slate-900">
                  Swiggy Food MCP integration
                </h2>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${
                    mcpStatus.connected
                      ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                      : "bg-amber-50 text-amber-800 ring-amber-200"
                  }`}
                >
                  {mcpStatus.connected
                    ? "Connected (OAuth 2.1)"
                    : "Not connected in demo"}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Endpoint:{" "}
                <code className="rounded bg-[#FFF2EA] px-1.5 py-0.5 font-mono text-[11px] text-[#D94700]">
                  {mcpStatus.endpoint}
                </code>{" "}
                · OAuth 2.1 + PKCE (S256)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {mcpStatus.connected ? (
              <button
                type="button"
                onClick={onDisconnectMcp}
                className="rounded-full border border-[#F2E6E0] bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Disconnect MCP
              </button>
            ) : mcpStatus.configuredClientId ? (
              <a
                href="/api/swiggy-auth/start"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#FF5200] px-4 py-2 text-xs font-semibold text-white hover:bg-[#E64A00]"
              >
                <Link2 className="h-3.5 w-3.5" />
                Connect Swiggy MCP
              </a>
            ) : (
              <span className="rounded-full bg-[#FFF7F2] px-3 py-1.5 text-[11px] font-semibold text-slate-600 ring-1 ring-[#F2D8C9]">
                Set SWIGGY_MCP_CLIENT_ID in .env.local
              </span>
            )}
            <a
              href="https://mcp.swiggy.com/builders/docs/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-full border border-[#F2E6E0] bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-[#FFF7F2]"
            >
              Docs
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          {[
            {
              title: "Restaurant discovery",
              tools: "search_restaurants · get_restaurant_menu",
              ok: true,
            },
            {
              title: "Cart management",
              tools: "update_food_cart · get_food_cart",
              ok: true,
            },
            {
              title: "Order & payment",
              tools: "get_payment_options · place_food_order",
              ok: true,
            },
            {
              title: "Order tracking",
              tools: "track_food_order · get_food_orders",
              ok: true,
            },
            {
              title: "3-way split wallet",
              tools: "Separate payment design required",
              ok: false,
            },
          ].map((cap) => (
            <div
              key={cap.title}
              className="rounded-xl border border-[#F2E6E0] bg-[#FFF8F5] p-3"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-bold text-slate-900">
                  {cap.title}
                </span>
                {cap.ok ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                ) : (
                  <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                )}
              </div>
              <div className="mt-1 font-mono text-[10px] leading-snug text-slate-500">
                {cap.tools}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Campus Research Cards (Combining MagicPath + PDF Marwadi Survey) */}
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="flexpay-card p-5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#FF5200]">
            Direct Family FlexPay research
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Pilot sample: 6 students, 4 parents
          </p>
          <div className="mt-4 space-y-3">
            <div className="flex items-center justify-between rounded-xl bg-[#FFF7F2] px-3 py-2.5">
              <span className="text-xs text-slate-700">
                Payment-method shortfalls
              </span>
              <span className="text-base font-extrabold text-[#FF5200]">
                3/6
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-[#FFF7F2] px-3 py-2.5">
              <span className="text-xs text-slate-700">
                Needed extra parental money
              </span>
              <span className="text-base font-extrabold text-[#FF5200]">
                3/6
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-[#FFF7F2] px-3 py-2.5">
              <span className="text-xs text-slate-700">
                Parents preferred caps
              </span>
              <span className="text-base font-extrabold text-[#FF5200]">
                3/4
              </span>
            </div>
          </div>
        </div>

        <div className="flexpay-card p-5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#FF5200]">
            Marwadi survey (PDF brief)
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Affordability baseline (n = 32)
          </p>
          <div className="mt-4 space-y-3">
            <div className="flex items-center justify-between rounded-xl bg-[#FFF7F2] px-3 py-2.5">
              <span className="text-xs text-slate-700">
                Prioritise total food price
              </span>
              <span className="text-base font-extrabold text-slate-900">
                24/32
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-[#FFF7F2] px-3 py-2.5">
              <span className="text-xs text-slate-700">
                Say food costs are high
              </span>
              <span className="text-base font-extrabold text-slate-900">
                18/32
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-[#FFF7F2] px-3 py-2.5">
              <span className="text-xs text-slate-700">
                Lower cost is #1 ask
              </span>
              <span className="text-base font-extrabold text-slate-900">
                13/32
              </span>
            </div>
          </div>
        </div>

        <div className="flexpay-card p-5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#FF5200]">
            Broader campus food survey
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Prepared delivery usage (n = 35)
          </p>
          <div className="mt-4 space-y-3">
            <div className="flex items-center justify-between rounded-xl bg-[#FFF7F2] px-3 py-2.5">
              <span className="text-xs text-slate-700">
                Ordered in last 30 days
              </span>
              <span className="text-base font-extrabold text-slate-900">
                27/35
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-[#FFF7F2] px-3 py-2.5">
              <span className="text-xs text-slate-700">
                Total food cost is a problem
              </span>
              <span className="text-base font-extrabold text-slate-900">
                18/35
              </span>
            </div>
            <p className="text-[11px] leading-snug text-slate-400">
              Next validation step: interview 15–20 students & 8–10 parents on
              exact cash+UPI shortfalls before rollout.
            </p>
          </div>
        </div>
      </div>

      {/* Interactive Unit Economics Calculator (PDF Page 5) */}
      <div className="flexpay-card p-6">
        <div className="flex items-center gap-2">
          <Calculator className="h-5 w-5 text-[#FF5200]" />
          <h2 className="text-base font-bold text-slate-900">
            Incremental GOV & unit economics simulator
          </h2>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Illustrative sensitivity model — not a Swiggy forecast. A ₹150 parent
          contribution is not Swiggy&apos;s revenue; growth comes from{" "}
          <strong>incremental completed orders</strong>.
        </p>

        <div className="mt-5 grid gap-6 lg:grid-cols-12">
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
            <label className="text-xs font-semibold text-slate-700">
              Linked students
              <input
                type="number"
                min={100}
                step={100}
                value={linkedStudents === 0 ? "" : linkedStudents}
                onChange={(e) => {
                  const val = e.target.value.replace(/^0+/, "");
                  setLinkedStudents(val === "" ? 0 : Number(val));
                }}
                className="mt-1 w-full rounded-xl border border-[#F2D8C9] bg-white px-3 py-2 text-sm font-bold text-slate-900"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Average order value (₹)
              <input
                type="number"
                min={100}
                step={25}
                value={aov === 0 ? "" : aov}
                onChange={(e) => {
                  const val = e.target.value.replace(/^0+/, "");
                  setAov(val === "" ? 0 : Number(val));
                }}
                className="mt-1 w-full rounded-xl border border-[#F2D8C9] bg-white px-3 py-2 text-sm font-bold text-slate-900"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Additional orders / student / mo
              <select
                value={extraOrdersPerMonth}
                onChange={(e) => setExtraOrdersPerMonth(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-[#F2D8C9] bg-white px-3 py-2 text-sm font-bold text-slate-900"
              >
                <option value={0.25}>0.25 orders / month</option>
                <option value={0.5}>0.50 orders / month</option>
                <option value={1}>1.00 order / month</option>
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Contribution / order vs split cost (₹)
              <div className="mt-1 grid grid-cols-2 gap-2">
                <input
                  type="number"
                  value={contributionPerOrder}
                  onChange={(e) =>
                    setContributionPerOrder(Number(e.target.value))
                  }
                  aria-label="Contribution per order"
                  className="rounded-xl border border-[#F2D8C9] bg-white px-3 py-2 text-sm font-bold text-slate-900"
                />
                <input
                  type="number"
                  value={extraLegCostPerOrder}
                  onChange={(e) =>
                    setExtraLegCostPerOrder(Number(e.target.value))
                  }
                  aria-label="Extra payment leg cost per order"
                  className="rounded-xl border border-[#F2D8C9] bg-white px-3 py-2 text-sm font-bold text-slate-900"
                />
              </div>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3 lg:col-span-5">
            <div className="rounded-2xl border border-[#F2E6E0] bg-[#FFF7F2] p-4">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Incremental orders
              </div>
              <div className="mt-1 text-2xl font-extrabold text-slate-900">
                {incrementalOrders.toLocaleString("en-IN")}
              </div>
            </div>
            <div className="rounded-2xl border border-[#F2E6E0] bg-[#FFF7F2] p-4">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Incremental GOV
              </div>
              <div className="mt-1 text-2xl font-extrabold text-[#FF5200]">
                {formatINR(incrementalGov)}
              </div>
            </div>
            <div className="col-span-2 flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                  Net incremental contribution / month
                </div>
                <div className="mt-0.5 text-xl font-extrabold text-emerald-950">
                  {formatINR(netContribution)}
                </div>
                {streakModeEnabled && (
                  <div className="mt-1 text-[11px] font-medium text-emerald-800">
                    vs. {formatINR(baseNet)} baseline ({formatINR(incentiveCost)}{" "}
                    streak subsidy · {formatINR(incrementalGov - baseGov)} extra GOV)
                  </div>
                )}
              </div>
              <TrendingUp className="h-6 w-6 shrink-0 text-emerald-600" />
            </div>
          </div>
        </div>

        {/* FlexStreak Retention & Incentive Cost Controls (PDF Page 5 formula) */}
        <div className="mt-5 rounded-2xl border border-[#F2D8C9] bg-[#FFF7F2] p-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#FF5200] text-white">
                <Flame className="h-4 w-4" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-slate-900">
                    Include Order Streak rewards (All Swiggy consumers — 3-order Free Delivery)
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      netContribution >= 0
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {netContribution >= 0
                      ? "Positive unit economics ✓"
                      : "Needs tighter subsidy"}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-600">
                  Models{" "}
                  <strong>
                    Contribution − Payment-leg costs − Incentive costs
                  </strong>{" "}
                  from the business case formula.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setStreakModeEnabled((v) => !v)}
              className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                streakModeEnabled
                  ? "bg-[#FF5200] text-white"
                  : "border border-[#F2D8C9] bg-white text-slate-600"
              }`}
            >
              {streakModeEnabled ? "FlexStreak ON" : "FlexStreak OFF"}
            </button>
          </div>

          {streakModeEnabled && (
            <div className="mt-4 grid gap-3 border-t border-[#F2D8C9] pt-3 sm:grid-cols-2">
              <label className="text-[11px] font-semibold text-slate-700">
                Illustrative streak frequency lift (orders/student/mo)
                <input
                  type="number"
                  min={0}
                  max={2}
                  step={0.05}
                  value={streakFrequencyLift}
                  onChange={(e) =>
                    setStreakFrequencyLift(Math.max(0, Number(e.target.value)))
                  }
                  className="mt-1 w-full rounded-xl border border-[#F2D8C9] bg-white px-3 py-1.5 text-xs font-bold text-slate-900"
                />
              </label>
              <label className="text-[11px] font-semibold text-slate-700">
                Blended Free Delivery / bonus subsidy (₹/order)
                <input
                  type="number"
                  min={0}
                  max={50}
                  step={1}
                  value={streakIncentiveCost}
                  onChange={(e) =>
                    setStreakIncentiveCost(Math.max(0, Number(e.target.value)))
                  }
                  className="mt-1 w-full rounded-xl border border-[#F2D8C9] bg-white px-3 py-1.5 text-xs font-bold text-slate-900"
                />
              </label>
            </div>
          )}
        </div>
      </div>

      {/* Competition Positioning + 4-Week Pilot Plan */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="flexpay-card overflow-hidden p-5 lg:col-span-7">
          <h2 className="text-base font-bold text-slate-900">
            Competition positioning
          </h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#F2E6E0] text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="py-2 pr-3">Solution</th>
                  <th className="py-2 pr-3">Already does</th>
                  <th className="py-2">What Family FlexPay adds</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2E6E0]">
                {[
                  [
                    "UPI Circle",
                    "Delegated payments with limits or approval",
                    "Order-specific parent contribution + student co-payment",
                  ],
                  [
                    "Paytm Pocket Money",
                    "Parental spending limits and visibility",
                    "Embedded directly inside Swiggy food checkout",
                  ],
                  [
                    "Swiggy Money",
                    "Eligible single-method wallet balance",
                    "Parent-authorised contribution linked to a student & order",
                  ],
                  [
                    "General split payments",
                    "Multiple payment methods used on Swiggy",
                    "Configured parent/student relationship & privacy defaults",
                  ],
                ].map(([name, has, adds]) => (
                  <tr key={name}>
                    <td className="py-2.5 pr-3 font-bold text-slate-900">
                      {name}
                    </td>
                    <td className="py-2.5 pr-3 text-slate-500">{has}</td>
                    <td className="py-2.5 font-medium text-[#D94700]">{adds}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="flexpay-card p-5 lg:col-span-5">
          <h2 className="text-base font-bold text-slate-900">
            Proposed 4-week campus pilot
          </h2>
          <div className="mt-3 space-y-3">
            {[
              {
                title: "1. Week 1 · Feasibility and setup",
                desc: "Payment-partner review, RBI PPI compliance check & Swiggy MCP discovery tests.",
              },
              {
                title: "2. Week 2 · Limited release",
                desc: "MVP (Parent + Student UPI) launched to early linked Marwadi student–parent pairs.",
              },
              {
                title: "3. Weeks 3–4 · Measure and refine",
                desc: "Track activation, checkout completion, repeat order rate & contribution utilisation.",
              },
            ].map((step) => (
              <div
                key={step.title}
                className="rounded-xl border border-[#F2E6E0] bg-[#FFF7F2] p-3"
              >
                <div className="text-xs font-bold text-slate-900">
                  {step.title}
                </div>
                <p className="mt-0.5 text-[11px] leading-snug text-slate-600">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
