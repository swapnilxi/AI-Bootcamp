"use client";

import { useState, type FormEvent } from "react";
import { signOut } from "next-auth/react";
import { Button } from "@/components/ui/Button";

const fieldClass = "w-full rounded-xl border border-line bg-surface px-4 py-2.5 text-sm text-cream focus:border-orange focus:outline-none focus:ring-1 focus:ring-orange/30";
const labelClass = "block space-y-2 text-[11px] font-semibold uppercase tracking-widest text-text-muted";

export function PasswordSettingsForm() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [changed, setChanged] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const password = fields.get("password");
    if (password !== fields.get("confirmation")) {
      setError("The new passwords must match.");
      return;
    }

    setPending(true);
    setError("");
    try {
      const res = await fetch("/api/settings/password", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: fields.get("currentPassword"), password }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        setError(body?.error || "Could not update your password.");
        return;
      }
      setChanged(true);
      await signOut({ callbackUrl: "/login?passwordChanged=1" });
    } catch {
      setError("Could not complete the request. Please try again.");
    } finally {
      setPending(false);
    }
  }

  if (changed) {
    return (
      <div className="space-y-3">
        <p role="status" className="text-sm text-text-muted">Your password changed. Sign in again to continue.</p>
        <Button href="/login?passwordChanged=1" size="sm">Sign in</Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-md space-y-4">
      <label className={labelClass}>
        <span>Current password</span>
        <input className={fieldClass} name="currentPassword" type="password" autoComplete="current-password" required />
      </label>
      <label className={labelClass}>
        <span>New password</span>
        <input className={fieldClass} name="password" type="password" autoComplete="new-password" minLength={8} required aria-describedby="password-policy" />
      </label>
      <p id="password-policy" className="text-xs text-text-muted">Use at least eight characters, including an uppercase letter and a number.</p>
      <label className={labelClass}>
        <span>Confirm new password</span>
        <input className={fieldClass} name="confirmation" type="password" autoComplete="new-password" required />
      </label>
      {error && <p className="text-sm text-orange" role="alert">{error}</p>}
      <Button type="submit" size="sm" disabled={pending}>
        {pending ? "Updating…" : "Update password"}
      </Button>
    </form>
  );
}
