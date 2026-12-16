"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Download } from "lucide-react";
import { MetaPill } from "@/components/learning/primitives";
import { simulationStore } from "@/lib/simulationStore";
import { workEndpoint, workStatus, type WorkKind, type WorkSummary } from "../work";
import { field, label, panel, primary, secondary } from "./workspaceStyles";

export function WorkSubmission({ kind, slug, taskId, work: initial, signedIn, returnHref, checklist = [], stages = [] }: {
  kind: WorkKind; slug: string; taskId?: string; work: WorkSummary | null; signedIn: boolean; returnHref: string;
  checklist?: string[]; stages?: { id: string; title: string }[];
}) {
  const [work, setWork] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();
  const endpoint = workEndpoint(kind, slug, taskId);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form, (event.nativeEvent as SubmitEvent).submitter);
    if (!data.has("intent")) data.set("intent", "save");
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch(endpoint, { method: "POST", body: data });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Unable to save your work.");
      setWork(result.work);
      setMessage(data.get("intent") === "submit" ? "Sent for review." : "Draft saved.");
      const upload = form.elements.namedItem("attachment");
      if (upload instanceof HTMLInputElement) upload.value = "";
      if (kind === "simulation") await simulationStore.refresh();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save your work.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={`${panel} space-y-5`} aria-labelledby="work-title">
      <div className="flex flex-wrap items-center justify-between gap-3"><h2 id="work-title" className="font-serif text-2xl text-cream">{kind === "project" ? "Project submission" : "Task submission"}</h2><MetaPill>{workStatus(work)}</MetaPill></div>
      {!signedIn ? <Link className={primary} href={`/login?callbackUrl=${encodeURIComponent(returnHref)}`}>Sign in to submit</Link> : (
        <form className="space-y-4" onSubmit={save}>
          {!!stages.length && <label className={label}><span>Current milestone</span><select name="stage" className={field} defaultValue={work?.stage ?? stages[0].id}>{stages.map((stage) => <option key={stage.id} value={stage.id}>{stage.title}</option>)}</select></label>}
          {!!checklist.length && <fieldset className="space-y-2 rounded-xl border border-cream/15 p-4"><legend className="px-2 text-[11px] font-semibold uppercase tracking-widest text-text-muted">Deliverable checklist</legend>{checklist.map((item) => <label key={item} className="flex min-h-9 items-center gap-3 text-sm text-cream"><input type="checkbox" className="h-4 w-4 shrink-0 accent-orange" name="checklist" value={item} defaultChecked={work?.checklist.includes(item)} />{item}</label>)}</fieldset>}
          <label className={label}><span>Submission notes</span><textarea name="notes" className={field} maxLength={20_000} rows={4} defaultValue={work?.notes ?? ""} /></label>
          <div className="grid gap-4 sm:grid-cols-2"><label className={label}><span>Repository URL</span><input name="repoUrl" type="url" maxLength={2048} className={field} defaultValue={work?.repoUrl ?? ""} /></label><label className={label}><span>Deliverable link</span><input name="demoUrl" type="url" maxLength={2048} className={field} defaultValue={work?.demoUrl ?? ""} /></label></div>
          <label className={label}><span>Attachment, up to 2 MB</span><input name="attachment" type="file" className={`${field} file:mr-3 file:rounded-full file:border-0 file:bg-cream file:px-3 file:py-1 file:text-[#0C0B0A]`} /></label>
          {work?.attachmentName && <div className="flex flex-wrap items-center gap-4 text-sm"><a href={endpoint} className="inline-flex items-center gap-2 text-orange hover:underline"><Download className="h-4 w-4" />{work.attachmentName}</a><label className="flex items-center gap-2 text-text-muted"><input type="checkbox" className="accent-orange" name="removeAttachment" />Remove attachment</label></div>}
          <div className="flex flex-wrap gap-3">{!work?.submittedAt && <button className={secondary} name="intent" value="save" type="submit" disabled={busy}>Save draft</button>}<button className={primary} name="intent" value="submit" type="submit" disabled={busy}>{work?.submittedAt ? "Resubmit" : "Submit for review"}</button></div>
          {message && <p role="status" className="text-sm text-emerald-300">{message}</p>}
          {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
        </form>
      )}
      <div className="space-y-2 border-t border-cream/15 pt-4">
        <h3 className="font-serif text-xl text-cream">{kind === "simulation" ? "Manager / mentor feedback" : "Reviewer feedback"}</h3>
        <p className="whitespace-pre-wrap break-words text-sm text-text-muted">{work?.feedback ?? (work?.submittedAt ? "Your work is awaiting review." : "Feedback appears here after review.")}</p>
      </div>
    </section>
  );
}
