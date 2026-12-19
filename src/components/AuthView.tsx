"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Flame,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import type { AuthSession, UserRole } from "@/types/flexpay";

interface AuthViewProps {
  initialMode?: "login" | "signup";
  onSuccess: (session: AuthSession, message?: string) => void;
  onLogin: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string; session?: AuthSession }>;
  onSignup: (input: {
    fullName: string;
    email: string;
    password: string;
    role: UserRole;
    campus: string;
  }) => Promise<{
    ok: boolean;
    error?: string;
    message?: string;
    session?: AuthSession;
  }>;
  onResetPassword?: (
    email: string,
    newDemoPassword?: string
  ) => Promise<{ ok: boolean; error?: string; message?: string }>;
  onQuickDemo: (role: UserRole) => AuthSession;
  showBackToApp?: boolean;
}

export function AuthView({
  initialMode = "login",
  onSuccess,
  onLogin,
  onSignup,
  onResetPassword,
  onQuickDemo,
  showBackToApp = false,
}: AuthViewProps) {
  const [mode, setMode] = useState<"login" | "signup" | "forgot">(initialMode);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("student");
  const [campus, setCampus] = useState("Marwadi University");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resetMessage, setResetMessage] = useState<string | null>(null);

  const supabaseLive = isSupabaseConfigured();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResetMessage(null);
    setSubmitting(true);
    try {
      if (mode === "forgot") {
        if (!onResetPassword) {
          setError("Password reset is not available right now.");
          return;
        }
        const res = await onResetPassword(email, password || undefined);
        if (!res.ok) {
          setError(res.error ?? "Unable to send reset link.");
        } else {
          setResetMessage(
            res.message ??
              "Password reset link sent! Please check your email inbox."
          );
          setPassword("");
        }
        return;
      }

      if (mode === "login") {
        const res = await onLogin(email, password);
        if (!res.ok || !res.session) {
          setError(res.error ?? "Unable to sign in.");
        } else {
          onSuccess(res.session, `Welcome back, ${res.session.fullName.split(" ")[0]}!`);
        }
      } else {
        const res = await onSignup({ fullName, email, password, role, campus });
        if (!res.ok || !res.session) {
          setError(res.error ?? "Unable to create account.");
        } else {
          onSuccess(res.session, res.message ?? "Account created!");
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[#FFF8F5]">
      <div className="h-1 w-full bg-[#FF5200]" />
      <div className="mx-auto grid min-h-[calc(100dvh-4px)] max-w-6xl items-center gap-8 px-4 py-8 lg:grid-cols-12 lg:px-8">
        {/* Left Brand Showcase */}
        <div className="hidden flex-col justify-between space-y-8 lg:col-span-6 lg:flex">
          <div>
            <div className="inline-flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FF5200] text-white shadow-lg shadow-[#FF5200]/30">
                <Wallet className="h-6 w-6" />
              </div>
              <div>
                <div className="text-xl font-extrabold tracking-tight text-slate-900">
                  Family FlexPay
                </div>
                <div className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#FF5200]">
                  Swiggy Ecosystem Concept
                </div>
              </div>
            </div>

            <h1 className="mt-8 text-4xl font-extrabold leading-tight tracking-tight text-slate-900">
              Your family supports.{" "}
              <span className="text-[#FF5200]">You decide</span> how to pay the
              rest.
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-600">
              Combine parent-authorised food sponsorship with student UPI, cash
              at delivery, real-time notifications, privacy controls, and
              universal <strong>Swiggy Order Streak</strong> Free Delivery
              rewards.
            </p>

            <div className="mt-8 grid gap-3">
              {[
                {
                  icon: Sparkles,
                  title: "3-way split checkout",
                  desc: "Parent ₹150 + Student UPI ₹100 + Cash ₹100 in one order.",
                },
                {
                  icon: Flame,
                  title: "Order Streak · Free Delivery",
                  desc: "Every fulfilled order counts across UPI, COD & FlexPay.",
                },
                {
                  icon: ShieldCheck,
                  title: "Consent-first privacy & realtime sync",
                  desc: "Live notifications and cross-tab / Supabase Realtime updates.",
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="flex items-start gap-3.5 rounded-2xl border border-[#F2E6E0] bg-[#FFFDFC] p-4"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFF2EA] text-[#FF5200]">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900">
                        {item.title}
                      </div>
                      <div className="text-xs text-slate-500">{item.desc}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <p className="text-xs text-slate-400">
            © 2026 Thehungryminds. All rights reserved. · Independent student
            competition concept.
          </p>
        </div>

        {/* Right Auth Card */}
        <div className="mx-auto w-full max-w-md lg:col-span-6">
          {showBackToApp && (
            <Link
              href="/"
              className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#FF5200]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Family FlexPay
            </Link>
          )}

          <div className="flexpay-card p-6 sm:p-8">
            {/* Mobile Brand Header */}
            <div className="mb-5 flex items-center gap-3 lg:hidden">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FF5200] text-white">
                <Wallet className="h-5 w-5" />
              </div>
              <div>
                <div className="text-base font-extrabold text-slate-900">
                  Family FlexPay
                </div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#FF5200]">
                  Swiggy Concept
                </div>
              </div>
            </div>

            {/* Mode Tabs */}
            <div className="grid grid-cols-2 rounded-full border border-[#F2E6E0] bg-[#FFF8F5] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError(null);
                  setResetMessage(null);
                }}
                className={`rounded-full py-2 text-xs font-bold transition ${
                  mode === "login" || mode === "forgot"
                    ? "bg-[#FF5200] text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Log in
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setError(null);
                  setResetMessage(null);
                }}
                className={`rounded-full py-2 text-xs font-bold transition ${
                  mode === "signup"
                    ? "bg-[#FF5200] text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Create account
              </button>
            </div>

            <h2 className="mt-5 text-xl font-extrabold text-slate-900">
              {mode === "login"
                ? "Welcome back"
                : mode === "signup"
                  ? "Join Family FlexPay"
                  : "Reset your password"}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {mode === "forgot"
                ? "Enter your account email to receive a password reset link."
                : supabaseLive
                  ? "Connected to Supabase Auth."
                  : "Sign in or create your Family FlexPay account."}
            </p>

            <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-4">
              {mode === "signup" && (
                <>
                  <label className="block text-xs font-semibold text-slate-700">
                    Full name
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Aarav Patel"
                      className="mt-1 w-full rounded-xl border border-[#F2D8C9] bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#FF5200] focus:outline-none focus:ring-2 focus:ring-[#FF5200]/20"
                    />
                  </label>

                  <div>
                    <div className="mb-1.5 text-xs font-semibold text-slate-700">
                      Account type
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {(["student", "parent"] as const).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setRole(r)}
                          className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold transition ${
                            role === r
                              ? "border-[#FF5200] bg-[#FFF2EA] text-[#D94700]"
                              : "border-[#F2E6E0] bg-white text-slate-600"
                          }`}
                        >
                          <Users className="h-3.5 w-3.5" />
                          {r === "student" ? "Student" : "Parent / Guardian"}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              <label className="block text-xs font-semibold text-slate-700">
                Email address
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1 w-full rounded-xl border border-[#F2D8C9] bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#FF5200] focus:outline-none focus:ring-2 focus:ring-[#FF5200]/20"
                />
              </label>

              <label className="block text-xs font-semibold text-slate-700">
                <span className="flex items-center justify-between">
                  <span>
                    {mode === "forgot"
                      ? "New password (optional, for instant demo reset)"
                      : "Password"}
                  </span>
                  {mode === "login" && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode("forgot");
                        setError(null);
                        setResetMessage(null);
                      }}
                      className="text-[11px] font-semibold text-[#FF5200] hover:text-[#D94700] hover:underline"
                    >
                      Forgot password?
                    </button>
                  )}
                </span>
                <div className="relative mt-1">
                  <input
                    type={showPassword ? "text" : "password"}
                    required={mode !== "forgot"}
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      mode === "forgot"
                        ? "Leave blank to send email link"
                        : "Minimum 6 characters"
                    }
                    className="w-full rounded-xl border border-[#F2D8C9] bg-white px-3.5 py-2.5 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#FF5200] focus:outline-none focus:ring-2 focus:ring-[#FF5200]/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </label>

              {mode === "signup" && (
                <label className="block text-xs font-semibold text-slate-700">
                  {role === "student" ? "Campus / University" : "City"}
                  <input
                    type="text"
                    value={campus}
                    onChange={(e) => setCampus(e.target.value)}
                    placeholder={
                      role === "student" ? "Marwadi University" : "Ahmedabad"
                    }
                    className="mt-1 w-full rounded-xl border border-[#F2D8C9] bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#FF5200] focus:outline-none focus:ring-2 focus:ring-[#FF5200]/20"
                  />
                </label>
              )}

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  {error}
                </div>
              )}

              {resetMessage && (
                <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{resetMessage}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#FF5200] px-5 py-3 text-sm font-bold text-white shadow-md shadow-[#FF5200]/25 transition hover:bg-[#E64A00] disabled:opacity-60"
              >
                {submitting
                  ? mode === "login"
                    ? "Signing in..."
                    : mode === "signup"
                      ? "Creating account..."
                      : "Sending reset link..."
                  : mode === "login"
                    ? "Sign in"
                    : mode === "signup"
                      ? "Create account"
                      : "Reset password"}
                <ArrowRight className="h-4 w-4" />
              </button>

              {mode === "forgot" && (
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setError(null);
                    setResetMessage(null);
                  }}
                  className="w-full text-center text-xs font-semibold text-slate-600 hover:text-[#FF5200]"
                >
                  Back to sign in
                </button>
              )}
            </form>

            {/* Instant 1-Click Demo Access */}
            <div className="mt-6 border-t border-[#F2E6E0] pt-5">
              <div className="mb-2.5 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <span>Quick demo sign-in</span>
                <span className="inline-flex items-center gap-1 text-emerald-600">
                  <CheckCircle2 className="h-3 w-3" />1 click
                </span>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => {
                    const s = onQuickDemo("student");
                    onSuccess(s, "Signed in as Aanya Mehta (Student demo).");
                  }}
                  className="rounded-xl border border-[#F2D8C9] bg-[#FFF7F2] px-3 py-2.5 text-left transition hover:border-[#FF5200]"
                >
                  <div className="text-xs font-bold text-slate-900">
                    Aanya Mehta
                  </div>
                  <div className="text-[10px] font-semibold text-[#D94700]">
                    Student account
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const s = onQuickDemo("parent");
                    onSuccess(s, "Signed in as Rahul Mehta (Parent demo).");
                  }}
                  className="rounded-xl border border-[#F2D8C9] bg-[#FFF7F2] px-3 py-2.5 text-left transition hover:border-[#FF5200]"
                >
                  <div className="text-xs font-bold text-slate-900">
                    Rahul Mehta
                  </div>
                  <div className="text-[10px] font-semibold text-[#D94700]">
                    Parent account
                  </div>
                </button>
              </div>
            </div>
          </div>
          <p className="mt-5 text-center text-[11px] text-slate-400">
            © 2026 Thehungryminds. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
}
