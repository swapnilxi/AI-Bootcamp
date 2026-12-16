"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { field, label, secondary } from "./workspaceStyles";

export function WorkReview({ endpoint, feedback }: { endpoint: string; feedback: string | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  async function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setSaved(false);
    const body = new FormData(event.currentTarget);
    body.append("intent", "review");
    try {
      const response = await fetch(endpoint, { method: "POST", body });
      if (!response.ok) throw new Error((await response.json()).error ?? "Feedback could not be saved.");
      setSaved(true);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Feedback could not be saved.");
    } finally { setBusy(false); }
  }
  return <form className="space-y-3" onSubmit={review}>
    <label className={label}><span>Feedback</span><textarea className={field} name="feedback" defaultValue={feedback ?? ""} maxLength={10_000} required rows={3} /></label>
    <button className={secondary} type="submit" disabled={busy}>Publish feedback</button>
    {saved && <p role="status" className="text-sm text-emerald-300">Feedback published.</p>}
    {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
  </form>;
}
