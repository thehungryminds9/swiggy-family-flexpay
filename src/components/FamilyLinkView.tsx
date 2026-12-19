"use client";

import { useState } from "react";
import {
  ArrowLeftRight,
  CheckCircle2,
  Clock,
  Copy,
  PauseCircle,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  Wallet,
} from "lucide-react";
import type { AppState, UserRole } from "@/types/flexpay";

interface FamilyLinkViewProps {
  role: UserRole;
  state: AppState;
  onResendInvite: (emailOverride?: string) => void;
  onTogglePause: () => void;
  onAcknowledgePrivacy: () => void;
  onToast: (message: string, tone?: "success" | "info" | "error") => void;
}

export function FamilyLinkView({
  role,
  state,
  onResendInvite,
  onTogglePause,
  onAcknowledgePrivacy,
  onToast,
}: FamilyLinkViewProps) {
  const { familyLink, privacy } = state;
  const isConnected = familyLink.status === "connected";
  const [inviteEmail, setInviteEmail] = useState(familyLink.student.email);

  const handleCopyInviteLink = async () => {
    const link = `${window.location.origin}/signup?invite=${familyLink.id}`;
    try {
      await navigator.clipboard.writeText(link);
      onToast("Invite link copied to clipboard!");
    } catch {
      onToast(`Invite link: ${link}`, "info");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold text-[#FF5200]">
          Two-sided family account
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[30px]">
          Your family connection
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Family FlexPay is designed for two consenting account holders.
        </p>
      </div>

      {/* Connection Status Card */}
      <div className="flexpay-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Connection status
            </h2>
            <p className="text-xs text-slate-500">
              Verified Swiggy account link between student and parent/guardian.
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ${
              isConnected
                ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                : "bg-amber-50 text-amber-700 ring-amber-200"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                isConnected ? "bg-emerald-500" : "bg-amber-500"
              }`}
            />
            Status: {isConnected ? "Connected" : "Paused"}
          </span>
        </div>

        <div className="mt-6 grid items-center gap-4 md:grid-cols-[1fr_auto_1fr]">
          <div className="flex items-center gap-3.5 rounded-2xl border border-[#F2E6E0] bg-[#FFF7F2] p-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FF5200] text-sm font-bold text-white">
              {familyLink.student.initials}
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900">
                {familyLink.student.fullName}
              </div>
              <div className="text-xs text-slate-500">
                Student account · {familyLink.student.campus}
              </div>
            </div>
          </div>

          <div className="flex justify-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#F2D8C9] bg-white text-[#FF5200]">
              <ArrowLeftRight className="h-4 w-4" />
            </div>
          </div>

          <div className="flex items-center gap-3.5 rounded-2xl border border-[#F2E6E0] bg-[#FFF7F2] p-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FFEDE3] text-sm font-bold text-[#D94700] ring-1 ring-[#F2D8C9]">
              {familyLink.parent.initials}
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900">
                {familyLink.parent.fullName}
              </div>
              <div className="text-xs text-slate-500">
                Parent / Guardian · Verified
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-3 border-t border-[#F2E6E0] pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <input
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              aria-label="Student email address"
              placeholder="student@campus.edu"
              className="min-w-[200px] flex-1 rounded-full border border-[#F2D8C9] bg-white px-4 py-2 text-xs text-slate-800 focus:border-[#FF5200] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => onResendInvite(inviteEmail)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#FF5200] px-4 py-2 text-xs font-semibold text-white hover:bg-[#E64A00]"
            >
              <Send className="h-3.5 w-3.5" />
              Send invite
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleCopyInviteLink()}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#F2D8C9] bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-[#FFF7F2]"
            >
              <Copy className="h-3.5 w-3.5 text-[#FF5200]" />
              Copy link
            </button>
            <button
              type="button"
              onClick={onTogglePause}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#F2E6E0] bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-amber-50"
            >
              <PauseCircle className="h-3.5 w-3.5 text-amber-600" />
              {isConnected ? "Pause" : "Resume"}
            </button>
          </div>
        </div>
      </div>

      {/* Privacy Agreement Card */}
      <div
        className={`flexpay-card p-6 ${
          privacy.parentAcknowledged
            ? "border-emerald-200 bg-emerald-50/40"
            : "border-amber-200 bg-amber-50/50"
        }`}
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            {privacy.parentAcknowledged ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            ) : (
              <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            )}
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900">
                  Privacy agreement
                </h2>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    privacy.parentAcknowledged
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {privacy.parentAcknowledged ? "Acknowledged" : "Pending"}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                {privacy.parentAcknowledged
                  ? "Parent has acknowledged the current student-controlled sharing settings."
                  : "Student updated optional sharing settings. Parent acknowledgement is pending; optional details remain hidden."}
              </p>
            </div>
          </div>
          {!privacy.parentAcknowledged && role === "parent" && (
            <button
              type="button"
              onClick={onAcknowledgePrivacy}
              className="shrink-0 rounded-full bg-[#FF5200] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#E64A00]"
            >
              Acknowledge settings
            </button>
          )}
        </div>
      </div>

      {/* Safeguards + Capabilities */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="flexpay-card p-5">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Connection safeguards
          </h2>
          <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-600">
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FF5200]" />
              Both student and parent explicitly consent before linking Swiggy
              accounts.
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FF5200]" />
              Either account holder can pause the link without losing personal
              UPI or COD ordering access.
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FF5200]" />
              No stored-value balance is assumed in production without RBI PPI
              compliance review and authorised payment-partner approval.
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FF5200]" />
              Optional restaurant/item visibility is controlled solely by the
              student and enforced server-side.
            </li>
          </ul>
        </div>

        <div className="flexpay-card p-5">
          <h2 className="text-base font-bold text-slate-900">
            What family linking enables
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {[
              {
                icon: Wallet,
                title: "Contribution support",
                desc: "Fixed parent-authorised contributions for food orders.",
              },
              {
                icon: SlidersHorizontal,
                title: "Spending controls",
                desc: "Monthly, weekly and per-order caps with pause control.",
              },
              {
                icon: Users,
                title: "Payment requests",
                desc: "One-tap top-up or single-order sponsorship requests.",
              },
              {
                icon: ShieldCheck,
                title: "Privacy agreement",
                desc: "Financial totals visible; food details optional.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-xl border border-[#F2E6E0] bg-[#FFF7F2] p-3"
                >
                  <Icon className="h-4 w-4 text-[#FF5200]" />
                  <div className="mt-1.5 text-xs font-bold text-slate-900">
                    {item.title}
                  </div>
                  <p className="mt-0.5 text-[11px] leading-snug text-slate-500">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
