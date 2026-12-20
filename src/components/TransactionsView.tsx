"use client";

import { useMemo, useState } from "react";
import { Download, RotateCcw, Search, X } from "lucide-react";
import {
  formatINR,
  formatSignedINR,
  getParentVisibleDetail,
  getStudentVisibleDetail,
} from "@/lib/demo-data";
import type { AppState, TransactionRecord, UserRole } from "@/types/flexpay";

interface TransactionsViewProps {
  role: UserRole;
  state: AppState;
  onSimulateRefund: (tx: TransactionRecord) => void;
}

const STATUS_STYLES: Record<TransactionRecord["status"], string> = {
  Completed: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  Added: "bg-sky-50 text-sky-700 ring-sky-200",
  Pending: "bg-amber-50 text-amber-700 ring-amber-200",
  Refunded: "bg-slate-100 text-slate-600 ring-slate-200",
  Declined: "bg-red-50 text-red-700 ring-red-200",
};

type FilterTab =
  | "all"
  | "orders"
  | "parent_paid"
  | "contributions"
  | "declined"
  | "refunded";

export function TransactionsView({
  role,
  state,
  onSimulateRefund,
}: TransactionsViewProps) {
  const { transactions, privacy } = state;
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterTab>("all");
  const [selectedTx, setSelectedTx] = useState<TransactionRecord | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      // Never leak zero-family solo student orders (UPI / COD / UPI+Cash) into Parent ledger
      if (role === "parent" && tx.familyAmount === 0 && tx.txType === "food_order") {
        return false;
      }
      if (filter === "orders" && tx.txType !== "food_order") return false;
      if (filter === "parent_paid" && tx.txType !== "parent_paid_order")
        return false;
      if (
        filter === "contributions" &&
        tx.txType !== "parent_contribution" &&
        tx.txType !== "request_approved"
      )
        return false;
      if (
        filter === "declined" &&
        tx.txType !== "request_declined" &&
        tx.status !== "Declined"
      )
        return false;
      if (filter === "refunded" && tx.status !== "Refunded") return false;
      if (!q) return true;
      const details =
        role === "student"
          ? getStudentVisibleDetail(tx)
          : getParentVisibleDetail(tx, privacy);
      return (
        tx.txCode.toLowerCase().includes(q) ||
        tx.title.toLowerCase().includes(q) ||
        details.toLowerCase().includes(q)
      );
    });
  }, [transactions, search, filter, role, privacy]);

  const handleExportCsv = () => {
    const headers = [
      "Code",
      "Date",
      "Type",
      "Details",
      "Family Amount (INR)",
      "Student UPI (INR)",
      "Student Cash (INR)",
      "Status",
    ];
    const rows = filtered.map((tx) => [
      tx.txCode,
      tx.displayDate,
      tx.title,
      role === "student"
        ? getStudentVisibleDetail(tx)
        : getParentVisibleDetail(tx, privacy),
      tx.familyAmount,
      tx.studentUpiAmount,
      tx.studentCashAmount,
      tx.status,
    ]);
    const csv = [headers, ...rows]
      .map((line) =>
        line.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(",")
      )
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `family-flexpay-transactions-${role}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold text-[#FF5200]">
            {role === "student" ? "Student ledger" : "Parent ledger"}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[30px]">
            {role === "student"
              ? "Your complete activity"
              : "Family contribution activity"}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {role === "student"
              ? "Every family contribution, multi-source split order, and simulated refund."
              : "Financial totals are always visible. Optional order details honor student-controlled privacy settings."}
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full border border-[#F2D8C9] bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-[#FFF7F2] hover:text-[#FF5200]"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </button>
      </div>

      {/* Live Search & Filter Pills */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ["all", "All"],
              ["orders", "Orders"],
              ["parent_paid", "Parent-paid"],
              ["contributions", "Contributions"],
              ["declined", "Declined"],
              ["refunded", "Refunded"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                filter === key
                  ? "bg-[#FF5200] text-white shadow-xs"
                  : "border border-[#F2E6E0] bg-white text-slate-600 hover:bg-[#FFF7F2]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ID, dish, or status..."
            className="w-full rounded-full border border-[#F2E6E0] bg-white py-2 pl-9 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#FF5200] focus:outline-none"
          />
        </div>
      </div>

      {/* Desktop & Tablet Table */}
      <div className="flexpay-card hidden overflow-hidden md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#F2E6E0] bg-[#FFF7F2] text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Transaction</th>
                <th className="px-4 py-3.5">Date</th>
                <th className="px-4 py-3.5">
                  {role === "student"
                    ? "Details visible to student"
                    : "Details visible to parent"}
                </th>
                <th className="px-4 py-3.5 text-right">Family amount</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2E6E0]">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-10 text-center text-xs text-slate-400"
                  >
                    No transactions match your filter.
                  </td>
                </tr>
              ) : (
                filtered.map((tx) => {
                  const details =
                    role === "student"
                      ? getStudentVisibleDetail(tx)
                      : getParentVisibleDetail(tx, privacy);
                  return (
                    <tr
                      key={tx.id}
                      onClick={() => setSelectedTx(tx)}
                      className="cursor-pointer transition hover:bg-[#FFF7F2]/60"
                    >
                      <td className="px-5 py-4">
                        <div className="font-mono text-xs font-bold text-slate-900">
                          {tx.txCode}
                        </div>
                        <div className="text-xs text-slate-500">{tx.title}</div>
                      </td>
                      <td className="px-4 py-4 text-xs text-slate-500">
                        {tx.displayDate}
                      </td>
                      <td className="px-4 py-4">
                        <div className="text-xs font-medium text-slate-700">
                          {details}
                        </div>
                        {role === "student" &&
                          (tx.studentUpiAmount > 0 ||
                            tx.studentCashAmount > 0) && (
                            <div className="mt-1 flex flex-wrap gap-1.5">
                              {tx.familyAmount > 0 && (
                                <span className="rounded-full bg-[#FFF2EA] px-2 py-0.5 text-[10px] font-semibold text-[#D94700]">
                                  Parent {formatINR(tx.familyAmount)}
                                </span>
                              )}
                              {tx.studentUpiAmount > 0 && (
                                <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                                  UPI {formatINR(tx.studentUpiAmount)}
                                </span>
                              )}
                              {tx.studentCashAmount > 0 && (
                                <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                                  Cash {formatINR(tx.studentCashAmount)}
                                </span>
                              )}
                            </div>
                          )}
                      </td>
                      <td
                        className={`px-4 py-4 text-right font-bold ${
                          tx.status === "Declined" || tx.direction === "neutral"
                            ? "text-slate-400"
                            : tx.direction === "credit"
                              ? "text-emerald-700"
                              : "text-slate-900"
                        }`}
                      >
                        {tx.familyAmount === 0 && tx.orderTotal ? (
                          <div>
                            <div>{formatINR(tx.orderTotal)}</div>
                            <div className="text-[10px] font-medium text-slate-400">
                              Paid by you
                            </div>
                          </div>
                        ) : (
                          formatSignedINR(
                            tx.familyAmount,
                            tx.direction,
                            tx.status
                          )
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${STATUS_STYLES[tx.status]}`}
                        >
                          {tx.status}
                        </span>
                      </td>
                      <td
                        className="px-5 py-4 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {tx.refundable && tx.status === "Completed" ? (
                          <button
                            type="button"
                            onClick={() => onSimulateRefund(tx)}
                            className="inline-flex items-center gap-1 rounded-full border border-[#F2D8C9] bg-[#FFF7F2] px-3 py-1 text-[11px] font-semibold text-[#D94700] transition hover:bg-[#FFEDE3]"
                          >
                            <RotateCcw className="h-3 w-3" />
                            Simulate refund
                          </button>
                        ) : (
                          <span className="text-xs text-slate-300">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Card List (Android & iOS) */}
      <div className="space-y-3 md:hidden">
        {filtered.length === 0 ? (
          <div className="flexpay-card p-6 text-center text-xs text-slate-400">
            No transactions match your filter.
          </div>
        ) : (
          filtered.map((tx) => {
            const details =
              role === "student"
                ? getStudentVisibleDetail(tx)
                : getParentVisibleDetail(tx, privacy);
            return (
              <div
                key={tx.id}
                onClick={() => setSelectedTx(tx)}
                className="flexpay-card cursor-pointer p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-mono text-xs font-bold text-slate-900">
                      {tx.txCode}
                    </div>
                    <div className="text-xs text-slate-500">
                      {tx.displayDate}
                    </div>
                  </div>
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${STATUS_STYLES[tx.status]}`}
                  >
                    {tx.status}
                  </span>
                </div>
                <p className="mt-2.5 text-xs font-medium text-slate-700">
                  {details}
                </p>
                <div className="mt-3 flex items-center justify-between border-t border-[#F2E6E0] pt-3">
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Family amount
                    </div>
                    <div
                      className={`text-base font-extrabold ${
                        tx.status === "Declined" || tx.direction === "neutral"
                          ? "text-slate-400"
                          : tx.direction === "credit"
                            ? "text-emerald-700"
                            : "text-slate-900"
                      }`}
                    >
                      {tx.familyAmount === 0 && tx.orderTotal ? (
                        <div>
                          <div>{formatINR(tx.orderTotal)}</div>
                          <div className="text-[10px] font-medium text-slate-400">
                            Paid by you
                          </div>
                        </div>
                      ) : (
                        formatSignedINR(
                          tx.familyAmount,
                          tx.direction,
                          tx.status
                        )
                      )}
                    </div>
                  </div>
                  {tx.refundable && tx.status === "Completed" && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSimulateRefund(tx);
                      }}
                      className="inline-flex items-center gap-1 rounded-full border border-[#F2D8C9] bg-[#FFF7F2] px-3 py-1.5 text-xs font-semibold text-[#D94700]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Simulate refund
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Transaction Receipt Modal */}
      {selectedTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px]"
            onClick={() => setSelectedTx(null)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Transaction receipt breakdown"
            className="relative z-10 w-full max-w-md rounded-3xl border border-[#F2E6E0] bg-[#FFFDFC] p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between">
              <div>
                <div className="font-mono text-xs font-bold text-[#FF5200]">
                  {selectedTx.txCode}
                </div>
                <h3 className="mt-0.5 text-lg font-extrabold text-slate-900">
                  {selectedTx.title}
                </h3>
                <p className="text-xs text-slate-500">{selectedTx.displayDate}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTx(null)}
                aria-label="Close receipt"
                className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-[#FFF2EA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 rounded-2xl border border-[#F2E6E0] bg-[#FFF7F2] p-4 text-xs">
              <div className="font-semibold text-slate-700">
                {role === "student"
                  ? getStudentVisibleDetail(selectedTx)
                  : getParentVisibleDetail(selectedTx, privacy)}
              </div>
              <div className="mt-3 space-y-2 border-t border-[#F2D8C9] pt-3">
                <div className="flex justify-between">
                  <span className="text-slate-500">Family amount</span>
                  <span
                    className={`font-bold ${
                      selectedTx.status === "Declined" ||
                      selectedTx.direction === "neutral"
                        ? "text-slate-400"
                        : selectedTx.direction === "credit"
                          ? "text-emerald-700"
                          : "text-slate-900"
                    }`}
                  >
                    {formatSignedINR(
                      selectedTx.familyAmount,
                      selectedTx.direction,
                      selectedTx.status
                    )}
                    {selectedTx.status === "Declined" && " (no funds added)"}
                  </span>
                </div>
                {role === "parent" &&
                  selectedTx.orderTotal !== null &&
                  privacy.parentAcknowledged &&
                  privacy.shareOrderTotal && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">Total order value</span>
                      <span className="font-bold text-slate-900">
                        {formatINR(selectedTx.orderTotal)}
                      </span>
                    </div>
                  )}
                {role === "student" && selectedTx.studentUpiAmount > 0 && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Student UPI</span>
                    <span className="font-bold text-indigo-700">
                      {formatINR(selectedTx.studentUpiAmount)}
                    </span>
                  </div>
                )}
                {role === "student" && selectedTx.studentCashAmount > 0 && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Cash at delivery</span>
                    <span className="font-bold text-amber-800">
                      {formatINR(selectedTx.studentCashAmount)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-t border-[#F2D8C9] pt-2">
                  <span className="font-semibold text-slate-600">Status</span>
                  <span
                    className={`font-bold ${
                      selectedTx.status === "Declined"
                        ? "text-red-700"
                        : selectedTx.status === "Refunded"
                          ? "text-slate-600"
                          : selectedTx.status === "Pending"
                            ? "text-amber-700"
                            : selectedTx.status === "Added"
                              ? "text-sky-700"
                              : "text-emerald-700"
                    }`}
                  >
                    {selectedTx.status}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 flex gap-2">
              {selectedTx.refundable && selectedTx.status === "Completed" && (
                <button
                  type="button"
                  onClick={() => {
                    onSimulateRefund(selectedTx);
                    setSelectedTx(null);
                  }}
                  className="flex-1 rounded-full border border-[#F2D8C9] bg-[#FFF7F2] px-4 py-2.5 text-xs font-bold text-[#D94700] hover:bg-[#FFEDE3]"
                >
                  Simulate refund
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedTx(null)}
                className="flex-1 rounded-full bg-[#FF5200] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#E64A00]"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
