"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { Lock, Mail, User, AlertCircle, Eye, EyeOff, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";

function extractValidationMessage(data: {
  error?: string;
  issues?: Record<string, { _errors?: string[] } | string[] | undefined>;
}): string {
  if (data.issues) {
    for (const [key, val] of Object.entries(data.issues)) {
      if (key === "_errors") continue;
      if (val && !Array.isArray(val) && val._errors && val._errors.length > 0) {
        return val._errors[0];
      }
    }
    const rootErrors = data.issues._errors;
    if (Array.isArray(rootErrors) && rootErrors.length > 0) {
      return rootErrors[0];
    }
  }
  return data.error || "Registration failed";
}

function RegisterForm({ googleEnabled }: { googleEnabled: boolean }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get("email") || "";
  const initialName = searchParams.get("name") || "";
  const initialRole = searchParams.get("role") === "instructor" ? "INSTRUCTOR" : "USER";

  const [role, setRole] = useState<"USER" | "INSTRUCTOR">(initialRole);
  const [name, setName] = useState(initialName);
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [bio, setBio] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError("Name must be at least 2 characters.");
      return;
    }
    if (password.length < 8 || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
      setError("Password must be at least 8 characters and include 1 uppercase letter and 1 number.");
      return;
    }

    setLoading(true);

    try {
      const normalizedEmail = email.trim().toLowerCase();
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: normalizedEmail,
          password,
          role,
          bio: role === "INSTRUCTOR" ? bio.trim() || undefined : undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(extractValidationMessage(data));
        setLoading(false);
        return;
      }

      const signInRes = await signIn("credentials", {
        email: normalizedEmail,
        password,
        redirect: false,
      });

      if (signInRes?.error) {
        router.push("/login?registered=true");
      } else {
        router.push("/dashboard/user");
        router.refresh();
      }
    } catch (err) {
      console.error(err);
      setError("An unexpected error occurred. Please try again.");
      setLoading(false);
    }
  }

  async function handleGoogleSignIn() {
    setLoading(true);
    setError(null);
    try {
      await signIn("google", { callbackUrl: "/dashboard" });
    } catch {
      setError("Google sign-in failed. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md space-y-5 sm:space-y-6">
      {/* Role Selection Tabs */}
      <div className="flex p-1.5 rounded-2xl bg-surface-elevated border border-line shadow-sm">
        <button
          type="button"
          onClick={() => {
            setRole("USER");
            setError(null);
          }}
          className={`flex-1 min-h-[44px] py-2.5 px-3 text-xs font-semibold rounded-xl transition-all ${
            role === "USER"
              ? "bg-orange text-white shadow-md shadow-orange/20"
              : "text-muted hover:text-ink hover:bg-surface/50"
          }`}
        >
          AI Learner / Student
        </button>
        <button
          type="button"
          onClick={() => {
            setRole("INSTRUCTOR");
            setError(null);
          }}
          className={`flex-1 min-h-[44px] py-2.5 px-3 text-xs font-semibold rounded-xl transition-all flex items-center justify-center gap-1.5 ${
            role === "INSTRUCTOR"
              ? "bg-orange text-white shadow-md shadow-orange/20"
              : "text-muted hover:text-ink hover:bg-surface/50"
          }`}
        >
          <Icon name="role-instructor" variant="filled" size={14} />
          <span>Faculty &amp; Mentor</span>
        </button>
      </div>

      <div className="text-center space-y-2">
        <div className="inline-flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-orange/10 border border-orange/30 text-orange shadow-[0_0_16px_rgba(255,115,21,0.2)] mb-1">
          <Sparkles className="w-6 h-6 sm:w-7 sm:h-7" />
        </div>
        <h1 className="font-serif text-2xl sm:text-3xl font-normal text-ink">
          {role === "INSTRUCTOR" ? "Apply to Teach at AI Bootcamp" : "Create Your Account"}
        </h1>
        <p className="text-sm text-muted">
          {role === "INSTRUCTOR"
            ? "Apply to join the faculty. You start as a member while administration verifies your profile."
            : "Track your skill graph, keep a streak, and pick up where you left off."}
        </p>
      </div>

      <div className="editorial-card glow-tl p-5 sm:p-8 space-y-5 sm:space-y-6">
        {error && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-orange/10 border border-orange/30 text-ink text-xs font-medium">
            <AlertCircle className="w-4 h-4 shrink-0 text-orange mt-0.5" />
            <span role="alert">{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-2">
              Full Name
            </label>
            <div className="relative">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={role === "INSTRUCTOR" ? "Dr. Aarav Mehta" : "Swapnil Gupta"}
                autoComplete="name"
                style={{ paddingLeft: "3rem" }}
                className="w-full min-h-[48px] pr-4 py-3 rounded-xl border border-line bg-surface text-ink text-base focus:outline-none focus:border-orange focus:ring-1 focus:ring-orange/30 transition-all placeholder:text-muted/50"
              />
              <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-orange/70 pointer-events-none" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-2">
              Email Address
            </label>
            <div className="relative">
              <input
                type="email"
                inputMode="email"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={role === "INSTRUCTOR" ? "mentor@aibootcamp.com" : "student@aibootcamp.com"}
                style={{ paddingLeft: "3rem" }}
                className="w-full min-h-[48px] pr-4 py-3 rounded-xl border border-line bg-surface text-ink text-base focus:outline-none focus:border-orange focus:ring-1 focus:ring-orange/30 transition-all placeholder:text-muted/50"
              />
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-orange/70 pointer-events-none" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-2">
              Password (min 8 chars, 1 uppercase, 1 number)
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                autoComplete="new-password"
                style={{ paddingLeft: "3rem" }}
                className="w-full min-h-[48px] pr-12 py-3 rounded-xl border border-line bg-surface text-ink text-base focus:outline-none focus:border-orange focus:ring-1 focus:ring-orange/30 transition-all placeholder:text-muted/50"
              />
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-orange/70 pointer-events-none" />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex items-center justify-center w-10 h-10 rounded-lg text-muted hover:text-ink transition-colors"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {role === "INSTRUCTOR" && (
            <div>
              <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-2">
                Background &amp; Specialisation (Bio)
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="e.g. Staff ML engineer, 6 years building retrieval and agent systems in production..."
                className="w-full px-4 py-3 rounded-xl border border-line bg-surface text-ink text-base focus:outline-none focus:border-orange focus:ring-1 focus:ring-orange/30 transition-all resize-none placeholder:text-muted/50"
              />
            </div>
          )}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={loading}
            className="w-full min-h-[48px] !py-3 !rounded-xl text-[#0C0B0A] font-bold tracking-wide"
          >
            {loading
              ? "Creating Account..."
              : role === "INSTRUCTOR"
              ? "Apply as Faculty & Mentor"
              : "Create Account"}
          </Button>
        </form>

        {googleEnabled && (
          <Button
            type="button"
            variant="secondary"
            size="lg"
            className="w-full min-h-[48px]"
            disabled={loading}
            onClick={handleGoogleSignIn}
          >
            Continue with Google
          </Button>
        )}

        <div className="text-center text-xs text-muted pt-2 border-t border-line">
          Already have an account?{" "}
          <Link href="/login" className="inline-flex items-center py-1 text-orange hover:underline font-semibold">
            Sign In Here
          </Link>
        </div>
      </div>
    </div>
  );
}

export function RegisterScreen({ googleEnabled }: { googleEnabled: boolean }) {
  return (
    <div className="min-h-[calc(100dvh-10rem)] flex items-center justify-center px-4 py-8 sm:py-12">
      <Suspense fallback={<div className="py-24 text-center text-muted text-sm">Loading...</div>}>
        <RegisterForm googleEnabled={googleEnabled} />
      </Suspense>
    </div>
  );
}
