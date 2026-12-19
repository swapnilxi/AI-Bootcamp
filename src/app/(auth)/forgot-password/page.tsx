"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Sparkles, Mail, AlertCircle, CheckCircle2 } from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to process request");
      } else {
        setMessage(data.message);
      }
    } catch (err) {
      console.error(err);
      setError("An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[calc(100dvh-10rem)] flex items-center justify-center px-4 py-8 sm:py-12">
      <div className="w-full max-w-md space-y-5 sm:space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex w-12 h-12 rounded-2xl bg-gold/10 border border-gold/30 items-center justify-center text-gold mb-2 shadow-lg shadow-black/40">
            <Sparkles className="w-6 h-6 animate-pulse" />
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-normal text-cream">
            Reset your password
          </h1>
          <p className="text-sm text-text-muted">
            Enter the email you use to sign in.
          </p>
        </div>

        <div className="p-5 sm:p-8 editorial-card glow-tl rounded-2xl border border-line space-y-5 sm:space-y-6">
          {error && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-950/60 border border-red-500/30 text-rose-300 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {message && (
            <div className="p-4 rounded-xl bg-emerald-950/60 border border-emerald-500/30 text-emerald-300 text-xs space-y-2">
              <div className="flex items-center gap-2 font-medium">
                <CheckCircle2 className="w-4 h-4" />
                <span>Check your email</span>
              </div>
              <p>{message}</p>

            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-text/85 uppercase tracking-wider mb-2">
                Registered Email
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
                  placeholder="student@aibootcamp.com"
                  className="w-full min-h-[48px] pl-10 pr-4 py-3 rounded-xl glass-input text-base"
                />
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-[linear-gradient(180deg,#FFFFFF_0%,#FAF6F0_55%,#F0E6D4_100%)] hover:brightness-110 text-[#0C0B0A] font-semibold text-sm shadow-lg shadow-black/40 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? "Sending…" : "Send reset link"}
            </button>
          </form>

          <div className="text-center text-xs text-text-muted">
            Remembered your credentials?{" "}
            <Link href="/login" className="text-text-muted hover:text-text font-medium">
              Back to Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
