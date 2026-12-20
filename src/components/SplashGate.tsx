"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Lock,
  ShieldCheck,
  Smartphone,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import { CutePenguin } from "@/components/CutePenguin";
import type { UserRole } from "@/types/flexpay";

const SPLASH_KEY = "flexpay_splash_seen_v1";

interface SplashOverlayProps {
  onDone: () => void;
}

/**
 * Full-screen white intro splash featuring the thehungryminds brand lockup,
 * Family FlexPay logo mark, and tagline. Plays once per browser session.
 * Click/tap anywhere or wait ~2.2s to smoothly reveal the app.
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
    window.setTimeout(() => onDoneRef.current(), 320);
  };

  return (
    <div
      role="status"
      aria-label="Loading Swiggy Family FlexPay by thehungryminds"
      onClick={handleSkip}
      className={`fixed inset-0 z-[100] flex cursor-pointer flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#F4F9FF] via-white to-[#EAF4FC] px-6 text-slate-900 transition-all duration-500 ${
        exiting ? "pointer-events-none scale-[1.02] opacity-0" : "opacity-100"
      }`}
    >
      {/* Animated drifting winter clouds + rolling snow hills */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="winter-cloud winter-cloud-a left-[-14%] top-[6%] h-24 w-64 sm:h-28 sm:w-80" />
        <div className="winter-cloud winter-cloud-b right-[-12%] top-[14%] h-20 w-56 sm:h-24 sm:w-72" />
        <div className="winter-cloud winter-cloud-c left-[8%] top-[58%] h-20 w-60 opacity-60 sm:h-24 sm:w-72" />
        <div className="winter-cloud winter-cloud-d right-[6%] top-[62%] h-20 w-56 opacity-60 sm:h-24 sm:w-64" />

        {/* Soft center frost aura */}
        <div className="absolute left-1/2 top-[44%] h-[400px] w-[400px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-sky-200/35 blur-3xl" />

        {/* Gentle snowy horizon hills along bottom */}
        <svg
          viewBox="0 0 1440 200"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 h-28 w-full sm:h-36"
        >
          <path
            d="M0,120 C260,60 520,170 820,110 C1100,55 1280,130 1440,95 L1440,200 L0,200 Z"
            fill="#DCEEFF"
            opacity="0.72"
          />
          <path
            d="M0,150 C340,95 620,185 960,135 C1200,100 1340,145 1440,130 L1440,200 L0,200 Z"
            fill="#FFFFFF"
            opacity="0.92"
          />
        </svg>

        {/* Splash snowfall */}
        {[
          { left: "10%", size: 7, dur: "7.5s", delay: "-1s" },
          { left: "22%", size: 5, dur: "9s", delay: "-3s" },
          { left: "34%", size: 8, dur: "8s", delay: "-5s" },
          { left: "48%", size: 5, dur: "10s", delay: "-2s" },
          { left: "61%", size: 7, dur: "7.8s", delay: "-4s" },
          { left: "74%", size: 6, dur: "9.2s", delay: "-6s" },
          { left: "86%", size: 7, dur: "8.4s", delay: "-1.5s" },
          { left: "93%", size: 5, dur: "9.6s", delay: "-4.5s" },
        ].map((f, i) => (
          <span
            key={i}
            className="winter-splash-flake"
            style={{
              left: f.left,
              width: `${f.size}px`,
              height: `${f.size}px`,
              animationDuration: f.dur,
              animationDelay: f.delay,
            }}
          />
        ))}
      </div>

      {/* Cute Animated Winter Penguin Mascot */}
      <div className="flexpay-logo-pop relative z-10 flex items-center justify-center">
        <span className="flexpay-ring absolute h-28 w-28 rounded-full border-2 border-sky-300/60 sm:h-36 sm:w-36" />
        <span className="flexpay-ring-delayed absolute h-28 w-28 rounded-full border-2 border-[#FF5200]/25 sm:h-36 sm:w-36" />
        <div className="relative drop-shadow-[0_14px_24px_rgba(3,105,161,0.18)]">
          <CutePenguin size={124} animate />
        </div>
      </div>

      {/* thehungryminds Brand Wordmark + Title + Tagline */}
      <div className="flexpay-fade-up relative z-10 mt-3 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-sky-200/80 bg-white/85 px-4 py-1 text-base font-extrabold tracking-tight shadow-xs backdrop-blur-sm sm:text-lg">
          <span>
            <span className="text-slate-900">the</span>
            <span className="text-[#FF5200]">hungry</span>
            <span className="text-slate-900">minds</span>
          </span>
        </div>
        <h1 className="mt-2.5 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
          Family FlexPay
        </h1>
        <p className="flexpay-fade-up-delayed mx-auto mt-2 max-w-sm text-sm font-medium leading-relaxed text-slate-600 sm:max-w-md sm:text-base">
          Split smarter. Eat together. Zero awkward asks.
        </p>
      </div>

      {/* Progress Bar */}
      <div className="relative z-10 mt-9 w-44 overflow-hidden rounded-full bg-sky-100 p-0.5 ring-1 ring-sky-200/70 sm:w-52">
        <div className="flexpay-progress h-1.5 rounded-full bg-[#FF5200]" />
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handleSkip();
        }}
        className="relative z-10 mt-5 inline-flex items-center justify-center rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 transition hover:text-[#FF5200]"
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
 * Tuned for clean Android/iOS mobile alignment (360px+) and desktop layouts.
 * Keeps 1-click demo entry available as secondary buttons with NO written demo credentials.
 */
export function WelcomeGate({ onQuickDemo }: WelcomeGateProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-[#FFF8F5]">
      <div className="h-1 w-full bg-[#FF5200]" />

      {/* Top minimal brand bar — guaranteed single-row alignment on 360px Android */}
      <header className="pt-safe mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-4 py-4 sm:px-8 sm:py-5">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FF5200] text-white shadow-sm shadow-[#FF5200]/25 sm:h-10 sm:w-10 sm:rounded-2xl">
            <Wallet className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-[14px] font-extrabold leading-tight tracking-tight text-slate-900 sm:text-[15px]">
              Family FlexPay
            </div>
            <div className="truncate text-[10px] font-bold tracking-tight">
              <span className="text-slate-500">by the</span>
              <span className="text-[#FF5200]">hungry</span>
              <span className="text-slate-500">minds</span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <Link
            href="/login"
            className="inline-flex h-9 items-center justify-center whitespace-nowrap rounded-full px-3 text-xs font-bold leading-none text-slate-700 transition hover:bg-[#FFF2EA] hover:text-[#FF5200] sm:h-10 sm:px-4 sm:text-sm"
          >
            Sign in
          </Link>
          <Link
            href="/signup"
            className="inline-flex h-9 items-center justify-center whitespace-nowrap rounded-full bg-[#FF5200] px-3.5 text-xs font-bold leading-none text-white shadow-sm shadow-[#FF5200]/25 transition hover:bg-[#E64A00] sm:h-10 sm:px-5 sm:text-sm"
          >
            Sign up
          </Link>
        </div>
      </header>

      {/* Main Split Hero */}
      <main className="mx-auto flex w-full max-w-6xl flex-1 items-center px-4 pb-8 pt-2 sm:px-8 sm:pb-10">
        <div className="grid w-full items-center gap-6 lg:grid-cols-12 lg:gap-12">
          {/* Left Hero Story */}
          <div className="space-y-5 text-center lg:col-span-7 lg:space-y-6 lg:text-left">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#F2D8C9] bg-[#FFF2EA] px-3.5 py-1.5 text-[11px] font-bold leading-none text-[#D94700]">
              <span className="h-2 w-2 shrink-0 rounded-full bg-[#FF5200]" />
              Marwadi University research-backed concept
            </div>

            <div>
              <h1 className="text-[28px] font-extrabold leading-[1.14] tracking-tight text-slate-900 sm:text-5xl">
                Order together.{" "}
                <span className="text-[#FF5200]">Split smarter.</span>
              </h1>
              <p className="mx-auto mt-3.5 max-w-xl text-[13px] leading-relaxed text-slate-600 sm:mt-4 sm:text-base lg:mx-0">
                <strong className="text-slate-900">
                  Split smarter. Eat together. Zero awkward asks.
                </strong>{" "}
                Combine Personal UPI and cash at delivery on your own, or link
                a family budget with spending limits and student-controlled
                privacy.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2.5 text-left sm:grid-cols-3 sm:gap-3">
              <div className="flex items-start gap-3 rounded-2xl border border-[#F2E6E0] bg-white p-3.5 shadow-xs sm:block sm:p-4">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Smartphone className="h-4 w-4" />
                </div>
                <div className="min-w-0 sm:mt-3">
                  <div className="text-xs font-extrabold text-slate-900">
                    UPI + Cash Split
                  </div>
                  <p className="mt-0.5 text-[11px] leading-snug text-slate-500">
                    Pay with your own UPI &amp; cash — no parent needed.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-2xl border border-[#F2E6E0] bg-white p-3.5 shadow-xs sm:block sm:p-4">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFF2EA] text-[#FF5200]">
                  <Users className="h-4 w-4" />
                </div>
                <div className="min-w-0 sm:mt-3">
                  <div className="text-xs font-extrabold text-slate-900">
                    Optional Family Link
                  </div>
                  <p className="mt-0.5 text-[11px] leading-snug text-slate-500">
                    Request food support with weekly &amp; monthly caps.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-2xl border border-[#F2E6E0] bg-white p-3.5 shadow-xs sm:block sm:p-4">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <div className="min-w-0 sm:mt-3">
                  <div className="text-xs font-extrabold text-slate-900">
                    Privacy First
                  </div>
                  <p className="mt-0.5 text-[11px] leading-snug text-slate-500">
                    You decide whether restaurant or item details are shared.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Auth Action Card with cute peeking penguin */}
          <div className="relative pt-10 lg:col-span-5 lg:pt-0">
            <div className="pointer-events-none absolute -top-2 right-5 z-10 lg:-top-14 lg:right-6">
              <CutePenguin size={76} animate />
            </div>
            <div className="flexpay-card relative p-5 sm:p-8">
              <div className="mb-5 flex items-center gap-3 sm:mb-6">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FF5200] text-white shadow-md shadow-[#FF5200]/25 sm:h-12 sm:w-12">
                  <Lock className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-extrabold leading-tight text-slate-900 sm:text-lg">
                    Welcome aboard
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Sign in or create your account first.
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <Link
                  href="/login"
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#FF5200] px-5 py-3 text-center text-sm font-bold leading-none text-white shadow-md shadow-[#FF5200]/25 transition hover:bg-[#E64A00]"
                >
                  <span>Sign in to your account</span>
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </Link>

                <Link
                  href="/signup"
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full border border-[#F2D8C9] bg-white px-5 py-3 text-center text-sm font-bold leading-none text-slate-900 transition hover:border-[#FF5200] hover:bg-[#FFF7F2] hover:text-[#FF5200]"
                >
                  <UserPlus className="h-4 w-4 shrink-0" />
                  <span>Create free account</span>
                </Link>
              </div>

              <div className="my-5 flex items-center gap-3 sm:my-6">
                <span className="h-px flex-1 bg-[#F2E6E0]" />
                <span className="whitespace-nowrap text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                  Or explore instantly
                </span>
                <span className="h-px flex-1 bg-[#F2E6E0]" />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onQuickDemo("student")}
                  className="flex min-h-[60px] flex-col items-center justify-center gap-0.5 rounded-2xl border border-[#F2E6E0] bg-[#FFF8F5] px-3 py-2.5 text-center transition hover:border-[#FF5200] hover:bg-[#FFF2EA]"
                >
                  <span className="text-xs font-extrabold leading-tight text-slate-900">
                    Student demo
                  </span>
                  <span className="text-[10px] font-medium leading-tight text-slate-500">
                    1-click preview
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onQuickDemo("parent")}
                  className="flex min-h-[60px] flex-col items-center justify-center gap-0.5 rounded-2xl border border-[#F2E6E0] bg-[#FFF8F5] px-3 py-2.5 text-center transition hover:border-[#FF5200] hover:bg-[#FFF2EA]"
                >
                  <span className="text-xs font-extrabold leading-tight text-slate-900">
                    Parent demo
                  </span>
                  <span className="text-[10px] font-medium leading-tight text-slate-500">
                    1-click preview
                  </span>
                </button>
              </div>

              <p className="mt-4 text-center text-[11px] leading-snug text-slate-500 sm:mt-5">
                Supports Student &amp; Parent roles with real-time sync.
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Persistent Copyright-Only Footer */}
      <footer className="pb-safe mx-auto w-full max-w-6xl border-t border-[#F2E6E0] px-4 py-4 text-center text-[11px] font-semibold text-slate-500 sm:px-8 sm:py-5">
        © 2026 Thehungryminds. All rights reserved.
      </footer>
    </div>
  );
}
