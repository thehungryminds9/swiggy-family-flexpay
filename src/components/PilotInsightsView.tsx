"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  Info,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { formatINR } from "@/lib/demo-data";
import {
  CAMPUS_DELIVERY_FREQ_Q15,
  CAMPUS_KEY_FINDINGS,
  CAMPUS_MAIN_PROBLEMS_Q20,
  CAMPUS_SPEND_BANDS_Q17,
  CAMPUS_TOP_IMPROVEMENTS_Q23,
  FLEXPAY_STUDENT_HEADLINES,
  PARENT_COMFORT_P09,
  PARENT_CONTROLS_P08,
  PARENT_HEADLINES,
  pct,
  PILOT_BUDGET_ITEMS,
  PILOT_SCORECARD,
  PILOT_STAGES,
  PRIVACY_PARENT_P10,
  PRIVACY_STUDENT_S13,
  STUDENT_CONCERNS_S14,
  STUDENT_PAYMENT_PREFS_S11,
} from "@/lib/research-data";
import type { SwiggyMcpStatus } from "@/types/flexpay";

interface PilotInsightsViewProps {
  mcpStatus: SwiggyMcpStatus;
  onDisconnectMcp: () => void;
  onResetDemo: () => void;
}

function HorizontalBarRow({
  label,
  count,
  base,
  maxCount,
  accent = false,
}: {
  label: string;
  count: number;
  base: number;
  maxCount?: number;
  accent?: boolean;
}) {
  const denom = maxCount ?? base;
  const widthPct = Math.min(100, Math.round((count / Math.max(1, denom)) * 100));
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-3 text-xs">
        <span className="font-medium text-slate-700">{label}</span>
        <span className="shrink-0 font-bold text-slate-900">
          {count}/{base}{" "}
          <span className="font-normal text-slate-500">({pct(count, base)})</span>
        </span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full transition-all ${
            accent ? "bg-[#FF5200]" : "bg-slate-600"
          }`}
          style={{ width: `${widthPct}%` }}
        />
      </div>
    </div>
  );
}

export function PilotInsightsView({
  mcpStatus,
  onDisconnectMcp,
  onResetDemo,
}: PilotInsightsViewProps) {
  const [activeTab, setActiveTab] = useState<"research" | "impact" | "pilot">(
    "research"
  );

  // Slide 04 Aligned Unit Economics Model (defaults: 100 activated students, ₹250 proxy)
  const [activatedStudents, setActivatedStudents] = useState(100);
  const [spendProxy, setSpendProxy] = useState(250);
  const [extraOrders, setExtraOrders] = useState(1.0); // Conservative 0.5 | Base 1.0 | Upside 2.0

  // Separate Net Incremental Contribution cost deductions
  const [contributionPerOrder, setContributionPerOrder] = useState(35);
  const [paymentCostPerOrder, setPaymentCostPerOrder] = useState(6);
  const [refundCostPerOrder, setRefundCostPerOrder] = useState(4);
  const [supportCostPerOrder, setSupportCostPerOrder] = useState(3);
  const [fraudCostPerOrder, setFraudCostPerOrder] = useState(2);
  const [incentiveCostPerOrder, setIncentiveCostPerOrder] = useState(5);

  const conservativeGov = Math.round(activatedStudents * 0.5 * spendProxy);
  const baseGov = Math.round(activatedStudents * 1.0 * spendProxy);
  const upsideGov = Math.round(activatedStudents * 2.0 * spendProxy);

  const incrementalOrders = Math.round(activatedStudents * extraOrders);
  const incrementalGov = incrementalOrders * spendProxy;

  const grossContribution = incrementalOrders * contributionPerOrder;
  const totalDeductions =
    incrementalOrders *
    (paymentCostPerOrder +
      refundCostPerOrder +
      supportCostPerOrder +
      fraudCostPerOrder +
      incentiveCostPerOrder);
  const netContribution = grossContribution - totalDeductions;
  const isPositive = netContribution >= 0;

  // Chart scale for Slide 04 linear scenario SVG chart
  const chartMax = Math.max(upsideGov, incrementalGov, 50000);
  const svgY = (val: number) => 170 - (val / Math.max(1, chartMax)) * 140;

  return (
    <div className="space-y-6">
      {/* Consulting-Style Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#FF5200]">
            Evidence-led business case
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[32px]">
            Research & Pilot Model
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Marwadi University research evidence | Proposed pilot assumptions |
            Illustrative business impact.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#F2E6E0] bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-600">
            <span
              className={`h-2 w-2 rounded-full ${
                mcpStatus.connected ? "bg-emerald-500" : "bg-amber-400"
              }`}
            />
            {mcpStatus.connected
              ? "Live Swiggy catalogue connected"
              : "Swiggy catalogue: Proposed, not connected"}
          </div>
          {mcpStatus.connected && (
            <button
              type="button"
              onClick={onDisconnectMcp}
              className="rounded-full border border-[#F2E6E0] bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
            >
              Disconnect
            </button>
          )}
          <button
            type="button"
            onClick={onResetDemo}
            className="rounded-full border border-[#F2E6E0] bg-white px-3.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-[#FFF7F2]"
          >
            Reset local view
          </button>
        </div>
      </div>

      {/* Clear Three-Part Navigation Tabs */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-[#F2E6E0] bg-[#FFFDFC] p-1.5">
        {(
          [
            ["research", "Part 1 · Research evidence"],
            ["impact", "Part 2 · Business impact"],
            ["pilot", "Part 3 · Proposed pilot"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`flex-1 rounded-xl px-4 py-2.5 text-xs font-bold transition sm:text-sm ${
              activeTab === id
                ? "bg-[#FF5200] text-white shadow-sm"
                : "text-slate-600 hover:bg-[#FFF7F2] hover:text-slate-900"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* ================================================================= */}
      {/* PART 1 — RESEARCH EVIDENCE                                        */}
      {/* ================================================================= */}
      {activeTab === "research" && (
        <div className="space-y-6">
          {/* Mandatory Evidence Disclaimer */}
          <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-950">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <p>
              <strong>Research evidence, not pilot results.</strong> Both
              datasets are independent Marwadi University convenience samples —
              they are <strong>never pooled</strong> and do not represent
              matched parent–student households or executed Family FlexPay pilot
              outcomes.
            </p>
          </div>

          {/* Verified Sample Size Summary */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: "Family FlexPay students",
                value: "n = 32",
                sub: "Dataset A · 16–20 Dec 2026",
              },
              {
                label: "Family FlexPay parents",
                value: "n = 16",
                sub: "Dataset A · separate group",
              },
              {
                label: "Campus food survey",
                value: "n = 35",
                sub: "Dataset B · 39 raw, 4 excluded",
              },
              {
                label: "Valid delivery spend bands",
                value: "n = 31",
                sub: "Dataset B · 4 no order / unsure",
              },
            ].map((stat) => (
              <div key={stat.label} className="flexpay-card p-4">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {stat.label}
                </div>
                <div className="mt-1 text-2xl font-extrabold text-slate-900">
                  {stat.value}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500">
                  {stat.sub}
                </div>
              </div>
            ))}
          </div>

          {/* Section A: Family FlexPay Student Research */}
          <div className="flexpay-card space-y-5 p-6">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#FF5200]">
                Dataset A · Family FlexPay Research (16–20 Dec 2026)
              </div>
              <h2 className="mt-1 text-lg font-extrabold text-slate-900">
                Students report payment shortfalls and want flexible checkout
                with family support
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                English, Gujarati, and Hinglish responses merged using the
                Question Codebook (48 consenting: 32 students, 16 parents).
              </p>
            </div>

            {/* 3 Highlight KPI Callouts */}
            <div className="grid gap-4 md:grid-cols-3">
              <div className="rounded-2xl border border-[#F2D8C9] bg-[#FFF7F2] p-4">
                <div className="text-3xl font-extrabold text-[#FF5200]">
                  87.5%
                </div>
                <div className="mt-1 text-xs font-bold text-slate-900">
                  28/32 payment-method shortfall
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  S06 · prior 3 months, despite having money in another form.
                </p>
              </div>
              <div className="rounded-2xl border border-[#F2D8C9] bg-[#FFF7F2] p-4">
                <div className="text-3xl font-extrabold text-[#FF5200]">
                  87.5%
                </div>
                <div className="mt-1 text-xs font-bold text-slate-900">
                  28/32 needed extra parent food money
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  S08 · co-occurred at respondent level (not necessarily same
                  incident).
                </p>
              </div>
              <div className="rounded-2xl border border-[#F2D8C9] bg-[#FFF7F2] p-4">
                <div className="text-3xl font-extrabold text-[#FF5200]">
                  46.9%
                </div>
                <div className="mt-1 text-xs font-bold text-slate-900">
                  15/32 selected a UPI + cash combination
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  S11 · combined: 10/32 student UPI + cash + 5/32 parent + UPI +
                  cash.
                </p>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-slate-900">
                  Key student findings (n = 32)
                </h3>
                <div className="divide-y divide-[#F2E6E0] rounded-2xl border border-[#F2E6E0] bg-white px-4">
                  {FLEXPAY_STUDENT_HEADLINES.map((row) => (
                    <div
                      key={row.label}
                      className="flex items-start justify-between gap-3 py-3 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-slate-800">
                          {row.label}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {row.note}
                        </div>
                      </div>
                      <span className="shrink-0 font-extrabold text-[#D94700]">
                        {row.count}/{row.base}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-bold text-slate-900">
                  Preferred payment combination (S11, single choice, n = 32)
                </h3>
                <div className="space-y-3 rounded-2xl border border-[#F2E6E0] bg-white p-4">
                  {STUDENT_PAYMENT_PREFS_S11.map((item) => (
                    <HorizontalBarRow
                      key={item.label}
                      label={item.label}
                      count={item.count}
                      base={item.base}
                      maxCount={12}
                      accent={item.accent}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Student Concerns S14 Multi-select */}
            <div className="rounded-2xl border border-[#F2E6E0] bg-[#FFF8F5] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">
                  Student concerns (S14 · multiple selection, n = 32)
                </h3>
                <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-slate-600 ring-1 ring-[#F2E6E0]">
                  Multiple responses allowed — sum exceeds n = 32
                </span>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {STUDENT_CONCERNS_S14.map((item) => (
                  <HorizontalBarRow
                    key={item.label}
                    label={item.label}
                    count={item.count}
                    base={item.base}
                    maxCount={22}
                    accent={item.count >= 15}
                  />
                ))}
              </div>
              <p className="mt-3 text-[11px] text-slate-500">
                Note: 4 respondents selected &quot;No major concerns&quot;
                alongside another specific concern.
              </p>
            </div>
          </div>

          {/* Parent Research (n = 16) */}
          <div className="flexpay-card space-y-5 p-6">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                Parent research (n = 16 · separate convenience sample)
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Parent preferences inform configurable spending controls —
                without imposing one universal contribution limit.
              </p>
            </div>

            <div className="grid gap-5 lg:grid-cols-3">
              <div className="space-y-3 rounded-2xl border border-[#F2E6E0] bg-white p-4">
                <div className="text-xs font-bold uppercase tracking-wider text-[#D94700]">
                  Support & concerns (P04 / P11)
                </div>
                {PARENT_HEADLINES.map((row) => (
                  <HorizontalBarRow
                    key={row.label}
                    label={row.label}
                    count={row.count}
                    base={row.base}
                    accent={row.count >= 11}
                  />
                ))}
              </div>

              <div className="space-y-3 rounded-2xl border border-[#F2E6E0] bg-white p-4">
                <div className="text-xs font-bold uppercase tracking-wider text-[#D94700]">
                  Control preferences (P08, n = 16)
                </div>
                {PARENT_CONTROLS_P08.map((row) => (
                  <HorizontalBarRow
                    key={row.label}
                    label={row.label}
                    count={row.count}
                    base={row.base}
                    maxCount={8}
                    accent={row.count === 6}
                  />
                ))}
              </div>

              <div className="space-y-3 rounded-2xl border border-[#F2E6E0] bg-white p-4">
                <div className="text-xs font-bold uppercase tracking-wider text-[#D94700]">
                  Per-order comfort (P09, n = 16)
                </div>
                {PARENT_COMFORT_P09.map((row) => (
                  <HorizontalBarRow
                    key={row.label}
                    label={row.label}
                    count={row.count}
                    base={row.base}
                    maxCount={8}
                    accent={row.count >= 5}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Section B: Privacy Research (S13 vs P10) */}
          <div className="flexpay-card space-y-5 p-6">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  Privacy research directly informs granular access controls
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Both students (11/32) and parents (5/16) most frequently
                  preferred <strong>order amounts without item details</strong>.
                  Only 1/16 parents requested complete transaction details.
                </p>
              </div>
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
              <div className="space-y-3 rounded-2xl border border-[#F2E6E0] bg-white p-4">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Student sharing preference (S13, n = 32)
                </div>
                {PRIVACY_STUDENT_S13.map((row) => (
                  <HorizontalBarRow
                    key={row.label}
                    label={row.label}
                    count={row.count}
                    base={row.base}
                    maxCount={12}
                    accent={row.count === 11}
                  />
                ))}
              </div>
              <div className="space-y-3 rounded-2xl border border-[#F2E6E0] bg-white p-4">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Parent visibility preference (P10, n = 16)
                </div>
                {PRIVACY_PARENT_P10.map((row) => (
                  <HorizontalBarRow
                    key={row.label}
                    label={row.label}
                    count={row.count}
                    base={row.base}
                    maxCount={6}
                    accent={row.count === 5}
                  />
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 text-xs leading-relaxed text-emerald-950">
              <strong>Design implications implemented:</strong> (1) Granular
              per-field toggles instead of all-or-nothing sharing, (2) clear
              financial summaries & remaining allowance, (3) restaurant/item
              details restricted by default, (4) explicit hidden indicators for
              parents, and (5) strict redaction across approval cards,
              notifications, ledgers, and receipts.
            </div>
          </div>

          {/* Dataset B: Marwadi Student Food Behaviour & Campus Context */}
          <div className="flexpay-card space-y-5 p-6">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Dataset B · Separate Campus Survey (9–16 Dec 2026)
              </div>
              <h2 className="mt-1 text-lg font-extrabold text-slate-900">
                Marwadi Student Food Behaviour & Campus Context
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                35 eligible consenting students (39 raw; 3 declined consent & 1
                non-enrolled excluded). Accommodation: 32 Marwadi University
                hostels, 2 private PG/hostels, 1 rented/shared flat.
              </p>
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
              <div className="space-y-3 rounded-2xl border border-[#F2E6E0] bg-white p-4">
                <div className="text-xs font-bold uppercase tracking-wider text-[#D94700]">
                  Key findings (n = 35)
                </div>
                {CAMPUS_KEY_FINDINGS.map((row) => (
                  <HorizontalBarRow
                    key={row.label}
                    label={row.label}
                    count={row.count}
                    base={row.base}
                    accent={row.count >= 24}
                  />
                ))}
              </div>

              <div className="space-y-5">
                <div className="space-y-2.5 rounded-2xl border border-[#F2E6E0] bg-white p-4">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Main reported food problems (Q20 · multi-select, n = 35)
                  </div>
                  {CAMPUS_MAIN_PROBLEMS_Q20.map((row) => (
                    <HorizontalBarRow
                      key={row.label}
                      label={row.label}
                      count={row.count}
                      base={row.base}
                      maxCount={20}
                      accent={row.count >= 12}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
              <div className="space-y-2.5 rounded-2xl border border-[#F2E6E0] bg-white p-4">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Most desired improvement (Q23 · single choice, n = 35)
                </div>
                {CAMPUS_TOP_IMPROVEMENTS_Q23.map((row) => (
                  <HorizontalBarRow
                    key={row.label}
                    label={row.label}
                    count={row.count}
                    base={row.base}
                    maxCount={15}
                    accent={row.count === 13}
                  />
                ))}
              </div>

              <div className="space-y-2.5 rounded-2xl border border-[#F2E6E0] bg-white p-4">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Past-30-day delivery frequency (Q15 · n = 35)
                </div>
                {CAMPUS_DELIVERY_FREQ_Q15.map((row) => (
                  <HorizontalBarRow
                    key={row.label}
                    label={row.label}
                    count={row.count}
                    base={row.base}
                    maxCount={12}
                    accent={row.count === 11}
                  />
                ))}
              </div>
            </div>

            {/* Spend Band Research (n = 31) */}
            <div className="rounded-2xl border border-[#F2D8C9] bg-[#FFF7F2] p-5">
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Usual delivery order spend band (Q17 · n = 31 valid)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    4 respondents selected &quot;no delivery order / not
                    sure&quot; and are excluded from this spend distribution.
                  </p>
                </div>
                <span className="inline-flex w-fit items-center rounded-full bg-[#FF5200] px-3 py-1 text-xs font-bold text-white">
                  ₹250 — Illustrative order-spend proxy
                </span>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {CAMPUS_SPEND_BANDS_Q17.map((row) => (
                  <HorizontalBarRow
                    key={row.label}
                    label={row.label}
                    count={row.count}
                    base={row.base}
                    maxCount={12}
                    accent={row.midpointBand}
                  />
                ))}
              </div>
              <p className="mt-3 text-[11px] text-slate-600">
                ₹250 is the midpoint of the modal ₹200–₹299 band —{" "}
                <strong>not</strong> observed average order value or Swiggy AOV.
              </p>
            </div>

            {/* Secondary Context & Product Boundary */}
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="rounded-2xl border border-[#F2E6E0] bg-white p-4 text-xs leading-relaxed text-slate-600">
                <div className="mb-1.5 font-bold text-slate-900">
                  Secondary campus context
                </div>
                <ul className="space-y-1">
                  <li>
                    • <strong>16/27</strong> who tried delivery found receiving
                    it very or somewhat difficult.
                  </li>
                  <li>
                    • <strong>21/30</strong> applicable responses reported
                    handover at the main university or hostel gate.
                  </li>
                  <li>
                    • <strong>21/35</strong> cited taste / food quality for
                    skipping available mess meals.
                  </li>
                  <li>
                    • <strong>19/35</strong> cited limited variety or repetitive
                    menus.
                  </li>
                </ul>
              </div>
              <div className="flex items-start gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-700">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                <p>
                  <strong>Important product boundary:</strong> These broader
                  campus problems provide student-behaviour context.{" "}
                  <strong>Family FlexPay does not solve</strong> mess quality,
                  meal timing, hostel delivery restrictions, or campus-gate
                  collection problems.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* PART 2 — BUSINESS IMPACT (SLIDE 04 ALIGNMENT)                     */}
      {/* ================================================================= */}
      {activeTab === "impact" && (
        <div className="space-y-6">
          <div className="flexpay-card p-6">
            <div className="flex items-center gap-2">
              <Calculator className="h-5 w-5 text-[#FF5200]" />
              <h2 className="text-lg font-extrabold text-slate-900">
                Monthly incremental order-value proxy simulator (Slide 04)
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Formula:{" "}
              <strong>
                Activated students × additional completed orders/student/month ×
                order-spend proxy
              </strong>
              . Values represent incremental order value/GOV —{" "}
              <strong>not</strong> Swiggy revenue or profit.
            </p>

            {/* Scenario Cards + SVG Chart */}
            <div className="mt-5 grid gap-6 lg:grid-cols-12">
              {/* Slide 04 Linear Sensitivity SVG Chart */}
              <div className="rounded-2xl border border-[#F2E6E0] bg-[#FFFDFC] p-4 lg:col-span-7">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Incremental order-value proxy · {activatedStudents} activated
                  students
                </div>
                <svg
                  viewBox="0 0 460 210"
                  className="mt-3 h-auto w-full"
                  role="img"
                  aria-label="Incremental order-value scenario chart"
                >
                  {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                    const y = 170 - t * 140;
                    const val = Math.round(chartMax * t);
                    return (
                      <g key={t}>
                        <line
                          x1="56"
                          y1={y}
                          x2="432"
                          y2={y}
                          stroke="#F2E6E0"
                          strokeWidth="1"
                        />
                        <text
                          x="48"
                          y={y + 4}
                          textAnchor="end"
                          fontSize="10"
                          fill="#94a3b8"
                        >
                          ₹{val >= 1000 ? `${(val / 1000).toFixed(1)}k` : val}
                        </text>
                      </g>
                    );
                  })}

                  {/* Line connecting Conservative -> Base -> Upside */}
                  <polyline
                    fill="none"
                    stroke="#FF5200"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={`140,${svgY(conservativeGov)} 240,${svgY(baseGov)} 410,${svgY(upsideGov)}`}
                  />

                  {/* Points */}
                  {[
                    { x: 140, val: conservativeGov, label: "Conservative (0.5)" },
                    { x: 240, val: baseGov, label: "Base (1.0)" },
                    { x: 410, val: upsideGov, label: "Upside (2.0)" },
                  ].map((pt) => (
                    <g key={pt.label}>
                      <circle
                        cx={pt.x}
                        cy={svgY(pt.val)}
                        r="6"
                        fill="#FF5200"
                        stroke="#fff"
                        strokeWidth="2"
                      />
                      <text
                        x={pt.x}
                        y={svgY(pt.val) - 12}
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="700"
                        fill="#0f172a"
                      >
                        {formatINR(pt.val)}
                      </text>
                      <text
                        x={pt.x}
                        y="194"
                        textAnchor="middle"
                        fontSize="10"
                        fill="#64748b"
                      >
                        {pt.label}
                      </text>
                    </g>
                  ))}
                </svg>

                {/* Scenario Quick Buttons */}
                <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
                  {[
                    { label: "Conservative", mult: 0.5, val: conservativeGov },
                    { label: "Base", mult: 1.0, val: baseGov },
                    { label: "Upside", mult: 2.0, val: upsideGov },
                  ].map((s) => (
                    <button
                      key={s.label}
                      type="button"
                      onClick={() => setExtraOrders(s.mult)}
                      className={`rounded-xl border px-3 py-2 transition ${
                        extraOrders === s.mult
                          ? "border-[#FF5200] bg-[#FFF2EA] text-[#D94700]"
                          : "border-[#F2E6E0] bg-white text-slate-700 hover:bg-[#FFF8F5]"
                      }`}
                    >
                      <div className="text-[10px] font-bold uppercase tracking-wider">
                        {s.label} ({s.mult})
                      </div>
                      <div className="mt-0.5 font-extrabold">
                        {formatINR(s.val)}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Editable Model Inputs */}
              <div className="space-y-4 lg:col-span-5">
                <div className="rounded-2xl border border-[#F2E6E0] bg-[#FFF7F2] p-4 space-y-3">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#D94700]">
                    Editable cohort inputs
                  </div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Activated students (assumed pilot cohort)
                    <input
                      type="number"
                      min={10}
                      step={10}
                      value={activatedStudents === 0 ? "" : activatedStudents}
                      onChange={(e) => {
                        const v = e.target.value.replace(/^0+/, "");
                        setActivatedStudents(v === "" ? 0 : Number(v));
                      }}
                      className="mt-1 w-full rounded-xl border border-[#F2D8C9] bg-white px-3 py-2 text-sm font-bold text-slate-900"
                    />
                  </label>
                  <label className="block text-xs font-semibold text-slate-700">
                    Illustrative order-spend proxy (₹ — not Swiggy AOV)
                    <input
                      type="number"
                      min={50}
                      step={25}
                      value={spendProxy === 0 ? "" : spendProxy}
                      onChange={(e) => {
                        const v = e.target.value.replace(/^0+/, "");
                        setSpendProxy(v === "" ? 0 : Number(v));
                      }}
                      className="mt-1 w-full rounded-xl border border-[#F2D8C9] bg-white px-3 py-2 text-sm font-bold text-slate-900"
                    />
                  </label>
                  <label className="block text-xs font-semibold text-slate-700">
                    Additional completed orders / student / month
                    <input
                      type="number"
                      min={0}
                      max={10}
                      step={0.1}
                      value={extraOrders}
                      onChange={(e) =>
                        setExtraOrders(Math.max(0, Number(e.target.value)))
                      }
                      className="mt-1 w-full rounded-xl border border-[#F2D8C9] bg-white px-3 py-2 text-sm font-bold text-slate-900"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-[#F2E6E0] bg-white p-4">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Net-new orders
                    </div>
                    <div className="mt-1 text-2xl font-extrabold text-slate-900">
                      {incrementalOrders.toLocaleString("en-IN")}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-[#F2E6E0] bg-white p-4">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Order-value proxy
                    </div>
                    <div className="mt-1 text-2xl font-extrabold text-[#FF5200]">
                      {formatINR(incrementalGov)}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Separate Net Incremental Contribution Calculation */}
            <div className="mt-6 rounded-2xl border border-[#F2E6E0] bg-[#FFFDFC] p-5">
              <div className="text-sm font-extrabold text-slate-900">
                Separate incremental contribution calculation (not GOV)
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                Contribution from net-new orders − payment costs − refund costs
                − support costs − fraud costs − incentive costs.
              </p>

              <div className="mt-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {[
                  {
                    label: "Contribution (₹/ord)",
                    val: contributionPerOrder,
                    set: setContributionPerOrder,
                  },
                  {
                    label: "Payment cost (₹)",
                    val: paymentCostPerOrder,
                    set: setPaymentCostPerOrder,
                  },
                  {
                    label: "Refund cost (₹)",
                    val: refundCostPerOrder,
                    set: setRefundCostPerOrder,
                  },
                  {
                    label: "Support cost (₹)",
                    val: supportCostPerOrder,
                    set: setSupportCostPerOrder,
                  },
                  {
                    label: "Fraud cost (₹)",
                    val: fraudCostPerOrder,
                    set: setFraudCostPerOrder,
                  },
                  {
                    label: "Incentive cost (₹)",
                    val: incentiveCostPerOrder,
                    set: setIncentiveCostPerOrder,
                  },
                ].map((f) => (
                  <label
                    key={f.label}
                    className="text-[11px] font-semibold text-slate-600"
                  >
                    {f.label}
                    <input
                      type="number"
                      min={0}
                      value={f.val}
                      onChange={(e) =>
                        f.set(Math.max(0, Number(e.target.value)))
                      }
                      className="mt-1 w-full rounded-xl border border-[#F2D8C9] bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900"
                    />
                  </label>
                ))}
              </div>

              <div
                className={`mt-4 flex flex-col justify-between gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center ${
                  isPositive
                    ? "border-emerald-200 bg-emerald-50"
                    : "border-red-200 bg-red-50"
                }`}
              >
                <div>
                  <div
                    className={`text-[10px] font-bold uppercase tracking-wider ${
                      isPositive ? "text-emerald-700" : "text-red-700"
                    }`}
                  >
                    Net incremental contribution / month
                  </div>
                  <div
                    className={`mt-0.5 text-2xl font-extrabold ${
                      isPositive ? "text-emerald-950" : "text-red-900"
                    }`}
                  >
                    {netContribution < 0 ? "−" : ""}
                    {formatINR(Math.abs(netContribution))}
                  </div>
                  <div
                    className={`text-[11px] ${
                      isPositive ? "text-emerald-800" : "text-red-800"
                    }`}
                  >
                    Gross {formatINR(grossContribution)} − total deductions{" "}
                    {formatINR(totalDeductions)}
                  </div>
                </div>
                {isPositive ? (
                  <TrendingUp className="h-8 w-8 shrink-0 text-emerald-600" />
                ) : (
                  <TrendingDown className="h-8 w-8 shrink-0 text-red-600" />
                )}
              </div>
            </div>

            {/* Mandatory Assumptions Disclosure */}
            <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-950">
              <div className="font-bold">Mandatory assumptions disclosure</div>
              <ul className="mt-1 space-y-0.5 text-[11px]">
                <li>• Additional orders per student are unvalidated assumptions.</li>
                <li>• ₹250 is the ₹200–₹299 spend-band midpoint — not observed Swiggy AOV.</li>
                <li>• Order-value proxy/GOV figures are not Swiggy revenue or profit.</li>
                <li>• Count each recovered order once, regardless of payment route.</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* PART 3 — PROPOSED 8-WEEK CAMPUS PILOT (SLIDE 05 ALIGNMENT)        */}
      {/* ================================================================= */}
      {activeTab === "pilot" && (
        <div className="space-y-6">
          {/* 4-Stage 8-Week Roadmap */}
          <div className="flexpay-card p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  Proposed campus pilot roadmap (~8 weeks total)
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Validate UPI + cash and parent-supported flows separately;
                  scale only after reliability, incrementality, and trust are
                  proven.
                </p>
              </div>
              <span className="rounded-full bg-[#FFEDE3] px-3 py-1 text-[11px] font-bold text-[#D94700]">
                Up to 100 opt-in students
              </span>
            </div>

            <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {PILOT_STAGES.map((stage) => (
                <div
                  key={stage.num}
                  className="flex flex-col rounded-2xl border border-[#F2E6E0] bg-[#FFF8F5] p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#FF5200] text-xs font-extrabold text-white">
                      {stage.num}
                    </span>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-slate-600 ring-1 ring-[#F2E6E0]">
                      {stage.duration}
                    </span>
                  </div>
                  <h3 className="mt-3 text-sm font-extrabold text-slate-900">
                    {stage.title}
                  </h3>
                  <ul className="mt-2 space-y-1.5 text-[11px] leading-snug text-slate-600">
                    {stage.items.map((it) => (
                      <li key={it} className="flex items-start gap-1.5">
                        <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-[#FF5200]" />
                        <span>{it}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          {/* Pilot Budget Card */}
          <div className="flexpay-card p-6">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#FF5200]">
                  Pilot budget · Internal planning estimate
                </div>
                <div className="mt-1 flex flex-wrap items-baseline gap-3">
                  <span className="text-3xl font-extrabold text-slate-900">
                    ₹7.3 lakh midpoint
                  </span>
                  <span className="rounded-full bg-[#FFF2EA] px-3 py-1 text-xs font-bold text-[#D94700]">
                    ₹5.7–8.9 lakh estimated range
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  ~8-week programme · up to 100 students ·{" "}
                  <strong>15% contingency included</strong>.
                </p>
              </div>
              <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] font-semibold text-amber-900">
                Internal planning estimate — not an official Swiggy quote.
              </span>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {PILOT_BUDGET_ITEMS.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between rounded-xl border border-[#F2E6E0] bg-[#FFFDFC] px-4 py-3 text-xs"
                >
                  <span className="font-medium text-slate-700">
                    {item.label}
                  </span>
                  <span className="font-extrabold text-slate-900">
                    {item.range}
                  </span>
                </div>
              ))}
            </div>

            <p className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-[11px] text-slate-600">
              <strong>Exclusions:</strong> Production certification, major
              platform changes, national rollout, and unquoted payment-partner
              integration charges.
            </p>
          </div>

          {/* Proposed Scale Scorecard */}
          <div className="flexpay-card p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="h-5 w-5 text-emerald-600" />
                <h2 className="text-base font-extrabold text-slate-900">
                  Proposed pilot scorecard (future measurement metrics)
                </h2>
              </div>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                Not existing results
              </span>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {PILOT_SCORECARD.map((metric) => (
                <div
                  key={metric}
                  className="rounded-xl border border-[#F2E6E0] bg-[#FFF8F5] px-4 py-3"
                >
                  <div className="text-xs font-bold text-slate-900">
                    {metric}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">
                    To be measured during the 4-week pilot
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
