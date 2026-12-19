"use client";

import { useCallback, useEffect, useState } from "react";
import { createSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import type { AuthSession, UserRole } from "@/types/flexpay";

const AUTH_STORAGE_KEY = "family_flexpay_auth_session_v1";
const USERS_STORAGE_KEY = "family_flexpay_demo_users_v1";

interface DemoStoredUser {
  userId: string;
  fullName: string;
  email: string;
  password: string;
  role: UserRole;
  campus: string;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "FF";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const DEFAULT_DEMO_USERS: DemoStoredUser[] = [
  {
    userId: "11111111-1111-4111-8111-111111111111",
    fullName: "Aanya Mehta",
    email: "aanya.mehta@campus.demo",
    password: "password123",
    role: "student",
    campus: "Marwadi University",
  },
  {
    userId: "22222222-2222-4222-8222-222222222222",
    fullName: "Rahul Mehta",
    email: "rahul.mehta@family.demo",
    password: "password123",
    role: "parent",
    campus: "Ahmedabad",
  },
];

function loadDemoUsers(): DemoStoredUser[] {
  if (typeof window === "undefined") return DEFAULT_DEMO_USERS;
  try {
    const raw = window.localStorage.getItem(USERS_STORAGE_KEY);
    if (!raw) return DEFAULT_DEMO_USERS;
    const parsed = JSON.parse(raw) as DemoStoredUser[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_DEMO_USERS;
  } catch {
    return DEFAULT_DEMO_USERS;
  }
}

export function useAuthSession() {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    let active = true;

    async function hydrate() {
      // 1. Check Supabase Auth session if configured
      if (isSupabaseConfigured()) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          const { data } = await supabase.auth.getUser();
          if (data?.user && active) {
            const meta = data.user.user_metadata ?? {};
            const fullName = String(meta.full_name ?? data.user.email?.split("@")[0] ?? "FlexPay User");
            const role: UserRole = meta.role === "parent" ? "parent" : "student";
            const supaSession: AuthSession = {
              userId: data.user.id,
              fullName,
              initials: getInitials(fullName),
              email: data.user.email ?? "",
              role,
              campus: String(meta.campus ?? "Marwadi University"),
              provider: "supabase",
              signedInAt: new Date().toISOString(),
            };
            setSession(supaSession);
            setAuthReady(true);
            return;
          }
        }
      }

      // 2. Fall back to persisted local session (demo / instant test)
      try {
        const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
        if (raw && active) {
          setSession(JSON.parse(raw) as AuthSession);
        }
      } catch {
        // ignore storage errors
      } finally {
        if (active) setAuthReady(true);
      }
    }

    void hydrate();

    // Listen for real-time cross-tab session updates
    const onStorage = (e: StorageEvent) => {
      if (e.key === AUTH_STORAGE_KEY) {
        try {
          setSession(e.newValue ? (JSON.parse(e.newValue) as AuthSession) : null);
        } catch {
          setSession(null);
        }
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      active = false;
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const persistLocalSession = useCallback((next: AuthSession | null) => {
    setSession(next);
    try {
      if (next) {
        window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(next));
      } else {
        window.localStorage.removeItem(AUTH_STORAGE_KEY);
      }
    } catch {
      // ignore storage quota errors
    }
  }, []);

  const login = useCallback(
    async (email: string, password: string): Promise<{ ok: boolean; error?: string; session?: AuthSession }> => {
      const normalizedEmail = email.trim().toLowerCase();
      if (!normalizedEmail || !password) {
        return { ok: false, error: "Please enter both email and password." };
      }

      // Attempt Supabase Auth sign-in first when configured
      if (isSupabaseConfigured()) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          const { data, error } = await supabase.auth.signInWithPassword({
            email: normalizedEmail,
            password,
          });
          if (!error && data.user) {
            const meta = data.user.user_metadata ?? {};
            const fullName = String(meta.full_name ?? normalizedEmail.split("@")[0]);
            const next: AuthSession = {
              userId: data.user.id,
              fullName,
              initials: getInitials(fullName),
              email: data.user.email ?? normalizedEmail,
              role: meta.role === "parent" ? "parent" : "student",
              campus: String(meta.campus ?? "Marwadi University"),
              provider: "supabase",
              signedInAt: new Date().toISOString(),
            };
            persistLocalSession(next);
            return { ok: true, session: next };
          }
          // If it's a demo account email, fall through cleanly to demo sign-in
          const isDemoAccount = loadDemoUsers().some((u) => u.email.toLowerCase() === normalizedEmail);
          if (!isDemoAccount && error) {
            return { ok: false, error: error.message };
          }
        }
      }

      // Demo account lookup
      const users = loadDemoUsers();
      const match = users.find(
        (u) => u.email.toLowerCase() === normalizedEmail && u.password === password
      );
      if (!match) {
        return {
          ok: false,
          error:
            "Invalid email or password. Try a demo account below or create a new account.",
        };
      }

      const next: AuthSession = {
        userId: match.userId,
        fullName: match.fullName,
        initials: getInitials(match.fullName),
        email: match.email,
        role: match.role,
        campus: match.campus,
        provider: "demo",
        signedInAt: new Date().toISOString(),
      };
      persistLocalSession(next);
      return { ok: true, session: next };
    },
    [persistLocalSession]
  );

  const signup = useCallback(
    async (input: {
      fullName: string;
      email: string;
      password: string;
      role: UserRole;
      campus: string;
    }): Promise<{ ok: boolean; error?: string; message?: string; session?: AuthSession }> => {
      const fullName = input.fullName.trim();
      const email = input.email.trim().toLowerCase();
      const password = input.password;
      const campus = input.campus.trim() || "Marwadi University";

      if (fullName.length < 2) {
        return { ok: false, error: "Please enter your full name." };
      }
      if (!email.includes("@")) {
        return { ok: false, error: "Please enter a valid email address." };
      }
      if (password.length < 6) {
        return { ok: false, error: "Password must be at least 6 characters." };
      }

      // Try Supabase Auth sign-up first when configured
      if (isSupabaseConfigured()) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: {
              data: {
                full_name: fullName,
                role: input.role,
                campus,
              },
            },
          });
          if (!error && data.user) {
            const next: AuthSession = {
              userId: data.user.id,
              fullName,
              initials: getInitials(fullName),
              email,
              role: input.role,
              campus,
              provider: "supabase",
              signedInAt: new Date().toISOString(),
            };
            persistLocalSession(next);
            return {
              ok: true,
              session: next,
              message: data.session
                ? "Account created and signed in!"
                : "Account created! Check your email if confirmation is enabled — signed in locally for instant testing.",
            };
          }
          // Fall back gracefully if rate-limited or email confirmation blocks
          if (error && !error.message.toLowerCase().includes("already")) {
            // store demo user so user isn't blocked in live presentation
          } else if (error) {
            return { ok: false, error: error.message };
          }
        }
      }

      // Save local demo user
      const users = loadDemoUsers();
      if (users.some((u) => u.email.toLowerCase() === email)) {
        return { ok: false, error: "An account with this email already exists. Please log in." };
      }
      const newUser: DemoStoredUser = {
        userId: `usr-${Date.now()}`,
        fullName,
        email,
        password,
        role: input.role,
        campus,
      };
      try {
        window.localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify([...users, newUser]));
      } catch {
        // ignore quota errors
      }

      const next: AuthSession = {
        userId: newUser.userId,
        fullName,
        initials: getInitials(fullName),
        email,
        role: input.role,
        campus,
        provider: "demo",
        signedInAt: new Date().toISOString(),
      };
      persistLocalSession(next);
      return { ok: true, session: next, message: "Account created! Welcome to Family FlexPay." };
    },
    [persistLocalSession]
  );

  const quickDemoLogin = useCallback(
    (role: UserRole) => {
      const target =
        DEFAULT_DEMO_USERS.find((u) => u.role === role) ?? DEFAULT_DEMO_USERS[0];
      const next: AuthSession = {
        userId: target.userId,
        fullName: target.fullName,
        initials: getInitials(target.fullName),
        email: target.email,
        role: target.role,
        campus: target.campus,
        provider: "demo",
        signedInAt: new Date().toISOString(),
      };
      persistLocalSession(next);
      return next;
    },
    [persistLocalSession]
  );

  const resetPassword = useCallback(
    async (
      email: string,
      newDemoPassword?: string
    ): Promise<{ ok: boolean; error?: string; message?: string }> => {
      const normalizedEmail = email.trim().toLowerCase();
      if (!normalizedEmail || !normalizedEmail.includes("@")) {
        return { ok: false, error: "Please enter a valid email address." };
      }

      // 1. Check local demo accounts first so instant password resets always work
      const users = loadDemoUsers();
      const idx = users.findIndex(
        (u) => u.email.toLowerCase() === normalizedEmail
      );
      if (idx !== -1 && newDemoPassword) {
        if (newDemoPassword.length < 6) {
          return {
            ok: false,
            error: "New password must be at least 6 characters.",
          };
        }
        const updated = [...users];
        updated[idx] = { ...updated[idx], password: newDemoPassword };
        try {
          window.localStorage.setItem(
            USERS_STORAGE_KEY,
            JSON.stringify(updated)
          );
        } catch {
          // ignore storage errors
        }
        return {
          ok: true,
          message:
            "Password updated! You can now sign in with your new password.",
        };
      }

      // 2. Trigger real Supabase Auth password-reset email when configured
      if (isSupabaseConfigured()) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          const redirectTo =
            typeof window !== "undefined"
              ? `${window.location.origin}/login`
              : undefined;
          const { error } = await supabase.auth.resetPasswordForEmail(
            normalizedEmail,
            redirectTo ? { redirectTo } : undefined
          );
          if (!error) {
            return {
              ok: true,
              message:
                "Password reset link sent! Please check your email inbox.",
            };
          }
          if (idx === -1) {
            return { ok: false, error: error.message };
          }
        }
      }

      return {
        ok: true,
        message:
          "If an account exists for that email, a reset link has been sent.",
      };
    },
    []
  );

  const logout = useCallback(async () => {
    if (isSupabaseConfigured()) {
      const supabase = createSupabaseBrowserClient();
      if (supabase) {
        await supabase.auth.signOut().catch(() => {});
      }
    }
    persistLocalSession(null);
  }, [persistLocalSession]);

  return {
    session,
    authReady,
    login,
    signup,
    resetPassword,
    quickDemoLogin,
    logout,
  };
}
