"use client";

import { AlertTriangle, CheckCircle2, Eye, Lock } from "lucide-react";
import { formatINR } from "@/lib/demo-data";
import type { AppState, PrivacySettings, UserRole } from "@/types/flexpay";

interface PrivacyAccessViewProps {
  role: UserRole;
  state: AppState;
  onUpdatePrivacy: (patch: Partial<PrivacySettings>) => void;
  onAcknowledgePrivacy: () => void;
}

const TOGGLES: {
  key: keyof Pick<
    PrivacySettings,
    | "shareRestaurantName"
    | "shareFoodItems"
    | "shareFoodCategory"
    | "shareOrderTotal"
  >;
  title: string;
  desc: string;
}[] = [
  {
    key: "shareRestaurantName",
    title: "Restaurant name",
    desc: "Allow the parent to see where a family-funded order was placed.",
  },
  {
    key: "shareFoodItems",
    title: "Food item details",
    desc: "Allow the parent to see the specific items in the order.",
  },
  {
    key: "shareFoodCategory",
    title: "Food category",
    desc: "Allow the parent to see categories such as vegetarian or non-vegetarian.",
  },
  {
    key: "shareOrderTotal",
    title: "Total order value",
    desc: "Allow the parent to see the full order amount and the student's contribution.",
  },
];

export function PrivacyAccessView({
  role,
  state,
  onUpdatePrivacy,
  onAcknowledgePrivacy,
}: PrivacyAccessViewProps) {
  const { privacy } = state;
  const isStudent = role === "student";
  const showOptional = privacy.parentAcknowledged;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold text-[#FF5200]">
          Consent & transparency
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[30px]">
          Privacy & access
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Student-controlled sharing preferences keep parental support
          respectful — no item-level monitoring by default.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Controls Column */}
        <div className="flexpay-card space-y-5 p-6 lg:col-span-7">
          <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            <div>
              <div className="text-sm font-bold text-emerald-950">
                Financial transparency stays on
              </div>
              <p className="mt-0.5 text-xs leading-relaxed text-emerald-800">
                Parents can always see their own contributions, family-funded
                amount, payment status, date and remaining family balance.
              </p>
            </div>
          </div>

          {!isStudent && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-[#F2E6E0] bg-[#FFF7F2] px-4 py-3 text-xs text-slate-600">
              <span className="flex items-center gap-2">
                <Lock className="h-4 w-4 text-[#FF5200]" />
                Optional visibility permissions are controlled by the student.
                The parent view is read-only.
              </span>
              {!privacy.parentAcknowledged && (
                <button
                  type="button"
                  onClick={onAcknowledgePrivacy}
                  className="shrink-0 rounded-full bg-[#FF5200] px-3 py-1.5 text-[11px] font-semibold text-white"
                >
                  Acknowledge
                </button>
              )}
            </div>
          )}

          {isStudent && (
            <div>
              <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Research-guided quick presets (S13 n=32 · P10 n=16)
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onUpdatePrivacy({
                      shareRestaurantName: false,
                      shareFoodItems: false,
                      shareFoodCategory: false,
                      shareOrderTotal: false,
                    })
                  }
                  className="rounded-full border border-[#F2D8C9] bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:border-[#FF5200] hover:text-[#FF5200]"
                >
                  Budget only (Private)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdatePrivacy({
                      shareRestaurantName: false,
                      shareFoodItems: false,
                      shareFoodCategory: false,
                      shareOrderTotal: true,
                    })
                  }
                  className="rounded-full border border-[#FF5200]/40 bg-[#FFF2EA] px-3 py-1.5 text-[11px] font-bold text-[#D94700] hover:bg-[#FFEDE3]"
                >
                  Amounts, no items (11/32 · 5/16)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdatePrivacy({
                      shareRestaurantName: true,
                      shareFoodItems: true,
                      shareFoodCategory: true,
                      shareOrderTotal: true,
                    })
                  }
                  className="rounded-full border border-[#F2D8C9] bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:border-[#FF5200] hover:text-[#FF5200]"
                >
                  Full order details (8/32 · 1/16)
                </button>
              </div>
            </div>
          )}

          <div className="divide-y divide-[#F2E6E0]">
            {TOGGLES.map((item) => {
              const enabled = privacy[item.key];
              return (
                <div
                  key={item.key}
                  className="flex items-center justify-between gap-4 py-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        {item.title}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          enabled
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {enabled ? "Shared" : "Private"}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">{item.desc}</p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    aria-label={item.title}
                    disabled={!isStudent}
                    onClick={() => onUpdatePrivacy({ [item.key]: !enabled })}
                    className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                      enabled ? "bg-[#FF5200]" : "bg-slate-200"
                    } ${!isStudent ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
                  >
                    <span
                      className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                        enabled ? "left-6" : "left-1"
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </div>

          <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <p>
              These are prototype controls. Production requires recorded
              consent, server-side access enforcement (Supabase RLS) and
              disclosure of information visible through external bank/UPI
              records.
            </p>
          </div>
        </div>

        {/* Live Parent Preview Card */}
        <div className="flexpay-card flex flex-col justify-between p-6 lg:col-span-5">
          <div>
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Eye className="h-4 w-4 text-[#FF5200]" />
              Parent-view preview
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Live preview of how your parent sees a sample family-funded order.
            </p>

            <div className="mt-5 rounded-2xl border border-[#F2D8C9] bg-[#FFF7F2] p-5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#D94700]">
                  Family-funded transaction
                </span>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                  Completed
                </span>
              </div>
              <div className="mt-3 text-3xl font-extrabold text-slate-900">
                {formatINR(250)}
              </div>
              <div className="text-xs text-slate-500">
                Family contribution used · Today, 12:42 PM
              </div>

              <div className="mt-4 space-y-2 border-t border-[#F2D8C9] pt-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Restaurant</span>
                  <span className="font-semibold text-slate-900">
                    {showOptional && privacy.shareRestaurantName
                      ? "Campus Bowl Co."
                      : "Hidden"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Items ordered</span>
                  <span className="font-semibold text-slate-900">
                    {showOptional && privacy.shareFoodItems
                      ? "Paneer Tikka Rice Bowl"
                      : "Hidden"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Food category</span>
                  <span className="font-semibold text-slate-900">
                    {showOptional && privacy.shareFoodCategory
                      ? "Vegetarian"
                      : "Hidden"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Total order value</span>
                  <span className="font-semibold text-slate-900">
                    {showOptional && privacy.shareOrderTotal
                      ? formatINR(350)
                      : "Hidden"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {!privacy.parentAcknowledged && (
            <p className="mt-4 rounded-xl bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-800 ring-1 ring-amber-200">
              Pending parent acknowledgement — optional fields remain hidden
              until acknowledged in Family link or Parent view.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
