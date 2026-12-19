"use client";

import { useRouter } from "next/navigation";
import { AuthView } from "@/components/AuthView";
import { useAuthSession } from "@/lib/useAuthSession";

export default function SignupPage() {
  const router = useRouter();
  const { login, signup, resetPassword, quickDemoLogin } = useAuthSession();

  return (
    <AuthView
      initialMode="signup"
      showBackToApp
      onLogin={login}
      onSignup={signup}
      onResetPassword={resetPassword}
      onQuickDemo={quickDemoLogin}
      onSuccess={() => router.push("/")}
    />
  );
}
