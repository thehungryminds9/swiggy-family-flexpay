"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Lock,
  ShieldCheck,
  Smartphone,
  Sparkles,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import type { UserRole } from "@/types/flexpay";

const SPLASH_KEY = "flexpay_splash_seen_v1";

interface SplashOverlayProps {
  onDone: () => void;
}

/**
 * Full-screen Swiggy-inspired animated logo + tagline intro shown once per browser session.
 * Click/tap anywhere or wait ~2.1s to smoothly reveal the app.
 */
export function SplashOverlay({ onDone }: SplashOverlayProps) {
  const [exiting, setExiting] = useState(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    const startExit = window.setTimeout(() => setExiting(true), 1750);
    const finish = window.setTimeout(() => {
      try {
        window.sessionStorage.setItem(SPLASH_KEY, "1");
      } catch {
        // ignore storage errors
      }
      onDoneRef.current();
    }, 2200);

    return () => {
      window.clearTimeout(startExit);
      window.clearTimeout(finish);
    };
  }, []);

  const handleSkip = () => {
    if (exiting) return;
    setExiting(true);
    try {
      window.sessionStorage.setItem(SPLASH_KEY, "1");
    } catch {
      // ignore storage errors
    }
    window.setTimeout(onDone, 320);
  };

  return (
    <div
      role="status"
      aria-label="Loading Swiggy Family FlexPay"
      onClick={handleSkip}
      className={`fixed inset-0 z-[100] flex cursor-pointer flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#FF631A] via-[#FF5200] to-[#DC3B00] px-6 text-white transition-all duration-500 ${
        exiting ? "pointer-events-none scale-[1.03] opacity-0" : "opacity-100"
      }`}
    >
      {/* Subtle decorative radial glow */}
      <div className="pointer-events-none absolute h-[540px] w-[540px] rounded-full bg-white/10 blur-3xl" />

      {/* Pulsing rings behind the logo */}
      <div className="relative flex items-center justify-center">
        <span className="flexpay-ring absolute h-28 w-28 rounded-[2rem] border-2 border-white/40" />
        <span className="flexpay-ring-delayed absolute h-28 w-28 rounded-[2rem] border-2 border-white/30" />

        {/* Animated Logo Mark */}
        <div className="flexpay-logo-pop relative flex h-24 w-24 items-center justify-center rounded-[1.85rem] bg-white text-[#FF5200] shadow-2xl shadow-black/25 ring-4 ring-white/25 sm:h-28 sm:w-28">
          <Wallet className="h-12 w-12 sm:h-14 sm:w-14" strokeWidth={2.2} />
          <span className="absolute -right-2 -top-2 flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 text-amber-300 shadow-lg ring-2 ring-white">
            <Sparkles className="h-4 w-4" />
          </span>
        </div>
      </div>

      {/* Brand Wordmark */}
      <div className="flexpay-fade-up mt-7 text-center">
        <div className="text-[11px] font-bold uppercase tracking-[0.26em] text-white/85">
          Swiggy Student Concept
        </div>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-5xl">
          Family FlexPay
        </h1>
        <p className="flexpay-fade-up-delayed mx-auto mt-3 max-w-md text-sm font-medium text-white/95 sm:text-base">
          Split smarter. Eat together. Zero awkward asks.
        </p>
      </div>

      {/* Progress Bar */}
      <div className="mt-10 w-44 overflow-hidden rounded-full bg-white/25 p-0.5 sm:w-52">
        <div className="flexpay-progress h-1.5 rounded-full bg-white" />
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handleSkip();
        }}
        className="mt-5 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/75 transition hover:text-white"
      >
        Tap anywhere to continue
      </button>
    </div>
  );
}

export function hasSeenSplash(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.sessionStorage.getItem(SPLASH_KEY) === "1";
  } catch {
    return false;
  }
}

interface WelcomeGateProps {
  onQuickDemo: (role: UserRole) => void;
}

/**
 * First-visit Sign In / Sign Up landing screen shown when no user is signed in.
 * Keeps 1-click demo entry available as secondary buttons with NO written demo credentials.
 */
export function WelcomeGate({ onQuickDemo }: WelcomeGateProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-[#FFF8F5]">
      <div className="h-1 w-full bg-[#FF5200]" />

      {/* Top minimal brand bar */}
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FF5200] text-white shadow-sm shadow-[#FF5200]/30">
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <div className="text-[15px] font-extrabold leading-tight tracking-tight text-slate-900">
              Family FlexPay
            </div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#FF5200]">
              Swiggy Student Concept
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/login"
            className="rounded-full px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-[#FFF2EA] hover:text-[#FF5200] sm:text-sm"
          >
            Sign in
          </Link>
          <Link
            href="/signup"
            className="rounded-full bg-[#FF5200] px-4 py-2 text-xs font-bold text-white shadow-sm shadow-[#FF5200]/25 transition hover:bg-[#E64A00] sm:px-5 sm:text-sm"
          >
            Sign up
          </Link>
        </div>
      </header>

      {/* Main Split Hero */}
      <main className="mx-auto flex w-full max-w-6xl flex-1 items-center px-5 pb-10 pt-2 sm:px-8">
        <div className="grid w-full items-center gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left Hero Story */}
          <div className="space-y-6 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#F2D8C9] bg-[#FFF2EA] px-3.5 py-1.5 text-[11px] font-bold text-[#D94700]">
              <Sparkles className="h-3.5 w-3.5" />
              Marwadi University research-backed concept
            </div>

            <div>
              <h1 className="text-3xl font-extrabold leading-[1.12] tracking-tight text-slate-900 sm:text-5xl">
                Order together.{" "}
                <span className="text-[#FF5200]">Split smarter.</span>
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
                <strong className="text-slate-900">
                  Split smarter. Eat together. Zero awkward asks.
                </strong>{" "}
                Combine Personal UPI and cash at delivery on your own, or link
                a family budget with spending limits and student-controlled
                privacy.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-[#F2E6E0] bg-white p-4 shadow-xs">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Smartphone className="h-4 w-4" />
                </div>
                <div className="mt-3 text-xs font-extrabold text-slate-900">
                  UPI + Cash Split
                </div>
                <p className="mt-1 text-[11px] leading-snug text-slate-500">
                  Pay with your own UPI &amp; cash — no parent needed.
                </p>
              </div>
              <div className="rounded-2xl border border-[#F2E6E0] bg-white p-4 shadow-xs">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF2EA] text-[#FF5200]">
                  <Users className="h-4 w-4" />
                </div>
                <div className="mt-3 text-xs font-extrabold text-slate-900">
                  Optional Family Link
                </div>
                <p className="mt-1 text-[11px] leading-snug text-slate-500">
                  Request food support with clear weekly &amp; monthly caps.
                </p>
              </div>
              <div className="rounded-2xl border border-[#F2E6E0] bg-white p-4 shadow-xs">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <div className="mt-3 text-xs font-extrabold text-slate-900">
                  Privacy First
                </div>
                <p className="mt-1 text-[11px] leading-snug text-slate-500">
                  You decide whether restaurant or item details are shared.
                </p>
              </div>
            </div>
          </div>

          {/* Right Auth Action Card */}
          <div className="lg:col-span-5">
            <div className="flexpay-card p-6 sm:p-8">
              <div className="mb-6 flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FF5200] text-white shadow-md shadow-[#FF5200]/25">
                  <Lock className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">
                    Welcome aboard
                  </h2>
                  <p className="text-xs text-slate-500">
                    Sign in or create your account first.
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <Link
                  href="/login"
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#FF5200] px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-[#FF5200]/25 transition hover:bg-[#E64A00]"
                >
                  Sign in to your account
                  <ArrowRight className="h-4 w-4" />
                </Link>

                <Link
                  href="/signup"
                  className="flex w-full items-center justify-center gap-2 rounded-full border border-[#F2D8C9] bg-white px-6 py-3.5 text-sm font-bold text-slate-900 transition hover:border-[#FF5200] hover:bg-[#FFF7F2] hover:text-[#FF5200]"
                >
                  <UserPlus className="h-4 w-4" />
                  Create free account
                </Link>
              </div>

              <div className="my-6 flex items-center gap-3">
                <span className="h-px flex-1 bg-[#F2E6E0]" />
                <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                  Or explore instantly
                </span>
                <span className="h-px flex-1 bg-[#F2E6E0]" />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onQuickDemo("student")}
                  className="flex flex-col items-center justify-center rounded-2xl border border-[#F2E6E0] bg-[#FFF8F5] px-3 py-3 text-center transition hover:border-[#FF5200] hover:bg-[#FFF2EA]"
                >
                  <span className="text-xs font-extrabold text-slate-900">
                    Student demo
                  </span>
                  <span className="mt-0.5 text-[10px] font-medium text-slate-500">
                    1-click preview
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onQuickDemo("parent")}
                  className="flex flex-col items-center justify-center rounded-2xl border border-[#F2E6E0] bg-[#FFF8F5] px-3 py-3 text-center transition hover:border-[#FF5200] hover:bg-[#FFF2EA]"
                >
                  <span className="text-xs font-extrabold text-slate-900">
                    Parent demo
                  </span>
                  <span className="mt-0.5 text-[10px] font-medium text-slate-500">
                    1-click preview
                  </span>
                </button>
              </div>

              <p className="mt-5 text-center text-[11px] text-slate-500">
                Supports Student &amp; Parent roles with real-time sync.
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Persistent Copyright-Only Footer */}
      <footer className="mx-auto w-full max-w-6xl border-t border-[#F2E6E0] px-5 py-5 text-center text-[11px] font-semibold text-slate-500 sm:px-8">
        © 2026 Thehungryminds. All rights reserved.
      </footer>
    </div>
  );
}
